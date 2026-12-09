#!/usr/bin/env node
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { _android, chromium } from "@playwright/test";
import {
  buildGateSummary,
  CHECKPOINT_INTERVAL_SECONDS,
  confirmationElapsedSeconds,
  MAX_CONTINUITY_GAP_SECONDS,
  nextCheckpointSlot,
  overallResult,
  recordCheckpointExport,
  recordContinuityCheck,
  recordOfflineProgress,
  recordPageContinuity,
  quarantineRuntimeGates,
  validateRunnerOptions,
} from "./web-full-run-policy.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name, fallback) => {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : fallback;
};
const OUT = path.resolve(arg(
  "out",
  path.join(REPO, "reports", "R124", `网页完整运行-${stamp()}`),
));
const MAX_MIN = Number(arg("max-min", 10));
const SAMPLE_MS = Number(arg("sample-ms", 10_000));
const SHOT_MS = Number(arg("shot-ms", 60_000));
const CONFIRM_SEC = Number(arg("confirm-sec", 120));
const HOSTING_BACKEND = arg("hosting-backend", "default");
const ANDROID_RECEIPT = arg("android-receipt", null);
const MAX_WALL_SEC = MAX_MIN * 60;
const STOP_FILE_ARG = arg("stop-file", null);
const STOP_FILE = STOP_FILE_ARG ? path.resolve(STOP_FILE_ARG) : null;
const SHOTS = path.join(OUT, "截图");
const CHECKPOINTS = path.join(OUT, "存档快照");
fs.mkdirSync(SHOTS, { recursive: true });
fs.mkdirSync(CHECKPOINTS, { recursive: true });

