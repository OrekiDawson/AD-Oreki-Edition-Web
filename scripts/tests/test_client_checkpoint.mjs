import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { installClientCheckpoint } from "../../src/core/storage/oreki-client-checkpoint.js";
import { OFFLINE_SIMULATION_MODE, offlineSimulationMode } from "../../src/core/storage/oreki-offline-simulation-policy.js";

function makeLifecycle(initialVisibility = "visible") {
  const documentTarget = new EventTarget();
  documentTarget.visibilityState = initialVisibility;
  const pageTarget = new EventTarget();
  const state = { running: true, canSave: true, blocked: false, attempts: 0, writes: 0, error: null, errors: [],
    lifecycle: [] };
  const storage = {
    canSave: () => state.canSave,
    save() {
      state.attempts++;
      if (state.error) throw state.error;
      if (state.blocked) return false;
      state.writes++;
    },
    resumeClientAfterBackground: () => state.lifecycle.push("offline"),
  };
  const intervals = {
    gameLoop: { get isRequested() { return state.running; } },
    suspendForBackground: () => state.lifecycle.push("suspend"),
    resumeFromBackground: () => state.lifecycle.push("resume"),
  };
  const remove = installClientCheckpoint({
    documentTarget, pageTarget,
    getStorage: () => storage,
    getIntervals: () => intervals,
    onSaveError: error => state.errors.push(error),
  });
  const visibility = value => {
    documentTarget.visibilityState = value;
    documentTarget.dispatchEvent(new Event("visibilitychange"));
  };
  const hide = () => pageTarget.dispatchEvent(new Event("pagehide"));
  const show = () => pageTarget.dispatchEvent(new Event("pageshow"));
  return { state, remove, visibility, hide, show, documentTarget };
}

test("后台与退出事件不重复保存，回到前台后允许下一次检查点", () => {
  const { state, hide, visibility } = makeLifecycle();
  visibility("hidden");
  hide();
  visibility("hidden");
  assert.equal(state.writes, 1);
  assert.deepEqual(state.lifecycle, ["suspend"]);
  visibility("visible");
  hide();
  visibility("hidden");
  assert.equal(state.writes, 2);
  assert.deepEqual(state.lifecycle, ["suspend", "offline", "resume", "suspend"]);
});

test("启动未完成及保存门禁禁止时不尝试写入", () => {
  const { state, hide, visibility } = makeLifecycle();
  state.running = false;
  hide();
  state.running = true;
  state.canSave = false;
  visibility("hidden");
  hide();
  assert.equal(state.attempts, 0);
  state.canSave = true;
  hide();
  assert.equal(state.writes, 1);
});

test("写盘异常不会标成已保存，后续退出仍可尝试", () => {
  const { state, visibility, hide } = makeLifecycle();
  const error = new Error("模拟存储不可写");
  state.error = error;
  visibility("hidden");
  assert.deepEqual(state.errors, [error]);
  assert.equal(state.writes, 0);
  state.error = null;
  hide();
  assert.equal(state.writes, 1);
});

test("保存入口明确返回失败时仍允许后续补做检查点", () => {
  const { state, visibility, hide } = makeLifecycle();
  state.blocked = true;
  visibility("hidden");
  assert.equal(state.attempts, 1);
  assert.equal(state.writes, 0);
  state.blocked = false;
  hide();
  assert.equal(state.writes, 1);
});

test("页面从缓存回到可见时可再次保存，解除监听后无写入", () => {
  const { state, hide, show, documentTarget, remove } = makeLifecycle();
  hide();
  documentTarget.visibilityState = "visible";
  show();
  show();
  hide();
  assert.equal(state.writes, 2);
  remove();
  hide();
  show();
  hide();
  assert.equal(state.writes, 2);
  assert.deepEqual(state.lifecycle, ["suspend", "offline", "resume", "suspend"]);
});

