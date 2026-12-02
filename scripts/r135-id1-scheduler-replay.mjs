// Deterministic scheduler-only counterfactual from run 46732573935, not a game-save replay.
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const file = new URL("../src/core/oreki-smart-executor.js", import.meta.url);
const source = fs.readFileSync(file, "utf8").replace(/^import\s.*?;\s*$/gm, "")
  .replace("export const OrekiSmartExecutor =", "const OrekiSmartExecutor =")
  .concat("\nglobalThis.__exec = OrekiSmartExecutor; globalThis.__state = STATE;\n");
const seq = { breakUpgrades: 20141, breakGate: 20142, routine: 20143, early: 20144,
  eternity: 20135, eternityReset: 20136, reality: 20137, celestial: 20138, perk: 20139, endgame: 20140 };
const specs = [["routine", 10], ["early", 20], ["breakUpgrades", 5], ["breakGate", 6],
  ["eternity", 30], ["eternityReset", 31], ["reality", 40], ["celestial", 50], ["perk", 60], ["endgame", 70]];
function replay({ suppressBreakUpgrade, routineCanAct, now }) {
  const sandbox = { performance: { now: () => now }, localStorage: { getItem: () => null, setItem() {} },
    console, Date, Math, Object, Array, Number, String, JSON, parseInt, parseFloat, isNaN,
    OrekiSmartStrategy: { drives: () => true, tick() {}, evaluate: () => null } };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(source, sandbox, { filename: "oreki-smart-executor.js" });
  const state = sandbox.__state;
  Object.assign(state, { enabled: true, intervalSec: 10, strictGlobal: false, lastBeatAt: 1068888.4,
    lastBeatTask: "early", priorityHint: "early", attemptSeq: 20144,
    taskLastAttemptSeq: { ...seq }, taskLastAct: { early: 1068888.4, routine: 1058856.4,
      breakUpgrades: 1048827.9 }, execLog: [] });
  const attempts = [];
  const tasks = specs.map(([id, priority]) => [id, priority, () => {
    attempts.push(id);
    if (id === "early") return { ids: 1 };
    if (id === "breakUpgrades") return suppressBreakUpgrade ? 0 : 1;
    if (id === "routine") return routineCanAct;
    return false;
  }]);
  sandbox.__exec.runCycle(tasks);
  return { attempts, selected: state.execLog.at(-1)?.task || null,
    gapMs: state.execLog.at(-1)?.gapMs ?? null };
}
const control = replay({ suppressBreakUpgrade: false, routineCanAct: false, now: 1078923.8 });
const skipRoutineNoop = replay({ suppressBreakUpgrade: true, routineCanAct: false, now: 1078923.8 });
const skipRoutineActs = replay({ suppressBreakUpgrade: true, routineCanAct: true, now: 1078923.8 });
const beforeGate = replay({ suppressBreakUpgrade: true, routineCanAct: false, now: 1078888.3 });
assert.equal(control.selected, "breakUpgrades");
assert.equal(beforeGate.selected, null);
assert(control.gapMs >= 10000);
for (const result of [skipRoutineNoop, skipRoutineActs]) assert(result.gapMs >= 10000);
const output = { sourceRun: "46732573935", sourceCommit: "900046e866e259039060e608fa83a878c9abf280",
  inputEventSha256: "d63f659c09a2e2bba3123a90c540f202068c2c369aad58e40795c50e96134e17",
  kind: "scheduler-only replay with mocked task outcomes; not a browser or save replay",
  singleVariable: "breakUpgrades reports no-op when ID1 is already eligible",
  assumptions: ["ID1 early task can act", "priority hint is early", "routine outcome unknown: test both"],
  now: 1078923.8, control, skipRoutineNoop, skipRoutineActs, beforeGate };
console.log(JSON.stringify(output, null, 2));
