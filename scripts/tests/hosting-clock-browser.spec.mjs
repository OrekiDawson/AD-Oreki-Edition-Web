import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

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

test("Tauri 暂存入口默认启动 WASM 节拍", async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const wasmResponse = page.waitForResponse(response => response.url().endsWith("/.tauri-assets/public/oreki-core.wasm"));
  const response = await page.goto("/.tauri-assets/", { waitUntil: "domcontentloaded" });
  expect(response.status()).toBe(200);
  expect((await wasmResponse).ok()).toBe(true);
  await expect(page.locator("#ui button").first()).toBeVisible({ timeout: 30_000 });
  await expect.poll(() => page.evaluate(() => OrekiSmartExecutor.debugState().hosting.backend)).toBe("wasm");
  await expect.poll(() => page.evaluate(() => OrekiSmartExecutor.debugState().hosting.tick)).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test("普通 Web 默认及暂存入口显式对照均不请求 WASM", async ({ page }) => {
  const wasmRequests = [];
  page.on("request", request => { if (request.url().endsWith("/public/oreki-core.wasm")) wasmRequests.push(request.url()); });
  for (const url of ["/", "/.tauri-assets/?oreki-hosting-clock=javascript"]) {
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await expect(page.locator("#ui button").first()).toBeVisible({ timeout: 30_000 });
    expect(await page.evaluate(() => OrekiSmartExecutor.debugState().hosting.backend)).toBe("javascript");
  }
  expect(wasmRequests).toEqual([]);
});

test("实验模式实际使用 WASM 托管时钟并恢复原版总开关", async ({ page }) => {
  test.setTimeout(180_000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/.tauri-assets/?oreki-hosting-clock=wasm", { waitUntil: "domcontentloaded" });
  await expect(page.locator("#ui button").first()).toBeVisible({ timeout: 30_000 });
  await expect.poll(() => page.evaluate(() => OrekiSmartExecutor.debugState().hosting.backend)).toBe("wasm");
  await page.waitForFunction(() => typeof Tab !== "undefined" && Tab.automation.isAvailable,
    null, { timeout: 140_000 });
  const toggle = page.locator("button.c-oreki-nav__toggle");
  if (await toggle.isVisible() && await toggle.getAttribute("aria-expanded") !== "true") await toggle.click();
  await page.locator(".o-tab-btn--modern-tabs").filter({ hasText: "自动化" }).click();
  const pause = page.getByRole("button", { name: "暂停自动购买器", exact: true });
  await expect(pause).toBeVisible();
  const before = await page.evaluate(() => OrekiSmartExecutor.debugState().hosting.tick);
  await page.waitForFunction(tick => OrekiSmartExecutor.debugState().hosting.tick > tick, before,
    { timeout: 12_000 });
  await pause.click({ timeout: 8_000 });
  await expect.poll(() => page.evaluate(() => player.auto.autobuyersOn), { timeout: 2_000 }).toBe(false);
  await expect.poll(() => page.evaluate(() => player.auto.autobuyersOn), { timeout: 12_000 }).toBe(true);
  await expect(pause).toBeVisible();
  expect(await page.evaluate(() => OrekiSmartExecutor.debugState().hosting.backend)).toBe("wasm");
  expect(errors).toEqual([]);
});

test("Tauri 暂存入口默认加载失败时安全回退并启动游戏", async ({ page }) => {
  const errors = [];
  const warnings = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "warning") warnings.push(message.text()); });
  await page.route("**/.tauri-assets/public/oreki-core.wasm", route => route.abort("failed"));
  await page.goto("/.tauri-assets/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("#ui button").first()).toBeVisible({ timeout: 30_000 });
  expect(await page.evaluate(() => OrekiSmartExecutor.debugState().hosting.backend)).toBe("javascript");
  expect(warnings.some(message => message.includes("继续使用原有调度器"))).toBe(true);
  expect(errors).toEqual([]);
});

