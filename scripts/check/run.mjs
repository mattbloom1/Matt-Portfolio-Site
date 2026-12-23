#!/usr/bin/env node
/**
 * Site checks: serves the static build in ./out, opens it in Chromium and WebKit at 1440, 768, 390 and 375 wide,
 * and fails if a page doesn't load, throws a script error, never finishes its first layout, loads a broken
 * same-site file, or can be scrolled sideways, and if the browser's Back and Forward buttons leave the wrong page
 * on screen. Saves a screenshot of every page at every size.
 *
 *   npm run build && node scripts/check/run.mjs            (needs `playwright` and its browsers; CI installs them)
 *   CHECK_OUT=check-results  where screenshots + report.json go (default)
 *
 * CI (.github/workflows/checks.yml) runs this on every push and keeps the screenshots where Claude can read them.
 */
import { createServer } from 'node:http';
import { readFile, stat, mkdir, writeFile } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';
import { chromium, webkit } from 'playwright';

const ROOT = new URL('../../out/', import.meta.url).pathname;
const OUT = process.env.CHECK_OUT || 'check-results';
const WIDTHS = [1440, 768, 390, 375];
const HEIGHT = { 1440: 900, 768: 1024, 390: 844, 375: 812 };
const ENGINES = { chromium, webkit };
const SECTIONS = ['/', '/work/', '/posters/', '/experience/', '/photography/', '/about/'];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.mp4': 'video/mp4',
  '.woff2': 'font/woff2', '.pdf': 'application/pdf', '.txt': 'text/plain', '.xml': 'application/xml', '.ico': 'image/x-icon' };

/** Serves ./out the way Vercel does for this export: /path/ -> /path/index.html, unknown -> 404.html. */
function serve() {
  const server = createServer(async (req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
    for (const f of [path, join(path, 'index.html'), path + '.html']) {
      const file = join(ROOT, f);
      try {
        if ((await stat(file)).isFile()) {
          res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' });
          return res.end(await readFile(file));
        }
      } catch {}
    }
    res.writeHead(404, { 'Content-Type': TYPES['.html'] });
    res.end(await readFile(join(ROOT, '404.html')).catch(() => 'not found'));
  });
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok(server)));
}

async function routes() {
  const xml = await readFile(join(ROOT, 'sitemap.xml'), 'utf8');
  return [...xml.matchAll(/<loc>https?:\/\/[^/<]+([^<]*)<\/loc>/g)].map((m) => m[1] || '/');
}

const failures = [];
const shots = [];
const fail = (where, what) => { failures.push(`${where}: ${what}`); console.log(`  FAIL ${where}: ${what}`); };

/** Opens one page, waits for the stamp engine's first layout, runs the checks; returns the page for a screenshot. */
async function visit(context, base, path, where) {
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => {
    const u = new URL(r.url());
    if (u.origin === base && r.status() >= 400 && !u.pathname.startsWith('/api/') && !u.pathname.startsWith('/_vercel/'))
      fail(where, `${r.status()} for ${u.pathname}`);
  });
  const res = await page.goto(base + path, { waitUntil: 'load', timeout: 45000 }).catch((e) => fail(where, `did not load (${e.message.split('\n')[0]})`));
  if (res && res.status() !== 200) fail(where, `HTTP ${res.status()}`);
  const laidOut = await page.waitForFunction(() => !('boot' in document.documentElement.dataset), null, { timeout: 15000 }).then(() => true, () => false);
  if (!laidOut) fail(where, 'first layout never finished (html[data-boot] still set after 15s)');
  return { page, errors };
}

/** How far the page (or the box it scrolls in) can be pushed sideways, in px. */
const sidewaysBy = (page) => page.evaluate(() => {
  const inner = [...document.querySelectorAll('.content, .detail:not([hidden]), [data-check-scroller]')].map((el) => el.scrollWidth - el.clientWidth);
  window.scrollTo(10000, 0); const x = scrollX; window.scrollTo(0, 0);
  return Math.max(0, x, ...inner);
}).catch(() => 0);

/** What a visitor sees: 'home', a section's heading, or an open project's title. */
const onScreen = () => {
  const open = document.querySelector('.detail:not([hidden]) h1');
  if (open) return open.textContent.trim();
  return document.querySelector('.stage')?.dataset.state === 'page' ? document.querySelector('.panel-head h1')?.textContent.trim() : 'home';
};

