import { test, expect } from "@playwright/test";

async function openAutobuyers(page) {
  await page.addLocatorHandler(
    page.locator(".c-modal-message").filter({ hasText: "由于你在 1 分钟内完成了一次无限" }),
    async modal => modal.getByRole("button", { name: "嗯呐", exact: true }).click(),
  );
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("#ui button").first()).toBeVisible({ timeout: 45_000 });
  // 等待真实新档自然解锁，不修改资源、存档或游戏时钟。
  await page.waitForFunction(() => typeof Tab !== "undefined" && Tab.automation.isAvailable, null, {
    timeout: 45_000,
  });
  const toggle = page.locator("button.c-oreki-nav__toggle");
  if (await toggle.isVisible() && await toggle.getAttribute("aria-expanded") !== "true") {
    await toggle.click();
  }
  await page.locator(".o-tab-btn--modern-tabs").filter({ hasText: "自动化" }).click();
}

async function waitForNextHostingTick(page) {
  const tick = await page.evaluate(() => OrekiSmartExecutor.debugState().hosting.tick);
  await page.waitForFunction(previous => OrekiSmartExecutor.debugState().hosting.tick > previous, tick, {
    timeout: 12_000,
  });
}

test("原版总开关在下一托管节拍恢复", async ({ page }) => {
  test.setTimeout(75_000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await openAutobuyers(page);
  const pause = page.getByRole("button", { name: "暂停自动购买器", exact: true });
  await expect(pause).toBeVisible();
  await waitForNextHostingTick(page);
  const tickBeforeClick = await page.evaluate(() => OrekiSmartExecutor.debugState().hosting.tick);
  await pause.click({ timeout: 8_000 });
  await expect.poll(() => page.evaluate(() => player.auto.autobuyersOn), { timeout: 2_000 }).toBe(false);
  await expect(page.getByRole("button", { name: "恢复自动购买器", exact: true })).toBeVisible();
  await expect.poll(() => page.evaluate(() => player.auto.autobuyersOn), { timeout: 12_000 }).toBe(true);
  await expect(pause).toBeVisible();
  expect(await page.evaluate(() => OrekiSmartExecutor.debugState().hosting.tick)).toBeGreaterThan(tickBeforeClick);
  expect(errors).toEqual([]);
});

test("批量启停在下一托管节拍恢复", async ({ page }) => {
  test.setTimeout(75_000);
  await openAutobuyers(page);
  const disableAll = page.getByRole("button", { name: "禁用所有自动购买器", exact: true });
  await expect(disableAll).toBeVisible();
  await waitForNextHostingTick(page);
  await disableAll.click({ timeout: 8_000 });
  await expect(page.getByRole("button", { name: "启用所有自动购买器", exact: true })).toBeVisible();
  await expect(disableAll).toBeVisible({ timeout: 12_000 });
});

test("批量购买模式在下一托管节拍恢复", async ({ page }) => {
  test.setTimeout(75_000);
  await openAutobuyers(page);
  const buySingles = page.getByRole("button", { name: "将反物质维度自动购买器设为购买单个", exact: true });
  await expect(buySingles).toBeVisible();
  await waitForNextHostingTick(page);
  await buySingles.click({ timeout: 8_000 });
  await expect(page.getByRole("button", { name: "将反物质维度自动购买器设为购买最大", exact: true })).toBeVisible();
  await expect(buySingles).toBeVisible({ timeout: 12_000 });
});
