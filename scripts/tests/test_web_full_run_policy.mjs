import assert from "node:assert/strict";
import test from "node:test";
import { EARLY_PACING_WINDOWS, earlyPacingStartChecks, summarizeEarlyPacing } from "../web-early-pacing.mjs";
import {
  buildGateSummary,
  checkpointExportError,
  classifyFirstReality,
  measureContinuity,
  overallResult,
  quarantineRuntimeGates,
  recordCheckpointExport,
  recordContinuityCheck,
  recordOfflineProgress,
  recordPageContinuity,
  recordResourceProgress,
  summarizePacingProgress,
  validateRunnerOptions,
} from "../web-full-run-policy.mjs";

test("首阶段只接受各自的严格时间窗，过早、过晚及超时缺失均失败", () => {
  const events = new Map(Object.entries(EARLY_PACING_WINDOWS).map(([key, [start]]) =>
    [key, { wallMs: start * 1000 }]));
  assert.equal(summarizeEarlyPacing(events, 2_100_000).status, "PASS");
  events.set("break", { wallMs: 719_999 });
  events.set("eternity", { wallMs: 2_100_001 });
  events.delete("replicanti");
  const result = summarizeEarlyPacing(events, 2_100_001);
  assert.equal(result.status, "FAIL");
  const failures = result.milestones.filter(milestone => milestone.status === "FAIL");
  assert.deepEqual(failures.map(({ key, reason, deviationMs }) => [key, reason, deviationMs]), [
    ["break", "early", -1],
    ["replicanti", "missing", null],
    ["eternity", "late", 1],
  ]);
  assert.equal(summarizeEarlyPacing(new Map(), 10_000).status, "NOT RUN");
  assert.equal(overallResult({ earlyGamePacing: "FAIL" }, { gameEnd: true }), "EARLY-PACING-FAIL");
});

test("首阶段只接受空存储、零结算、阶段倍率和默认十秒调度", () => {
  const birth = {
    counts: { infinities: "0", eternities: "0", realities: "0" },
    break: false, stageSpeed: true, autobuyersOn: true, executor: { enabled: true, intervalSec: 10 },
  };
  assert.deepEqual(earlyPacingStartChecks([], birth), {
    emptyStorage: true, zeroPrestiges: true, stageSpeed: true, defaultScheduler: true,
  });
  assert.deepEqual(earlyPacingStartChecks(["dimensionSave"], {
    ...birth, counts: { ...birth.counts, infinities: "1" },
    stageSpeed: false, executor: { enabled: true, intervalSec: 1 },
  }), {
    emptyStorage: false, zeroPrestiges: false, stageSpeed: false, defaultScheduler: false,
  });
});

test("资源创下新数量级时记录进展，回落及恢复到旧峰值不重复记录", () => {
  const peaks = {};
  assert.deepEqual(recordResourceProgress(peaks, { am: 12.3, ip: null }), ["am"]);
  assert.deepEqual(recordResourceProgress(peaks, { am: 8, ip: 308.25 }), ["ip"]);
  assert.deepEqual(recordResourceProgress(peaks, { am: 12.9, ip: 308.9 }), []);
  assert.deepEqual(recordResourceProgress(peaks, { am: 13, ip: 309, ep: Infinity, rm: 1300 }), ["am", "ip", "rm"]);
});

test("节奏遥测按实际里程碑计算偏差，未达成保持未知", () => {
  assert.deepEqual(summarizePacingProgress(7800, [{ key: "reality", wallSeconds: 4400.2 }]), {
    targetStage: 4,
    targetWindowMinutes: [130, 165],
    milestoneDeviationsSeconds: { reality: -99.8, doomed: null, gameEnd: null },
  });
  assert.equal(summarizePacingProgress(10800, []).targetStage, null);
});

