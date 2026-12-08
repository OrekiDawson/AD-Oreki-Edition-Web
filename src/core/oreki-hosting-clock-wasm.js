/**
 * 加载隔离的 WASM 托管时钟。调用方拥有实例，并在不再使用时释放。
 * 目前这是迁移验证接口，未接入生产调度器。
 */
export async function createWasmHostingClock(url, fetchResource = globalThis.fetch) {
  if (typeof fetchResource !== "function") throw new TypeError("缺少 WASM 资源加载器");
  const response = await fetchResource(url);
  if (!response.ok) throw new Error(`无法加载托管时钟 WASM：HTTP ${response.status}`);
  const { instance } = await WebAssembly.instantiate(await response.arrayBuffer());
  const exports = instance.exports;
  for (const name of [
    "oreki_hosting_clock_new", "oreki_hosting_clock_free", "oreki_hosting_clock_advance",
    "oreki_hosting_clock_advanced", "oreki_hosting_clock_anchor",
  ]) {
    if (typeof exports[name] !== "function") throw new Error(`托管时钟 WASM 缺少接口：${name}`);
  }
  let handle = exports.oreki_hosting_clock_new();
  if (!handle) throw new Error("无法创建托管时钟实例");

  return {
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
