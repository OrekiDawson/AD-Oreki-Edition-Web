export const EARLY_PACING_WINDOWS = {
  ad1Purchased: [0, 10],
  ad4Purchased: [15, 30],
  dimensionBoost: [30, 60],
  ad6Unlocked: [60, 90],
  ad8Unlocked: [90, 120],
  galaxy: [120, 180],
  infinity: [180, 300],
  infinityUpgrade: [300, 360],
  normalChallenge: [360, 480],
  break: [720, 900],
  infinityDimension: [900, 1080],
  infinityChallenge: [1080, 1320],
  replicanti: [1320, 1560],
  eternity: [1800, 2100],
};

function scoreMilestone(key, event, elapsedMs) {
  const windowSeconds = EARLY_PACING_WINDOWS[key];
  if (!windowSeconds) return event;
  const [min, max] = windowSeconds.map(seconds => seconds * 1000);
  const wallMs = event?.wallMs;
  const deviationMs = wallMs == null ? null : Math.min(0, wallMs - min) + Math.max(0, wallMs - max);
  const status = wallMs == null ? (elapsedMs > max ? "FAIL" : "NOT RUN") : deviationMs === 0 ? "PASS" : "FAIL";
  const reason = wallMs == null ? (status === "FAIL" ? "missing" : "pending") :
    deviationMs < 0 ? "early" : deviationMs > 0 ? "late" : null;
  return { key, windowSeconds, status, reason, deviationMs, wallMs: wallMs ?? null, iso: event?.iso ?? null };
}

export function summarizeEarlyPacing(events, elapsedMs) {
  const milestones = Object.keys(EARLY_PACING_WINDOWS).map(key => scoreMilestone(key, events.get(key), elapsedMs));
  const status = milestones.some(event => event.status === "FAIL") ? "FAIL" :
    milestones.every(event => event.status === "PASS") ? "PASS" : "NOT RUN";
  return { status, milestones };
}

export function earlyPacingStartChecks(storageAtStart, birth) {
  return {
    emptyStorage: Array.isArray(storageAtStart) && storageAtStart.length === 0,
    zeroPrestiges: birth?.counts?.infinities === "0" && birth.counts.eternities === "0" &&
      birth.counts.realities === "0" && birth.break === false,
    stageSpeed: birth?.stageSpeed === true,
    defaultScheduler: birth?.autobuyersOn === true && birth.executor?.enabled === true &&
      birth.executor.intervalSec === 10,
  };
}

export function initEarlyPacingProbe(startedAt) {
  const seen = new Set();
  const buyerIntervals = new Map();
  const report = (key, value) => {
    if (!value || seen.has(key)) return;
    seen.add(key);
    const now = Date.now();
    window.__orekiEarlyPacingEvent({ key, value, wallMs: now - startedAt, iso: new Date(now).toISOString() })
      .catch(error => { window.__r124.probeError = String(error); });
  };
  const firstCompletion = (challenge, firstId, lastId) => {
    for (let id = firstId; id <= lastId; id++) {
      if ((challenge.completedBits & (1 << id)) && challenge.bestTimes[id - firstId] < Number.MAX_VALUE) return id;
    }
    return 0;
  };
  const observe = () => {
    try {
      const p = window.player;
      if (!p) return;
      if (Date.now() - startedAt > 2_106_000) {
        window.EventHub.logic.offAll(seen);
        return;
      }
      for (let tier = 1; tier <= 8; tier++) {
        const am = window.AntimatterDimension?.(tier);
        const inf = window.InfinityDimension?.(tier);
        if (!seen.has(`ad${tier}Unlocked`)) report(`ad${tier}Unlocked`, am?.isAvailableForPurchase);
        report(`ad${tier}Purchased`, am?.bought > 0);
        report(`id${tier}Unlocked`, inf?.isUnlocked);
        if (inf?.baseAmount > 0) {
          report(`id${tier}Purchased`, true);
          report("infinityDimension", tier);
        }
      }
      report("dimensionBoost", p.dimensionBoosts > 0);
      report("galaxy", p.galaxies > 0);
      report("infinity", (p.challenge.normal.completedBits & 2) !== 0);
      report("infinityUpgrade", p.infinityUpgrades.values().next().value);
      report("normalChallenge", firstCompletion(p.challenge.normal, 2, 12));
      report("break", p.break);
      report("infinityChallenge", firstCompletion(p.challenge.infinity, 1, 8));
      report("replicanti", p.replicanti.unl);
      report("eternity", p.eternities.gt(0));
      window.Autobuyers?.upgradeable?.forEach((buyer, index) => {
        const interval = buyer.data?.interval;
        const previous = buyerIntervals.get(index);
        if (Number.isFinite(previous) && interval < previous) {
          report(`autobuyer${index + 1}Upgraded`, { previous, interval });
        }
        buyerIntervals.set(index, interval);
        const event = `autobuyer${index + 1}Unlocked`;
        if (seen.has(event)) return;
        // 大坍缩购买器的 isUnlocked getter 会迁移配置，探针只读其解锁条件。
        const unlocked = buyer === window.Autobuyer?.bigCrunch
          ? buyer.canBeUpgraded || window.PlayerProgress?.infinityUnlocked()
          : buyer.isUnlocked;
        report(event, unlocked);
      });
    } catch (error) {
      window.__r124.probeError = String(error);
    }
  };
  const attach = setInterval(() => {
    if (!window.EventHub || !window.GAME_EVENT || !window.player || !window.__r124) return;
    clearInterval(attach);
    for (const event of ["GAME_TICK_AFTER", "BIG_CRUNCH_BEFORE", "BIG_CRUNCH_AFTER", "ETERNITY_RESET_AFTER",
      "DIMBOOST_AFTER", "GALAXY_RESET_AFTER", "INFINITY_UPGRADE_BOUGHT", "INFINITY_DIMENSION_UNLOCKED",
      "BREAK_INFINITY"]) {
      window.EventHub.logic.on(window.GAME_EVENT[event], observe, seen);
    }
    observe();
  }, 10);
}
