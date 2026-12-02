import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

// Run the production multiplier through its Infinity Power calculation.
const source = readFileSync(new URL("../src/core/dimensions/antimatter-dimension.js", import.meta.url), "utf8");
const start = source.indexOf("export function antimatterDimensionCommonMultiplier() {");
const end = source.indexOf("  multiplier = multiplier.timesEffectsOf(", start);
assert.ok(start >= 0 && end > start, "production multiplier anchors missing");
const prefix = source.slice(start, end).replace("export function", "function") + "  return multiplier;\n}\n";
const infinitySource = readFileSync(new URL("../src/core/dimensions/infinity-dimension.js", import.meta.url), "utf8");
const getterStart = infinitySource.indexOf("  get powerConversionRate() {");
const getterEnd = infinitySource.indexOf("\n  }", getterStart);
assert.ok(getterStart >= 0 && getterEnd > getterStart, "production conversion getter missing");
const getter = infinitySource.slice(getterStart, getterEnd + 4);
const state = {};
let exponent;
function number(value) {
  return { value, times: factor => number(value * (typeof factor === "number" ? factor : factor.value)),
    max: floor => number(Math.max(value, floor)) };
}
const sandbox = {
  DC: { D1: number(1) }, Achievements: { power: 2 },
  ShopPurchase: { dimPurchases: { currentMult: 1 }, allDimPurchases: { currentMult: 1 } },
  EternityChallenge: id => ({ isRunning: id === 9 && state.ec9 }),
  InfinityDimensions: {},
  PelleRifts: { paradox: { milestones: [null, null, { effectOrDefault: x => x }] } },
  PelleUpgrade: { infConversion: { effectOrDefault: x => x } },
  getAdjustedGlyphEffect: () => 0,
  GameSpeed: { get isStageManaged() { return state.managed; } },
  player: { get break() { return state.broken; } },
  PlayerProgress: { eternityUnlocked: () => state.eternity },
  Player: { get isInAnyChallenge() { return state.challenge; } },
  InfinityDimension: () => ({ baseAmount: state.id1 }),
  InfinityChallenge: () => ({ isCompleted: state.completed, isUnlocked: state.unlocked }),
  Replicanti: { get areUnlocked() { return state.replicanti; } },
  Currency: { infinityPower: { value: { pow: value => { exponent = value; return number(state.power ** value); } } } },
};
vm.createContext(sandbox);
vm.runInContext(`globalThis.productionRate = { ${getter} };\n${prefix}\nglobalThis.run = antimatterDimensionCommonMultiplier;`, sandbox);
Object.defineProperty(sandbox.InfinityDimensions, "powerConversionRate", {
  get: () => state.rate ?? sandbox.productionRate.powerConversionRate,
});
function check(label, overrides, expected) {
  Object.assign(state, { managed: true, broken: true, eternity: false, challenge: false, id1: 10,
    completed: false, unlocked: false, replicanti: false, ec9: false, rate: undefined, power: 3 }, overrides);
  exponent = undefined;
  const multiplier = sandbox.run();
  assert.equal(exponent, expected, label);
  assert.equal(multiplier.value, expected === undefined ? 2 : 2 * Math.max(1, state.power ** expected),
    `${label}: conversion multiplier`);
  console.log(`PASS ${label}`);
}
check("ID1 purchased before IC1 unlock", {}, 7);
check("IC1 unlocked", { unlocked: true }, 7);
check("IC1 complete before Replicanti", { completed: true, unlocked: true }, 7);
check("IC1 complete after Replicanti", { completed: true, unlocked: true, replicanti: true }, 7);
check("non-default conversion rate", { completed: true, replicanti: true, rate: 9 }, 9);
check("zero Infinity Power keeps the multiplier floor", { power: 0 }, 7);
check("manual speed", { managed: false, completed: true }, 7);
check("EC9 suppresses normal conversion", { ec9: true }, undefined);