test("宿主暂停导致的墙钟与单调时钟分离必须阻断", () => {
  assert.deepEqual(
    measureContinuity(
      { wallMs: 1000, monotonicMs: 1000 },
      { wallMs: 306000, monotonicMs: 6000 },
    ),
    {
      wallGapSeconds: 305,
      monotonicGapSeconds: 5,
      divergenceSeconds: 300,
    },
  );
  const continuity = {
    maxObservedDivergenceSeconds: 0,
    breaks: [],
  };
  assert.equal(recordContinuityCheck(
    continuity,
    { wallMs: 1000, monotonicMs: 1000 },
    { wallMs: 62000, monotonicMs: 61000 },
  ), null);
  const detected = recordContinuityCheck(
    continuity,
    { wallMs: 1000, monotonicMs: 1000 },
    { wallMs: 306000, monotonicMs: 6000 },
  );
  assert.equal(detected.divergenceSeconds, 300);
  assert.equal(continuity.maxObservedDivergenceSeconds, 300);
  assert.equal(continuity.breaks.length, 1);
});

test("原版离线补算必须写入 runtimeErrors 并阻断总体 PASS", () => {
  const summary = {
    runtimeErrors: [],
    continuity: {
      offlineTimeUsedMs: null,
      offlineTimeUsedSeconds: null,
    },
  };
  assert.equal(recordOfflineProgress(summary, { offlineTimeUsed: 0 }), null);
  assert.equal(recordOfflineProgress(summary, { offlineTimeUsed: 8500 }), null);
  assert.match(
    recordOfflineProgress(summary, { offlineTimeUsed: 271000 }),
    /离线进度/,
  );
  assert.deepEqual(summary.runtimeErrors, [
    "offline-progress: 原版已模拟 271 秒离线进度",
  ]);
  recordOfflineProgress(summary, { offlineTimeUsed: 271000 });
  assert.equal(summary.runtimeErrors.length, 1);
});

test("offlineTimeUsed 探针缺失时必须失败关闭，不能伪装为 0ms", () => {
  const summary = {
    runtimeErrors: [],
    continuity: { offlineTimeUsedMs: null, offlineTimeUsedSeconds: null },
  };
  assert.match(recordOfflineProgress(summary, { offlineTimeUsed: null }), /无法读取/);
  assert.equal(summary.continuity.offlineTimeUsedMs, null);
  assert.equal(summary.runtimeErrors.length, 1);
});

test("运行期离线补算可由页面心跳、双时钟偏差与离线弹窗捕获", () => {
  const summary = { runtimeErrors: [] };
  recordPageContinuity(summary, {
    maxHeartbeatGapMs: 245_000,
    pageWallSeconds: 780,
    offlineCatchupSeen: {
      catchupSeconds: 231,
      text: "在你离开的 3 分 51 秒里",
    },
  }, 549);
  assert.deepEqual(summary.runtimeErrors, [
    "page-heartbeat: 页面心跳中断 245 秒",
    "page-clock: 页面墙钟比 Node 连续时钟多 231 秒",
    "offline-catchup-seen: 检测到原版离线补算弹窗，约 231 秒",
  ]);
  recordPageContinuity(summary, {
    maxHeartbeatGapMs: 245_000,
    pageWallSeconds: 780,
    offlineCatchupSeen: { catchupSeconds: 231 },
  }, 549);
  assert.equal(summary.runtimeErrors.length, 3);
});

test("连续正常页面不会被页面心跳门禁误报", () => {
  const summary = { runtimeErrors: [] };
  recordPageContinuity(summary, {
    maxHeartbeatGapMs: 51,
    pageWallSeconds: 10.1,
    offlineCatchupSeen: null,
  }, 10);
  assert.deepEqual(summary.runtimeErrors, []);
});