/** Home -> Work -> a project -> About, then Back three times and Forward once: the page must follow the address bar. */
async function checkHistory(context, base, where) {
  const { page } = await visit(context, base, '/', where);
  const seen = [];
  const settle = async () => {
    await page.waitForTimeout(1800); // longest transition is about a second
    return `${new URL(page.url()).pathname} shows ${await page.evaluate(onScreen)}`;
  };
  try {
    await page.waitForTimeout(3000);
    seen.push(await settle());
    await page.locator('.stamp[data-id="work"]').click(); seen.push(await settle());
    await page.locator('.card').first().click(); seen.push(await settle());
    await page.goBack(); const list = await settle();
    if (list !== seen[1]) fail(where, `Back from a project: ${list}, expected ${seen[1]}`);
    await page.locator('.stamp[data-id="about"]').click(); seen.push(await settle());
    if (new Set(seen).size !== 4 || !/^\/ shows home$/.test(seen[0])) fail(where, `clicking through did not change the page (${seen.join('; ')})`);
    await page.goBack(); const work = await settle();
    if (work !== seen[1]) fail(where, `Back to Work: ${work}, expected ${seen[1]}`);
    await page.goBack(); const home = await settle();
    if (home !== seen[0]) fail(where, `Back to home: ${home}, expected ${seen[0]}`);
    await page.goForward(); const again = await settle();
    if (again !== seen[1]) fail(where, `Forward to Work: ${again}, expected ${seen[1]}`);
  } catch (e) { fail(where, `history check stopped (${e.message.split('\n')[0]})`); }
  await page.close();
}

