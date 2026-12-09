import "./core/speed-config.js";
import "../modules/drag-drop-touch.js";
import "./shims.js";
import "./merge-globals.js";
import "./core/oreki-tools.js";
import { browserCheck, init } from "./game.js";
import { DEFAULT_HOSTING_CLOCK } from "./oreki-build-profile.js";
import { installWasmOfflineSimulationPolicy } from "./core/storage/oreki-offline-simulation-policy.js";

if (browserCheck()) {
  // 迁移期保留显式对照入口。未指定有效值时，使用当前构建的默认时钟。
  const requestedClock = new URL(window.location.href).searchParams.get("oreki-hosting-clock");
  const hostingClock = requestedClock === "wasm" || requestedClock === "javascript"
    ? requestedClock : DEFAULT_HOSTING_CLOCK;
  if (hostingClock === "wasm") {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const { createWasmHostingClock } = await import("./core/oreki-hosting-clock-wasm.js");
      const url = new URL("./public/oreki-core.wasm", document.baseURI);
      const clock = await createWasmHostingClock(url, resource => fetch(resource, { signal: controller.signal }));
      try {
        OrekiSmartExecutor.installWasmHostingClock(clock);
      } catch (error) {
        clock.dispose();
        throw error;
      }
      installWasmOfflineSimulationPolicy(clock.offlineSimulationMode);
    } catch (error) {
      console.warn("WASM 托管时钟不可用，继续使用原有调度器", error);
    } finally {
      clearTimeout(timer);
    }
  }
  init();
}
