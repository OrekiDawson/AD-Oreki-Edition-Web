import assert from "node:assert/strict";
import { initBreakObservation } from "./r135-break-observation.mjs";

const handlers = new Map();
const events = [];
const id = { isUnlocked: false, canUnlock: false, antimatterRequirementReached: false,
  ipRequirementReached: false, amRequirement: "1e1100", ipRequirement: "4e8",
  baseAmount: 0, amount: 0, cost: "4e8", purchases: 0 };
const challenge = { isUnlocked: false, isRunning: false, isCompleted: false, unlockAM: "1e2000" };
const p = { break: true, eternities: { gt: () => false }, antimatter: "1e500", infinityPoints: "1e10",
  infinityPower: "1", records: { thisEternity: { maxAM: "1e500" } },
  auto: { autobuyersOn: true }, challenge: { infinity: { current: 0, completedBits: 0 } } };
const names = ["GAME_TICK_BEFORE", "GAME_TICK_AFTER", "BIG_CRUNCH_BEFORE", "BIG_CRUNCH_AFTER", "INFINITY_DIMENSION_UNLOCKED",
  "INFINITY_CHALLENGE_COMPLETED", "BREAK_INFINITY"];
globalThis.window = {
  player: p, __r124: {}, __r135BreakEvent: event => { events.push(event); return Promise.resolve(); },
  EventHub: { logic: { on: (name, handler) => handlers.set(name, handler) } },
  GAME_EVENT: Object.fromEntries(names.map(name => [name, name])),
  InfinityDimension: () => id, InfinityChallenge: () => challenge,
  InfinityDimensions: { powerConversionRate: 7 }, PlayerProgress: { eternityUnlocked: () => false },
  Player: { isInAnyChallenge: false }, Replicanti: { areUnlocked: false }, GameSpeed: { factor: 40, isStageManaged: true },
  OrekiEarlyAutomation: { active: true },
  OrekiSmartExecutor: { debugState: () => ({ beat: { log: [] }, taskLastAttemptSeq: {}, intervalSec: 10 }) },
};
const interval = globalThis.setInterval;
const clear = globalThis.clearInterval;
let attach;
globalThis.setInterval = fn => { attach = fn; return 1; };
globalThis.clearInterval = () => {};
try {
  initBreakObservation(Date.now());
  attach();
  assert.equal(handlers.size, names.length);
  const before = JSON.stringify(p);
  handlers.get("GAME_TICK_AFTER")();
  assert.equal(JSON.stringify(p), before);
  assert.equal(events[0].state.conversion.effective, 7);
  id.antimatterRequirementReached = id.ipRequirementReached = id.canUnlock = id.isUnlocked = true;
  id.baseAmount = 10;
  handlers.get("INFINITY_DIMENSION_UNLOCKED")();
  assert(events.some(event => event.kind === "id1Eligible"));
  assert(events.some(event => event.kind === "id1Purchased" && Math.abs(event.state.conversion.effective - 4.9) < 1e-12));
  challenge.isUnlocked = challenge.isRunning = true;
  p.challenge.infinity.current = 1;
  handlers.get("GAME_TICK_AFTER")();
  assert(events.some(event => event.kind === "ic1Eligible"));
  assert(events.some(event => event.kind === "ic1EntryReady"));
  assert(events.some(event => event.kind === "ic1Started"));
  challenge.isCompleted = true;
  handlers.get("INFINITY_CHALLENGE_COMPLETED")();
  assert(events.some(event => event.kind === "ic1Completed"));
  assert(events.some(event => event.kind === "INFINITY_CHALLENGE_COMPLETED" && event.resolution === "game-event-callback"));
  assert.equal(window.__r124.probeError, undefined);
  console.log("break observer transition, conversion, event and read-only checks passed");
} finally {
  globalThis.setInterval = interval;
  globalThis.clearInterval = clear;
}
