#!/usr/bin/env node
/**
 * R78 Web 调度器行为自测（Node 直跑，无需浏览器）。
 *
 * 目的：证明 R78 改动后「全局节拍 / 同帧唯一 / no-op 不占拍 / 关闭即停」
 * 这四条行为在真实代码里成立 —— 不是靠读代码下结论。
 *
 * 用法：
 *   node scripts/test-scheduler-beat.mjs
 * 退出码 0 = 全部通过。
 *
 * 为什么能在 Node 里跑：
 *   oreki-smart-executor.js 只依赖 `localStorage` / `performance` / `globalThis`，
 *   这三者都能用 20 行垫片模拟。不需要 jsdom、不需要浏览器。
 */

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import vm from "node:vm";
import { aggregateAutomation } from "./gen_tutorial_module.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const SRC = join(__dirname, "..", "src", "core", "oreki-smart-executor.js");
const code = readFileSync(SRC, "utf-8");

// ------------------------------------------------------------------ 极简宿主垫片

/** 可控的单调时钟：测试里手动推进。 */
let monoNow = 1000;
const perfShim = { now: () => monoNow };

/** localStorage 垫片：只存字符串。 */
const store = new Map();
const localStorageShim = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
};

const sandbox = {
  performance: perfShim,
  localStorage: localStorageShim,
  console,
  Date,
  Math,
  Object,
  Array,
  Number,
  String,
  JSON,
  parseInt,
  parseFloat,
  isNaN,
  setTimeout,
  clearTimeout,
  globalThis: null,
};
sandbox.globalThis = sandbox;

vm.createContext(sandbox);

// 把 ESM 改造成 vm 可执行脚本：
//   1) 去掉 import 语句（策略模块在测试里不需要真实语义，用空壳替身）
//   2) export const → const，末尾挂到 globalThis
const cjs = code
  .replace(/^import\s.*?;\s*$/gm, "")
  .replace(/export const OrekiSmartExecutor =/, "const OrekiSmartExecutor =")
  .concat("\nglobalThis.__EXEC__ = OrekiSmartExecutor; globalThis.__STATE__ = STATE;\n");

// 给被去掉的 import 提供替身：只要存在、方法可调用即可。
// OrekiSmartStrategy 在 runCycle 路径上不被调用（它只在 tick/observe 里用），
// 所以空壳足够，且不会掩盖被测逻辑。
sandbox.OrekiSmartStrategy = {
  drives: () => true,
  tick: () => {},
  evaluate: () => null,
};

vm.runInContext(cjs, sandbox, { filename: "oreki-smart-executor.js" });
const EXEC = sandbox.__EXEC__;

// ------------------------------------------------------------------ 断言工具

let checks = 0;
const fails = [];

function check(name, ok, detail = "") {
  checks++;
  if (!ok) fails.push(detail ? `${name}  ← ${detail}` : name);
}

/** 造一个「能记时间戳」的任务。acted=true 表示真动作，false 表示 no-op。 */
function makeTask(log, id, acted = true) {
  return () => {
    log.push({ id, at: monoNow });
    return { acted, changed: acted ? 1 : 0, verb: id, label: id };
  };
}

/** 重置调度器到已知状态。 */
function reset(intervalSec = 10, strictGlobal = false) {
  EXEC.setEnabled(true);
  EXEC.setIntervalSec(intervalSec);
  EXEC.setStrictGlobal(strictGlobal);
  // 清全部时间戳：通过 debugState 拿不到内部 STATE，改用「关闭再打开」+ 足够长时间
  monoNow += 10 * 60 * 1000;
}

// ------------------------------------------------------------------ R85：新存档默认值与用户可调边界

check("R85 新存档默认间隔为 10 秒（10000ms）", EXEC.intervalSec === 10,
      `实际为 ${EXEC.intervalSec} 秒`);
check("R85 1 秒边界有效", EXEC.setIntervalSec(0).intervalSec === 1,
      `实际为 ${EXEC.intervalSec} 秒`);
check("R85 60 秒边界有效", EXEC.setIntervalSec(61).intervalSec === 60,
      `实际为 ${EXEC.intervalSec} 秒`);
EXEC.setIntervalSec(37);
check("R85 合法用户设置写入后保持", localStorageShim.getItem("oreki.automation.intervalSec") === "37",
      `存储值为 ${localStorageShim.getItem("oreki.automation.intervalSec")}`);