test("实验模式运行中出错后保留节拍并恢复 JavaScript 调度", async ({ page }) => {
  test.setTimeout(45_000);
  const errors = [];
  const warnings = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "warning") warnings.push(message.text()); });
  // 只注入一次 WASM 执行错误，实际游戏时间、资源和存档保持真实。
  await page.addInitScript(() => {
    const instantiate = WebAssembly.instantiate;
    globalThis.__orekiClockFault = { calls: 0, before: null };
    WebAssembly.instantiate = async function (...args) {
      const result = await Reflect.apply(instantiate, this, args);
      const original = result.instance?.exports;
      if (!original || typeof original.oreki_hosting_clock_advance !== "function") return result;
      const exports = { ...original,
        oreki_hosting_clock_advance(...advanceArgs) {
          globalThis.__orekiClockFault.calls += 1;
          if (globalThis.__orekiClockFault.calls === 2) {
            globalThis.__orekiClockFault.before = globalThis.OrekiSmartExecutor.debugState().hosting;
            throw new Error("injected WASM execution failure");
          }
          return original.oreki_hosting_clock_advance(...advanceArgs);
        },
      };
      return { module: result.module, instance: { exports } };
    };
  });
  await page.goto("/.tauri-assets/?oreki-hosting-clock=wasm", { waitUntil: "domcontentloaded" });
  await expect(page.locator("#ui button").first()).toBeVisible({ timeout: 30_000 });
  await page.waitForFunction(() => globalThis.__orekiClockFault?.calls >= 2 &&
    OrekiSmartExecutor.debugState().hosting.backend === "javascript", null, { timeout: 10_000 });
  const transition = await page.evaluate(() => ({
    before: globalThis.__orekiClockFault.before,
    after: OrekiSmartExecutor.debugState().hosting,
  }));
  expect(transition.before.backend).toBe("wasm");
  expect(transition.after.tick).toBe(transition.before.tick);
  expect(transition.after.anchorAt).toBe(transition.before.anchorAt);
  await page.waitForFunction(tick => OrekiSmartExecutor.debugState().hosting.tick > tick,
    transition.after.tick, { timeout: 12_000 });
  expect(warnings.some(message => message.includes("已恢复原有调度器"))).toBe(true);
  expect(errors).toEqual([]);
});

