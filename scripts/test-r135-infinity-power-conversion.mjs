import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

// Execute the actual production multiplier prefix, with the remaining unrelated
// multiplier effects excluded. Capture the exponent passed to infinity power.
const source = readFileSync(new URL("../src/core/dimensions/antimatter-dimension.js", import.meta.url), "utf8");
const start = source.indexOf("export function antimatterDimensionCommonMultiplier() {");
const end = source.indexOf("  multiplier = multiplier.timesEffectsOf(", start);
assert.ok(start >= 0 && end > start, "production multiplier anchors missing");
const fn = source.slice(start, end).replace("export function", "function") + "  return multiplier;\n}\n";
let exponent;
const one = { times: () => one, max: () => one };
const state = { managed: true, broken: true, eternity: false, challenge: false, id1: 10,
  completed: false, unlocked: false, replicanti: false, ec9: false, rate: 7 };
const sandbox = {
  DC: { D1: one }, Achievements: { power: 1 },
  ShopPurchase: { dimPurchases: { currentMult: 1 }, allDimPurchases: { currentMult: 1 } },
  EternityChallenge: () => ({ isRunning: state.ec9 }),
  InfinityDimensions: { get powerConversionRate() { return state.rate; } },
  GameSpeed: { get isStageManaged() { return state.managed; } },
  player: { get break() { return state.broken; } },
  PlayerProgress: { eternityUnlocked: () => state.eternity },
  Player: { get isInAnyChallenge() { return state.challenge; } },
  InfinityDimension: () => ({ baseAmount: state.id1 }),
  InfinityChallenge: () => ({ isCompleted: state.completed, isUnlocked: state.unlocked }),
  Replicanti: { get areUnlocked() { return state.replicanti; } },
  Currency: { infinityPower: { value: { pow: x => { exponent = x; return one; } } } },
};
vm.createContext(sandbox);
vm.runInContext(fn + "globalThis.run = antimatterDimensionCommonMultiplier;", sandbox);
function check(label, overrides, expected) {
  Object.assign(state, { managed: true, broken: true, eternity: false, challenge: false, id1: 10,
    completed: false, unlocked: false, replicanti: false, ec9: false, rate: 7 }, overrides);
  exponent = undefined;
  sandbox.run();
  assert.equal(exponent, expected, label);
  console.log(`PASS ${label}: ${exponent}`);
}
check("IC1 locked after ID1", {}, 7);
check("IC1 unlocked", { unlocked: true }, 7);
check("other conversion effects retained", { rate: 9 }, 9);
check("IC1 completed before Replicanti", { completed: true, unlocked: true }, 7 * 0.46);
check("IC1 completed after Replicanti", { completed: true, unlocked: true, replicanti: true }, 7 * 0.49);
check("unmanaged", { managed: false, completed: true }, 7);
check("before Break", { broken: false, completed: true }, 7);
check("eternity unlocked", { eternity: true, completed: true }, 7);
check("in challenge", { challenge: true, completed: true }, 7);
check("before ID1", { id1: 0, completed: true }, 7);
check("EC9 suppresses conversion", { ec9: true }, undefined);