EXEC.setIntervalSec(10);

// ------------------------------------------------------------------ 场景 1：首帧不得连买

{
  reset(1);
  monoNow += 1000; // 确保过了任何残留节拍
  const log = [];
  const tasks = [
    ["a", 1, makeTask(log, "a")],
    ["b", 1, makeTask(log, "b")],
    ["c", 1, makeTask(log, "c")],
    ["d", 1, makeTask(log, "d")],
    ["e", 1, makeTask(log, "e")],
  ];
  EXEC.runCycle(tasks);
  check("R78-1 首帧只允许 1 个真动作（同帧唯一）",
        log.length === 1, `实际执行了 ${log.length} 个: ${log.map(x => x.id).join(",")}`);
}

// ------------------------------------------------------------------ 场景 2：1 秒间隔

{
  reset(1);
  monoNow += 1000;
  const log = [];
  const tasks = [["a", 1, makeTask(log, "a")], ["b", 2, makeTask(log, "b")]];

  EXEC.runCycle(tasks);
  const first = log.length;

  // 推进 500ms（不足 1 秒）→ 不应放行
  monoNow += 500;
  EXEC.runCycle(tasks);
  check("R78-2a 距上次真动作 500ms 时拒绝（1 秒档）",
        log.length === first, `又执行了 ${log.length - first} 个`);

  // 再推进 600ms（累计 1100ms）→ 应放行 1 个
  monoNow += 600;
  EXEC.runCycle(tasks);
  check("R78-2b 累计 1100ms 后放行恰好 1 个",
        log.length === first + 1, `增量为 ${log.length - first}`);
}

// ------------------------------------------------------------------ 场景 3：60 秒档

{
  reset(60);
  monoNow += 60 * 1000;
  const log = [];
  const tasks = [["a", 1, makeTask(log, "a")]];

  EXEC.runCycle(tasks);
  const base = log.length;

  monoNow += 59 * 1000; // 59 秒，不足
  EXEC.runCycle(tasks);
  check("R78-3a 59 秒时拒绝（60 秒档）", log.length === base,
        `又执行了 ${log.length - base} 个`);

  monoNow += 2000; // 累计 61 秒
  EXEC.runCycle(tasks);
  check("R78-3b 61 秒时放行 1 个", log.length === base + 1,
        `增量为 ${log.length - base}`);
}

// ------------------------------------------------------------------ 场景 4：no-op 不占节拍

{
  reset(1);
  monoNow += 1000;
  const log = [];
  // 第一个任务是 no-op，第二个是真动作；同一帧里第二个应该能上
  const tasks = [
    ["noop", 1, makeTask(log, "noop", false)],
    ["real", 2, makeTask(log, "real", true)],
  ];
  EXEC.runCycle(tasks);
  const realRan = log.some((x) => x.id === "real");
  check("R78-4a no-op 之后同帧仍放行真动作", realRan,
        `本帧执行: ${log.map(x => x.id).join(",") || "(无)"}`);

  // 真动作占拍后，立刻再来一次不应放行
  const before = log.length;
  EXEC.runCycle(tasks);
  check("R78-4b 真动作已占拍，紧接着的帧被拒",
        log.length === before, `又执行了 ${log.length - before} 个`);
}