function stamp() {
  const date = new Date();
  const pad = value => String(value).padStart(2, "0");
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-`
    + `${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}

function iso(timestamp = Date.now()) {
  return new Date(timestamp).toISOString();
}

function gitValue(args) {
  try {
    return execFileSync("git", args, {
      cwd: REPO,
      encoding: "utf8",
      timeout: 10_000,
    }).trim();
  } catch {
    return null;
  }
}

const summary = {
  runId: path.basename(OUT),
  source: {
    repo: REPO,
    sha: gitValue(["rev-parse", "HEAD"]),
    branch: gitValue(["rev-parse", "--abbrev-ref", "HEAD"]),
    dirtyTracked: gitValue(["status", "--porcelain", "--untracked-files=no"]),
  },
  environment: {
    platform: ANDROID_RECEIPT ? "android-webview" : "web",
    host: os.hostname(),
    node: process.version,
    browser: null,
    viewport: { width: 412, height: 915 },
    mobile: true,
    hasTouch: true,
    actionsRunId: process.env.GITHUB_RUN_ID ?? null,
    actionsRunAttempt: process.env.GITHUB_RUN_ATTEMPT ?? null,
  },
  runConfiguration: {
    hostingBackend: HOSTING_BACKEND,
    wasmSha256: null,
    sampleMs: SAMPLE_MS,
    checkpointIntervalSeconds: CHECKPOINT_INTERVAL_SECONDS,
  },
  timing: {
    startIso: null,
    endIso: null,
    totalWallSeconds: null,
    maxWallSeconds: MAX_WALL_SEC,
  },
  freshness: {},
  events: [],
  samples: 0,
  screenshots: 0,
  runtimeErrors: [],
  consoleErrors: [],
  checkpoints: [],
  continuity: {
    maxAllowedDivergenceSeconds: MAX_CONTINUITY_GAP_SECONDS,
    maxObservedDivergenceSeconds: 0,
    offlineTimeUsedMs: null,
    offlineTimeUsedSeconds: null,
    breaks: [],
  },
  stopFile: STOP_FILE,
  confirm: { requiredSeconds: CONFIRM_SEC, observedSeconds: 0, regressions: 0 },
  gates: null,
  result: "NOT RUN",
  resultReason: null,
};
const samplesPath = path.join(OUT, "samples.jsonl");
const summaryPath = path.join(OUT, "summary.json");
const logPath = path.join(OUT, "run.log");
let startedMonotonic = performance.now();
let gameStartMonotonic = null;
let browser = null;
let androidDevice = null;
let context = null;
let page = null;
let server = null;
let stopping = false;
let gameEndAt = null;
let lastShotAt = 0;
let lastEventCount = 0;
let confirmStartedAt = null;
let lastSampleProgress = null;
let lastProgressAt = 0;

function log(...parts) {
  const line = `[${iso()}] ${parts.join(" ")}`;
  console.log(line);
  fs.appendFileSync(logPath, `${line}\n`);
}

function wallSeconds(monotonic = performance.now()) {
  const base = gameStartMonotonic ?? startedMonotonic;
  return Math.round((monotonic - base) / 100) / 10;
}

function writeSummary() {
  const next = `${summaryPath}.tmp`;
  fs.writeFileSync(next, `${JSON.stringify(summary, null, 2)}\n`);
  fs.renameSync(next, summaryPath);
}

function initPageProbe(startOffsetMs = 0) {
  window.__r124 = {
    t0: Date.now() - startOffsetMs,
    storageAtStart: [],
    events: [],
    birth: null,
    last: null,
    lastHeartbeatAt: Date.now(),
    maxHeartbeatGapMs: 0,
    offlineCatchupSeen: null,
  };
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      window.__r124.storageAtStart.push(localStorage.key(i));
    }
  } catch {
    window.__r124.storageAtStart = ["ERR"];
  }

  const add = (key, value) => {
    if (window.__r124.events.some(event => event.key === key)) return;
    window.__r124.events.push({
      key,
      value,
      wallSeconds: Math.round((Date.now() - window.__r124.t0) / 100) / 10,
      iso: new Date().toISOString(),
    });
  };
  const log10 = value => {
    try {
      const result = Number(value.log10());
      return Number.isFinite(result) ? result : null;
    } catch {
      return null;
    }
  };
  const number = value => {
    if (value === null || value === undefined) return null;
    const result = Number(value);
    return Number.isFinite(result) ? result : null;
  };

  setInterval(() => {
    const heartbeatAt = Date.now();
    const heartbeatGapMs = Math.max(0, heartbeatAt - window.__r124.lastHeartbeatAt);
    window.__r124.lastHeartbeatAt = heartbeatAt;
    window.__r124.maxHeartbeatGapMs = Math.max(
      window.__r124.maxHeartbeatGapMs,
      heartbeatGapMs,
    );
    try {
      const p = window.player;
      if (!p) return;
      const pageWallSeconds = Math.round((heartbeatAt - window.__r124.t0) / 100) / 10;
      const pageMonotonicSeconds = Math.round(performance.now() / 100) / 10;
      const modal = document.querySelector(
        "[data-v-modal-progress-bar], .c-modal-message",
      );
      const modalText = String(modal?.innerText || "");
      const offlineCatchupVisible = Boolean(modal)
        && /离线进度模拟|在你离开的/.test(modalText);
      if (offlineCatchupVisible && !window.__r124.offlineCatchupSeen) {
        window.__r124.offlineCatchupSeen = {
          wallSeconds: pageWallSeconds,
          catchupSeconds: null,
          text: modalText.slice(0, 500),
          iso: new Date(heartbeatAt).toISOString(),
        };
      }
      const snapshot = {
        wallSeconds: pageWallSeconds,
        pageWallSeconds,
        pageMonotonicSeconds,
        heartbeatGapMs,
        maxHeartbeatGapMs: window.__r124.maxHeartbeatGapMs,
        offlineCatchupSeen: window.__r124.offlineCatchupSeen,
        realities: number(p.realities),
        newPrestigeState: p.realities === 0 && p.eternities?.eq(0) === true
          && p.infinities?.eq(0) === true && p.infinitiesBanked?.eq(0) === true,
        eternitiesLog10: log10(p.eternities),
        infinitiesLog10: log10(window.Currency?.infinitiesTotal?.value),
        break: p.break === true,
        gameEnd: p.isGameEnd === true,
        activeCelestials: ["teresa", "effarig", "enslaved", "v", "ra", "laitela"]
          .filter(name => p.celestials?.[name]?.run === true),
        pelleDoomed: p.celestials?.pelle?.doomed === true,
        pelleRiftMilestones: number(window.PelleRifts?.totalMilestones?.()),
        galaxyGeneratorPhase: number(p.celestials?.pelle?.galaxyGenerator?.phase),
        antimatterLog10: log10(p.antimatter),
        infinityPointsLog10: log10(window.Currency?.infinityPoints?.value),
        eternityPointsLog10: log10(window.Currency?.eternityPoints?.value),
        dimensionBoosts: number(p.dimensionBoosts),
        galaxies: number(p.galaxies),
        speed: number(window.GameSpeed?.factor),
        visibility: document.visibilityState,
        offlineTimeUsed: number(p.speedrun?.offlineTimeUsed),
        canEternity: window.Player?.canEternity === true,
        eternityGoalLog10: log10(window.Player?.eternityGoal),
        thisEternityMaxIPLog10: log10(p.records?.thisEternity?.maxIP),
        noEternitiesYet: p.requirementChecks?.reality?.noEternities === true,
        realityGate: (() => {
          try {
            if (!window.TimeStudy || !window.EternityChallenge) return null;
            return {
              available: window.isRealityAvailable?.() === true,
              realityStudy: window.TimeStudy.reality?.isBought === true,
              maxEPExponent: number(p.records?.thisReality?.maxEP?.exponent),
              maxTheoremsLog10: log10(p.timestudy?.maxTheorem),
              dilationStudies: Array.isArray(p.dilation?.studies) ? [...p.dilation.studies] : null,
              eternityChallenges: Array.from({ length: 12 }, (_, index) =>
                number(window.EternityChallenge(index + 1).completions)),
              activeEternityChallenge: number(p.challenge?.eternity?.current),
            };
          } catch {
            return null;
          }
        })(),
        autobuyersOn: p.auto?.autobuyersOn === true,
        eternityAutobuyer: (() => {
          try {
            const buyer = p.auto?.eternity;
            return {
              isActive: buyer?.isActive === true,
              isUnlocked: window.Autobuyer?.eternity?.isUnlocked === true,
              mode: number(buyer?.mode),
              amountLog10: log10(buyer?.amount),
              xHighestLog10: log10(buyer?.xHighest),
              time: number(buyer?.time),
            };
          } catch {
            return null;
          }
        })(),
        eternityAutomation: (() => {
          try {
            const automation = window.OrekiEternityAutomation;
            if (!automation) return null;
            return {
              active: automation.active === true,
              eternityResetActive: automation.eternityResetActive === true,
              ecEntryPending: automation.ecEntryPending(),
              noopReason: automation.noopReason("eternity"),
              firstEternityEverSeen: automation._firstEternityEverSeen === true,
              freshSessionBootstrap: automation._freshSessionBootstrap === true,
              adopted: automation._eternityAutobuyerAdopted === true,
              userClosed: automation._eternityAutoUserClosed === true,
              lastError: automation._lastError || null,
            };
          } catch {
            return null;
          }
        })(),
        executor: (() => {
          try {
            const state = window.OrekiSmartExecutor?.debugState?.();
            if (!state) return null;
            return {
              enabled: state.enabled === true,
              backend: state.hosting?.backend ?? null,
              intervalSec: number(state.intervalSec),
              eternityStageAllowed: state.eternityStageAllowed === true,
              stalledSec: number(state.stalledSec),
              attemptCount: number(state.attemptCount),
              attemptSeq: number(state.attemptSeq),
              actionCount: number(state.actionCount),
              lastExecAgoSec: number(state.lastExecAgoSec),
              lastBeatAt: number(state.lastBeatAt),
              frameActed: state.frameActed === true,
              noopSkips: number(state.noopSkips),
              taskLastAttemptSeq: state.taskLastAttemptSeq || null,
              beat: state.beat || null,
              idle: state.idle || null,
              lastResult: state.lastResult || null,
              noAction: state.noAction || null,
              lastNoopReason: state.lastNoopReason || null,
              lastError: state.lastError || null,
              execLog: Array.isArray(state.execLog) ? state.execLog.slice(-8) : [],
            };
          } catch {
            return null;
          }
        })(),
      };
      if (!window.__r124.birth) window.__r124.birth = { ...snapshot };
      window.__r124.last = snapshot;
      if (snapshot.break) add("break", snapshot.break);
      if (snapshot.infinitiesLog10 !== null && snapshot.infinitiesLog10 >= 0) {
        add("infinity", snapshot.infinitiesLog10);
      }
      if (snapshot.eternitiesLog10 !== null && snapshot.eternitiesLog10 >= 0) {
        add("eternity", snapshot.eternitiesLog10);
      }
      if (snapshot.realities !== null && snapshot.realities >= 1) {
        add("reality", snapshot.realities);
      }
      for (const name of snapshot.activeCelestials) add(`celestial-${name}`, true);
      if (snapshot.pelleDoomed) add("pelle-doomed", true);
      if (snapshot.galaxyGeneratorPhase > 0) {
        add(`galaxy-generator-${snapshot.galaxyGeneratorPhase}`, snapshot.galaxyGeneratorPhase);
      }
      if (snapshot.gameEnd) add("gameEnd", true);
    } catch (error) {
      window.__r124.probeError = String(error?.message || error);
    }
  }, 50);
}

