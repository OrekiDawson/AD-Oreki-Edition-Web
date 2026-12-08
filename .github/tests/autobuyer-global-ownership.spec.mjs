import { test, expect } from "@playwright/test";

test("原版总开关在下一托管节拍恢复", async ({ page }) => {
  test.setTimeout(90_000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("#ui button").first()).toBeVisible({ timeout: 45_000 });

  // 使用真实新档等待自动化页面自然解锁，不改资源、存档或游戏时钟。
  await page.waitForFunction(() => typeof Tab !== "undefined" && Tab.automation.isAvailable, null, {
    timeout: 45_000,
  });
  const navigationToggle = page.locator("button.c-oreki-nav__toggle");
  if (await navigationToggle.isVisible() && await navigationToggle.getAttribute("aria-expanded") !== "true") {
    await navigationToggle.click();
  }
  await page.locator(".o-tab-btn--modern-tabs").filter({ hasText: "自动化" }).click();

  const pause = page.getByRole("button", { name: "暂停自动购买器", exact: true });
  await expect(pause).toBeVisible();
  const firstTick = await page.evaluate(() => OrekiSmartExecutor.debugState().hosting.tick);
  await page.waitForFunction(tick => OrekiSmartExecutor.debugState().hosting.tick > tick, firstTick, {
    timeout: 12_000,
  });
  const tickBeforeClick = await page.evaluate(() => OrekiSmartExecutor.debugState().hosting.tick);
  await pause.click();
  await expect.poll(() => page.evaluate(() => player.auto.autobuyersOn), { timeout: 2_000 }).toBe(false);
  await expect(page.getByRole("button", { name: "恢复自动购买器", exact: true })).toBeVisible();
  await expect.poll(() => page.evaluate(() => player.auto.autobuyersOn), { timeout: 12_000 }).toBe(true);
  await expect(pause).toBeVisible();
  expect(await page.evaluate(() => OrekiSmartExecutor.debugState().hosting.tick)).toBeGreaterThan(tickBeforeClick);
  expect(errors).toEqual([]);
});