{
  const celestialSource = readFileSync(join(__dirname, "..", "src", "core", "oreki-celestial-automation.js"), "utf8")
    .replace(/^import .*;$/gm, "")
    .replace("export const OrekiCelestialAutomation =", "const OrekiCelestialAutomation =")
    .concat("\nglobalThis.celestial = OrekiCelestialAutomation;");
  let deepResult = null;
  let upgrades = 0;
  Object.assign(sandbox, {
    player: { auto: { autobuyersOn: true } },
    Pelle: { isDoomed: false },
    Effarig: { currentStage: 1 },
    Teresa: { isUnlocked: false },
    V: { canUnlockCelestial: false },
    OrekiRealityAutomation: {
      buyRebuyableUpgrades: () => upgrades,
      buyRealityUpgrades: () => 0,
    },
    OrekiDilationAutomation: { tick: () => deepResult },
    isInCelestialReality: () => true,
  });
  vm.runInContext(celestialSource, sandbox);
  sandbox.celestial.buyEffarigUnlocks = () => 0;
  sandbox.celestial.tickDilation = () => false;

  function runCelestialBeat() {
    reset(1);
    let nextRan = false;
    EXEC.runCycle([
      ["celestial", 1, () => sandbox.celestial.tick()],
      ["eternity", 2, () => { nextRan = true; return true; }],
    ]);
    return nextRan;
  }

  check("鹿颈长阶段编号不占调度拍", runCelestialBeat());
  deepResult = { start: 9 };
  check("深层挑战实际启动占用调度拍", !runCelestialBeat());
  deepResult = null;
  upgrades = 1;
  check("实际购买现实升级占用调度拍", !runCelestialBeat());

  // 统一调度器默认每 10 秒才调用一次天神模块。特蕾莎浇注必须累计这 10 秒
  // 真实按住时间，而不是沿用逐帧时代的 100ms 上限，否则实际速度会慢 100 倍。
  let wallNow = 1_000_000;
  const pourDiffs = [];
  sandbox.Date = { now: () => wallNow };
  sandbox.OrekiSmartExecutor = { intervalSec: 10 };
  sandbox.RealityUpgrades = { all: [] };
  sandbox.Teresa = {
    isUnlocked: true,
    pouredAmount: 0,
    timePoured: 0,
    pourRM(diff) {
      pourDiffs.push(diff);
      this.timePoured += diff;
    },
  };
  sandbox.celestial._lastRealMs = 0;
  const buyable = sandbox.celestial._hasBuyableRU();
  const firstPourTick = sandbox.celestial.tick();
  wallNow += 10_000;
  const secondPourTick = sandbox.celestial.tick();
  check("特蕾莎浇注按 10 秒调度间隔累计，而非旧的 100ms 逐帧上限",
    pourDiffs.length === 2 && pourDiffs[1] === 100,
    `buyable=${buyable} unlocked=${sandbox.Teresa.isUnlocked}；` +
      `实际浇注增量: ${pourDiffs.join(",")}；tick=${JSON.stringify([firstPourTick, secondPourTick])}`);
}

// ------------------------------------------------------------------ 场景 5：关闭即停

{
  reset(1);
  monoNow += 1000;
  const log = [];
  const tasks = [["a", 1, makeTask(log, "a")]];

  EXEC.setEnabled(false);
  EXEC.runCycle(tasks);
  check("R78-5 关闭后 runCycle 一个都不执行", log.length === 0,
        `执行了 ${log.length} 个`);
  EXEC.setEnabled(true);
}

// ------------------------------------------------------------------ 场景 6：间隔改动立即生效

{
  reset(60);
  monoNow += 60 * 1000;
  const log = [];
  const tasks = [["a", 1, makeTask(log, "a")]];

  EXEC.runCycle(tasks);
  const base = log.length;

  // 改成 1 秒，推进 1.1 秒 → 应该放行（如果还用旧值 60 秒就会被拒）
  EXEC.setIntervalSec(1);
  monoNow += 1100;
  EXEC.runCycle(tasks);
  check("R78-6 改成 1 秒后立即按新值调度",
        log.length === base + 1, `增量为 ${log.length - base}`);
}

// ------------------------------------------------------------------ 场景 7：连续型不再豁免

{
  reset(1);
  monoNow += 1000;
  const log = [];
  // 即使传了 cls="cont"，也必须受全局节拍约束
  const tasks = [
    ["routine", 1, makeTask(log, "routine"), "cont"],
    ["early", 2, makeTask(log, "early"), "cont"],
    ["eternity", 3, makeTask(log, "eternity"), "cont"],
  ];
  EXEC.runCycle(tasks);
  check("R78-7 连续型（cont）不再豁免：同帧仍只 1 个",
        log.length === 1, `实际 ${log.length} 个: ${log.map(x => x.id).join(",")}`);
}

// ------------------------------------------------------------------ 场景 8：交替 hint 不得饿死其它任务
{
  reset(1);
  const log = [];
  const tasks = [
    ["a", 1, makeTask(log, "a")],
    ["b", 2, makeTask(log, "b")],
    ["celestial", 50, makeTask(log, "celestial")],
  ];
  for (let i = 0; i < 6; i++) {
    monoNow += 1100;
    EXEC.setPriorityHint(i % 2 === 0 ? "a" : "b");
    EXEC.runCycle(tasks);
  }
  EXEC.setPriorityHint("");
  check("R134 交替 priorityHint 不再永久饿死 celestial",
    log.some(entry => entry.id === "celestial"),
    `实际服务顺序: ${log.map(x => x.id).join(",")}`);
}

