/* Cold loads frame by frame, on a slow connection, plus a walk through the interactions. */
import { chromium, webkit } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { serve, HEIGHT, slug, sheet } from './lib.mjs';
const OUT = 'audit-out'; await mkdir(OUT, { recursive: true });
const server = await serve(); const base = `http://127.0.0.1:${server.address().port}`; const log = {};
const E = process.env.E, W = +process.env.W, PART = process.env.PART;
for (const [name, eng] of [['chromium', chromium], ['webkit', webkit]].filter(([n]) => n === E)) {
  const browser = await eng.launch();
  if (PART === 'cold') for (const w of [W]) for (const path of ['/', '/work/', '/work/le-reve/', '/about/', '/photography/', '/experience/']) {
    const ctx = await browser.newContext({ viewport: { width: w, height: HEIGHT[w] }, hasTouch: w < 500, isMobile: w < 500 && name === 'chromium' });
    await ctx.addInitScript(() => { try { localStorage.setItem('theme.v1', 'day'); } catch {} });
    const page = await ctx.newPage();
    const bufs = [], labels = []; const t0 = Date.now();
    if (name === 'chromium') {
      const cdp = await ctx.newCDPSession(page);
      await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 80, downloadThroughput: 500 * 1024, uploadThroughput: 200 * 1024 });
      cdp.on('Page.screencastFrame', (f) => { cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); bufs.push(Buffer.from(f.data, 'base64')); labels.push(`${Date.now() - t0}ms`); });
      await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 60, everyNthFrame: 1, maxWidth: w, maxHeight: HEIGHT[w] });
      page.goto(base + path).catch(() => {}); await page.waitForTimeout(6500);
      await cdp.send('Page.stopScreencast').catch(() => {});
    } else {
      page.goto(base + path, { waitUntil: 'commit' }).catch(() => {});
      while (Date.now() - t0 < 4000) { try { bufs.push(await page.screenshot({ type: 'jpeg', quality: 60, timeout: 2000 })); labels.push(`${Date.now() - t0}ms`); } catch {} }
    }
    // keep up to 24 frames: all distinct early ones, evenly thinned
    const uniq = bufs.map((b, i) => [b, labels[i]]).filter(([b], i) => i === 0 || !b.equals(bufs[i - 1]));
    const step = Math.max(1, uniq.length / 24); const pick = []; for (let i = 0; i < uniq.length; i += step) pick.push(uniq[Math.floor(i)]); pick.push(uniq[uniq.length - 1]);
    log[`${name} ${w} ${path}`] = { frames: uniq.length, last: uniq.at(-1)?.[1] };
    await sheet(browser, pick.map((x) => x[0]), `${OUT}/cold-${name}-${w}_${slug(path)}.jpg`, w === 1440 ? 5 : 9, w === 1440 ? 360 : 200, 72, pick.map((x) => x[1]));
    console.log(name, w, path, uniq.length); await ctx.close();
  }
  // interactions
  if (PART === 'walk') for (const w of [W]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: HEIGHT[w] }, hasTouch: w < 500, isMobile: w < 500 && name === 'chromium' });
    await ctx.addInitScript(() => { try { localStorage.setItem('theme.v1', 'day'); } catch {} });
    const page = await ctx.newPage(); page.setDefaultTimeout(8000); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
    const S = [], L = []; const snap = async (l) => { try { S.push(await page.screenshot({ type: 'jpeg', quality: 72 })); L.push(l); } catch (e) { errs.push(l + ' ' + e.message.slice(0, 80)); } };
    const step = async (l, f, wait = 900) => { try { await f(); await page.waitForTimeout(wait); } catch (e) { errs.push(`${l}: ${e.message.split('\n')[0]}`); } await snap(l + ' ' + new URL(page.url()).pathname); console.log(l); };
    await page.goto(base + '/'); await page.waitForTimeout(3000); await snap('home');
    const focus = []; for (let i = 0; i < 18; i++) { await page.keyboard.press('Tab'); focus.push(await page.evaluate(() => { const a = document.activeElement; return `${a.nodeName} ${a.id || a.className} ${a.getAttribute('aria-label') || a.textContent.trim().slice(0, 20)}`; })); if (i === 1) await snap('focus 2'); }
    log[`${name} ${w} focus home`] = focus;
    if (w === 1440) await step('hover things', () => page.hover('.things'), 1400);
    const stamp = (i) => page.locator('.stamp').nth(i);
    await step('open stamp 0', () => (w < 500 ? stamp(0).tap() : stamp(0).click()), 350); await snap('mid'); await page.waitForTimeout(1800); await snap('landed');
    await step('filter 2', () => page.locator('.filter').nth(2).click(), 1600);
    await step('filter all', () => page.locator('.filter').nth(0).click(), 1600);
    await step('open card', () => page.locator('.card').nth(1).click(), 1500);
    const f2 = []; for (let i = 0; i < 10; i++) { await page.keyboard.press('Tab'); f2.push(await page.evaluate(() => { const a = document.activeElement; return `${a.nodeName} ${a.id || a.className} ${a.textContent.trim().slice(0, 25)}`; })); } log[`${name} ${w} focus detail`] = f2;
    await step('next project', () => page.locator('.detail:not([hidden]) [data-step]').last().click(), 1500);
    await step('back', () => page.goBack(), 1200);
    await step('forward', () => page.goForward(), 1200);
    await step('escape', () => page.keyboard.press('Escape'), 1200);
    await step('escape 2 home', () => page.keyboard.press('Escape'), 2600);
    await step('browser back', () => page.goBack(), 2600);
    await step('posters', () => page.goto(base + '/posters/'), 2500);
    await step('lightbox', () => page.locator('.poster-gallery img').first().click(), 1500);
    const f3 = []; for (let i = 0; i < 4; i++) { await page.keyboard.press('Tab'); f3.push(await page.evaluate(() => document.activeElement.className)); } log[`${name} ${w} focus lightbox`] = f3;
    await step('lightbox right', () => page.keyboard.press('ArrowRight'), 1200);
    await step('lightbox esc', () => page.keyboard.press('Escape'), 800);
    await step('photography', () => page.goto(base + '/photography/'), 2500);
    await step('film 5', () => page.locator('.fs-frame').nth(4).click(), 1800);
    await step('about', () => page.goto(base + '/about/'), 2500);
    await step('empty send', async () => { await page.locator('.letter-send').scrollIntoViewIfNeeded(); await page.locator('.letter-send').click(); }, 900);
    await step('home again', () => page.goto(base + '/'), 3000);
    if (w < 500) await step('tools panel', () => page.locator('#tools-toggle').click(), 700);
    await step('night', () => page.locator('.theme-toggle').click(), 1000);
    log[`${name} ${w} interaction errors`] = errs;
    const per = w === 1440 ? 6 : 12; for (let i = 0; i < S.length; i += per) await sheet(browser, S.slice(i, i + per), `${OUT}/walk-${name}-${w}_${1 + i / per}.jpg`, w === 1440 ? 3 : 6, w === 1440 ? 600 : 300, 74, L.slice(i, i + per));
    await ctx.close();
  }
  await browser.close();
}
await writeFile(`${OUT}/cold-${E}-${W}-${PART}.json`, JSON.stringify(log, null, 1)); server.close();
process.exit(0);
