// Deterministic scheduler-only counterfactual from run 46732573935, not a game-save replay.
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { execFileSync } from "node:child_process";

const file = new URL("../src/core/oreki-smart-executor.js", import.meta.url);
const candidate = fs.readFileSync(file, "utf8");
const baseline = execFileSync("git", ["show", "cbdee9b5df4ee97ed12d808f1c02c3331cd3835e:src/core/oreki-smart-executor.js"], { encoding: "utf8" });
const seq = { breakUpgrades: 20141, breakGate: 20142, routine: 20143, early: 20144,
  eternity: 20135, eternityReset: 20136, reality: 20137, celestial: 20138, perk: 20139, endgame: 20140 };
const specs = [["routine", 10], ["early", 20], ["breakUpgrades", 5], ["breakGate", 6],
  ["eternity", 30], ["eternityReset", 31], ["reality", 40], ["celestial", 50], ["perk", 60], ["endgame", 70]];
function replay({ source = candidate, suppressBreakUpgrade = false, routineCanAct = false, now = 1078923.8,
  ready = true, unlocked = false, broken = true, eternity = false, hint = "early", enabled = true,
  challenge = false, canBuy = true, throws = false, earlyCanAct = true, attempted = false } = {}) {
  const id1 = { isUnlocked: unlocked, get canUnlock() { if (throws) throw Error("getter"); return ready; } };
  const sandbox = { performance: { now: () => now }, localStorage: { getItem: () => null, setItem() {} },
    console, Date, Math, Object, Array, Number, String, JSON, parseInt, parseFloat, isNaN,
    OrekiSmartStrategy: { drives: () => true, tick() {}, evaluate: () => null },
    player: { break: broken }, PlayerProgress: { eternityUnlocked: () => eternity },
    InfinityDimension: () => id1, InfinityDimensions: { canBuy: () => canBuy },
    NormalChallenge: { isRunning: challenge }, InfinityChallenge: { isRunning: false },
    EternityChallenge: { isRunning: false }, Pelle: { isDoomed: false } };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(source.replace(/^import\s.*?;\s*$/gm, "")
    .replace("export const OrekiSmartExecutor =", "const OrekiSmartExecutor =")
    .concat("\nglobalThis.__exec = OrekiSmartExecutor; globalThis.__state = STATE;\n"), sandbox);
  const state = sandbox.__state;
  Object.assign(state, { enabled, intervalSec: 10, strictGlobal: false, lastBeatAt: 1068888.4,
    lastBeatTask: "early", priorityHint: hint, attemptSeq: 20144, id1PriorityAttempted: attempted,
    taskLastAttemptSeq: { ...seq }, taskLastAct: { early: 1068888.4, routine: 1058856.4,
      breakUpgrades: 1048827.9 }, execLog: [] });
  const attempts = [];
  const tasks = specs.map(([id, priority]) => [id, priority, () => {
    attempts.push(id);
    if (id === "early") return earlyCanAct ? { ids: 1 } : false;
    if (id === "breakUpgrades") return suppressBreakUpgrade ? 0 : 1;
    if (id === "routine") return routineCanAct;
    return false;
  }]);
  sandbox.__exec.runCycle(tasks);
  return { attempts, selected: state.execLog.at(-1)?.task || null,
    gapMs: state.execLog.at(-1)?.gapMs ?? null, priorityAttempted: !!state.id1PriorityAttempted };
}
const control = replay({ source: baseline });
const candidateRoutineNoop = replay();
const candidateRoutineActs = replay({ routineCanAct: true });
const beforeGate = replay({ now: 1078888.3 });
assert.equal(control.selected, "breakUpgrades");
assert.equal(beforeGate.selected, null);
assert(control.gapMs >= 10000);
for (const result of [candidateRoutineNoop, candidateRoutineActs]) {
  assert.equal(result.selected, "early"); assert(result.gapMs >= 10000); assert(result.priorityAttempted);
}
assert.equal(replay({ enabled: false }).selected, null);
for (const options of [{ ready: false }, { unlocked: true }, { broken: false }, { eternity: true },
  { hint: "routine" }, { challenge: true }, { canBuy: false }, { throws: true }, { attempted: true }]) {
  assert.equal(replay(options).selected, "breakUpgrades", JSON.stringify(options));
}
const earlyNoop = replay({ earlyCanAct: false });
assert.equal(earlyNoop.selected, "breakUpgrades");
assert(earlyNoop.priorityAttempted);
const output = { sourceRun: "46732573935", sourceCommit: "900046e866e259039060e608fa83a878c9abf280",
  inputEventSha256: "d63f659c09a2e2bba3123a90c540f202068c2c369aad58e40795c50e96134e17",
  kind: "scheduler-only replay with mocked task outcomes; not a browser or save replay",
  singleVariable: "one early priority attempt when ID1 is legally eligible",
  assumptions: ["ID1 early task can act", "priority hint is early", "routine outcome unknown: test both"],
  now: 1078923.8, control, candidateRoutineNoop, candidateRoutineActs, beforeGate, earlyNoop,
  checks: "disabled, ineligible, already unlocked, pre-break, eternity, other hint, challenge, canBuy false, getter error, already attempted" };
console.log(JSON.stringify(output, null, 2));