// ------------------------------------------------------------------ 场景 9：界面提示的默认间隔必须等于代码默认值
//
// R94 实测缺陷：设置页说明文字长期写着「默认 3 秒」，而 R85 起
// `oreki-smart-executor.js` 的 `INTERVAL_DEFAULT_SEC` 已经是 10 秒。
// 玩家会照提示以为「恢复默认」是 3 秒。这里让两个来源互相对齐，防止再次漂移：
// 代码常量是唯一事实，界面文案必须写出同一个数字。
{
  const UI_SRC = join(__dirname, "..", "src", "components", "tabs", "options-gameplay", "OptionsGameplayTab.js");
  const ui = readFileSync(UI_SRC, "utf-8");
  const m = code.match(/const INTERVAL_DEFAULT_SEC = (\d+);/);
  check("R94-1 执行层存在 INTERVAL_DEFAULT_SEC 常量", Boolean(m), "没匹配到常量");
  const def = m ? Number(m[1]) : NaN;
  check(`R94-2 设置页提示写的默认值等于代码默认值（${def} 秒）`,
        Number.isFinite(def) && ui.includes(`默认 ${def} 秒`),
        `界面文案里找不到「默认 ${def} 秒」`);
  check("R94-3 设置页不再残留旧的「默认 3 秒」", !ui.includes("默认 3 秒"),
        "界面文案仍在写默认 3 秒");
}

// ------------------------------------------------------------------ 场景 9：教程附录 F 必须与真实节拍/真实顺序一致
//
// R94 缺陷（本轮发现并修）：第 1、2 章的 `automation` 字段已按统一自动节拍
// （默认 10 秒一次）与 R90/R92/R93 的真实出手顺序改写，但附录 F
// （`apx_automation.body`）里仍写着「每帧固定顺序为：买计数频率 → 维度提升 → 星系 → 维度」，
// 与同一份教程的第 1 章正文自相矛盾，也与 `src/game.js` 的真实顺序相反。
// 附录正文是玩家会单独翻阅的速查表，所以这里让「附录 ≠ 章节 ≠ 代码」任意一方漂移都失败。
{
  const TUTORIAL_JSON = join(__dirname, "..", "src", "core", "oreki-tutorial-data.json");
  const GAME_SRC = join(__dirname, "..", "src", "game.js");
  const data = JSON.parse(readFileSync(TUTORIAL_JSON, "utf-8"));
  const gameJs = readFileSync(GAME_SRC, "utf-8");
  const appendix = (data.appendices ?? []).find(a => a.id === "apx_automation");
  check("R94-4 教程存在附录 F（apx_automation）", Boolean(appendix), "找不到 apx_automation");
  check("R94-4a 附录 F 正文由构建期聚合，不在源 JSON 重复维护",
        appendix?.auto === "automation" && !Object.hasOwn(appendix, "body"),
        "apx_automation 必须声明 auto=automation 且不得缓存 body");
  const body = aggregateAutomation(data.chapters);
  const ch1 = body.slice(body.indexOf("### 第 1 章"), body.indexOf("### 第 2 章"));
  const ch2 = body.slice(body.indexOf("### 第 2 章"), body.indexOf("### 第 3 章"));
  check("R94-5 附录 F 第 1 章按统一自动节拍描述",
        ch1.length > 0 && !ch1.includes("每帧") && ch1.includes("默认 10 秒"),
        "附录 F 第 1 章未体现 10 秒调度节拍");
  check("R94-6 附录 F 区分智能动作与原版自动购买器节拍",
        ch1.includes("原版自动购买器使用自身节拍"),
        "附录 F 第 1 章未区分两套节拍");
  check("R94-7 附录 F 第 2 章不再写「每帧处理」",
        ch2.length > 0 && !ch2.includes("每帧处理"),
        "附录 F 第 2 章仍写「每帧处理」");
  // 代码侧顺序证据（文档断言的来源）：提升 → 星系 → 计数频率 → 献祭 → 维度升序
  const order = ["buyAffordableDimensionBoosts();", "buyAffordableGalaxies();",
    "buyMaxTickSpeed();", "sacrificeReset();", "for (let tier = 1; tier <= 8; tier++)"]
    .map(snippet => gameJs.indexOf(snippet));
  check("R94-8 game.js 的真实出手顺序与附录 F 文案同源",
        order.every(index => index > 0) && order.every((v, i) => i === 0 || order[i - 1] < v),
        `实际位置：${order.join(",")}`);
}