function startServer(root) {
  const mime = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".svg": "image/svg+xml",
    ".webp": "image/webp",
    ".woff": "font/woff",
    ".woff2": "font/woff2",
    ".txt": "text/plain; charset=utf-8",
    ".wasm": "application/wasm",
  };
  return new Promise((resolve, reject) => {
    const instance = http.createServer((request, response) => {
      try {
        let relative = decodeURIComponent(String(request.url || "/").split("?")[0]);
        if (relative.endsWith("/")) relative += "index.html";
        const target = path.resolve(root, `.${relative}`);
        if (target !== root && !target.startsWith(`${root}${path.sep}`)) {
          response.writeHead(403).end("403");
          return;
        }
        fs.stat(target, (error, stat) => {
          if (error || !stat.isFile()) {
            response.writeHead(404).end("404");
            return;
          }
          response.writeHead(200, {
            "Content-Type": mime[path.extname(target).toLowerCase()]
              || "application/octet-stream",
            "Cache-Control": "no-store",
          });
          fs.createReadStream(target).pipe(response);
        });
      } catch {
        response.writeHead(500).end("500");
      }
    });
    instance.once("error", reject);
    instance.listen(0, "127.0.0.1", () => resolve(instance));
  });
}

async function screenshot(name) {
  try {
    await page.screenshot({
      path: path.join(SHOTS, `${name}.png`),
      type: "png",
    });
    summary.screenshots += 1;
    lastShotAt = Date.now();
  } catch (error) {
    summary.runtimeErrors.push(`screenshot ${name}: ${String(error?.message || error)}`);
  }
}

