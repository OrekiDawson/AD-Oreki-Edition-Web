/**
 * 加载共享核心中的托管时钟和无状态离线策略。调用方负责释放时钟实例。
 */
export async function createWasmHostingClock(url, fetchResource = globalThis.fetch) {
  if (typeof fetchResource !== "function") throw new TypeError("缺少 WASM 资源加载器");
  const response = await fetchResource(url);
  if (!response.ok) throw new Error(`无法加载托管时钟 WASM：HTTP ${response.status}`);
  const { instance } = await WebAssembly.instantiate(await response.arrayBuffer());
  const exports = instance.exports;
  for (const name of [
    "oreki_hosting_clock_new", "oreki_hosting_clock_free", "oreki_hosting_clock_advance",
    "oreki_hosting_clock_advanced", "oreki_hosting_clock_anchor", "oreki_offline_simulation_mode",
  ]) {
    if (typeof exports[name] !== "function") throw new Error(`托管时钟 WASM 缺少接口：${name}`);
  }
  let handle = exports.oreki_hosting_clock_new();
  if (!handle) throw new Error("无法创建托管时钟实例");

  return {
    offlineSimulationMode(remainingMs) {
      return exports.oreki_offline_simulation_mode(remainingMs);
    },
    advance(enabled, nowMs, intervalSeconds) {
      if (!handle) throw new Error("托管时钟已释放");
      if (typeof enabled !== "boolean" || !Number.isFinite(nowMs) ||
          !Number.isInteger(intervalSeconds) || intervalSeconds < 1 || intervalSeconds > 60) {
        throw new TypeError("托管时钟输入无效");
      }
      const sequence = exports.oreki_hosting_clock_advance(handle, Number(enabled), nowMs, intervalSeconds);
      return {
        sequence,
        advanced: exports.oreki_hosting_clock_advanced(handle) === 1,
        anchorMs: exports.oreki_hosting_clock_anchor(handle),
      };
    },
    dispose() {
      if (handle) {
        exports.oreki_hosting_clock_free(handle);
        handle = 0;
      }
    },
  };
}
