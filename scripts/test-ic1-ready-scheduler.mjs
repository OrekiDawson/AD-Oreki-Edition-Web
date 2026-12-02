#!/usr/bin/env node
// Scheduler state from run 46783184846; other actions and game reset are fixtures.
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { GameSaveSerializer } from "../src/core/storage/serializer.js";
import { deepmergeAll } from "../src/utility/deepmerge.js";
import Decimal from "../modules/break_infinity.js";
globalThis.Decimal = Decimal;
const root = new URL("../", import.meta.url);
const read = path => fs.readFileSync(new URL(path, root), "utf8");
const early = read("src/core/oreki-early-automation.js").replace(/^import\s.*?;\s*$/gm, "").replace(/^export\s+/gm, "");
const scheduler = read("src/core/oreki-smart-executor.js").replace(/^import\s.*?;\s*$/gm, "").replace("export const OrekiSmartExecutor =", "const OrekiSmartExecutor =").concat("\nglobalThis.__exec = OrekiSmartExecutor; globalThis.__state = STATE;\n");
const challengeFile = read("src/core/infinity-challenges.js");
const challengeSource = challengeFile.slice(0, challengeFile.indexOf("export const InfinityChallenge ="))
  .replace(/^import\s.*?;\s*$/gm, "").replace(/^export\s+/gm, "").concat("\nglobalThis.__Challenge = InfinityChallengeState;\n");
