#!/usr/bin/env node
/**
 * The EuroVan page is one live 3D page in a frame (`live` in src/lib/seed.ts), so it gets a check of its own: this opens it from
 * the Work page with 3D drawn in software, turns the van, lowers its roof, looks at the inside and the pieces, and leaves by
 * Close, Next and Back.
 * It fails if the van doesn't load or answer, if dragging it moves the page, if it is still running once the project is
 * closed, or if the game is showing. Drawing 3D without a graphics card is slow, so it runs beside run.mjs as its own job.
 *
 *   npm run build && node scripts/check/van.mjs [chromium-1440 ...]   (every size when none is named; CI runs one a job)
 *   CHECK_OUT=van-results   where the screenshots + report.json go (default)
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium, webkit } from 'playwright';
import { serve } from './serve.mjs';

const OUT = process.env.CHECK_OUT || 'van-results';
const HEIGHT = { 1440: 900, 768: 1024, 390: 844, 375: 667 };
const ENGINES = { chromium, webkit };
const SIZES = process.argv.length > 2 ? process.argv.slice(2) : ['chromium-1440', 'chromium-768', 'chromium-390', 'chromium-375', 'webkit-1440', 'webkit-390', 'webkit-375'];
const SLOW = 240000; // under one frame a second is normal here
const PAGE = '/work/eurovan/';
const failures = [];
const notes = [];
const shots = [];

async function check(browser, name, w, h, base) {
  const where = `${name} ${w}`;
  const fail = (what) => { failures.push(`${where}: ${what}`); console.log(`  FAIL ${where}: ${what}`); };
  const phone = w < 500;
  const context = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 1000, isMobile: phone && name === 'chromium', locale: 'en-US', timezoneId: 'America/Denver' });
  await context.addInitScript(() => { try { localStorage.setItem('theme.v1', 'day'); } catch {} });
  const page = await context.newPage();
  page.setDefaultTimeout(SLOW);
  page.on('pageerror', (e) => fail(`script error: ${e.message}`));
  const shoot = async (tag) => {
    const file = `${name}-${w}-${tag}.jpg`;
    await page.screenshot({ path: join(OUT, file), type: 'jpeg', quality: 82, timeout: SLOW }); shots.push(file);
  };
  const frames = () => page.locator('iframe').count();
  const path = () => new URL(page.url()).pathname;
  const open = async () => { await page.locator('.card[data-detail="d-eurovan"]').click(); return (await page.waitForSelector('#d-eurovan iframe', { state: 'attached' })).contentFrame(); };
  try {
    await page.goto(`${base}/work/`, { waitUntil: 'load' });
    await page.waitForFunction(() => !('boot' in document.documentElement.dataset));
    if (await frames()) fail('the van is already running on the Work page');
    const van = await open();
    await van.waitForFunction(() => { const no = document.querySelector('#nogl'); return (window.van && !window.van.busy) || (no && !no.hidden); });
    if (await van.evaluate(() => !document.querySelector('#nogl').hidden)) { await shoot('no-3d'); throw new Error('this browser could not draw the van'); }
    const settle = (n) => van.evaluate((k) => new Promise((done) => { const f = () => (--k < 0 ? done() : requestAnimationFrame(f)); f(); }), n);
    // the roof goes up and the camera comes in before anything is pressed
    await van.waitForFunction(() => { const { E } = window.van, { open, goal } = E.van; return goal.PopTop === 1 && open.PopTop === 1 && open.Slider === 1 && !E.blend; });
    await settle(6);
    await shoot('open');

    const box = await page.locator('#d-eurovan iframe').boundingBox();
    const bar = await page.locator('#d-eurovan .detail-steps').boundingBox();
    if (box.x || box.y || Math.abs(box.width - w) > 1 || Math.abs(box.y + box.height - bar.y) > 1 || Math.abs(bar.y + bar.height - h) > 1) fail(`the van does not fill the page above the bar (${JSON.stringify({ box, bar })})`);
    const game = await van.evaluate(() => document.documentElement.outerHTML.match(/campsite|camping|raccoon|data-go="play"/gi) || []);
    if (game.length) fail(`the game is showing: ${game.join(', ')}`);

    // From here on, a smaller picture and no glides between views: without a graphics card each frame takes seconds.
    await van.evaluate(() => { const { E } = window.van; E.scale = innerWidth > 1000 ? 0.5 : 0.7; E.resize(); window.van.calm = true; });
    const press = (l) => l[w < 1000 ? 'tap' : 'click']();
    await van.waitForFunction(() => window.van.view.marks.some((m) => m.on && m.act === 'PopTop'));
    const roof = await van.evaluate(() => { const m = window.van.view.marks.find((k) => k.on && k.act === 'PopTop'); return [m.x, m.y]; });
    if (w < 1000) await page.touchscreen.tap(...roof); else await page.mouse.click(...roof);
    await settle(4);
    if (await van.evaluate(() => window.van.E.van.goal.PopTop) !== 0) fail('pressing the roof did not lower it');

    // Turn the van: a finger on touch screens, the mouse elsewhere. The page itself must stay where it is.
    const look = () => van.evaluate(() => { const { yaw, pitch } = window.van.orbit.now; return { yaw, pitch }; });
    const was = await look();
    const [x, y] = [w / 2, box.height * 0.6];
    if (w < 1000 && name === 'chromium') {
      const cdp = await context.newCDPSession(page);
      const touch = (type, dx, dy) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: x + dx, y: y + dy }] });
      await touch('touchStart', 0, 0);
      for (let i = 1; i <= 8; i++) { await touch('touchMove', i * 12, i * -22); await settle(1); }
      await touch('touchEnd');
    } else {
      await page.mouse.move(x, y); await page.mouse.down();
      for (let i = 1; i <= 8; i++) { await page.mouse.move(x + i * 14, y - i * 10); await settle(1); }
      await page.mouse.up();
    }
    await settle(8);
    const now = await look();
    notes.push(`${where}: turned from ${was.yaw.toFixed(2)}, ${was.pitch.toFixed(2)} to ${now.yaw.toFixed(2)}, ${now.pitch.toFixed(2)}`);
    if (Math.abs(now.yaw - was.yaw) < 0.05) fail('dragging did not turn the van');
    if (Math.abs(now.pitch - was.pitch) < 0.05) fail('dragging up did not tilt the view');
    const moved = await page.evaluate(() => [scrollX, scrollY, ...[...document.querySelectorAll('.content, #d-eurovan')].map((e) => e.scrollTop)]);
    if (moved.some((n, i) => n && i !== 2)) fail(`dragging the van scrolled the page (${moved})`); // the third is where the Work list was left
    await shoot('turned');

    for (const view of ['inside', 'pieces']) {
      await press(van.locator(`[data-go="${view}"]`));
      await van.waitForFunction((v) => window.van.mode === v && !window.van.busy, view);
      await settle(view === 'pieces' ? 40 : 14); // the pieces drift into place
      await shoot(view);
    }
    // Escape inside the van leads back to the outside of it, not out of the project.
    await van.locator('#stage').press('Escape');
    await van.waitForFunction(() => window.van.mode === 'outside');
    if (path() !== PAGE) fail(`Escape inside the van went to ${path()}`);

    await page.locator('#d-eurovan [data-close]').click();
    await page.waitForURL('**/work/');
    if (await frames()) fail('the van is still running after Close');
    await open();
    await page.locator('#d-eurovan .next').click();
    if (await frames()) fail('the van is still running after Next');
    if (path() === PAGE || !/^\/work\/.+/.test(path())) fail(`Next went to ${path()}`);
    await page.goBack(); await page.waitForURL('**/work/');
    await open(); await page.goBack(); await page.waitForTimeout(1000);
    if (path() !== '/work/' || await frames()) fail(`Back from the van: ${path()}, ${await frames()} frames`);
  } catch (e) { fail(`stopped (${e.message.split('\n')[0]})`); await shoot('stopped').catch(() => {}); }
  await context.close();
}

const server = await serve();
const base = `http://127.0.0.1:${server.address().port}`;
await mkdir(OUT, { recursive: true });
for (const size of SIZES) {
  const [name, w] = [size.split('-')[0], Number(size.split('-')[1])];
  const browser = await ENGINES[name].launch(name === 'chromium' ? { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } : {});
  const t = Date.now();
  await check(browser, name, w, HEIGHT[w], base);
  console.log(`${size}: ${Math.round((Date.now() - t) / 1000)}s`);
  await browser.close();
}
server.close();
await writeFile(join(OUT, 'report.json'), JSON.stringify({ sha: process.env.GITHUB_SHA || null, branch: process.env.GITHUB_REF_NAME || null, ok: !failures.length, failures, notes, screenshots: shots }, null, 2));
console.log(`\n${shots.length} screenshots, ${failures.length} failures\n${notes.join('\n')}`);
process.exit(failures.length ? 1 : 0);
