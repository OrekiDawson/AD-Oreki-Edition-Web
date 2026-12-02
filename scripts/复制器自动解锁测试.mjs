import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import Decimal from "../modules/break_infinity.js";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const early = read("src/core/oreki-early-automation.js")
  .replace(/^import\s.*?;\s*$/gm, "").replace(/^export\s+/gm, "");
const replicanti = read("src/core/replicanti.js");
const replicantiObject = replicanti.indexOf("export const Replicanti = {");
const costStart = replicanti.indexOf("  get unlockCost() {", replicantiObject);
const costEnd = replicanti.indexOf("  reset(force = false) {", costStart);
const start = replicanti.indexOf("  unlock(freeUnlock = false) {", replicantiObject);
const end = replicanti.indexOf("  get amount() {", start);
assert.ok(replicantiObject >= 0 && costStart > replicantiObject && costEnd > costStart && start > costEnd && end > start);
const costGetter = replicanti.slice(costStart, costEnd);
const unlock = replicanti.slice(start, end);
const s = {
  Decimal, console, PlayerProgress: { eternityUnlocked: () => s.eternity },
  player: { break: true, auto: { autobuyersOn: true, orekiFirstIC1Attempted: true },
    challenge: { infinity: { completedBits: 2 } }, replicanti: { unl: false, timer: 7, amount: new Decimal(0) } },
  NormalChallenge: { isRunning: false }, InfinityChallenge: { isRunning: false },
  EternityChallenge: { isRunning: false }, Pelle: { isDoomed: false },
  InfinityDimension: () => s.id1,
  InfinityDimensions: { canBuy: () => false, all: [] }, InfinityUpgrade: { all: [] },
  OrekiIu15Sprint: { tick() {} }, OrekiSmartExecutor: { enabled: true },
  DC: { D1: new Decimal(1), E140: { dividedByEffectOf: () => new Decimal(s.unlockCost) } },
  PelleRifts: { vacuum: { milestones: [null, {}] } },
};
s.unlockCost = "1e140";
s.id1 = { isUnlocked: true, ipRequirement: new Decimal(100) };
s.globalThis = s;
s.Currency = { infinityPoints: { value: new Decimal("1e140"),
  gte(cost) { return this.value.gte(cost); }, subtract(cost) { this.value = this.value.minus(cost); } } };
s.Replicanti = { get areUnlocked() { return s.player.replicanti.unl; },
  set amount(value) { s.player.replicanti.amount = value; } };
vm.createContext(s);
vm.runInContext(`Object.defineProperties(Replicanti, Object.getOwnPropertyDescriptors({ ${costGetter} ${unlock} }));\n${early}\nglobalThis.early = OrekiEarlyAutomation;`, s);

assert.equal(s.early.shouldRequestBeat(), true, "affordable unlock requests existing scheduler beat");
assert.equal(s.early.tick().replicanti, true, "original unlock is a real action");
assert.equal(s.player.replicanti.unl, true);
assert.ok(s.Currency.infinityPoints.value.eq(0), "original unlock subtracts the cost");
assert.ok(s.player.replicanti.amount.eq(1));
assert.equal(s.player.replicanti.timer, 0);
assert.equal(s.early.shouldRequestBeat(), false, "already unlocked does not request an empty beat");

s.player.replicanti.unl = false;
assert.equal(s.early.canUnlockReplicanti(), false, "insufficient IP");
s.Currency.infinityPoints.value = new Decimal("1e140");
s.player.break = false;
assert.equal(s.early.canUnlockReplicanti(), false, "before Break");
s.player.break = true;
s.eternity = true;
assert.equal(s.early.canUnlockReplicanti(), false, "after first eternity");
s.eternity = false;
s.player.auto.autobuyersOn = false;
assert.equal(s.early.tick().replicanti, undefined, "global autobuyer switch off");
s.player.auto.autobuyersOn = true;
s.OrekiSmartExecutor.enabled = false;
assert.equal(s.early.tick().replicanti, undefined, "smart executor switch off");
s.OrekiSmartExecutor.enabled = true;
s.InfinityChallenge.isRunning = true;
assert.equal(s.early.tick().replicanti, undefined, "challenge in progress");
assert.equal(s.player.replicanti.unl, false);
assert.ok(s.Currency.infinityPoints.value.eq("1e140"));
s.InfinityChallenge.isRunning = false;
s.unlockCost = "1e139";
s.Currency.infinityPoints.value = new Decimal("2e139");
assert.equal(s.early.canUnlockReplicanti(), true, "uses the current discounted cost");
assert.equal(s.early.tick().replicanti, true);
assert.ok(s.Currency.infinityPoints.value.eq("1e139"), "original unlock deducts the same discounted cost");
s.player.replicanti.unl = false;
s.id1.isUnlocked = false;
s.unlockCost = "1000";
s.Currency.infinityPoints.value = new Decimal(1000);
assert.equal(s.early.canUnlockReplicanti(), false, "unlock cannot spend the reserved ID1 funds");
assert.equal(s.early.shouldRequestBeat(), false, "reserved funds do not request an empty beat");
assert.equal(s.early.tick().replicanti, undefined);
assert.ok(s.Currency.infinityPoints.value.eq(1000));
s.Currency.infinityPoints.value = new Decimal(1100);
assert.equal(s.early.canUnlockReplicanti(), true, "unlock is allowed when ID1 reserve remains");
assert.equal(s.early.tick().replicanti, true);
assert.ok(s.Currency.infinityPoints.value.eq(100));
console.log("Replicanti auto-unlock: original cost, scheduler and boundaries passed");