const seq = { breakUpgrades: 21181, breakGate: 21182, routine: 21183, early: 21184, eternity: 21175, eternityReset: 21176, reality: 21177, celestial: 21178, perk: 21179, endgame: 21180 };
const specs = [["routine",10],["early",20],["breakUpgrades",5],["breakGate",6],["eternity",30],["eternityReset",31],["reality",40],["celestial",50],["perk",60],["endgame",70]];
function fixture(fail = false, competitorsAct = true) {
  let now = 1332855, starts = 0, earlyCalls = 0;
  let unlocked = true;
  let challenge;
  const ic = () => challenge; Object.defineProperty(ic, "isRunning", { get: () => challenge.isRunning });
  const id1 = { baseAmount: 200, isUnlocked: true, canUnlock: true };
  const s = { console, Date, Math, Object, Array, Number, String, JSON, parseInt, parseFloat, isNaN,
    performance: { now: () => now }, localStorage: { getItem: () => null, setItem() {} },
    OrekiSmartStrategy: { drives: () => true, tick() {}, evaluate: () => null }, OrekiIu15Sprint: { tick() {} },
    PlayerProgress: { eternityUnlocked: () => false }, player: { break: true, auto: { autobuyersOn: true }, records: { thisEternity: { maxAM: { gte: () => unlocked } } }, challenge: { infinity: { current: 0, completedBits: 0 }, normal: { current: 0 } } },
    InfinityChallenge: ic, NormalChallenge: { isRunning: false }, EternityChallenge: { isRunning: false }, Pelle: { isDoomed: false },
    InfinityDimension: () => id1, InfinityDimensions: { canBuy: () => false, all: [] }, InfinityUpgrade: { all: [] }, Currency: {}, Replicanti: { areUnlocked: true },
    Achievement: () => ({ isUnlocked: false }), PelleUpgrade: { keepInfinityChallenges: { canBeApplied: false } },
    Enslaved: { isRunning: false }, Tab: { dimensions: { antimatter: { show() {} } } }, bigCrunchReset() {},
    GameMechanicState: class { constructor(config) { this.config = config; this.id = config.id; } static createAccessor() { return () => {}; } }, GameDatabase: { challenges: { infinity: [] } } };
  s.globalThis = s; vm.createContext(s); vm.runInContext(challengeSource,s);
  challenge = new s.__Challenge({ id: 1, unlockAM: "1e2000", reward: {} });
  const originalStart = challenge.start.bind(challenge);
  challenge.start = () => { starts++; if (!fail) originalStart(); };
  vm.runInContext(early,s); vm.runInContext(scheduler,s);
  const state = s.__state;
  Object.assign(state, { enabled: true, intervalSec: 10, strictGlobal: false, lastBeatAt: 1332822, lastBeatTask: "early", priorityHint: "early", attemptSeq: 21184, taskLastAttemptSeq: { ...seq }, taskLastAct: { early: 1332822, routine: 1322789.5, breakUpgrades: 1312759.8 }, execLog: [] });
  const tasks = specs.map(([id, priority]) => [id, priority, () => {
    if (id === "early") { earlyCalls++; return s.OrekiEarlyAutomation.tick(); }
    return competitorsAct && (id === "breakUpgrades" || id === "routine");
  }]);
  return { s, challenge, id1, state, lock: () => { unlocked = false; }, starts: () => starts, earlyCalls: () => earlyCalls, tick(at) { now = at; state.priorityHint = s.OrekiEarlyAutomation.shouldRequestBeat() ? "early" : ""; s.__exec.runCycle(tasks); } };
}
const f = fixture(); assert.equal(f.s.OrekiEarlyAutomation.shouldRequestBeat(), true);
f.tick(1342821.9); assert.equal(f.starts(), 0); f.tick(1342856.1); assert.equal(f.starts(), 1);
assert.equal(f.state.execLog.at(-1).task, "early"); assert(f.state.execLog.at(-1).gapMs >= 10000);
f.tick(1352885.7); assert.equal(f.starts(), 1); assert.equal(f.state.execLog.at(-1).task, "breakUpgrades");
// Actual serializer round trip and a replacement player object model save/reload after manual exit.
assert.equal(f.challenge.isRunning, true);
f.challenge.exit();
assert.equal(f.s.player.challenge.infinity.current, 0);
assert.equal(f.s.player.auto.orekiFirstIC1Attempted, true);
const savedAuto = GameSaveSerializer.deserialize(GameSaveSerializer.serialize(f.s.player.auto));
assert.equal(savedAuto.orekiFirstIC1Attempted, true);
assert.match(read("src/core/player.js"), /orekiFirstIC1Attempted:\s*false/);
const defaults = { auto: { autobuyersOn: true, orekiFirstIC1Attempted: false } };
assert.equal(deepmergeAll([defaults, { auto: { autobuyersOn: true } }]).auto.orekiFirstIC1Attempted, false);
const reloaded = fixture(false, false); reloaded.s.player.auto = deepmergeAll([defaults, { auto: savedAuto }]).auto;
assert.equal(reloaded.s.OrekiEarlyAutomation.shouldRequestBeat(), false);
reloaded.tick(1342856.1); assert.equal(reloaded.earlyCalls(), 1); assert.equal(reloaded.starts(), 0);
for (const mutate of [x => x.lock(), x => { x.s.player.break = false; }, x => { x.s.player.challenge.infinity.completedBits = 2; }, x => { x.id1.baseAmount = 0; }, x => { x.s.player.auto.autobuyersOn = false; }, x => { x.s.NormalChallenge.isRunning = true; }, x => { x.s.Pelle.isDoomed = true; }, x => { x.s.PlayerProgress.eternityUnlocked = () => true; }, x => { x.s.player.auto.orekiFirstIC1Attempted = true; }]) {
  const x = fixture(false, false); mutate(x); assert.equal(x.s.OrekiEarlyAutomation.shouldRequestBeat(), false); x.tick(1342856.1); assert.equal(x.earlyCalls(), 1); assert.equal(x.starts(), 0);
}
const disabled = fixture(); disabled.state.enabled = false; disabled.tick(1342856.1); assert.equal(disabled.starts(), 0);
const failed = fixture(true); failed.tick(1342856.1); assert.equal(failed.starts(), 1); assert.equal(failed.state.execLog.at(-1).task, "breakUpgrades");
assert.notEqual(failed.s.player.auto.orekiFirstIC1Attempted, true, "failed start must not persist an attempt");
failed.tick(1352885.7); assert.equal(failed.state.execLog.at(-1).task, "routine");
console.log("IC1 scheduler: production fixture, gate, priority, failed start and eligibility boundaries passed");
