#!/usr/bin/env node
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { earlyPacingStartChecks, initEarlyPacingProbe, summarizeEarlyPacing } from "./web-early-pacing.mjs";
import { initBreakObservation } from "./r135-break-observation.mjs";
import {
  buildGateSummary,
  MAX_CONTINUITY_GAP_SECONDS,
  overallResult,
  recordCheckpointExport,
  recordContinuityCheck,
  recordOfflineProgress,
  recordPageContinuity,
  quarantineRuntimeGates,
  summarizePacingProgress,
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
const CHECKPOINT_SECONDS = Number(arg("checkpoint-sec", 300));
const CONFIRM_SEC = Number(arg("confirm-sec", 120));
const MAX_WALL_SEC = MAX_MIN * 60;
const STOP_FILE_ARG = arg("stop-file", null);
const STOP_FILE = STOP_FILE_ARG ? path.resolve(STOP_FILE_ARG) : null;
const EARLY_PACING = process.argv.includes("--early-pacing");
const STOP_ON_EARLY_FAIL = process.argv.includes("--stop-on-early-fail");
// Observation-only grace: allow a late IC1 completion to be recorded, never change game state.
const OBSERVE_IC_GRACE = process.argv.includes("--r135-observe-ic-grace");
const EARLY_ONLY = EARLY_PACING && MAX_WALL_SEC < 180 * 60;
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
    host: os.hostname(),
    node: process.version,
    browser: null,
    viewport: { width: 412, height: 915 },
    mobile: true,
    hasTouch: true,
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
const earlyEvents = new Map();
const earlyFailuresReported = new Set();
let observeEarlyEvents = false;

function emitEarlyEvent(details) {
  const line = `${JSON.stringify(details)}\n`;
  const eventDir = process.env.GITHUB_ACTIONS === "true" ? path.join(OUT, "public") : OUT;
  fs.mkdirSync(eventDir, { recursive: true });
  fs.appendFileSync(path.join(eventDir, "early-pacing-events.jsonl"), line);
  process.stdout.write(`EARLY_PACING_EVENT ${line}`);
}
const summaryPath = path.join(OUT, "summary.json");
const logPath = path.join(OUT, "run.log");
let startedMonotonic = performance.now();
let gameStartMonotonic = null;
let browser = null;
let context = null;
let page = null;
let server = null;
let stopping = false;
let gameEndAt = null;
let lastShotAt = 0;
let lastEventCount = 0;
let nextCheckpointAt = CHECKPOINT_SECONDS;
let confirmStartedAt = null;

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
  fs.writeFileSync(summaryPath, `${JSON.stringify(summary, null, 2)}\n`);
}