test("连续性失效后五项独立门禁全部作废", () => {
  const gates = buildGateSummary({
    gameEnd: true,
    gameEndWallSeconds: 9000,
    totalWallSeconds: 9120,
    maxWallSeconds: 10800,
    confirmSeconds: 120,
    confirmRegressions: 0,
    firstRealityWallSeconds: 4300,
  });
  const quarantined = quarantineRuntimeGates(gates, 1);
  for (const name of [
    "gameplayLegality",
    "pacing",
    "endgame",
    "postEndgame",
    "saveCompatibility",
  ]) {
    assert.equal(quarantined[name], "NOT RUN");
  }
  assert.equal(quarantined.invalidatedByRuntimeErrors, 1);
  assert.equal(overallResult(quarantined, {
    gameEnd: true,
    totalWallSeconds: 9120,
    maxWallSeconds: 10800,
    errorCount: 1,
  }), "RUNTIME-ERROR");
});

test("存档导出 API 缺失、抛错或空文本必须成为运行错误", () => {
  assert.match(
    checkpointExportError({ save: null }),
    /exportModifiedSave 不可用/,
  );
  assert.equal(
    checkpointExportError({ save: "ERROR: export failed" }),
    "ERROR: export failed",
  );
  assert.match(
    checkpointExportError({ save: "" }),
    /返回空文本/,
  );
  assert.equal(checkpointExportError({ save: "{}" }), null);
});

test("存档导出失败必须写入 runtimeErrors 并阻断总体 PASS", () => {
  const summary = { runtimeErrors: [] };
  const exportError = recordCheckpointExport(summary, "运行结束", { save: null });
  assert.match(exportError, /exportModifiedSave 不可用/);
  assert.deepEqual(summary.runtimeErrors, [
    "checkpoint 运行结束: GameStorage.exportModifiedSave 不可用或未返回文本",
  ]);
  const gates = buildGateSummary({
    gameEnd: true,
    gameEndWallSeconds: 9000,
    totalWallSeconds: 9120,
    maxWallSeconds: 10800,
    confirmSeconds: 120,
    confirmRegressions: 0,
    firstRealityWallSeconds: 4300,
  });
  assert.equal(overallResult(gates, {
    gameEnd: true,
    totalWallSeconds: 9120,
    maxWallSeconds: 10800,
    errorCount: summary.runtimeErrors.length,
  }), "RUNTIME-ERROR");
});

test("Reality 早于 70 分钟必须 FAIL", () => {
  assert.equal(classifyFirstReality(4199).status, "FAIL");
});

test("Reality 在 70–75 分钟仅记首现实时间带 PASS-BAND", () => {
  assert.equal(classifyFirstReality(4200).status, "PASS-BAND");
  assert.equal(classifyFirstReality(4500).status, "PASS-BAND");
});

test("Reality 晚于 75 分钟不能自动冒充整套 PACING PASS", () => {
  assert.equal(classifyFirstReality(4501).status, "NOT RUN");
});

test("180 分钟未通关为 ENDGAME FAIL，提前停止为 NOT RUN", () => {
  const timeout = buildGateSummary({
    gameEnd: false,
    gameEndWallSeconds: null,
    totalWallSeconds: 10800,
    maxWallSeconds: 10800,
    confirmSeconds: 0,
    confirmRegressions: 0,
    firstRealityWallSeconds: 5000,
  });
  assert.equal(timeout.endgame, "FAIL");
  const short = buildGateSummary({
    gameEnd: false,
    gameEndWallSeconds: null,
    totalWallSeconds: 600,
    maxWallSeconds: 600,
    confirmSeconds: 0,
    confirmRegressions: 0,
    firstRealityWallSeconds: null,
  });
  assert.equal(short.endgame, "NOT RUN");
});

test("终局后稳定性与总体结果分离", () => {
  const gates = buildGateSummary({
    gameEnd: true,
    gameEndWallSeconds: 9000,
    totalWallSeconds: 9120,
    maxWallSeconds: 10800,
    confirmSeconds: 120,
    confirmRegressions: 0,
    firstRealityWallSeconds: 4300,
  });
  assert.equal(gates.endgame, "PASS");
  assert.equal(gates.postEndgame, "NOT RUN");
  assert.equal(gates.pacing, "NOT RUN");
  assert.equal(overallResult(gates, {
    gameEnd: true,
    totalWallSeconds: 9120,
    maxWallSeconds: 10800,
  }), "GAMEEND-PASS");
});

