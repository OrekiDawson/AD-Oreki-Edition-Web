import "./core/speed-config.js";
import "../modules/drag-drop-touch.js";
import "./shims.js";
import "./merge-globals.js";
import "./core/oreki-tools.js";
import { browserCheck, init } from "./game.js";
import { DEV } from "./env.js";

if (browserCheck()) {
  // 迁移期的显式实验入口；普通浏览器和未提供产物的站点继续使用现有实现。
  if (new URL(window.location.href).searchParams.get("oreki-hosting-clock") === "wasm") {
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
    } catch (error) {
      console.warn("WASM 托管时钟不可用，继续使用原有调度器", error);
    } finally {
      clearTimeout(timer);
    }
  }
  init();
}