// ID1 合格后：上一拍也是 early 时，只提前一次尝试，原有间隔与 no-op 规则不变。
{
  const state = sandbox.__STATE__;
  const id1 = { isUnlocked: false, canUnlock: true };
  sandbox.player = { break: true };
  sandbox.PlayerProgress = { eternityUnlocked: () => false };
  sandbox.InfinityDimension = () => id1;
  sandbox.InfinityDimensions = { canBuy: () => true };
  sandbox.NormalChallenge = { isRunning: false };
  sandbox.InfinityChallenge = { isRunning: false };
  sandbox.EternityChallenge = { isRunning: false };
  sandbox.Pelle = { isDoomed: false };
  const prepare = () => {
    monoNow += 100000;
    Object.assign(state, { enabled: true, intervalSec: 10, strictGlobal: false,
      lastBeatAt: monoNow - 10001, lastBeatTask: "early", priorityHint: "early",
      id1PriorityAttempted: false, attemptSeq: 12,
      taskLastAttemptSeq: { breakUpgrades: 9, routine: 10, early: 12 },
      taskLastAct: { early: monoNow - 10001 }, execLog: [] });
  };
  const run = (earlyAct = true) => {
    const log = [];
    EXEC.runCycle([["routine", 10, makeTask(log, "routine")],
      ["early", 20, makeTask(log, "early", earlyAct)],
      ["breakUpgrades", 5, makeTask(log, "breakUpgrades")]]);
    return log.map(entry => entry.id);
  };
  prepare();
  state.lastBeatAt = monoNow - 9999;
  check("ID1 未到节拍不执行", run().length === 0 && !state.id1PriorityAttempted);
  monoNow += 2;
  check("ID1 合格且上一拍 early 时优先尝试", run().join() === "early" && state.id1PriorityAttempted);
  monoNow += 10001;
  check("ID1 资格持续时不重复抢占", run()[0] !== "early");
  prepare(); state.lastBeatTask = "routine";
  check("普通 early 优先不消耗 ID1 例外", run().join() === "early" && !state.id1PriorityAttempted);
  monoNow += 10001;
  check("下一拍 R91 让位时仍可使用 ID1 例外", run().join() === "early" && state.id1PriorityAttempted);
  prepare();
  check("ID1 优先 no-op 时同拍让位", run(false).join() === "early,breakUpgrades" && state.id1PriorityAttempted);
  prepare();
  state.enabled = false;
  check("ID1 关闭调度器不执行", run().length === 0 && !state.id1PriorityAttempted);
  for (const [name, change, restore] of [
    ["资格不足", () => { id1.canUnlock = false; }, () => { id1.canUnlock = true; }],
    ["已解锁", () => { id1.isUnlocked = true; }, () => { id1.isUnlocked = false; }],
    ["未 Break", () => { sandbox.player.break = false; }, () => { sandbox.player.break = true; }],
    ["挑战中", () => { sandbox.InfinityChallenge.isRunning = true; }, () => { sandbox.InfinityChallenge.isRunning = false; }],
    ["原版不可购买", () => { sandbox.InfinityDimensions.canBuy = () => false; }, () => { sandbox.InfinityDimensions.canBuy = () => true; }],
    ["状态读取异常", () => { sandbox.InfinityDimension = () => { throw Error("unavailable"); }; }, () => { sandbox.InfinityDimension = () => id1; }],
  ]) {
    prepare(); change();
    check(`ID1 ${name}时保留原顺序`, run()[0] === "breakUpgrades" && !state.id1PriorityAttempted);
    restore();
  }
  prepare(); state.priorityHint = "routine";
  check("其他阶段提示不被 ID1 覆盖", run()[0] === "routine");
  prepare(); sandbox.PlayerProgress.eternityUnlocked = () => true;
  check("已永恒时不启用 ID1 优先", run()[0] === "breakUpgrades");
  sandbox.PlayerProgress.eternityUnlocked = () => false;
}

// ------------------------------------------------------------------ 汇总

console.log(`\nR78 Web 调度器行为自测：${checks} 项检查，失败 ${fails.length} 项`);
if (fails.length) {
  for (const f of fails) console.log("  FAIL", f);
  process.exit(1);
}
console.log("  全部通过");
process.exit(0);
