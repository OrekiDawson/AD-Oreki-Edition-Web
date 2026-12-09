#!/usr/bin/env node
// 知识库本地/线上验收：Chromium 手机视口 + 桌面
// 覆盖：双专区、搜索、旧 URL、类目中文名、历史归档、AI 草稿隔离、暗色与移动端溢出
const path = require('node:path');
const fs = require('node:fs');

// 默认使用当前 Node 模块解析；需要指定外部工作树时通过 KB_PLAYWRIGHT 显式覆盖，
// 不把任何维护者的私人绝对路径写入仓库。
let chromium;
try {
  ({ chromium } = require(process.env.KB_PLAYWRIGHT || 'playwright'));
} catch (error) {
  console.error(
    '需要 Playwright。请运行 `npm i -D playwright`，或通过 `KB_PLAYWRIGHT=<模块绝对路径>` 指定已安装模块。',
  );
  console.error(String(error).slice(0, 300));
  process.exit(2);
}

const BASE = process.env.KB_URL || 'http://localhost:8081';
const OUT = process.env.KB_OUT || 'evidence/playwright-mobile.json';
const NAVIGATION_MODEL = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'navigation-model.json'), 'utf8'),
);
const EXPECTED_SIDEBAR = NAVIGATION_MODEL.categories.root.map((entry) => entry.label);
const EXPECTED_GROUPS = [...new Set([NAVIGATION_MODEL.stationLabel, ...Object.values(NAVIGATION_MODEL.topicGroups).flatMap(groups => groups.map(group => group.label))])];
const normalizeRoute = (value) => {
  try { return new URL(value, BASE).pathname.replace(/\/$/, '') || '/'; }
  catch { return String(value).split('#')[0].replace(/\/$/, '') || '/'; }
};
const archivedRoutes = new Set();
function walkMarkdown(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walkMarkdown(full) : [full];
  });
}
if (fs.existsSync(path.join(__dirname, '..', 'content'))) {
  for (const file of walkMarkdown(path.join(__dirname, '..', 'content'))) {
    if (!file.endsWith('.md') || file.split(path.sep).includes('ai-drafts')) continue;
    const text = fs.readFileSync(file, 'utf8');
    if (!/^archive:\s*(?:true|"true"|'true')\s*(?:#.*)?$/mi.test(text)) continue;
    const rel = path.relative(path.join(__dirname, '..', 'content'), file).replaceAll('\\', '/').replace(/\.md$/, '');
    archivedRoutes.add(normalizeRoute('/' + (rel === 'index' ? '' : rel.endsWith('/index') ? rel.slice(0, -6) : rel)));
  }
}

// 所有可发布的真实 index.md 是分类验收的唯一来源，与构建检查一致。
const contentRoot = path.join(__dirname, '..', 'content');
const FOLDER_PAGES = (fs.existsSync(contentRoot) ? walkMarkdown(contentRoot) : []).filter(file => {
  if (path.basename(file) !== 'index.md' || file === path.join(contentRoot, 'index.md') || file.split(path.sep).includes('ai-drafts')) return false;
  return !/^archive:\s*(?:true|"true"|'true')\s*(?:#.*)?$/mi.test(fs.readFileSync(file, 'utf8'));
}).map(file => {
  const source = fs.readFileSync(file, 'utf8');
  const title = source.match(/^title:\s*(?:"([^"\r\n]*)"|'([^'\r\n]*)'|([^#\r\n]*?))\s*(?:#.*)?$/m);
  return { url: '/' + path.relative(contentRoot, path.dirname(file)).replaceAll('\\', '/') + '/', title: (title?.[1] ?? title?.[2] ?? title?.[3])?.trim() };
});
async function checkFolder(page, folder, errors, device) {
  const { url, title } = folder;
  if (await page.locator('.page-listing').count()) errors.push(device + '-folder-note-list:' + url);
  if (!(await page.locator('article').count())) errors.push(device + '-folder-content-missing:' + url);
  const heading = page.locator('h1.article-title');
  if (await heading.count() !== 1 || !(await heading.isVisible()) || (await heading.textContent())?.trim() !== title)
    errors.push(device + '-folder-title-missing:' + url);
  if (!(await page.locator('.breadcrumb-container').first().isVisible()))
    errors.push(device + '-folder-breadcrumb-missing:' + url);
}
const SEARCH_TERMS = [
  ['永恒挑战', 'player/gameplay/challenges'],
  ['自动购买器', 'player/gameplay/automation'],
  ['Kotlin', 'developer/architecture/kotlin-runtime'],
  ['AGP', 'developer/build/agp'],
  ['Lai', 'player/gameplay/saves'],
  ['build_mod.py', 'developer/build/build-mod-retirement'],
];

const OLD_URLS = ['/current/known-issues', '/developer/current/known-issues', '/player/gameplay/challenge-troubleshooting', '/gameplay/challenge-troubleshooting', '/player/faq/progression', '/faq/progression', '/player/faq/platform-and-version', '/faq/platform', '/player/faq/automation-and-unlocks', '/player/faq/automation-and-saves', '/faq/automation-and-saves', '/player/faq/saves-and-compatibility', '/faq/saves-and-compatibility', '/player/gameplay/mod-changes', '/gameplay/mod-changes', '/player/gameplay/progression-infinity-eternity', '/gameplay/progression-infinity-eternity', '/player/gameplay/reality-time-studies', '/gameplay/reality-time-studies', '/architecture/kotlin-runtime', '/architecture/android', '/gameplay/challenges', '/build/agp', '/current/project-status'];
const ARCHIVED_URLS = ['/history/2026-11-15-r113-180min-fail', '/developer/history/2026-11-15-r113-180min-fail'];
const LEGACY_BOOKMARKS = [
  ['/build', '/developer/build', '一条可复用的构建路线'],
  ['/architecture', '/developer/architecture', '双端共通机制'],
  ['/current/project-status', '/developer/current/project-status', '首次现实后的耗时'],
  ['/getting-started/project-overview', '/developer/project-overview', 'android-适配边界'],
];
async function checkLegacyBookmarks(page, errors, device) {
  for (const [alias, canonical, fragment] of LEGACY_BOOKMARKS) {
    try {
      await page.goto(`${BASE}${alias}#${encodeURIComponent(fragment)}`, { waitUntil: 'commit' });
      await page.waitForURL(url => normalizeRoute(url.href) === canonical, { timeout: 10000 });
      const anchored = await page.evaluate(id => {
        return decodeURIComponent(location.hash.slice(1)) === id && document.getElementById(id) !== null;
      }, fragment);
      if (!anchored) errors.push(`${device}-legacy-bookmark:${alias}#${fragment}`);
    } catch (error) {
      errors.push(`${device}-legacy-bookmark:${alias} ${String(error).split('\n')[0]}`);
    }
  }
}
const NEW_PAGES = [
  '/',
  '/player/',
  '/developer/',
  '/player/getting-started/',
  '/player/gameplay/celestials',
  '/player/gameplay/stage-progression',
  '/player/gameplay/time-studies',
  '/player/gameplay/original-vs-mod',
  '/player/mods/',
  '/player/download-and-version/',
  '/player/faq/',
  '/player/original/',
  '/player/original/ow-infinity',
  '/player/original/ow-dimensions',
  '/developer/architecture/parity',
  '/developer/build/apk-signing',
  '/developer/evidence/',
  '/developer/ai-summaries/',
];
const CATEGORY_LABELS = ['玩家专区', '开发者专区', '玩法机制', '架构与机制', '运行证据'];
const transitionsDisabled = (state) => {
  if (!state) return false;
  const properties = state.transitionProperty.split(',').map(value => value.trim());
  const zeroTimes = value => value.split(',').every(time => Number.parseFloat(time) === 0);
  return properties.every(property => property === 'none')
    || (zeroTimes(state.transitionDuration) && zeroTimes(state.transitionDelay));
};
const readDrawer = page => page.evaluate(() => {
  const drawer = document.querySelector('.explorer-content');
  const explorer = document.querySelector('.explorer');
  if (!drawer || !explorer) return null;
  const style = getComputedStyle(drawer);
  const matrix = new DOMMatrixReadOnly(style.transform === 'none' ? undefined : style.transform);
  return {
    transform: style.transform, x: matrix.m41, identity: matrix.isIdentity,
    viewportWidth: window.innerWidth, right: drawer.getBoundingClientRect().right,
    transitionProperty: style.transitionProperty, transitionDuration: style.transitionDuration,
    transitionDelay: style.transitionDelay,
    expanded: !explorer.classList.contains('collapsed'),
    shiftedContent: [...document.querySelectorAll('.page > #quartz-body > :not(.sidebar.left:has(.explorer))')]
      .some(el => !new DOMMatrixReadOnly(getComputedStyle(el).transform === 'none' ? undefined : getComputedStyle(el).transform).isIdentity),
  };
});


async function run() {
  const browser = await chromium.launch({ headless: true });
  const results = { base: BASE, mobile: {}, desktop: {}, errors: [], searches: [], urls: [], categories: [] };
  const mobile = await browser.newContext({
    viewport: { width: 412, height: 915 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Mobile Safari/537.36',
  });
  const page = await mobile.newPage();
  const consoleErrors = [];
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 200));
  });

  await page.goto(BASE + '/', { waitUntil: 'load' });
  await page.waitForTimeout(1200);
  results.mobile.title = await page.title();
  results.mobile.explorerLinks = await page.locator('a[href*="player"], a[href*="developer"]').count();
  results.mobile.overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  results.mobile.frontendContract = await page.evaluate((routes) => {
    const explorer = document.querySelector('.explorer');
    const anchors = [...document.querySelectorAll('.explorer a')];
    const folders = [...document.querySelectorAll('.explorer .folder-outer')];
    const styleOf = (selector) => {
      const el = document.querySelector(selector);
      if (!el) return null;
      const style = getComputedStyle(el);
      return { display: style.display, animation: style.animationName, transition: style.transitionProperty };
    };
    return {
      tagLinks: anchors.filter((a) => /(^|\/)tags(?:\/|$)/i.test(a.getAttribute('href') || '')).length,
      tagLabels: anchors.filter((a) => /标签|tags?/i.test((a.textContent || '').trim())).length,
      archivedLinks: anchors.filter((a) => a.origin === location.origin && routes.includes(a.pathname.replace(/\/+$/, '') || '/')).length,
      emptyFolders: folders.filter((folder) => !folder.querySelector('a[href]')).length,
      explorerInitialState: explorer ? (explorer.classList.contains('collapsed') ? 'collapsed' : 'expanded') : null,
      progress: styleOf('.navigation-progress'),
      transition: styleOf('.page-transition'),
      bodyFont: getComputedStyle(document.body).fontFamily,
    };
  }, [...archivedRoutes]);
  if (results.mobile.frontendContract.tagLinks || results.mobile.frontendContract.tagLabels) results.errors.push('tag-index-leaked-in-explorer');
  if (results.mobile.frontendContract.archivedLinks) results.errors.push('archived-entry-leaked-in-explorer');
  if (results.mobile.frontendContract.emptyFolders) results.errors.push('empty-explorer-folder');
  if (results.mobile.frontendContract.progress && results.mobile.frontendContract.progress.display !== 'none') results.errors.push('navigation-progress-visible');
  if (results.mobile.frontendContract.transition && (results.mobile.frontendContract.transition.animation !== 'none' || !/none/.test(results.mobile.frontendContract.transition.transition))) results.errors.push('page-transition-active');
  if (!/system-ui/i.test(results.mobile.frontendContract.bodyFont)) results.errors.push('system-font-not-applied');

  // 左侧目录的类目显示名应为中文
  const homeHtml = await page.content();
  for (const label of CATEGORY_LABELS) {
    const hit = homeHtml.includes(label);
    results.categories.push({ label, hit });
    if (!hit) results.errors.push('missing-category-label:' + label);
  }

  // 移动端侧栏：真实 DOM 渲染顺序断言（不读配置文本）
  const sidebarToggle = page.locator('.explorer .explorer-toggle').first();
  if (await sidebarToggle.count()) {
    const drawerBefore = await readDrawer(page);
    await sidebarToggle.click();
    const drawerAfter = await readDrawer(page);
    results.mobile.drawer = { before: drawerBefore, after: drawerAfter };
    results.mobile.drawerInstant = drawerBefore?.expanded === false
      && drawerBefore.x <= -drawerBefore.viewportWidth + 1 && drawerBefore.right <= 1
      && drawerAfter?.expanded === true && drawerAfter.identity
      && !drawerBefore.shiftedContent && !drawerAfter.shiftedContent
      && transitionsDisabled(drawerBefore) && transitionsDisabled(drawerAfter);
    if (!results.mobile.drawerInstant) results.errors.push('drawer-open-animation-or-content-shift');
  }
  const sidebar = await page.evaluate(() => {
    const ul = document.querySelector('.explorer-content ul.explorer-ul');
    if (!ul) return null;
    const items = [...ul.children].flatMap(li => li.classList.contains('wiki-nav-group')
      ? [...li.querySelector(':scope > ul').children] : [li])
      .filter((li) => !li.classList.contains('overflow-end'))
      .map((li) => {
        const a = li.querySelector(':scope > a, :scope > .folder-container a');
        const labelEl = li.querySelector(':scope > .folder-container .folder-title') || a;
        const label = (labelEl && labelEl.textContent || '').trim();
        const box = a ? a.getBoundingClientRect() : null;
        return {
          label,
          href: a ? a.getAttribute('href') : null,
          truncated: labelEl ? labelEl.scrollWidth > labelEl.clientWidth + 1 : false,
          inViewport: box ? box.top >= 0 && box.top < window.innerHeight : false,
        };
      });
    const groupNodes = [...ul.querySelectorAll('.wiki-nav-group')];
    const duplicateGroups = groupNodes.filter(group => {
      const label = group.querySelector(':scope > .wiki-nav-group-label')?.textContent.trim();
      const links = [...group.querySelectorAll(':scope > .wiki-nav-group-list > li > a, :scope > .wiki-nav-group-list > li > .folder-container a')];
      return links.length < 2 || links.some(a => a.textContent.trim() === label);
    }).map(group => group.dataset.wikiGroup);
    const indentedGroups = groupNodes.filter(group => {
      const list = group.querySelector(':scope > .wiki-nav-group-list');
      return !list || parseFloat(getComputedStyle(list).paddingLeft) > 1 || parseFloat(getComputedStyle(list).marginLeft) > 1;
    }).map(group => group.dataset.wikiGroup);
    const panel = document.querySelector('.explorer-content');
    return { items, expanded: !document.querySelector('.explorer').classList.contains('collapsed'), groups: [...ul.querySelectorAll('.wiki-nav-group-label')].map(el => el.textContent), duplicateGroups, indentedGroups, scrollable: panel && ['auto', 'scroll'].includes(getComputedStyle(panel).overflowY) };
  });
  if (sidebar) sidebar.scrollIndependent = await page.evaluate(() => {
    // Quartz and ordered-explorer use .explorer-content as the actual scroll panel.
    const panel = document.querySelector('.explorer-content');
    if (!panel) return false;
    const before = window.scrollY, top = panel.scrollTop;
    const maxScroll = panel.scrollHeight - panel.clientHeight;
    panel.scrollTop = 0;
    panel.scrollTop = Math.min(200, maxScroll);
    const moved = maxScroll > 0 && panel.scrollTop > 0 && window.scrollY === before;
    panel.scrollTop = top;
    return moved;
  });
  results.mobile.sidebar = sidebar;
  if (!sidebar) results.errors.push('sidebar-missing');
  else {
    const labels = sidebar.items.map((i) => i.label);
    if (labels.join('|') !== EXPECTED_SIDEBAR.join('|')) {
      results.errors.push('sidebar-order:' + labels.join('>'));
    }
    if (!sidebar.expanded) results.errors.push('sidebar-not-expanded');
    if (sidebar.items.some((i) => i.truncated)) results.errors.push('sidebar-truncated');
    if (!sidebar.items.some(i => i.label === '玩家专区' && i.inViewport)) results.errors.push('player-first-entry-not-visible');
    if (!sidebar.scrollable) results.errors.push('sidebar-not-independently-scrollable');
    if (sidebar.duplicateGroups.length) results.errors.push('sidebar-redundant-groups:' + sidebar.duplicateGroups.join(','));
    if (sidebar.indentedGroups.length) results.errors.push('sidebar-extra-group-indent:' + sidebar.indentedGroups.join(','));
    for (const label of EXPECTED_GROUPS)
      if (!sidebar.groups.includes(label)) results.errors.push('missing-topic-group:' + label);
  }

  // 折叠可用：再点一次折叠按钮
  if (await sidebarToggle.count()) {
    await sidebarToggle.click({ force: true }).catch(() => {});
    await page.waitForTimeout(500);
    results.mobile.sidebarCollapsed = await page.evaluate(() =>
      document.querySelector('.explorer').classList.contains('collapsed')
    );
    if (!results.mobile.sidebarCollapsed) results.errors.push('sidebar-collapse-failed');
  }

  // 当前页高亮：进入具体文章页后侧栏应有 active 链接指向它
  await page.goto(BASE + '/player/gameplay/challenges', { waitUntil: 'load' });
  await page.waitForTimeout(900);
  const toggle2 = page.locator('.explorer .explorer-toggle').first();
  if (await toggle2.count() && (await readDrawer(page))?.expanded === false) {
    await toggle2.click();
  }
  results.mobile.sidebarActive = await page.evaluate(() => {
    const links = [...document.querySelectorAll('.explorer-content a.active, .explorer-content a.is-active')];
    return links.map((a) => a.pathname.replace(/\/$/, ''));
  });
  if (!results.mobile.sidebarActive.some(href => new URL(href, BASE).pathname.replace(/\/$/, '') === '/player/gameplay/challenges')) {
    results.errors.push('sidebar-active-highlight');
  }
  results.mobile.relatedNav = await page.locator('article .wiki-related-nav a[href]').count();
  const drawerLink = page.locator('.explorer-content a[href*="/player/"]').first();
  if (await drawerLink.count()) {
    const drawerTarget = await drawerLink.evaluate(a => a.pathname.replace(/\/+$/, '') || '/');
    results.mobile.drawerLinkTarget = drawerTarget;
    await drawerLink.click();
    await page.waitForURL(url => (url.pathname.replace(/\/+$/, '') || '/') === drawerTarget);
    const closedAfterLink = await readDrawer(page);
    results.mobile.drawerClosedAfterLink = closedAfterLink?.expanded === false
      && closedAfterLink.x <= -closedAfterLink.viewportWidth + 1 && closedAfterLink.right <= 1;
    if (!results.mobile.drawerClosedAfterLink) results.errors.push('drawer-link-did-not-close');
  }

  // 真实点击切页，观察加载条创建与滚动动画，不只检查静态 CSS。
  await page.goto(BASE + '/player/', { waitUntil: 'load' });
  await page.waitForTimeout(500);
  const motionLink = page.locator('article a[href*="/player/gameplay"]').first();
  await page.evaluate(() => {
    window.__wikiMotion = { progress: false, smooth: getComputedStyle(document.documentElement).scrollBehavior };
    const observer = new MutationObserver(records => {
      for (const record of records) for (const node of record.addedNodes) {
        if (node.nodeType === 1 && (node.matches('.navigation-progress') || node.querySelector('.navigation-progress'))) window.__wikiMotion.progress = true;
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  });
  if (await motionLink.count()) {
    const target = await motionLink.evaluate(el => el.pathname.replace(/\/$/, ''));
    await motionLink.click();
    await page.waitForURL(url => url.pathname.replace(/\/$/, '') === target);
    results.mobile.motion = await page.evaluate(() => window.__wikiMotion || null);
  }
  results.mobile.archivedNavAfterSpa = await page.evaluate((routes) => {
    const leaked = [...document.querySelectorAll('.explorer a[href]')]
      .filter(a => a.origin === location.origin)
      .map(a => a.pathname.replace(/\/+$/, '') || '/')
      .filter((href) => routes.includes(href));
    return [...new Set(leaked)];
  }, [...archivedRoutes]);
  if (results.mobile.archivedNavAfterSpa.length) results.errors.push('archived-entry-leaked-after-spa');
  try {
    const searchIndex = await page.evaluate(async () => fetch('/static/contentIndex.json').then((response) => response.json()));
    results.mobile.archivedSearchEntries = [...archivedRoutes].filter((route) => Object.keys(searchIndex).some((key) => normalizeRoute('/' + key.replace(/^\/+/, '').replace(/(?:^|\/)index$/, '')) === route));
    if (results.mobile.archivedSearchEntries.length) results.errors.push('archived-entry-leaked-in-search-index');
  } catch (error) {
    results.errors.push('archive-search-index-unreadable');
  }
  // 搜索
  const searchInput = page.locator('input.search-bar, input[name="search"], input[type="search"], input[placeholder]').first();
  if (await searchInput.count()) {
    await searchInput.click({ force: true }).catch(() => {});
    await page.waitForTimeout(500);
    for (const [term, expectSlug] of SEARCH_TERMS) {
      await searchInput.fill('', { force: true }).catch(() => {});
      await searchInput.fill(term, { force: true }).catch(async () => {
        await searchInput.evaluate((el, v) => {
          el.value = v;
          el.dispatchEvent(new Event('input', { bubbles: true }));
        }, term);
      });
      await page.keyboard.press('Escape').catch(() => {});
      await page.waitForTimeout(1200);
      const html = await page.content();
      results.searches.push({ term, expectSlug, hit: html.includes(expectSlug) });
    }
  } else {
    results.searches.push({ error: 'no search input' });
  }

  // 旧 URL 与新增页面可达
  for (const url of [
    ...OLD_URLS,
    ...NEW_PAGES,
    '/history',
    '/developer/history/',
  ]) {
    const routePage = await mobile.newPage();
    try {
      const initial = await routePage.request.get(BASE + url);
      const initialStatus = initial.status();
      const html = await initial.text();
      const isAlias = /<meta\b[^>]*http-equiv=["']refresh["']/i.test(html);
      let navigationError = null;
      try { await routePage.goto(BASE + url, { waitUntil: 'load' }); }
      catch (error) { navigationError = String(error); if (!isAlias) throw error; }
      await routePage.locator('article').first().waitFor({ state: 'attached', timeout: 10000 });
      const finalRoute = normalizeRoute(routePage.url());
      const ok = initialStatus === 200 && (!isAlias || finalRoute !== normalizeRoute(url));
      results.urls.push({ url, ok, initialStatus, finalRoute, navigationError });
    } catch (error) {
      results.urls.push({ url, ok: false, error: String(error).slice(0, 300) });
    } finally { await routePage.close(); }
  }
  for (const folder of FOLDER_PAGES) {
    const resp = await page.goto(BASE + folder.url, { waitUntil: 'load' });
    if (resp?.status() !== 200) results.errors.push('mobile-folder-http:' + folder.url);
    await checkFolder(page, folder, results.errors, 'mobile');
  }
  results.archivedUrls = [];
  for (const url of ARCHIVED_URLS) {
    const resp = await page.request.get(BASE + url).catch(() => null);
    results.archivedUrls.push({ url, excluded: !!resp && resp.status() === 404, status: resp?.status() ?? null });
  }

  // 未审核 AI 草稿不得公开
  const draftResp = await page.goto(BASE + '/ai-drafts/2026-11-15-agents-md-59f1fc50', { waitUntil: 'load' }).catch(() => null);
  results.mobile.aiDraftStatus = draftResp ? draftResp.status() : 'ERR';

  // 专题页：代码块、表格、反向链接、图谱
  await page.goto(BASE + '/developer/architecture/kotlin-runtime', { waitUntil: 'load' });
  await page.waitForTimeout(800);
  results.mobile.kotlinPage = (await page.title()).includes('Kotlin');
  results.mobile.codeBlocks = await page.locator('pre code').count();
  results.mobile.backlinksHeading = /Backlinks|反向链接/.test(await page.content());
  results.mobile.graphWidget = (await page.content()).includes('Global Graph');
  results.mobile.overflowKotlin = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

  await page.goto(BASE + '/player/gameplay/challenges', { waitUntil: 'load' });
  results.mobile.challengePageHasZenith = (await page.content()).includes('永恒挑战');

  // 原版翻译页：来源与许可必须可见
  await page.goto(BASE + '/player/original/ow-infinity', { waitUntil: 'load' });
  const trHtml = await page.content();
  results.mobile.translationHasLicense = trHtml.includes('CC BY-SA 4.0') && trHtml.includes('来源与许可');
  await page.goto(BASE + '/player/original/', { waitUntil: 'load' });
  const folderListing = page.locator('.page-listing');
  const noteProperties = page.locator('.note-properties');
  results.mobile.translationFolderListingHidden = (await folderListing.count()) === 0;
  results.mobile.translationPropertiesHidden =
    (await noteProperties.count()) === 0 ||
    await noteProperties.evaluate((el) => getComputedStyle(el).display === 'none');
  await page.goto(BASE + '/developer/build/agp', { waitUntil: 'load' });
  await page.waitForTimeout(800);
  results.mobile.codePre = await page.locator('pre').count();
  results.mobile.codeSpans = await page.locator('pre code span').count();
  results.mobile.tables = await page.locator('table').count();

  // 暗色模式
  await page.goto(BASE + '/developer/architecture/kotlin-runtime', { waitUntil: 'load' });
  await page.waitForTimeout(500);
  const beforeBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const darkBtn = page.locator('button[aria-label*="暗色"], button[aria-label*="dark" i]').first();
  if (await darkBtn.count()) {
    await darkBtn.click({ force: true }).catch(() => {});
    await page.waitForTimeout(800);
  }
  const afterBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  results.mobile.darkmodeToggled = beforeBg !== afterBg;
  results.mobile.bgBefore = beforeBg;
  results.mobile.bgAfter = afterBg;

  // 桌面可读性
  const desktop = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const dpage = await desktop.newPage();
  await dpage.goto(BASE + '/', { waitUntil: 'load' });
  await dpage.locator('.wiki-nav-group-label').first().waitFor({ state: 'attached', timeout: 10000 }).catch(() => {});
  results.desktop.topicGroups = await dpage.locator('.wiki-nav-group-label').allTextContents();
  results.desktop.title = await dpage.title();
  results.desktop.overflow = await dpage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  results.desktop.hasSearch = (await dpage.locator('input[type="search"], input[placeholder]').count()) > 0;
  for (const folder of FOLDER_PAGES) {
    const resp = await dpage.goto(BASE + folder.url, { waitUntil: 'load' });
    if (resp?.status() !== 200) results.errors.push('desktop-folder-http:' + folder.url);
    await checkFolder(dpage, folder, results.errors, 'desktop');
  }
  await checkLegacyBookmarks(page, results.errors, 'mobile');
  await checkLegacyBookmarks(dpage, results.errors, 'desktop');
  const assertionErrors = [...results.errors];
  results.errors.push(...consoleErrors);

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(results, null, 1));

  const bad = [...assertionErrors];
  if (!results.mobile.drawerInstant) bad.push('drawer-instant');
  if (!results.mobile.drawerClosedAfterLink) bad.push('drawer-link-close');
  if (!results.mobile.title.includes('反物质维度')) bad.push('title');
  if (results.mobile.overflow > 2) bad.push('mobile-overflow:' + results.mobile.overflow);
  if (!results.searches.length || results.searches.some((s) => s.hit !== true)) bad.push('search');
  if (results.categories.some((c) => !c.hit)) bad.push('category-labels');
  if (results.urls.some((u) => !u.ok)) bad.push('urls:' + results.urls.filter((u) => !u.ok).map((u) => u.url).join(','));
  if (results.archivedUrls.some((u) => !u.excluded)) bad.push('archived-url-leak:' + results.archivedUrls.filter((u) => !u.excluded).map((u) => `${u.url}=${u.status}`).join(','));
  if (results.mobile.aiDraftStatus !== 404) bad.push('ai-draft-public:' + results.mobile.aiDraftStatus);
  if (!results.mobile.translationHasLicense) bad.push('translation-license-block');
  if (!results.mobile.translationFolderListingHidden) bad.push('translation-folder-listing-visible');
  if (!results.mobile.translationPropertiesHidden) bad.push('translation-properties-visible');
  if (!results.mobile.kotlinPage) bad.push('kotlin-nav');
  if (!results.mobile.sidebar) bad.push('sidebar-missing');
  else {
    if (results.mobile.sidebar.items.map((i) => i.label).join('|') !== EXPECTED_SIDEBAR.join('|')) bad.push('sidebar-order');
    if (!results.mobile.sidebar.expanded) bad.push('sidebar-expanded');
    if (results.mobile.sidebar.items.some((i) => i.truncated)) bad.push('sidebar-truncated');
    if (!results.mobile.sidebar.items.some(i => i.label === '玩家专区' && i.inViewport)) bad.push('sidebar-visibility');
    if (!results.mobile.sidebar.scrollable || !results.mobile.sidebar.scrollIndependent) bad.push('sidebar-independent-scroll');
    for (const label of EXPECTED_GROUPS)
      if (!results.mobile.sidebar.groups.includes(label)) bad.push('missing-topic-group:' + label);
  }
  if (!results.mobile.sidebarCollapsed) bad.push('sidebar-collapse');
  if (!results.mobile.sidebarActive ||
    !results.mobile.sidebarActive.includes('/player/gameplay/challenges')) bad.push('sidebar-active');
  if (!results.mobile.motion || results.mobile.motion.progress || results.mobile.motion.smooth !== 'auto') bad.push('real-navigation-motion');
  if (!results.mobile.relatedNav) bad.push('related-navigation-missing');
  if (EXPECTED_GROUPS.some(label => !results.desktop.topicGroups.includes(label))) bad.push('desktop-topic-groups');
  if (!results.mobile.darkmodeToggled) bad.push('darkmode');
  if (results.mobile.frontendContract.tagLinks || results.mobile.frontendContract.tagLabels) bad.push('tag-index-leaked-in-explorer');
  if (results.mobile.frontendContract.emptyFolders) bad.push('empty-explorer-folder');
  if (results.mobile.frontendContract.progress && results.mobile.frontendContract.progress.display !== 'none') bad.push('navigation-progress-visible');
  if (results.mobile.frontendContract.transition && (results.mobile.frontendContract.transition.animation !== 'none' || !/none/.test(results.mobile.frontendContract.transition.transition))) bad.push('page-transition-active');
  if (!/system-ui/i.test(results.mobile.frontendContract.bodyFont)) bad.push('system-font-not-applied');
  if (consoleErrors.length > 3) bad.push('console-errors');
  console.log(JSON.stringify({ bad, results }, null, 1).slice(0, 6000));
  await browser.close();
  process.exit(bad.length ? 1 : 0);
}
run().catch((e) => {
  console.error('E2E FAIL', String(e).slice(0, 500));
  process.exit(2);
});