async function dismissMessageModal() {
  try {
    const modal = page.locator(".c-modal-message");
    if (!(await modal.isVisible())) return;
    const button = modal.locator(".c-modal__confirm-btn").last();
    if (await button.isVisible()) await button.click({ timeout: 3000 });
  } catch {
    // Message modals are presentation-only for this run; game state remains authoritative.
  }
}

async function readPage(probe, argument) {
  let watchdog;
  try {
    return await Promise.race([
      page.evaluate(probe, argument),
      new Promise((_, reject) => {
        watchdog = setTimeout(() => reject(new Error("页面探针超过 60 秒无响应")), 60_000);
      }),
    ]);
  } finally {
    clearTimeout(watchdog);
  }
}

async function persistCheckpoint(reason) {
  if (!page) return null;
  try {
    const checkpoint = await readPage(() => {
      let save = null;
      try {
        // 直接序列化，不改变正在运行的 speedrun 标记或写入浏览器存档。
        if (globalThis.player) save = globalThis.GameSaveSerializer?.serialize(globalThis.player) ?? null;
      } catch (error) {
        save = `ERROR: ${String(error?.message || error)}`;
      }
      return { save, last: globalThis.__r124?.last ?? null };
    });
    const exportError = recordCheckpointExport(summary, reason, checkpoint);
    const base = `${String(summary.checkpoints.length + 1).padStart(2, "0")}-${reason}`;
    const jsonPath = path.join(CHECKPOINTS, `${base}.json`);
    const savePath = path.join(CHECKPOINTS, `${base}.txt`);
    let sha256 = null;
    if (!exportError) {
      fs.writeFileSync(savePath, checkpoint.save, { flag: "wx" });
      sha256 = createHash("sha256").update(checkpoint.save).digest("hex");
    }
    const metadata = {
      reason, sourceSha: summary.source.sha, wallSeconds: wallSeconds(), last: checkpoint.last,
      exportedSave: !exportError, save: exportError ? null : path.basename(savePath), sha256, exportError,
    };
    const temporaryMetadataPath = `${jsonPath}.tmp`;
    fs.writeFileSync(temporaryMetadataPath, `${JSON.stringify(metadata, null, 2)}\n`, { flag: "wx" });
    fs.renameSync(temporaryMetadataPath, jsonPath);
    summary.checkpoints.push({
      ...metadata,
      json: jsonPath,
    });
    writeSummary();
    return jsonPath;
  } catch (error) {
    summary.runtimeErrors.push(`checkpoint ${reason}: ${String(error?.message || error)}`);
    return null;
  }
}