test("实验模式遵守玩家的 1 秒周期和托管总开关", async ({ page }) => {
  test.setTimeout(60_000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/.tauri-assets/?oreki-hosting-clock=wasm", { waitUntil: "domcontentloaded" });
  await expect(page.locator("#ui button").first()).toBeVisible({ timeout: 30_000 });
  await expect.poll(() => page.evaluate(() => OrekiSmartExecutor.debugState().hosting.backend)).toBe("wasm");
  const navigation = page.locator("button.c-oreki-nav__toggle");
  async function openNavigation() {
    if (await navigation.isVisible() && await navigation.getAttribute("aria-expanded") !== "true") {
      await navigation.click();
    }
  }
  await openNavigation();
  await page.locator(".o-tab-btn--modern-tabs").filter({ hasText: "选项" }).click();
  await openNavigation();
  await page.locator(".o-tab-btn--subtab").filter({ hasText: "游戏玩法" }).click();
  await page.getByLabel("智能自动操作间隔（秒）").fill("1");
  await page.getByRole("button", { name: "应用间隔", exact: true }).click();
  await expect.poll(() => page.evaluate(() => OrekiSmartExecutor.intervalSec)).toBe(1);
  const toggle = page.locator("button.c-oreki-sched__toggle");
  await expect(toggle).toContainText("启用");
  await toggle.click();
  await expect.poll(() => page.evaluate(() => OrekiSmartExecutor.enabled)).toBe(false);
  const stopped = await page.evaluate(() => OrekiSmartExecutor.debugState().hosting.tick);
  await page.waitForTimeout(1_500);
  expect(await page.evaluate(() => OrekiSmartExecutor.debugState().hosting.tick)).toBe(stopped);
  await toggle.click();
  await expect.poll(() => page.evaluate(() => OrekiSmartExecutor.enabled)).toBe(true);
  await page.waitForFunction(tick => OrekiSmartExecutor.debugState().hosting.tick > tick, stopped,
    { timeout: 5_000 });
  expect(await page.evaluate(() => OrekiSmartExecutor.debugState().hosting.backend)).toBe("wasm");
  expect(errors).toEqual([]);
});

test("实验模式遵守玩家的 60 秒真实周期", async ({ page }) => {
  test.setTimeout(100_000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/.tauri-assets/?oreki-hosting-clock=wasm", { waitUntil: "domcontentloaded" });
  await expect(page.locator("#ui button").first()).toBeVisible({ timeout: 30_000 });
  await expect.poll(() => page.evaluate(() => OrekiSmartExecutor.debugState().hosting.backend)).toBe("wasm");
  const navigation = page.locator("button.c-oreki-nav__toggle");
  async function openNavigation() {
    if (await navigation.isVisible() && await navigation.getAttribute("aria-expanded") !== "true") {
      await navigation.click();
    }
  }
  await openNavigation();
  await page.locator(".o-tab-btn--modern-tabs").filter({ hasText: "选项" }).click();
  await openNavigation();
  await page.locator(".o-tab-btn--subtab").filter({ hasText: "游戏玩法" }).click();
  await page.getByLabel("智能自动操作间隔（秒）").fill("60");
  await page.getByRole("button", { name: "应用间隔", exact: true }).click();
  await expect.poll(() => page.evaluate(() => OrekiSmartExecutor.intervalSec)).toBe(60);
  const before = await page.evaluate(() => OrekiSmartExecutor.debugState().hosting);
  await page.waitForTimeout(1_500);
  expect(await page.evaluate(() => OrekiSmartExecutor.debugState().hosting.tick)).toBe(before.tick);
  await page.waitForFunction(tick => OrekiSmartExecutor.debugState().hosting.tick > tick, before.tick,
    { timeout: 70_000 });
  const after = await page.evaluate(() => OrekiSmartExecutor.debugState().hosting);
  expect(after.backend).toBe("wasm");
  expect(after.tick).toBe(before.tick + 1);
  expect(after.anchorAt - before.anchorAt).toBeGreaterThanOrEqual(60_000);
  expect(errors).toEqual([]);
});

async function installHostingClockObserver(page) {
  const source = await readFile(new URL("../../src/core/oreki-smart-executor.js", import.meta.url), "utf8");
  // 仅测试响应中挂接只读对照；保留生产函数的调用、返回值和状态写入。
  const observer = `
    const { createWasmHostingClock: __createShadowClock } =
      await import("/src/core/oreki-hosting-clock-wasm.js");
    const __shadowClock = await __createShadowClock(
      "/crates/oreki-core/target/wasm32-unknown-unknown/release/oreki_core.wasm");
    const __originalHostingTick = OrekiSmartExecutor.hostingTick;
    globalThis.__hostingClockShadow = { calls: 0, mismatches: [] };
    OrekiSmartExecutor.hostingTick = function(now = performance.now()) {
      const previous = this.debugState().hosting.tick;
      const actual = __originalHostingTick(now);
      try {
        const shadow = __shadowClock.advance(this.enabled, now, this.intervalSec);
        const anchor = this.debugState().hosting.anchorAt;
        globalThis.__hostingClockShadow.calls += 1;
        if (shadow.sequence !== actual || shadow.anchorMs !== anchor ||
            shadow.advanced !== (actual !== previous)) {
          globalThis.__hostingClockShadow.mismatches.push({ previous, actual, anchor, shadow });
        }
      } catch (error) {
        globalThis.__hostingClockShadow.mismatches.push({ error: String(error) });
      }
      return actual;
    };
  `;
  await page.route("**/src/core/oreki-smart-executor.js", async route => {
    await route.fulfill({ status: 200, contentType: "text/javascript; charset=utf-8", body: source + observer });
  });
}

test("真实新档主循环的托管节拍与 WASM 对照一致", async ({ page }) => {
  test.setTimeout(45_000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await installHostingClockObserver(page);
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("#ui button").first()).toBeVisible({ timeout: 30_000 });
  // 默认 10 秒节拍自然运行至少两拍；不修改时间、倍率或玩家存档。
  await page.waitForFunction(() => globalThis.OrekiSmartExecutor?.debugState().hosting.tick >= 2,
    null, { timeout: 25_000 });
  expect(await page.evaluate(() => ({ enabled: OrekiSmartExecutor.enabled,
    interval: OrekiSmartExecutor.intervalSec }))).toEqual({ enabled: true, interval: 10 });
  const observation = await page.evaluate(() => globalThis.__hostingClockShadow);
  expect(observation.calls).toBeGreaterThan(1);
  expect(observation.mismatches).toEqual([]);
  expect(errors).toEqual([]);
});

test("玩家设置周期并关闭重开托管时 WASM 与主循环一致", async ({ page }) => {
  test.setTimeout(60_000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await installHostingClockObserver(page);
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("#ui button").first()).toBeVisible({ timeout: 30_000 });
  const navigation = page.locator("button.c-oreki-nav__toggle");
  async function openNavigation() {
    if (await navigation.isVisible() && await navigation.getAttribute("aria-expanded") !== "true") {
      await navigation.click();
    }
  }
  await openNavigation();
  await page.locator(".o-tab-btn--modern-tabs").filter({ hasText: "选项" }).click();
  await openNavigation();
  await page.locator(".o-tab-btn--subtab").filter({ hasText: "游戏玩法" }).click();
  await page.getByLabel("智能自动操作间隔（秒）").fill("1");
  await page.getByRole("button", { name: "应用间隔", exact: true }).click();
  await expect.poll(() => page.evaluate(() => OrekiSmartExecutor.intervalSec)).toBe(1);
  const toggle = page.locator("button.c-oreki-sched__toggle");
  await expect(toggle).toContainText("启用");
  await toggle.click();
  await expect.poll(() => page.evaluate(() => OrekiSmartExecutor.enabled)).toBe(false);
  const stopped = await page.evaluate(() => OrekiSmartExecutor.debugState().hosting.tick);
  await page.waitForTimeout(1_500);
  expect(await page.evaluate(() => OrekiSmartExecutor.debugState().hosting.tick)).toBe(stopped);
  await toggle.click();
  await expect.poll(() => page.evaluate(() => OrekiSmartExecutor.enabled)).toBe(true);
  await page.waitForFunction(tick => OrekiSmartExecutor.debugState().hosting.tick > tick, stopped,
    { timeout: 5_000 });
  const observation = await page.evaluate(() => globalThis.__hostingClockShadow);
  expect(observation.calls).toBeGreaterThan(1);
  expect(observation.mismatches).toEqual([]);
  expect(errors).toEqual([]);
});
