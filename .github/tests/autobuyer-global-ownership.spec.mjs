import { test, expect } from "@playwright/test";

async function openNavigation(page) {
  const toggle = page.locator("button.c-oreki-nav__toggle");
  if (await toggle.isVisible() && await toggle.getAttribute("aria-expanded") !== "true") {
    await toggle.click();
  }
}

async function openAutobuyers(page) {
  await page.addLocatorHandler(
    page.locator(".c-modal-message").filter({ hasText: "由于你在 1 分钟内完成了一次无限" }),
    async modal => modal.getByRole("button", { name: "嗯呐", exact: true }).click(),
  );
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("#ui button").first()).toBeVisible({ timeout: 45_000 });
  // 等待真实新档自然解锁，不修改资源、存档或游戏时钟。
  await page.waitForFunction(() => typeof Tab !== "undefined" && Tab.automation.isAvailable, null, {
    timeout: 140_000,
  });
  await openNavigation(page);
  await page.locator(".o-tab-btn--modern-tabs").filter({ hasText: "自动化" }).click();
}

async function waitForNextHostingTick(page) {
  const tick = await page.evaluate(() => OrekiSmartExecutor.debugState().hosting.tick);
  await page.waitForFunction(previous => OrekiSmartExecutor.debugState().hosting.tick > previous, tick, {
    timeout: 12_000,
  });
}

test("原版总开关在下一托管节拍恢复", async ({ page }) => {
  test.setTimeout(180_000);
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

test("原版总开关恢复后自动购买器真实扣费购买", async ({ page }) => {
  test.setTimeout(180_000);
  await openAutobuyers(page);
  const pause = page.getByRole("button", { name: "暂停自动购买器", exact: true });
  await waitForNextHostingTick(page);
  await pause.click({ timeout: 8_000 });
  await expect.poll(() => page.evaluate(() => player.auto.autobuyersOn), { timeout: 2_000 }).toBe(false);
  await expect.poll(() => page.evaluate(() => player.auto.autobuyersOn), { timeout: 12_000 }).toBe(true);

  // 仅观察并转发真实购买函数；不修改余额、价格、购买数量或返回值。
  await page.evaluate(() => {
    const originalBuyMax = window.buyMaxDimension;
    window.__orekiObservedPurchase = null;
    window.buyMaxDimension = function observeRealPurchase(tier, ...args) {
      const fromAutobuyer = (new Error().stack || "").includes("/autobuyers/antimatter-dimension-autobuyer.js");
      const before = player.antimatter.toString();
      const boughtBefore = player.dimensions.antimatter[tier - 1].bought;
      const result = Reflect.apply(originalBuyMax, this, [tier, ...args]);
      const boughtAfter = player.dimensions.antimatter[tier - 1].bought;
      if (fromAutobuyer && boughtAfter > boughtBefore && player.antimatter.lt(before)) {
        window.__orekiObservedPurchase = { tier, boughtBefore, boughtAfter, before,
          after: player.antimatter.toString() };
      }
      return result;
    };
  });
  await page.waitForFunction(() => window.__orekiObservedPurchase !== null, null, { timeout: 10_000 });
  const purchase = await page.evaluate(() => window.__orekiObservedPurchase);
  expect(purchase.boughtAfter).toBeGreaterThan(purchase.boughtBefore);
  expect(purchase.before).not.toBe(purchase.after);
});

test("批量启停在下一托管节拍恢复", async ({ page }) => {
  test.setTimeout(180_000);
  await openAutobuyers(page);
  const disableAll = page.getByRole("button", { name: "禁用所有自动购买器", exact: true });
  await expect(disableAll).toBeVisible();
  await waitForNextHostingTick(page);
  await disableAll.click({ timeout: 8_000 });
  await expect(page.getByRole("button", { name: "启用所有自动购买器", exact: true })).toBeVisible();
  await expect(disableAll).toBeVisible({ timeout: 12_000 });
});

test("批量购买模式在下一托管节拍恢复", async ({ page }) => {
  test.setTimeout(180_000);
  await openAutobuyers(page);
  const buySingles = page.getByRole("button", { name: "将反物质维度自动购买器设为购买单个", exact: true });
  await expect(buySingles).toBeVisible();
  await waitForNextHostingTick(page);
  await buySingles.click({ timeout: 8_000 });
  await expect(page.getByRole("button", { name: "将反物质维度自动购买器设为购买最大", exact: true })).toBeVisible();
  await expect(buySingles).toBeVisible({ timeout: 12_000 });
});

test("MOD 总开关关闭时不恢复原版总开关", async ({ page }) => {
  test.setTimeout(180_000);
  await openAutobuyers(page);
  await openNavigation(page);
  await page.locator(".o-tab-btn--modern-tabs").filter({ hasText: "选项" }).click();
  await openNavigation(page);
  await page.locator(".o-tab-btn--subtab").filter({ hasText: "游戏玩法" }).click();
  const interval = page.getByLabel("智能自动操作间隔（秒）");
  await interval.fill("1");
  await page.getByRole("button", { name: "应用间隔", exact: true }).click();
  await expect.poll(() => page.evaluate(() => OrekiSmartExecutor.intervalSec)).toBe(1);
  const modToggle = page.locator("button.c-oreki-sched__toggle");
  await expect(modToggle).toContainText("启用");
  await modToggle.click();
  await expect.poll(() => page.evaluate(() => OrekiSmartExecutor.enabled)).toBe(false);
  await openNavigation(page);
  await page.locator(".o-tab-btn--modern-tabs").filter({ hasText: "自动化" }).click();
  const pause = page.getByRole("button", { name: "暂停自动购买器", exact: true });
  await pause.click({ timeout: 8_000 });
  await expect(page.getByRole("button", { name: "恢复自动购买器", exact: true })).toBeVisible();
  const tick = await page.evaluate(() => OrekiSmartExecutor.debugState().hosting.tick);
  // 等待超过玩家设置的 1 秒，以真实时间验证关闭期间没有回写。
  await page.waitForTimeout(1_500);
  expect(await page.evaluate(() => ({ enabled: OrekiSmartExecutor.enabled,
    tick: OrekiSmartExecutor.debugState().hosting.tick, global: player.auto.autobuyersOn })))
    .toEqual({ enabled: false, tick, global: false });
  await expect(page.getByRole("button", { name: "恢复自动购买器", exact: true })).toBeVisible();
});
