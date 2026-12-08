import { test, expect } from "@playwright/test";

test("浏览器通过 HTTP 加载共享 WASM 并隔离时钟实例", async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const response = await page.goto("/", { waitUntil: "domcontentloaded" });
  expect(response.status()).toBe(200);

  // 使用真实同源 HTTP 请求和编译产物；不改玩家资源、存档或游戏时钟。
  const result = await page.evaluate(async () => {
    const { createWasmHostingClock } = await import("/src/core/oreki-hosting-clock-wasm.js");
    const url = "/crates/oreki-core/target/wasm32-unknown-unknown/release/oreki_core.wasm";
    const first = await createWasmHostingClock(url);
    const second = await createWasmHostingClock(url);
    try {
      const steps = [
        first.advance(true, 0, 10),
        first.advance(true, 9_999, 10),
        first.advance(true, 10_000, 10),
        first.advance(false, 20_000, 10),
        first.advance(true, 20_000, 10),
        second.advance(true, 42, 1),
      ];
      first.dispose();
      let disposedError = false;
      try { first.advance(true, 30_000, 10); } catch { disposedError = true; }
      let missingError = false;
      try { await createWasmHostingClock("/missing-oreki-clock.wasm"); } catch { missingError = true; }
      return { steps, disposedError, missingError };
    } finally {
      first.dispose();
      second.dispose();
    }
  });
  expect(result.steps.map(step => step.sequence)).toEqual([1, 1, 2, 2, 3, 1]);
  expect(result.steps.map(step => step.advanced)).toEqual([true, false, true, false, true, true]);
  expect(result.steps.map(step => step.anchorMs)).toEqual([0, 0, 10_000, 10_000, 20_000, 42]);
  expect(result.disposedError).toBe(true);
  expect(result.missingError).toBe(true);
  expect(errors).toEqual([]);
});
