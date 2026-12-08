// R129 Web 手机视口 smoke：本地静态服务 + Playwright Chromium 手机视口访问与首屏检查
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import path from 'node:path';

const WEB = 'C:\\Users\\Oreki\\AD-Oreki-Edition\\网页端';
const OUT = 'C:\\Users\\Oreki\\AD-Oreki-Edition\\reports\\R129\\evidence';
const require = createRequire(WEB + '\\');
const { chromium } = require('playwright');

const PORT = 8099;
const server = spawn(process.execPath, [path.join(WEB, 'serve.mjs'), String(PORT)], { cwd: WEB, stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await sleep(2500);

const ua = 'Mozilla/5.0 (Linux; Android 16; Pixel 6) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36';
let result = { ok: false };
const browser = await chromium.launch({ headless: true });
try {
  const ctx = await browser.newContext({
    viewport: { width: 411, height: 823 },
    deviceScaleFactor: 2.625,
    isMobile: true,
    hasTouch: true,
    userAgent: ua,
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

  const resp = await page.goto(`http://127.0.0.1:${PORT}/index.html`, { waitUntil: 'load', timeout: 60000 });
  await sleep(4000);
  const info = await page.evaluate(() => ({
    title: document.title,
    bodyText: document.body.innerText.slice(0, 400).replace(/\s+/g, ' '),
    width: window.innerWidth,
    dpr: window.devicePixelRatio,
    canvasCount: document.querySelectorAll('canvas').length,
    visibleButtons: [...document.querySelectorAll('button')].filter((b) => b.offsetParent !== null).length,
  }));
  await page.screenshot({ path: path.join(OUT, 'web-mobile-smoke.png') });
  result = { ok: resp.ok(), status: resp.status(), ...info, errors: errors.slice(0, 8) };
} finally {
  await browser.close();
  server.kill();
}
console.log(JSON.stringify(result, null, 2));
