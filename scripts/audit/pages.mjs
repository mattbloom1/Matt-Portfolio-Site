import * as pw from 'playwright';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { serve, routes, HEIGHT, slug, sheet } from './lib.mjs';
const { ENGINE = 'chromium', W = '1440', THEME = 'day', REDUCE = '' } = process.env;
const w = +W, phone = w < 500, OUT = 'audit-out';
const tag = `${ENGINE}-${w}${THEME === 'night' ? '-night' : ''}${REDUCE ? '-reduce' : ''}`;
const axeSrc = await readFile('node_modules/axe-core/axe.min.js', 'utf8').catch(() => '');
await mkdir(OUT, { recursive: true });
const server = await serve(); const base = `http://127.0.0.1:${server.address().port}`;
const browser = await pw[ENGINE].launch();
const rep = {};
for (const path of [...(await routes()), '/nope/']) {
  const r = rep[path] = { console: [], errors: [], http: [], failed: [] };
  const ctx = await browser.newContext({ viewport: { width: w, height: HEIGHT[w] }, hasTouch: phone || w === 768, isMobile: phone && ENGINE === 'chromium', reducedMotion: REDUCE ? 'reduce' : 'no-preference', locale: 'en-US', timezoneId: 'America/Denver' });
  await ctx.addInitScript((t) => { try { localStorage.setItem('theme.v1', t); } catch {}
    window.__cls = 0; window.__shifts = [];
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) { if (!e.hadRecentInput) { window.__cls += e.value; window.__shifts.push([+e.value.toFixed(4), Math.round(e.startTime), e.sources?.map((s) => s.node?.className || s.node?.nodeName).slice(0, 3)]); } } }).observe({ type: 'layout-shift', buffered: true }); } catch {}
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp = [Math.round(e.startTime), e.element?.className || e.element?.nodeName, e.url?.slice(-60)]; }).observe({ type: 'largest-contentful-paint', buffered: true }); } catch {}
  }, THEME);
  const page = await ctx.newPage();
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) r.console.push(`${m.type()}: ${m.text().slice(0, 300)} @${(m.location().url || '').slice(0, 90)}`); });
  page.on('pageerror', (e) => r.errors.push(e.message));
  page.on('response', (s) => { if (s.status() >= 400) r.http.push(`${s.status()} ${s.url().slice(0, 140)}`); });
  page.on('requestfailed', (q) => r.failed.push(`${q.failure()?.errorText} ${q.url().slice(0, 140)}`));
  let bytes = 0; page.on('response', async (s) => { try { bytes += (await s.body()).length; } catch {} });
  await page.goto(base + path, { waitUntil: 'load' }).catch((e) => r.errors.push('goto ' + e.message));
  await page.waitForFunction(() => !('boot' in document.documentElement.dataset), null, { timeout: 15000 }).catch(() => r.errors.push('boot never finished'));
  await page.waitForTimeout(path === '/experience/' ? 5000 : 2200);
  r.initialKB = Math.round(bytes / 1024);
  r.cls = await page.evaluate(() => [+(window.__cls || 0).toFixed(4), window.__shifts.slice(0, 8)]); r.lcp = await page.evaluate(() => window.__lcp);
  const box = await page.evaluate(() => {
    const els = [...document.querySelectorAll('*')].filter((e) => { const cs = getComputedStyle(e); return /(auto|scroll)/.test(cs.overflowY) && e.scrollHeight > e.clientHeight + 2 && e.clientWidth > innerWidth * 0.6 && e.getClientRects().length && !e.closest('[inert]'); });
    els.sort((a, b) => (b.classList.contains('detail') ? 1 : 0) - (a.classList.contains('detail') ? 1 : 0) || b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight);
    const el = els[0]; if (el) el.setAttribute('data-s', ''); return el ? { sh: el.scrollHeight, ch: el.clientHeight, n: el.className } : null; });
  const go = (y) => page.evaluate((y) => { const e = document.querySelector('[data-s]'); if (e) e.scrollTop = y; else scrollTo(0, y); }, y);
  const settle = async () => { await page.evaluate(() => Promise.race([new Promise((ok) => setTimeout(ok, 4000)), Promise.all([...document.images].filter((i) => { const b = i.getBoundingClientRect(); return b.bottom > -100 && b.top < innerHeight + 100 && b.width; }).map((i) => i.complete ? 0 : new Promise((ok) => { i.onload = i.onerror = ok; })))])); await page.waitForTimeout(450); };
  const ch = box ? box.ch : HEIGHT[w]; const bufs = []; let y = 0, n = 0;
  const MAX = path === '/photography/' ? 36 : 30;
  while (n < MAX) { await go(y); await settle(); bufs.push(await page.screenshot({ type: 'jpeg', quality: 82 })); n++;
    const sh = await page.evaluate(() => { const e = document.querySelector('[data-s]'); return e ? e.scrollHeight : document.documentElement.scrollHeight; });
    if (y + ch >= sh - 2) break; y = Math.min(y + Math.round(ch * (path === '/photography/' ? 1.6 : .92)), sh - ch); }
  r.screens = n; r.height = box?.sh; r.finalCls = await page.evaluate(() => +(window.__cls || 0).toFixed(4));
  Object.assign(r, await page.evaluate(() => {
    const vis = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[inert]'); };
    const id = (e) => `${e.nodeName.toLowerCase()}.${String(e.className?.baseVal ?? e.className).split(' ').join('.')}`.slice(0, 60);
    const o = {};
    o.brokenImgs = [...document.images].filter((i) => vis(i) && i.complete && !i.naturalWidth).map((i) => i.currentSrc || i.src);
    o.noAlt = [...document.images].filter((i) => !i.hasAttribute('alt')).map((i) => i.src);
    o.upscaled = [...document.images].filter((i) => vis(i) && i.complete && i.naturalWidth && i.getBoundingClientRect().width > i.naturalWidth * 1.05 && !/svg/.test(i.currentSrc)).map((i) => `${i.currentSrc.split('/').slice(-3).join('/')} ${i.naturalWidth}->${Math.round(i.getBoundingClientRect().width)}`).slice(0, 10);
    o.links = [...new Set([...document.querySelectorAll('a[href]')].map((a) => a.href))];
    o.headings = [...document.querySelectorAll('h1,h2,h3,h4')].filter((h) => h.getClientRects().length && !h.closest('[inert]')).map((h) => h.nodeName + ' ' + h.textContent.trim().slice(0, 50)).slice(0, 40);
    const sc = document.querySelector('[data-s]') || document.documentElement;
    o.sideways = sc.scrollWidth - sc.clientWidth;
    o.offscreen = [...sc.querySelectorAll('*')].filter((e) => { if (!vis(e) || e.closest('.fs-track,.things-pop,.hp,svg,canvas')) return false; const b = e.getBoundingClientRect(); return b.right > innerWidth + 1 || b.left < -1; }).map((e) => `${id(e)} ${Math.round(e.getBoundingClientRect().left)}..${Math.round(e.getBoundingClientRect().right)}`).slice(0, 8);
    o.small = {}; const tw = document.createTreeWalker(document.body, 4);
    while (tw.nextNode()) { const e = tw.currentNode.parentElement; if (!tw.currentNode.data.trim() || !e || !vis(e) || /SCRIPT|STYLE|NOSCRIPT/.test(e.nodeName)) continue; const fs = parseFloat(getComputedStyle(e).fontSize); if (fs < 12) o.small[`${id(e)} ${fs}px`] = tw.currentNode.data.trim().slice(0, 30); }
    o.taps = innerWidth < 800 ? [...document.querySelectorAll('a,button,[role=button],input:not(.hp),summary')].filter((e) => vis(e)).map((e) => { let b = e.getBoundingClientRect(), W = b.width, H = b.height; for (const p of ['::before', '::after']) { const s = getComputedStyle(e, p); if (s.content !== 'none' && s.position === 'absolute') { W = Math.max(W, parseFloat(s.width) || 0); H = Math.max(H, parseFloat(s.height) || 0); } } return [id(e), Math.round(W), Math.round(H), e.textContent.trim().slice(0, 20)]; }).filter((x) => x[1] < 40 || x[2] < 40).map((x) => x.join(' ')).filter((v, i, a) => a.indexOf(v) === i).slice(0, 15) : [];
    o.meta = { title: document.title, desc: document.querySelector('meta[name=description]')?.content, canon: document.querySelector('link[rel=canonical]')?.href, og: document.querySelector('meta[property="og:image"]')?.content };
    return o; }));
  if (axeSrc) { try { await go(0); await page.waitForTimeout(400); await page.evaluate(axeSrc); r.axe = await page.evaluate(async () => (await window.axe.run(document, { resultTypes: ['violations'], runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] })).violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, ex: v.nodes.slice(0, 5).map((x) => x.target.join(' ') + ' | ' + (x.any[0]?.message || x.failureSummary || '').slice(0, 170)) }))); } catch (e) { r.axe = String(e).slice(0, 200); } }
  const dense = path === '/photography/';
  const [cols, tw, per] = w === 1440 ? (dense ? [4, 460, 12] : [2, 900, 4]) : w === 768 ? (dense ? [6, 300, 12] : [4, 460, 4]) : (dense ? [9, 200, 18] : [6, 320, 6]);
  for (let i = 0; i < bufs.length; i += per) { const c = bufs.slice(i, i + per); await sheet(browser, c, join(OUT, `${tag}_${slug(path)}_${1 + i / per}.jpg`), Math.min(cols, c.length), tw); }
  console.log(tag, path, n, r.errors.length, r.console.length);
  await ctx.close();
}
await writeFile(join(OUT, `${tag}.json`), JSON.stringify(rep, null, 1));
await browser.close(); server.close();
