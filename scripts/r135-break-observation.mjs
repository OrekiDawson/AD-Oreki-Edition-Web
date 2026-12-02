// Installed only by the isolated Playwright runner. Reads game state; never writes player or invokes game actions.
export function initBreakObservation(startedAt) {
  const seen = new Set();
  let lastSample = 0;
  let lastActionAt = 0;
  let failed = false;
  const str = value => value == null ? null : String(value);
  function snapshot() {
    const p = window.player;
    const id1 = window.InfinityDimension(1);
    const ic = window.InfinityChallenge(1);
    const ids = [1, 2].map(tier => {
      const id = window.InfinityDimension(tier);
      return { tier, unlocked: id.isUnlocked, canUnlock: id.canUnlock, amReady: id.antimatterRequirementReached,
        ipReady: id.ipRequirementReached, amRequirement: str(id.amRequirement), ipRequirement: str(id.ipRequirement),
        baseAmount: id.baseAmount, amount: str(id.amount), cost: str(id.cost), purchases: id.purchases };
    });
    const executor = window.OrekiSmartExecutor.debugState();
    const factor = window.GameSpeed.isStageManaged && p.break && !window.PlayerProgress.eternityUnlocked() && !window.Player.isInAnyChallenge &&
      id1.baseAmount > 0 ? (ic.isCompleted ? (window.Replicanti.areUnlocked ? 0.49 : 0.46) :
        (!ic.isUnlocked ? 0.7 : 1)) : 1;
    return {
      break: p.break, speed: window.GameSpeed.factor, stageManaged: window.GameSpeed.isStageManaged,
      am: str(p.antimatter), maxAM: str(p.records.thisEternity.maxAM),
      ip: str(p.infinityPoints), infinityPower: str(p.infinityPower), ids,
      ic1: { unlocked: ic.isUnlocked, running: ic.isRunning, completed: ic.isCompleted,
        earlyActive: window.OrekiEarlyAutomation.active,
        alreadyAttempted: window.OrekiEarlyAutomation._infinityChallengeAttempt === p,
        autobuyersOn: p.auto.autobuyersOn,
        current: p.challenge.infinity.current, completedBits: p.challenge.infinity.completedBits,
        unlockAM: str(ic.unlockAM) },
      conversion: { base: window.InfinityDimensions.powerConversionRate, factor,
        effective: window.InfinityDimensions.powerConversionRate * factor },
      scheduler: { enabled: executor.enabled, intervalSec: executor.intervalSec, strictGlobal: executor.strictGlobal,
        attemptSeq: executor.attemptSeq, taskLastAttemptSeq: executor.taskLastAttemptSeq,
        noopSkips: executor.noopSkips, lastBeatAt: executor.lastBeatAt, beat: executor.beat,
        actionCount: executor.actionCount, action: executor.action, error: executor.error }
    };
  }
  function emit(kind, resolution, state) {
    const now = Date.now();
    window.__r135BreakEvent({ kind, resolution, wallMs: now - startedAt, pageMonotonicMs: performance.now(), state })
      .catch(error => { window.__r124.probeError = `break observer binding: ${String(error)}`; });
  }
  function observe(origin) {
    if (failed) return;
    try {
      const p = window.player;
      if (!p || !p.break || p.eternities.gt(0)) return;
      const id = window.InfinityDimension(1);
      const ic = window.InfinityChallenge(1);
      const flags = {
        id1AmReady: id.antimatterRequirementReached, id1IpReady: id.ipRequirementReached,
        id1Eligible: id.canUnlock, id1Unlocked: id.isUnlocked, id1Purchased: id.baseAmount > 0,
        ic1Eligible: ic.isUnlocked,
        ic1EntryReady: ic.isUnlocked && id.baseAmount > 0 && p.challenge.infinity.completedBits === 0 &&
          window.OrekiEarlyAutomation.active && window.OrekiEarlyAutomation._infinityChallengeAttempt !== p,
        ic1Started: ic.isRunning, ic1Completed: ic.isCompleted,
      };
      const transitions = Object.entries(flags).filter(([key, value]) => value && !seen.has(key));
      const now = Date.now();
      const scheduled = now - lastSample >= 1000;
      const tickEvent = origin === "GAME_TICK_BEFORE" || origin === "GAME_TICK_AFTER";
      if (transitions.length === 0 && !scheduled && tickEvent) return;
      const state = snapshot();
      for (const [key] of transitions) {
        seen.add(key);
        emit(key, origin, state);
      }
      const log = state.scheduler.beat?.log || [];
      const latest = log.at(-1)?.at || 0;
      if (latest > lastActionAt) {
        lastActionAt = latest;
        emit("schedulerActionObserved", origin, state);
      }
      if (scheduled) {
        lastSample = now;
        emit("sample", origin, state);
      }
      if (!tickEvent) emit(origin, "game-event-callback", state);
    } catch (error) {
      failed = true;
      window.__r124.probeError = `break observer: ${String(error?.stack || error)}`;
      emit("observerError", "observer", { error: window.__r124.probeError });
    }
  }
  const attach = setInterval(() => {
    if (!window.EventHub || !window.GAME_EVENT || !window.player || !window.__r124 ||
      !window.OrekiSmartExecutor || !window.InfinityDimension || !window.InfinityChallenge) return;
    clearInterval(attach);
    for (const name of ["GAME_TICK_BEFORE", "GAME_TICK_AFTER", "BIG_CRUNCH_BEFORE", "BIG_CRUNCH_AFTER",
      "INFINITY_DIMENSION_UNLOCKED", "INFINITY_CHALLENGE_COMPLETED", "BREAK_INFINITY"]) {
      window.EventHub.logic.on(window.GAME_EVENT[name], () => observe(name), seen);
    }
  }, 10);
}