function initPageProbe() {
  window.__r124 = {
    t0: Date.now(),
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
        eternitiesLog10: log10(p.eternities),
        infinitiesLog10: log10(window.Currency?.infinitiesTotal?.value),
        break: p.break === true,
        gameEnd: p.isGameEnd === true,
        antimatterLog10: log10(p.antimatter),
        infinityPointsLog10: log10(window.Currency?.infinityPoints?.value),
        eternityPointsLog10: log10(window.Currency?.eternityPoints?.value),
        dimensionBoosts: number(p.dimensionBoosts),
        galaxies: number(p.galaxies),
        speed: number(window.GameSpeed?.factor),
        stageSpeed: window.GameSpeed?.isStageManaged === true,
        resources: {
          am: p.antimatter?.toString() ?? null,
          ip: window.Currency?.infinityPoints?.value?.toString() ?? null,
          ep: window.Currency?.eternityPoints?.value?.toString() ?? null,
          rm: p.reality?.realityMachines?.toString() ?? null,
        },
        counts: {
          infinities: window.Currency?.infinitiesTotal?.value?.toString() ?? null,
          eternities: p.eternities?.toString() ?? null,
          realities: p.realities?.toString() ?? null,
        },
        earlyProgress: {
          normalChallenge: p.challenge.normal.current,
          infinityChallenge: p.challenge.infinity.current,
          completedNormalBits: p.challenge.normal.completedBits,
          completedInfinityBits: p.challenge.infinity.completedBits,
          crunchPurchasedIntervalMs: p.auto.bigCrunch.interval,
          crunchNextIntervalCost: p.auto.bigCrunch.cost,
        },
        realityProgress: {
          challenge: number(p.challenge?.eternity?.current),
          unlockedChallenge: number(p.challenge?.eternity?.unlocked),
          challengeCompletions: Array.from({ length: 12 }, (_, index) => p.eternityChalls?.[`eterc${index + 1}`] ?? 0),
          timeStudies: p.timestudy?.studies?.length ?? null,
          dilationStudies: p.dilation?.studies?.slice() ?? null,
          realityMachinesLog10: log10(p.reality?.realityMachines),
          effarigStage: number(window.Effarig?.currentStage),
          celestialRuns: ["teresa", "effarig", "enslaved", "v", "ra", "laitela"]
            .filter(name => p.celestials?.[name]?.run === true),
          doomed: p.celestials?.pelle?.doomed === true,
        },
        visibility: document.visibilityState,
        offlineTimeUsed: number(p.speedrun?.offlineTimeUsed),
        canEternity: window.Player?.canEternity === true,
        eternityGoalLog10: log10(window.Player?.eternityGoal),
        thisEternityMaxIPLog10: log10(p.records?.thisEternity?.maxIP),
        noEternitiesYet: p.requirementChecks?.reality?.noEternities === true,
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
      if (!window.__r124.birth && window.GameSpeed && snapshot.executor && snapshot.counts.infinities !== null) {
        window.__r124.birth = { ...snapshot };
      }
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
        if (snapshot.realities >= 2) add("secondReality", snapshot.realities);
      }
      if (snapshot.realityProgress.doomed) {
        add("doomed", true);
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

async function verifyEndgameReload() {
  const before = await page.evaluate(() => {
    const storage = GameSaveSerializer.deserialize(localStorage.getItem(GameStorage.localStorageKey));
    const saved = storage?.saves?.[storage.current];
    return {
      slot: GameStorage.currentSlot,
      savedGameEnd: storage?.current === GameStorage.currentSlot && saved?.isGameEnd === true &&
        saved?.celestials?.pelle?.doomed === true,
      savedAntimatter: saved?.celestials?.pelle?.records?.totalAntimatter ?? null,
      completions: player.records.fullGameCompletions,
    };
  });
  if (!before.savedGameEnd || before.savedAntimatter === null) {
    return { status: "FAIL", reason: "终局状态未写入当前存档槽", before };
  }
  const errorsBefore = summary.runtimeErrors.length;
  await page.reload({ waitUntil: "domcontentloaded", timeout: 30_000 });
  await page.waitForFunction(() => window.GameStorage && window.player && window.__r124?.last,
    null, { timeout: 30_000 });
  const after = await page.evaluate(expected => ({
    sameSlot: GameStorage.currentSlot === expected.slot,
    gameEnd: player.isGameEnd === true,
    doomed: player.celestials.pelle.doomed === true,
    progressPreserved: player.celestials.pelle.records.totalAntimatter.gte(expected.savedAntimatter),
    sameCompletions: player.records.fullGameCompletions === expected.completions,
    visible: document.visibilityState === "visible",
  }), before);
  await screenshot("终局重载");
  const healthy = summary.runtimeErrors.length === errorsBefore && Object.values(after).every(Boolean);
  return { status: healthy ? "PASS" : "FAIL", before, after };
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

async function persistCheckpoint(reason) {
  if (!page) return null;
  try {
    const checkpoint = await page.evaluate(() => {
      const storage = {};
      try {
        for (let i = 0; i < localStorage.length; i += 1) {
          const key = localStorage.key(i);
          storage[key] = localStorage.getItem(key);
        }
      } catch (error) {
        storage.__error = String(error?.message || error);
      }
      let save = null;
      try {
        save = globalThis.GameStorage?.exportModifiedSave?.() ?? null;
      } catch (error) {
        save = `ERROR: ${String(error?.message || error)}`;
      }
      return { save, storage };
    });
    const exportError = recordCheckpointExport(summary, reason, checkpoint);
    const base = `${String(summary.checkpoints.length + 1).padStart(2, "0")}-${reason}`;
    const jsonPath = path.join(CHECKPOINTS, `${base}.json`);
    fs.writeFileSync(jsonPath, `${JSON.stringify(checkpoint, null, 2)}\n`);
    if (!exportError) {
      fs.writeFileSync(path.join(CHECKPOINTS, `${base}.txt`), checkpoint.save);
    }
    summary.checkpoints.push({
      reason,
      json: jsonPath,
      exportedSave: !exportError,
      exportError,
    });
    writeSummary();
    return jsonPath;
  } catch (error) {
    summary.runtimeErrors.push(`checkpoint ${reason}: ${String(error?.message || error)}`);
    return null;
  }
}

async function collect() {
  const current = await page.evaluate(() => ({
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
  fs.appendFileSync(samplesPath, `${JSON.stringify(sample)}\n`);
  if (current.probeError) summary.runtimeErrors.push(`page-probe: ${current.probeError}`);
  recordOfflineProgress(summary, current.last);
  recordPageContinuity(summary, current.last, sample.wallSeconds);
  if (EARLY_PACING) {
    const startChecks = earlyPacingStartChecks(current.storageAtStart, current.birth);
    if (!Object.values(startChecks).every(Boolean) && !summary.runtimeErrors.includes("early-start: 初始条件不符")) {
      summary.runtimeErrors.push("early-start: 初始条件不符");
    }
    summary.earlyGamePacing = { ...summarizeEarlyPacing(earlyEvents, sample.wallSeconds * 1000), startChecks };
  }
  if (process.env.GITHUB_ACTIONS === "true") {
    const state = current.last;
    const status = {
      wallSeconds: sample.wallSeconds,
      phase: state?.gameEnd ? "endgame" : current.events.at(-1)?.key ?? "fresh",
      speed: state?.speed,
      resources: state?.resources,
      resourceMagnitudes: {
        am: state?.antimatterLog10,
        ip: state?.infinityPointsLog10,
        ep: state?.eternityPointsLog10,
        rm: state?.realityProgress?.realityMachinesLog10,
      },
      counts: state?.counts,
      progression: state?.realityProgress,
      autobuyersOn: state?.autobuyersOn,
      scheduler: { intervalSeconds: state?.executor?.intervalSec, attempts: state?.executor?.attemptSeq },
      heartbeatMs: state?.heartbeatGapMs,
      runtimeErrors: summary.runtimeErrors.length,
      milestones: current.events.map(({ key, wallSeconds: at }) => ({ key, wallSeconds: at })),
      pacing: summarizePacingProgress(sample.wallSeconds, current.events),
      earlyGamePacing: summary.earlyGamePacing,
      earlyProgress: EARLY_PACING ? state?.earlyProgress : undefined,
      remainingBudgetSeconds: Math.max(0, MAX_WALL_SEC - sample.wallSeconds),
    };
    const latest = path.join(OUT, "live-status.json");
    const publicDir = path.join(OUT, "public");
    fs.mkdirSync(publicDir, { recursive: true });
    fs.appendFileSync(path.join(publicDir, "samples.jsonl"), `${JSON.stringify(status)}\n`);
    fs.writeFileSync(`${latest}.tmp`, `${JSON.stringify(status)}\n`);
    fs.renameSync(`${latest}.tmp`, latest);
    console.log(`WEB_SAMPLE ${JSON.stringify(status)}`);
  }
  summary.samples += 1;
  summary.events = current.events;
  summary.freshness = {
    storageAtStart: current.storageAtStart,
    birth: current.birth,
  };

  const firstReality = current.events.find(event => event.key === "reality");
  if (firstReality) summary.timing.firstRealityWallSeconds = firstReality.wallSeconds;
  const gameEnd = current.events.find(event => event.key === "gameEnd");
  if (gameEnd && gameEndAt === null) {
    gameEndAt = performance.now();
    summary.timing.gameEndWallSeconds = gameEnd.wallSeconds;
    log("首次原版 gameEnd", JSON.stringify(gameEnd));
  }
  if (current.events.length > lastEventCount) {
    lastEventCount = current.events.length;
    const name = `事件-${lastEventCount}-${current.events.at(-1).key}`;
    if (await persistCheckpoint(name)) nextCheckpointAt = sample.wallSeconds + CHECKPOINT_SECONDS;
    await screenshot(name);
  } else if (sample.wallSeconds >= nextCheckpointAt) {
    nextCheckpointAt = sample.wallSeconds + CHECKPOINT_SECONDS;
    await persistCheckpoint(`进度-${Math.round(sample.wallSeconds)}秒`);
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
    checkpointSeconds: CHECKPOINT_SECONDS,
    confirmSeconds: CONFIRM_SEC,
  });
  log("启动 R124 Web 完整运行器", JSON.stringify({ REPO, OUT, MAX_MIN, SAMPLE_MS }));
  server = await startServer(REPO);
  const base = `http://127.0.0.1:${server.address().port}/index.html`;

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
  if (EARLY_PACING) {
    await context.exposeBinding("__orekiEarlyPacingEvent", ({ frame }, event) => {
      if (!observeEarlyEvents || frame !== page.mainFrame() || earlyEvents.has(event.key)) return;
      earlyEvents.set(event.key, event);
      const assessment = summarizeEarlyPacing(earlyEvents, event.wallMs).milestones.find(m => m.key === event.key);
      if (assessment?.status === "FAIL") earlyFailuresReported.add(event.key);
      emitEarlyEvent({ ...event, ...assessment, status: assessment?.status ?? "OBSERVED" });
    });
    await context.exposeBinding("__r135BreakEvent", ({ frame }, event) => {
      if (!observeEarlyEvents || frame !== page.mainFrame()) return;
      const eventDir = process.env.GITHUB_ACTIONS === "true" ? path.join(OUT, "public") : OUT;
      fs.mkdirSync(eventDir, { recursive: true });
      fs.appendFileSync(path.join(eventDir, "break-observation.jsonl"), `${JSON.stringify(event)}\n`);
    });
  }
  page = await context.newPage();
  page.on("pageerror", error => summary.runtimeErrors.push(`pageerror: ${error.message}`));
  page.on("console", message => {
    if (message.type() === "error") summary.consoleErrors.push(message.text());
  });

  await context.addInitScript(initPageProbe);
  const t0 = Date.now();
  gameStartMonotonic = performance.now();
  startedMonotonic = gameStartMonotonic;
  summary.timing.startIso = iso(t0);
  let continuityPrevious = {
    wallMs: t0,
    monotonicMs: gameStartMonotonic,
  };
  if (EARLY_PACING) {
    await context.addInitScript(initEarlyPacingProbe, t0);
    await context.addInitScript(initBreakObservation, t0);
    observeEarlyEvents = true;
  }
  await page.goto(base, { waitUntil: "domcontentloaded", timeout: 120_000 });
  await page.waitForFunction(
    () => window.player && window.OrekiSmartExecutor && window.__r124?.birth,
    null,
    { timeout: 120_000 },
  );
  const cdp = await context.newCDPSession(page);
  await cdp.send("Emulation.setFocusEmulationEnabled", { enabled: true });
  await cdp.send("Page.setWebLifecycleState", { state: "active" });
  await page.bringToFront();
  await screenshot("开局");

  let nextSampleAt = 0;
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
    if (EARLY_PACING) {
      for (const milestone of summarizeEarlyPacing(earlyEvents, elapsed * 1000).milestones) {
        if (milestone.status !== "FAIL" || earlyFailuresReported.has(milestone.key)) continue;
        earlyFailuresReported.add(milestone.key);
        emitEarlyEvent({ ...milestone, detectedAtIso: iso() });
      }
      const onlyIcPending = OBSERVE_IC_GRACE && earlyFailuresReported.size === 1 &&
        earlyFailuresReported.has("infinityChallenge") && !earlyEvents.has("infinityChallenge") && elapsed < 1380;
      if (STOP_ON_EARLY_FAIL && earlyFailuresReported.size > 0 && !onlyIcPending) {
        summary.resultReason = "首阶段强制里程碑超出时间窗";
        await persistCheckpoint("首阶段节奏失败");
        break;
      }
    }
    if (elapsed >= nextSampleAt) {
      const sample = await collect();
      nextSampleAt = elapsed + SAMPLE_MS / 1000;
      if (sample.events.some(event => event.key === "reality")
          && summary.timing.firstRealityWallSeconds < 70 * 60) {
        log("PACING FAIL", "首次 Reality 早于 70 分钟");
        await persistCheckpoint("首次现实过早");
        stopping = true;
        summary.resultReason = "首次 Reality 早于 70 分钟，停止无效长跑";
      }
      if (process.env.GITHUB_ACTIONS === "true" && summary.runtimeErrors.length > 0) {
        log("RUNTIME ERROR", `检测到 ${summary.runtimeErrors.length} 项错误，保存现场后停止`);
        stopping = true;
        summary.resultReason ||= "游戏运行异常或连续性失效";
      }
      if (process.env.GITHUB_ACTIONS !== "true") log("采样", JSON.stringify({
        wallSeconds: elapsed,
        events: sample.events.map(event => event.key),
        state: sample.last,
      }));
    }
    if (!stopping && gameEndAt !== null) {
      if (confirmStartedAt === null) confirmStartedAt = performance.now();
      summary.confirm.observedSeconds = Math.round((performance.now() - confirmStartedAt) / 1000);
      const stillEnded = await page.evaluate(() => window.player?.isGameEnd === true);
      if (!stillEnded) summary.confirm.regressions += 1;
      if (summary.confirm.observedSeconds >= CONFIRM_SEC) stopping = true;
    }
    if (!stopping && gameEndAt === null && wallSeconds() >= MAX_WALL_SEC) stopping = true;
    await new Promise(resolve => setTimeout(resolve, 200));
  }

  const final = await collect();
  observeEarlyEvents = false;
  await persistCheckpoint("运行结束");
  const gameEnd = final.events.some(event => event.key === "gameEnd");
  summary.timing.totalWallSeconds = wallSeconds();
  await screenshot("结束");
  if (gameEnd && summary.confirm.observedSeconds >= CONFIRM_SEC && summary.confirm.regressions === 0) {
    try {
      summary.confirm.reload = await verifyEndgameReload();
    } catch (error) {
      summary.confirm.reload = { status: "FAIL", reason: String(error?.message || error) };
    }
  }
  summary.timing.endIso = iso();
  summary.gates = buildGateSummary({
    gameEnd,
    gameEndWallSeconds: summary.timing.gameEndWallSeconds,
    totalWallSeconds: summary.timing.totalWallSeconds,
    maxWallSeconds: MAX_WALL_SEC,
    confirmSeconds: summary.confirm.observedSeconds,
    requiredConfirmSeconds: CONFIRM_SEC,
    confirmRegressions: summary.confirm.regressions,
    endgameReload: summary.confirm.reload?.status,
    firstRealityWallSeconds: summary.timing.firstRealityWallSeconds,
  });
  summary.gates = quarantineRuntimeGates(summary.gates, summary.runtimeErrors.length);
  if (EARLY_PACING) {
    summary.gates.earlyGamePacing = summary.runtimeErrors.length > 0 ? "NOT RUN" : summary.earlyGamePacing.status;
    if (summary.gates.earlyGamePacing === "FAIL") summary.gates.pacing = "FAIL";
  }
  summary.result = overallResult(summary.gates, {
    gameEnd,
    totalWallSeconds: summary.timing.totalWallSeconds,
    maxWallSeconds: MAX_WALL_SEC,
    errorCount: summary.runtimeErrors.length,
  });
  if (EARLY_ONLY && summary.gates.earlyGamePacing === "PASS") summary.result = "EARLY-PACING-PASS";
  summary.resultReason ||= summary.gates.firstReality.reason;
  writeSummary();
  process.exitCode = ["GAMEEND-PASS", "EARLY-PACING-PASS"].includes(summary.result) ? 0 : 2;
  log("运行结束", JSON.stringify({
    result: summary.result,
    gates: summary.gates,
    events: summary.events,
  }));
}

async function cleanup() {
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