async function collect() {
  const current = await readPage(() => ({
    events: window.__r124.events,
    birth: window.__r124.birth || null,
    last: window.__r124.last,
    storageAtStart: window.__r124.storageAtStart,
    probeError: window.__r124.probeError || null,
    visibility: document.visibilityState,
  }));
  const sample = {
    wallSeconds: wallSeconds(),
    ...current,
  };
  const state = current.last;
  const progress = JSON.stringify([
    current.events.length, state?.antimatterLog10, state?.infinityPointsLog10, state?.eternityPointsLog10,
    state?.dimensionBoosts, state?.galaxies, state?.realities, state?.eternitiesLog10, state?.infinitiesLog10,
    state?.realityGate, state?.activeCelestials, state?.pelleRiftMilestones, state?.galaxyGeneratorPhase,
  ]);
  if (progress !== lastSampleProgress) {
    lastSampleProgress = progress;
    lastProgressAt = sample.wallSeconds;
  }
  sample.secondsWithoutObservedProgress = Math.round(sample.wallSeconds - lastProgressAt);
  sample.pacingWindow = [30, 75, 130, 165, 180].findIndex(minutes => sample.wallSeconds < minutes * 60) + 1 || null;
  summary.progress = {
    wallSeconds: sample.wallSeconds,
    pacingWindow: sample.pacingWindow,
    secondsWithoutObservedProgress: sample.secondsWithoutObservedProgress,
    scheduler: state?.executor && {
      enabled: state.executor.enabled,
      backend: state.executor.backend,
      intervalSec: state.executor.intervalSec,
      actionCount: state.executor.actionCount,
    },
  };
  fs.appendFileSync(samplesPath, `${JSON.stringify(sample)}\n`);
  summary.samples += 1;
  summary.events = current.events;
  summary.freshness = {
    storageAtStart: current.storageAtStart,
    birth: current.birth,
    verified: (ANDROID_RECEIPT ? summary.android?.freshInstall === true : current.storageAtStart.length === 0)
      && current.birth?.break === false && current.birth?.gameEnd === false
      && current.birth?.newPrestigeState === true,
  };
  if (!summary.freshness.verified) throw new Error("无法证明从空存储的新档开始");
  const effectiveBackend = current.last?.executor?.backend;
  if (HOSTING_BACKEND === "wasm" && effectiveBackend !== "wasm") {
    throw new Error("请求 WASM 托管节拍，但页面未使用 WASM 或已回退");
  }
  if (current.probeError) summary.runtimeErrors.push(`page-probe: ${current.probeError}`);
  recordOfflineProgress(summary, current.last);
  recordPageContinuity(summary, current.last, sample.wallSeconds);

  const firstReality = current.events.find(event => event.key === "reality");
  if (firstReality) summary.timing.firstRealityWallSeconds = firstReality.wallSeconds;
  const gameEnd = current.events.find(event => event.key === "gameEnd");
  if (gameEnd && gameEndAt === null) {
    gameEndAt = performance.now();
    summary.timing.gameEndWallSeconds = gameEnd.wallSeconds;
    log("首次原版 gameEnd", JSON.stringify(gameEnd));
  }
  if (current.events.length > lastEventCount) {
    for (const event of current.events.slice(lastEventCount)) log("里程碑", JSON.stringify(event));
    lastEventCount = current.events.length;
    await screenshot(`事件-${lastEventCount}-${current.events.at(-1).key}`);
  }
  if (Date.now() - lastShotAt >= SHOT_MS) {
    await screenshot(`进度-${Math.round(wallSeconds())}秒`);
  }
  await dismissMessageModal();
  writeSummary();
  return sample;
}

