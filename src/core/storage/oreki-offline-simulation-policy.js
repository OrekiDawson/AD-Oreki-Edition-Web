export const OFFLINE_SIMULATION_MODE = Object.freeze({
  NEXT_TICK: 0,
  FAST: 1,
  FULL: 2,
});

let wasmPolicy = null;

export function installWasmOfflineSimulationPolicy(policy) {
  wasmPolicy = policy;
}

export function offlineSimulationMode(remainingMs) {
  const { NEXT_TICK, FAST, FULL } = OFFLINE_SIMULATION_MODE;
  if (!Number.isFinite(remainingMs)) return NEXT_TICK;
  if (wasmPolicy) {
    try {
      const mode = wasmPolicy(remainingMs);
      if (mode === NEXT_TICK || mode === FAST || mode === FULL) return mode;
      throw new RangeError("共享离线策略返回未知模式");
    } catch (error) {
      wasmPolicy = null;
      console.warn("共享离线策略不可用，继续使用原有离线流程", error);
    }
  }
  // 普通浏览器与 WASM 不可用时的迁移期对照。
  if (remainingMs <= 10000) return NEXT_TICK;
  return remainingMs < 50000 ? FAST : FULL;
}