function makeGame() {
  let nextTimerId = 0;
  const activeTimers = new Map();
  const simulation = [];
  const env = {
    now: 500_000,
    player: {
      lastUpdate: 470_000,
      options: { updateRate: 50, autosaveInterval: 30_000, offlineProgress: true, gamePaused: false },
      speedrun: { offlineTimeUsed: 0 },
      celestials: { enslaved: { autoStoreReal: false } },
    },
    Speedrun: { isPausedAtStart: () => false },
    GameEnd: { creditsEverClosed: false },
    setInterval: (handler, delay) => {
      activeTimers.set(++nextTimerId, { handler, delay });
      return nextTimerId;
    },
    clearInterval: id => activeTimers.delete(id),
    simulateTime: (...args) => simulation.push(args),
    Date: { now: () => env.now },
    OFFLINE_SIMULATION_MODE,
    offlineSimulationMode,
    Enslaved: {
      autoStoreRealTime(ms) {
        env.player.lastUpdate += 300_000;
        return ms - 300_000;
      },
    },
  };
  vm.createContext(env);
  vm.runInContext(`Math.clampMin = Math.max;`, env);
  // 加载原实现，隔离浏览器模块导入与宿主时钟；计时器及保存方法不是测试副本。
  for (const [file, key] of [["intervals.js", "GameIntervals"], ["storage/storage.js", "GameStorage"]]) {
    const source = readFileSync(new URL(`../../src/core/${file}`, import.meta.url), "utf8")
      .replace(/^import [^\n]+$/gm, "").replace(/^export const /gm, "const ");
    env[key] = vm.runInContext(`${source}\n${key};`, env, { filename: file });
  }
  return { env, activeTimers, simulation };
}

test("生产计时器在后台不重启，保留离线模拟显式停止的状态", () => {
  const { env, activeTimers } = makeGame();
  const { GameIntervals: intervals } = env;
  intervals.start();
  assert.equal(activeTimers.size, 4);
  intervals.suspendForBackground();
  assert.equal(activeTimers.size, 0);
  intervals.restart();
  assert.equal(activeTimers.size, 0, "后台的正常重启请求只登记，不激活计时器");
  intervals.gameLoop.stop();
  intervals.resumeFromBackground();
  intervals.resumeFromBackground();
  assert.equal(activeTimers.size, 3);
  assert.equal(intervals.gameLoop.isStarted, false);
});

test("实际恢复入口结算长间隔一次，且先扣除已存储的真实时间", () => {
  const { env, simulation } = makeGame();
  env.player.lastUpdate = 170_000;
  env.player.celestials.enslaved.autoStoreReal = true;
  env.GameIntervals.gameLoop.start();
  env.GameIntervals.suspendForBackground();
  env.GameStorage.resumeClientAfterBackground();
  env.GameStorage.resumeClientAfterBackground();
  assert.equal(env.player.lastUpdate, env.now);
  assert.equal(env.player.speedrun.offlineTimeUsed, 330_000);
  assert.deepEqual(simulation, [[30, false, true]]);
});

test("实际恢复保留暂停与离线开关，并避让原有离线模拟", () => {
  for (const blocked of ["offlineProgress", "gamePaused", "speedrun", "credits", "clockBack", "simulating"]) {
    const { env, simulation } = makeGame();
    if (blocked !== "simulating") env.GameIntervals.gameLoop.start();
    if (blocked === "offlineProgress") env.player.options.offlineProgress = false;
    if (blocked === "gamePaused") env.player.options.gamePaused = true;
    if (blocked === "speedrun") env.Speedrun.isPausedAtStart = () => true;
    if (blocked === "credits") env.GameEnd.creditsEverClosed = true;
    if (blocked === "clockBack") env.now = 460_000;
    env.GameStorage.resumeClientAfterBackground();
    assert.deepEqual(simulation, [], blocked);
    assert.equal(env.player.speedrun.offlineTimeUsed, 0, blocked);
    assert.equal(env.player.lastUpdate, blocked === "simulating" ? 470_000 : env.now, blocked);
  }
});
