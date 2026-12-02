// Minimal smoke test for the built dist/ (THU FOODVERSE phase 1).
// Prerequisites (NOT installed by this script):
//   npm i -D playwright-core   (or: npx playwright --version, then install a browser)
//   A Chromium/Chrome binary, e.g. via `npx playwright install chromium`
//     (on this VM 2026-12-02 the Playwright CDN download kept dropping at ~90% /
//      ECONNRESET, so the 199.3 MiB Chrome-for-Testing zip was fetched with curl
//      instead and unpacked to ~/workspace/smoke-chromium/chrome-linux64/chrome).
// Usage:
//   CHROME_PATH=/path/to/chrome BASE_URL=http://127.0.0.1:4173/ node tests/smoke.mjs
//   (serve dist/ first, e.g. `npm run preview -- --port 4173` or any static server)
//   SMOKE_OUT=/path/to/dir controls where screenshots go (default ./smoke-out).
// Checks, for a mobile viewport (390x844, touch) and a desktop viewport
// (1280x800): page loads (HTTP 200), hero-pick screen shows 6 heroes, picking
// 3 enables Start, Start opens the arena with a visible canvas and a non-empty
// HUD, and no uncaught page error occurs during 3 s of the render loop.
// Exit 0 = all checks passed in both viewports; exit 1 = any check failed.
// WebGL is NOT asserted: headless SwiftShader rendering is environment
// dependent, so a missing WebGL context is reported, not treated as fatal.
import { chromium } from 'playwright-core';
import fs from 'node:fs';

const CHROME_PATH = process.env.CHROME_PATH;
if (!CHROME_PATH) {
  console.error('CHROME_PATH env var is required (path to a chrome/chromium binary).');
  process.exit(2);
}
const BASE_URL = process.env.BASE_URL ?? 'http://127.0.0.1:4173/';
const OUT = process.env.SMOKE_OUT ?? './smoke-out';
fs.mkdirSync(OUT, { recursive: true });

const VIEWPORTS = [
  { name: 'mobile', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  { name: 'desktop', viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false },
];

const failures = [];
const notes = [];
function check(viewport, label, ok, detail = '') {
  console.log(`[${viewport}] ${ok ? 'PASS' : 'FAIL'} ${label}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures.push(`${viewport}: ${label} ${detail}`);
}

const browser = await chromium.launch({
  executablePath: CHROME_PATH,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader'],
});
try {
  for (const v of VIEWPORTS) {
    const pageErrors = [];
    const consoleErrors = [];
    const context = await browser.newContext({
      viewport: v.viewport, isMobile: v.isMobile, hasTouch: v.hasTouch,
    });
    const page = await context.newPage();
    page.on('pageerror', (e) => pageErrors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
    try {
      const resp = await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
      check(v.name, 'page loads', !!resp && resp.status() === 200, `HTTP ${resp?.status()}`);
      check(v.name, 'title mentions FOODVERSE', (await page.title()).includes('FOODVERSE'), await page.title());
      await page.waitForSelector('#heroes button', { timeout: 10000 });
      const heroCount = await page.locator('#heroes button').count();
      check(v.name, 'hero pick shows 6 heroes', heroCount === 6, `count=${heroCount}`);
      const startDisabledBefore = await page.locator('#start').isDisabled();
      check(v.name, 'start disabled before picking 3', startDisabledBefore === true);
      for (let i = 0; i < 3; i++) await page.locator('#heroes button').nth(i).click();
      check(v.name, 'start enabled after picking 3', (await page.locator('#start').isDisabled()) === false);
      await page.locator('#start').click();
      await page.waitForSelector('#arena:not([hidden])', { timeout: 10000 });
      const canvasBox = await page.locator('#scene').boundingBox();
      check(v.name, 'arena canvas visible', !!canvasBox && canvasBox.width > 0 && canvasBox.height > 0,
        canvasBox ? `${Math.round(canvasBox.width)}x${Math.round(canvasBox.height)}` : 'no box');
      await page.waitForTimeout(3000);
      const hud = (await page.locator('#hud').textContent())?.trim() ?? '';
      check(v.name, 'HUD shows battle state', hud.length > 0, hud.slice(0, 80));
      const webgl = await page.evaluate(() => {
        const c = document.querySelector('#scene');
        if (!c) return 'no-canvas';
        const gl = c.getContext('webgl2') || c.getContext('webgl');
        return gl ? 'ok' : 'unavailable';
      });
      if (webgl !== 'ok') notes.push(`${v.name}: WebGL context ${webgl} (reported, not fatal)`);
      console.log(`[${v.name}] NOTE WebGL context: ${webgl}; HUD: ${hud.slice(0, 80)}`);
      check(v.name, 'no uncaught page errors in 3 s', pageErrors.length === 0, pageErrors.join(' | '));
      if (consoleErrors.length > 0) {
        console.log(`[${v.name}] console errors (${consoleErrors.length}):`);
        for (const e of consoleErrors.slice(0, 5)) console.log(`  - ${e.slice(0, 300)}`);
        notes.push(`${v.name}: ${consoleErrors.length} console error(s)`);
      }
      await page.screenshot({ path: `${OUT}/smoke-${v.name}.png` });
    } catch (e) {
      check(v.name, 'smoke flow completed', false, String(e).slice(0, 300));
      try { await page.screenshot({ path: `${OUT}/smoke-${v.name}-failed.png` }); } catch { /* ignore */ }
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}

console.log(`\nSMOKE RESULT: ${failures.length === 0 ? 'PASS' : 'FAIL'} (${failures.length} failure(s))`);
for (const n of notes) console.log(`NOTE: ${n}`);
for (const f of failures) console.log(`FAILURE: ${f}`);
process.exit(failures.length === 0 ? 0 : 1);