async function main() {
  validateRunnerOptions({
    maxMinutes: MAX_MIN,
    sampleMs: SAMPLE_MS,
    shotMs: SHOT_MS,
    confirmSeconds: CONFIRM_SEC,
  });
  if (!["default", "wasm"].includes(HOSTING_BACKEND)) throw new Error("无效的托管节拍配置");
  if (ANDROID_RECEIPT) {
    if (process.env.GITHUB_ACTIONS !== "true" || process.env.RUNNER_ENVIRONMENT !== "github-hosted"
        || process.env.RUNNER_OS !== "Linux" || HOSTING_BACKEND !== "wasm") {
      throw new Error("Android 运行只允许使用托管 Linux Runner 的 WASM 测试包");
    }
    const receipt = JSON.parse(fs.readFileSync(ANDROID_RECEIPT, "utf8"));
    const applicationId = "net.oreki.antimatterdimensions.debug";
    if (receipt.sourceSha !== summary.source.sha || !/^[a-f0-9]{64}$/.test(receipt.apkSha256)
        || receipt.applicationId !== applicationId || receipt.serial !== "emulator-5554"
        || receipt.freshInstall !== true || !receipt.activity.startsWith(`${applicationId}/`)) {
      throw new Error("Android 新装回执不符合当前源码及候选契约");
    }
    summary.android = receipt;
    [androidDevice] = await _android.devices().then(devices => {
      if (devices.length !== 1 || devices[0].serial() !== receipt.serial) {
        throw new Error("仅允许连接本次托管作业启动的模拟器");
      }
      return devices;
    });
  } else if (HOSTING_BACKEND === "wasm") {
    const wasm = fs.readFileSync(path.join(REPO, "public", "oreki-core.wasm"));
    summary.runConfiguration.wasmSha256 = createHash("sha256").update(wasm).digest("hex");
  }
  log("启动 Web 完整运行器", JSON.stringify({ REPO, OUT, MAX_MIN, SAMPLE_MS, HOSTING_BACKEND }));
  let base;
  if (!androidDevice) {
    server = await startServer(REPO);
    base = new URL(`http://127.0.0.1:${server.address().port}/index.html`);
    if (HOSTING_BACKEND === "wasm") base.searchParams.set("oreki-hosting-clock", "wasm");

    browser = await chromium.launch({
      headless: true,
      args: [
        "--disable-background-timer-throttling",
        "--disable-renderer-backgrounding",
        "--disable-backgrounding-occluded-windows",
        "--disable-features=CalculateNativeWinOcclusion",
        "--mute-audio",
        "--no-sandbox",
        "--disable-dev-shm-usage",
      ],
    });
    summary.environment.browser = browser.version();
    context = await browser.newContext({
      viewport: summary.environment.viewport,
      deviceScaleFactor: 2.625,
      isMobile: true,
      hasTouch: true,
      locale: "zh-CN",
      timezoneId: "Asia/Shanghai",
      userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 7) "
        + "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36",
    });
    await context.addInitScript(initPageProbe);
    page = await context.newPage();
  }

  const t0 = Date.now();
  gameStartMonotonic = performance.now();
  startedMonotonic = gameStartMonotonic;
  summary.timing.startIso = iso(t0);
  let continuityPrevious = {
    wallMs: t0,
    monotonicMs: gameStartMonotonic,
  };
  if (androidDevice) {
    const { serial, activity, applicationId } = summary.android;
    const launch = execFileSync("adb", ["-s", serial, "shell", "am", "start", "-W", "-n", activity],
      { encoding: "utf8", timeout: 40_000 });
    if (!/^Status: ok\r?$/m.test(launch)) throw new Error("Android 首次启动失败");
    const webView = await androidDevice.webView({ pkg: applicationId }, { timeout: 90_000 });
    page = await webView.page();
    await page.waitForURL(/^https?:\/\/tauri\.localhost(?:\/|$)/, { timeout: 30_000 });
    summary.environment.browser = await readPage(() => navigator.userAgent);
    summary.environment.viewport = await readPage(() => ({ width: innerWidth, height: innerHeight }));
    await readPage(initPageProbe, performance.now() - gameStartMonotonic);
  }
  page.on("pageerror", error => summary.runtimeErrors.push(`pageerror: ${error.message}`));
  page.on("console", message => {
    if (message.type() === "error") summary.consoleErrors.push(message.text());
  });
  if (base) await page.goto(base.href, { waitUntil: "domcontentloaded", timeout: 120_000 });
  await page.waitForFunction(
    () => window.__r124?.birth && window.OrekiSmartExecutor,
    null,
    { timeout: 120_000 },
  );
  if (context) {
    const cdp = await context.newCDPSession(page);
    await cdp.send("Emulation.setFocusEmulationEnabled", { enabled: true });
    await cdp.send("Page.setWebLifecycleState", { state: "active" });
    await page.bringToFront();
  }
  await screenshot("开局");

  let nextSampleAt = 0;
  let lastCheckpointSlot = 0;
  while (!stopping) {
    const continuityCurrent = {
      wallMs: Date.now(),
      monotonicMs: performance.now(),
    };
    const continuityBreak = recordContinuityCheck(
      summary.continuity,
      continuityPrevious,
      continuityCurrent,
    );
    continuityPrevious = continuityCurrent;
    if (continuityBreak) {
      const message = "continuity-break: 墙钟推进 "
        + `${Math.round(continuityBreak.wallGapSeconds)} 秒，单调时钟仅推进 `
        + `${Math.round(continuityBreak.monotonicGapSeconds)} 秒；结果包含宿主暂停或离线补算`;
      summary.runtimeErrors.push(message);
      summary.resultReason = "运行期间发生宿主暂停或离线补算，本次前台连续跑次无效";
      stopping = true;
      break;
    }
    if (STOP_FILE && fs.existsSync(STOP_FILE)) {
      summary.resultReason = "检测到安全停止文件";
      stopping = true;
      break;
    }
    const elapsed = wallSeconds();
    if (elapsed >= nextSampleAt || (elapsed >= MAX_WALL_SEC && gameEndAt === null)) {
      const sample = await collect();
      nextSampleAt = elapsed + SAMPLE_MS / 1000;
      if (sample.events.some(event => event.key === "reality")
          && summary.timing.firstRealityWallSeconds < 70 * 60) {
        await persistCheckpoint("首次现实过早");
        stopping = true;
        summary.resultReason = "首次 Reality 早于 70 分钟，停止无效长跑";
      }
      if (!stopping) {
        const checkpointSlot = nextCheckpointSlot(elapsed, lastCheckpointSlot);
        if (checkpointSlot !== null) {
          lastCheckpointSlot = checkpointSlot;
          await persistCheckpoint(`周期检查点-${checkpointSlot}`);
        }
      }
      log("采样", JSON.stringify({
        wallSeconds: elapsed,
        pacingWindow: sample.pacingWindow,
        secondsWithoutObservedProgress: sample.secondsWithoutObservedProgress,
        events: sample.events.map(event => event.key),
        state: sample.last,
      }));
      if (summary.runtimeErrors.length > 0) {
        summary.resultReason = summary.runtimeErrors[0];
        log("运行异常", summary.resultReason);
        stopping = true;
      }
    }
    if (!stopping && gameEndAt !== null) {
      if (confirmStartedAt === null) confirmStartedAt = performance.now();
      summary.confirm.observedSeconds = confirmationElapsedSeconds(confirmStartedAt, performance.now());
      const stillEnded = await readPage(() => window.player?.isGameEnd === true);
      if (!stillEnded) summary.confirm.regressions += 1;
      if (summary.confirm.observedSeconds >= CONFIRM_SEC) stopping = true;
    }
    if (!stopping && gameEndAt === null && wallSeconds() >= MAX_WALL_SEC) stopping = true;
    await new Promise(resolve => setTimeout(resolve, 200));
  }

  const final = await collect();
  await persistCheckpoint("运行结束");
  const gameEnd = final.events.some(event => event.key === "gameEnd");
  summary.timing.totalWallSeconds = wallSeconds();
  summary.timing.endIso = iso();
  summary.gates = buildGateSummary({
    gameEnd,
    gameEndWallSeconds: summary.timing.gameEndWallSeconds,
    totalWallSeconds: summary.timing.totalWallSeconds,
    maxWallSeconds: MAX_WALL_SEC,
    confirmSeconds: summary.confirm.observedSeconds,
    requiredConfirmSeconds: CONFIRM_SEC,
    confirmRegressions: summary.confirm.regressions,
    firstRealityWallSeconds: summary.timing.firstRealityWallSeconds,
  });
  summary.gates = quarantineRuntimeGates(summary.gates, summary.runtimeErrors.length);
  await screenshot("结束");
  summary.result = overallResult(summary.gates, {
    gameEnd,
    totalWallSeconds: summary.timing.totalWallSeconds,
    maxWallSeconds: MAX_WALL_SEC,
    errorCount: summary.runtimeErrors.length,
    confirmSeconds: summary.confirm.observedSeconds,
    requiredConfirmSeconds: summary.confirm.requiredSeconds,
  });
  summary.resultReason ||= summary.runtimeErrors[0] || {
    "PACING-FAIL": summary.gates.firstReality.reason,
    "TIMEOUT-FAIL": "180 分钟真实墙钟内未达到游戏终局",
    "GAMEEND-FAIL": "游戏终局超出真实墙钟上限",
    "GAMEEND-CONFIRMATION-INCOMPLETE": "运行停止前未完成终局持续确认",
    "POST-ENDGAME-FAIL": "终局确认期间发生状态回退",
    "STOPPED-NOT-RUN": "未完成新档通关，已停止观测",
    "GAMEEND-PASS": "真实墙钟上限内观察到原版终局",
  }[summary.result];
  writeSummary();
  process.exitCode = summary.result === "GAMEEND-PASS" ? 0 : 2;
  log("运行结束", JSON.stringify({
    result: summary.result,
    gates: summary.gates,
    events: summary.events,
  }));
}