const fileName = (path) => path === '/' ? 'home' : path.replace(/^\/|\/$/g, '').replace(/\//g, '--');

/** Scrolls through one open page, runs the layout checks on it and saves its screenshots. */
async function inspect(page, errors, where, base_, viewH) {
  // The page scrolls inside a panel (.content, or .detail on project pages), not the window. Find the biggest
  // scrolling box, step through it once so lazy images load, then check it and the window for sideways scroll.
  const box = await page.evaluate(() => {
    const els = [...document.querySelectorAll('*')].filter((e) => {
      const cs = getComputedStyle(e);
      return /(auto|scroll)/.test(cs.overflowY) && e.scrollHeight > e.clientHeight + 2 && e.clientWidth > innerWidth * 0.6 && e.getClientRects().length;
    });
    els.sort((a, b) => b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight);
    const el = els[0];
    if (el) el.setAttribute('data-check-scroller', '');
    return el ? { scrollH: el.scrollHeight, clientH: el.clientHeight, name: el.className || el.tagName } : null;
  }).catch(() => null);
  const scrollTo = (y) => page.evaluate((y) => {
    const el = document.querySelector('[data-check-scroller]');
    if (el) el.scrollTop = y; else window.scrollTo(0, y);
  }, y).catch(() => {});
  const scrollH = box ? box.scrollH : await page.evaluate(() => document.documentElement.scrollHeight);
  const clientH = box ? box.clientH : viewH;
  for (let y = 0; y < scrollH; y += clientH * 0.8) { await scrollTo(y); await page.waitForTimeout(150); }
  await scrollTo(0);
  await page.waitForTimeout(1500);
  // The home page's stamps fly in when it opens, and a slow machine can still be mid-flight here.
  // Wait until no stamp has moved for 250ms, so the shot shows where they land.
  const settled = await page.evaluate(async () => {
    const at = () => [...document.querySelectorAll('.stamp')]
      .map((s) => { const r = s.getBoundingClientRect(); return `${r.x.toFixed(1)},${r.y.toFixed(1)},${r.width.toFixed(1)},${r.height.toFixed(1)}`; }).join('|');
    const end = Date.now() + 10000;
    let last = at();
    while (Date.now() < end) {
      await new Promise((r) => setTimeout(r, 250));
      const now = at();
      if (now === last) return true;
      last = now;
    }
    return false;
  }).catch(() => true);
  if (!settled) fail(where, 'stamps still moving 10s after the page opened');
  const sideways = await sidewaysBy(page);
  if (sideways > 1) fail(where, `page scrolls sideways by ${sideways}px`);
  for (const e of errors) fail(where, `script error: ${e}`);
  // One shot per screenful (overlapping by 10%), at most 16, so long pages are seen top to bottom.
  const parts = Math.min(16, Math.max(1, Math.ceil((scrollH - clientH) / (clientH * 0.9)) + 1));
  for (let i = 0; i < parts; i++) {
    await scrollTo(Math.round(i * clientH * 0.9));
    await page.waitForTimeout(i ? 500 : 0);
    const file = parts === 1 ? `${base_}.jpg` : `${base_}-${i + 1}.jpg`;
    await page.screenshot({ path: join(OUT, file), type: 'jpeg', quality: 70, timeout: 60000 })
      .then(() => shots.push(file), (e) => fail(where, `screenshot failed (${e.message.split('\n')[0]})`));
  }
}

/** Posters: a pile opens on a tap, its posters open in the viewer as a set of their own, and the button piles them up again. */
async function checkStacks(context, base, where, base_) {
  const { page, errors } = await visit(context, base, '/posters/', where);
  const stacks = page.locator('.pstack');
  const shoot = async (tag) => {
    const file = `${base_}-${tag}.jpg`;
    await page.screenshot({ path: join(OUT, file), type: 'jpeg', quality: 80, timeout: 60000 });
    shots.push(file);
  };
  const toTop = async () => { await stacks.first().evaluate((el) => el.closest('.roll').scrollIntoView()); await page.waitForTimeout(900); };
  try {
    await page.waitForTimeout(1500);
    await toTop(); await shoot('stacks-closed');
    const n = await stacks.count();
    for (let i = 0; i < n; i++) {
      const stack = stacks.nth(i), button = stack.locator('.pstack-btn'), total = await stack.locator('img').count();
      if (i % 2) await stack.locator('.pstack-top img').click(); // a tap on the pile itself
      else { await button.focus(); await page.keyboard.press('Enter'); }
      await page.waitForTimeout(1200);
      if (await button.getAttribute('aria-expanded') !== 'true') fail(where, `stack ${i + 1} did not open`);
      if (await page.locator('.lb:not([hidden])').count()) fail(where, `opening stack ${i + 1} also opened the viewer`);
      const cells = await stack.locator('.gimg').evaluateAll((els) => els.map((el) => { const r = el.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)}`; }));
      if (new Set(cells).size !== total) fail(where, `stack ${i + 1} opened with posters on top of each other (${cells.join(' ')})`);
      await stack.locator('.gimg img').last().click();
      await page.waitForTimeout(600);
      const cap = await page.locator('.lb-cap').textContent();
      if (!cap?.endsWith(`${total} / ${total}`)) fail(where, `viewer in stack ${i + 1} reads "${cap}", expected ${total} / ${total}`);
      if (i === n - 1) await shoot('stacks-viewer');
      await page.keyboard.press('Escape');
    }
    await toTop(); await shoot('stacks-open');
    const sideways = await sidewaysBy(page);
    if (sideways > 1) fail(where, `open stacks scroll sideways by ${sideways}px`);
    await stacks.last().locator('.gimg').last().scrollIntoViewIfNeeded(); await page.waitForTimeout(600); await shoot('stacks-open-end');
    for (let i = n - 1; i >= 0; i--) await stacks.nth(i).locator('.pstack-btn').click();
    await page.waitForTimeout(900);
    if (await page.locator('.pstack.open').count()) fail(where, 'a stack did not close again');
  } catch (e) { fail(where, `stack check stopped (${e.message.split('\n')[0]})`); }
  for (const e of errors) fail(where, `script error: ${e}`);
  await page.close();
}

async function main() {
  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}`;
  const all = await routes();
  const project = all.find((p) => /^\/work\/[^/]+\/$/.test(p));
  const pages = project ? [...SECTIONS, project] : SECTIONS;
  await mkdir(OUT, { recursive: true });

  for (const [name, engine] of Object.entries(ENGINES)) {
    const browser = await engine.launch();
    for (const w of WIDTHS) {
      const phone = w < 500;
      const context = await browser.newContext({ viewport: { width: w, height: HEIGHT[w] }, deviceScaleFactor: 1,
        hasTouch: phone, isMobile: phone && name === 'chromium', locale: 'en-US', timezoneId: 'America/Denver' });
      // Same theme every run (the site picks night after 7pm by the visitor's clock).
      await context.addInitScript(() => { try { localStorage.setItem('theme.v1', 'day'); } catch {} });
      for (const path of pages) {
        const where = `${name} ${w} ${path}`;
        console.log(where);
        const { page, errors } = await visit(context, base, path, where);
        await inspect(page, errors, where, `${name}-${w}-${fileName(path)}`, HEIGHT[w]);
        await page.close();
      }
      if (w === 1440 || w === 390) { console.log(`${name} ${w} back and forward`); await checkHistory(context, base, `${name} ${w} back and forward`); }
      console.log(`${name} ${w} poster stacks`); await checkStacks(context, base, `${name} ${w} poster stacks`, `${name}-${w}-posters`);
      await context.close();
    }
    // Every other page on the site, widest and narrowest, four at a time.
    if (name === 'chromium') {
      for (const w of [1440, 375]) {
        const context = await browser.newContext({ viewport: { width: w, height: HEIGHT[w] }, hasTouch: w < 500, isMobile: w < 500, locale: 'en-US', timezoneId: 'America/Denver' });
        await context.addInitScript(() => { try { localStorage.setItem('theme.v1', 'day'); } catch {} });
        const queue = all.filter((p) => !pages.includes(p));
        await Promise.all([1, 2, 3, 4].map(async () => {
          for (let path; (path = queue.shift());) {
            const where = `${name} ${w} ${path}`;
            console.log(where);
            const { page, errors } = await visit(context, base, path, where);
            await inspect(page, errors, where, `${name}-${w}-${fileName(path)}`, HEIGHT[w]);
            await page.close();
          }
        }));
        await context.close();
      }
    }
    await browser.close();
  }
  server.close();

  const report = { sha: process.env.GITHUB_SHA || null, branch: process.env.GITHUB_REF_NAME || null, ok: failures.length === 0,
    pages, widths: WIDTHS, engines: Object.keys(ENGINES), checkedRoutes: all.length, failures, screenshots: shots };
  await writeFile(join(OUT, 'report.json'), JSON.stringify(report, null, 2));
  console.log(`\n${shots.length} screenshots, ${all.length} routes, ${failures.length} failures`);
  if (failures.length) process.exit(1);
}

main().catch((e) => { console.error(e); process.exit(1); });