test("终局后确认回归才判 FAIL，确认不足保持 NOT RUN", () => {
  const short = buildGateSummary({
    gameEnd: true,
    gameEndWallSeconds: 9000,
    totalWallSeconds: 9060,
    maxWallSeconds: 10800,
    confirmSeconds: 60,
    requiredConfirmSeconds: 120,
    confirmRegressions: 0,
    firstRealityWallSeconds: 4300,
  });
  assert.equal(short.postEndgame, "NOT RUN");
  const regressed = buildGateSummary({
    gameEnd: true,
    gameEndWallSeconds: 9000,
    totalWallSeconds: 9120,
    maxWallSeconds: 10800,
    confirmSeconds: 120,
    requiredConfirmSeconds: 120,
    confirmRegressions: 1,
    firstRealityWallSeconds: 4300,
  });
  assert.equal(regressed.postEndgame, "FAIL");
});

test("终局持续观察完成后必须成功重载存档才通过稳定性门禁", () => {
  const options = { gameEnd: true, confirmSeconds: 120, confirmRegressions: 0 };
  assert.equal(buildGateSummary({ ...options, endgameReload: "PASS" }).postEndgame, "PASS");
  assert.equal(buildGateSummary({ ...options, endgameReload: "FAIL" }).postEndgame, "FAIL");
  assert.equal(buildGateSummary({ ...options, confirmSeconds: 60, endgameReload: "PASS" }).postEndgame, "NOT RUN");
});

test("运行错误必须覆盖 GAMEEND-PASS", () => {
  const gates = buildGateSummary({
    gameEnd: true,
    gameEndWallSeconds: 9000,
    totalWallSeconds: 9120,
    maxWallSeconds: 10800,
    confirmSeconds: 120,
    confirmRegressions: 0,
    firstRealityWallSeconds: 4300,
  });
  assert.equal(overallResult(gates, {
    gameEnd: true,
    totalWallSeconds: 9120,
    maxWallSeconds: 10800,
    errorCount: 1,
  }), "RUNTIME-ERROR");
});

test("终局后稳定性回退必须覆盖 GAMEEND-PASS", () => {
  const gates = buildGateSummary({
    gameEnd: true,
    gameEndWallSeconds: 9000,
    totalWallSeconds: 9120,
    maxWallSeconds: 10800,
    confirmSeconds: 120,
    confirmRegressions: 1,
    firstRealityWallSeconds: 4300,
  });
  assert.equal(gates.postEndgame, "FAIL");
  assert.equal(overallResult(gates, {
    gameEnd: true,
    totalWallSeconds: 9120,
    maxWallSeconds: 10800,
  }), "POST-ENDGAME-FAIL");
});

test("CLI 时间参数必须为正有限数", () => {
  assert.throws(() => validateRunnerOptions({
    maxMinutes: 180,
    sampleMs: Number.NaN,
    shotMs: 60000,
    confirmSeconds: 120,
  }), /--sample-ms/);
  assert.throws(() => validateRunnerOptions({
    maxMinutes: 180,
    sampleMs: 10000,
    shotMs: 0,
    confirmSeconds: 120,
  }), /--shot-ms/);
  assert.throws(() => validateRunnerOptions({
    maxMinutes: 180,
    sampleMs: 10000,
    shotMs: 60000,
    confirmSeconds: Infinity,
  }), /--confirm-sec/);
  assert.throws(() => validateRunnerOptions({
    maxMinutes: 180,
    sampleMs: 10000,
    shotMs: 60000,
    confirmSeconds: 120,
    checkpointSeconds: 0,
  }), /--checkpoint-sec/);
});