async function cleanup() {
  try { await androidDevice?.close(); } catch { /* ignore */ }
  try { await context?.close(); } catch { /* ignore */ }
  try { await browser?.close(); } catch { /* ignore */ }
  try { await new Promise(resolve => server?.close(resolve)); } catch { /* ignore */ }
}

process.on("SIGINT", () => { stopping = true; });
process.on("SIGTERM", () => { stopping = true; });

try {
  await main();
} catch (error) {
  summary.runtimeErrors.push(String(error?.stack || error));
  if (summary.timing.startIso !== null) {
    summary.gates ||= buildGateSummary({
      gameEnd: false,
      gameEndWallSeconds: null,
      totalWallSeconds: wallSeconds(),
      maxWallSeconds: MAX_WALL_SEC,
      confirmSeconds: summary.confirm.observedSeconds,
      requiredConfirmSeconds: CONFIRM_SEC,
      confirmRegressions: summary.confirm.regressions,
      firstRealityWallSeconds: summary.timing.firstRealityWallSeconds,
    });
    summary.gates = quarantineRuntimeGates(summary.gates, summary.runtimeErrors.length);
    summary.result = "RUNTIME-ERROR";
    process.exitCode = 2;
  } else {
    summary.result = "NOT RUN";
    process.exitCode = 1;
  }
  summary.resultReason = String(error?.message || error);
  writeSummary();
} finally {
  await cleanup();
}
