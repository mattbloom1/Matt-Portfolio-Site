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
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium, webkit } from 'playwright';
import { ROOT, serve } from './serve.mjs';

const FLOW = JSON.parse(await readFile(new URL('../../src/lib/workWithMe.flow.json', import.meta.url), 'utf8'));
const OUT = process.env.CHECK_OUT || 'check-results';
const WIDTHS = [1440, 768, 390, 375];
const HEIGHT = { 1440: 900, 768: 1024, 390: 844, 375: 812 };
const ENGINES = { chromium, webkit };
const SECTIONS = ['/', '/work/', '/posters/', '/experience/', '/photography/', '/about/'];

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
  const inner = [...document.querySelectorAll('.content, .detail:not([hidden]), .detail:not([hidden]) .detail-scroll, [data-check-scroller]')].map((el) => el.scrollWidth - el.clientWidth);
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

/** Where the page behind an open project can be seen, as points of the window that the project doesn't cover. */
const showsThrough = (page) => page.evaluate(() => {
  const d = document.querySelector('.detail:not([hidden])'), seen = [];
  if (!d) return seen;
  for (const fx of [0.01, 0.25, 0.5, 0.75, 0.99]) for (let y = 2; y < innerHeight; y += 20) {
    if (!d.contains(document.elementFromPoint(innerWidth * fx, y))) seen.push(`${Math.round(innerWidth * fx)},${y}`);
  }
  const bar = d.querySelector('.detail-steps')?.getBoundingClientRect();
  if (bar && Math.abs(bar.bottom - innerHeight) > 1) seen.push(`the previous/next bar ends at ${Math.round(bar.bottom)} of ${innerHeight}`);
  return seen;
});

const fileName = (path) => path === '/' ? 'home' : path.replace(/^\/|\/$/g, '').replace(/\//g, '--');

/** Scrolls through one open page, runs the layout checks on it and saves its screenshots. */
async function inspect(page, errors, where, base_, viewH) {
  // The page scrolls inside a panel (.content, or .detail-scroll on project pages), not the window. Find the biggest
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
  // An open project covers the whole window: scrolled to the end, in a smaller window, and back at the top.
  const covered = async (when) => { const seen = await showsThrough(page); if (seen.length) fail(where, `the page behind shows through ${when}: ${seen.slice(0, 4).join(' / ')}`); };
  await covered('at the end');
  if (await page.locator('.detail:not([hidden])').count()) {
    const size = page.viewportSize();
    await page.setViewportSize({ width: size.width, height: size.height - 150 }); await page.waitForTimeout(150);
    await covered('in a smaller window');
    await page.setViewportSize(size);
  }
  await scrollTo(0);
  await page.waitForTimeout(1500);
  await covered('at the top');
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

/**
 * One walk through the "work with me" popup for every different run of questions, as [path, [[question id, option id], ...]].
 * "Something else" is picked wherever there is one, except on the way to a site, which takes the first answer throughout.
 */
function walks() {
  const all = new Map();
  for (const path of FLOW.paths) {
    const follow = (id, steps) => {
      if (!id) { const key = steps.map(([q]) => q).join(); if (!all.has(key)) all.set(key, [path, steps]); return; }
      const q = FLOW.questions[id];
      const options = path.id === 'site' ? q.options : q.options?.toSorted((a, b) => !!b.say - !!a.say);
      if (q.pick === 'one') for (const o of options) follow(o.next || q.next, [...steps, [id, o.id]]);
      else follow(q.next, [...steps, [id, options?.[0].id]]);
    };
    follow(path.start, []);
  }
  return [...all.values()];
}

/** Stands in for a phone's keyboard, which leaves `tall` pixels of the page showing. Returns what it covers of the box being typed in and the button. */
async function keyboard(page, tall) {
  return page.evaluate(async (h) => {
    if (h) Object.defineProperty(visualViewport, 'height', { get: () => h, configurable: true }); else delete visualViewport.height;
    visualViewport.dispatchEvent(new Event('resize'));
    await new Promise((done) => requestAnimationFrame(done));
    const top = document.querySelector('.wwm-body').getBoundingClientRect().top;
    return !h ? [] : [document.activeElement, document.querySelector('.wwm-next')].filter((e) => { const b = e.getBoundingClientRect(); return b.top < top - 1 || b.bottom > h + 1; }).map((e) => e.name || e.textContent);
  }, tall);
}

/**
 * "Work with me": every path from the stamps to "Sent", with the mailer stood in for (nothing is emailed). Checks what would be sent,
 * that a failed send keeps the answers, going back, the keyboard, and that Escape and Back only ever close the popup.
 */
async function checkWorkWithMe(context, base, where, base_, everyShot, phone) {
  const { page, errors } = await visit(context, base, '/', where);
  const posts = [];
  let reply = 200;
  // Vercel's bot check only answers on Vercel, so its script is stood in for too: the popup has to send what the script hands it.
  await page.route('**/149e9513-01fa-4fb0-aad4-566afd725d1b/**', (route) => route.fulfill({ contentType: 'text/javascript', body: 'window.V_C.push(() => ({ b: 1, stand: "in" }))' }));
  await page.route('**/api/work-with-me', async (route) => {
    if (!/"stand":"in"/.test(route.request().headers()['x-is-human'] || '')) fail(where, 'the answers went without the bot check');
    posts.push(route.request().postDataJSON()); await route.fulfill({ status: reply, contentType: 'application/json', body: '{}' });
  });
  const shoot = async (tag) => {
    const file = `${base_}-${tag}.jpg`;
    await page.waitForTimeout(500);
    await page.screenshot({ path: join(OUT, file), type: 'jpeg', quality: 80, timeout: 60000 });
    shots.push(file);
  };
  const popup = page.locator('dialog.wwm'), open = page.locator('.footer [data-work-with-me]'), next = popup.locator('.wwm-next');
  const asks = async (text) => {
    await popup.locator('h2', { hasText: text }).waitFor({ timeout: 5000 });
    const wide = await popup.locator('.wwm-body').evaluate((el) => el.scrollWidth - el.clientWidth);
    if (wide > 1) fail(where, `"${text}" is ${wide}px too wide`);
    if (!await popup.locator('h2').evaluate((el) => el === document.activeElement)) fail(where, `"${text}" did not take the focus`);
  };
  const typed = 'Words & <b>more</b>', box = popup.locator('[name="text"]');
  const saysSo = ([id, option]) => FLOW.questions[id].options?.find((o) => o.id === option)?.say;
  const answer = async (step, look) => {
    const [id, option] = step, q = FLOW.questions[id], other = saysSo(step);
    if (q.pick === 'one' && await next.isVisible()) fail(where, `"${q.ask}" can be passed without an answer`);
    if (option) await popup.locator(q.pick === 'one' ? `[data-pick="${option}"]` : `label.wwm-row:has([value="${option}"])`).click();
    if (q.pick === 'one' && !other) return;
    if (other || q.pick === 'none') {
      // "Something else" opens a text box, ready to type in, and neither that nor a question that is only a text box can be left empty.
      if (other && !await box.evaluate((el) => el === document.activeElement)) fail(where, `"Something else" in ${id} did not go to its text box`);
      if (await next.textContent() !== 'Next') fail(where, `the button under ${id} offers to skip a question that can't be left empty`);
      await next.click();
      if (!/fill this in/.test(await popup.locator('.wwm-status').textContent()) || !await box.isVisible()) fail(where, `the text box in ${id} could be left empty`);
      if (look) await shoot(`${id}-empty`);
      await box.fill(typed);
      if (await popup.locator('.wwm-status').textContent()) fail(where, `${id} still says to fill it in`);
      if (look && phone) {
        const under = await keyboard(page, 440);
        if (under.length) fail(where, `the keyboard covers ${under.join(' and ')} in ${id}`);
        await shoot(`${id}-keyboard`); await keyboard(page, 0);
      } else if (look) await shoot(`${id}-typed`);
    } else if (q.text) await box.fill(typed);
    await next.click();
  };
  const isOpen = () => popup.evaluate((d) => d.open);
  const seen = new Set(), looked = new Set();
  try {
    await page.waitForTimeout(3500);
    await shoot('home');
    let first = true;
    for (const [path, steps] of walks()) {
      await open.click();
      await asks('What do you need?');
      if (first) await shoot('0-start');
      await popup.locator(`[data-go="${path.id}"]`).click();
      for (const [i, step] of steps.entries()) {
        await asks(FLOW.questions[step[0]].ask);
        const at = await popup.locator('.wwm-count').textContent();
        // The total is the way on that most people take, until an answer here says otherwise.
        let total = i + 1;
        for (let id = step[0]; id; id = FLOW.questions[id].next) total++;
        if (at !== `${i + 1} of ${total}`) fail(where, `the count reads "${at}" on question ${i + 1} of ${path.id}, not ${i + 1} of ${total}`);
        if (!seen.has(step[0])) { seen.add(step[0]); if (everyShot) await shoot(step[0]); }
        const look = (saysSo(step) || FLOW.questions[step[0]].pick === 'none') && !looked.has(step[0]);
        if (look) looked.add(step[0]);
        await answer(step, look);
      }
      await asks('Where should I write back?');
      if (first) {
        // Empty and wrong fields are caught, a failed send keeps everything, and an answer can be changed from here.
        await next.click();
        if (!/fill in your name/.test(await popup.locator('.wwm-status').textContent())) fail(where, 'an empty name was not caught');
        await popup.locator('[name="name"]').fill('Sam Test'); await popup.locator('[name="email"]').fill('sam@');
        await next.click();
        if (!/does not look right/.test(await popup.locator('.wwm-status').textContent())) fail(where, 'a bad email address was not caught');
        if (posts.length) fail(where, 'it sent with a field missing');
        await popup.locator('[name="email"]').fill('sam@example.com'); await popup.locator('[name="note"]').fill('Call it <i>Bloom</i>');
        await popup.locator('summary').click(); await shoot('contact');
        await popup.locator('[data-to="1"]').click(); await asks(FLOW.questions[steps[0][0]].ask);
        if (!await popup.locator(`[data-pick="${steps[0][1]}"][aria-pressed="true"]`).count()) fail(where, 'the first answer was forgotten');
        await shoot('changed');
        for (let i = 0; i < steps.length; i++) await next.click();
        await asks('Where should I write back?');
        // With the answers unfolded there is more to scroll, and the message still has to come into view by itself.
        const inView = () => popup.evaluate((d) => { const m = d.querySelector('.wwm-status').getBoundingClientRect(), b = d.querySelector('.wwm-body').getBoundingClientRect(); return m.height > 0 && m.top >= b.top - 1 && m.bottom <= b.bottom + 1; });
        await popup.locator('summary').click();
        reply = 502; await next.click();
        await popup.locator('.wwm-status a[href^="mailto:"]').waitFor({ timeout: 5000 });
        if (!await inView()) fail(where, 'the message after a failed send is out of view');
        if (await popup.locator('[name="note"]').inputValue() !== 'Call it <i>Bloom</i>') fail(where, 'a failed send lost the note');
        await shoot('failed');
        const mail = decodeURIComponent(await popup.locator('.wwm-status a').getAttribute('href'));
        if (!steps.every(([id]) => mail.includes(FLOW.questions[id].ask))) fail(where, 'the email link is missing answers');
        reply = 403; await next.click();
        await popup.locator('.wwm-status', { hasText: 'spam filter' }).waitFor({ timeout: 5000 });
        if (!await popup.locator('.wwm-status a[href^="mailto:"]').count()) fail(where, 'someone taken for a bot has no way to write');
        if (!await inView()) fail(where, 'the message to someone taken for a bot is out of view');
        await shoot('stopped');
        reply = 200; posts.length = 0;
      } else {
        await popup.locator('[name="name"]').fill('Sam Test'); await popup.locator('[name="email"]').fill('sam@example.com');
        if (path.id === 'other') {
          const list = await popup.locator('.wwm-check dd').allTextContents();
          if (!list[0].startsWith(typed) || !list[1].startsWith(`Something else: ${typed}`)) fail(where, `the look back reads ${list.join(' / ')}`);
          await popup.locator('summary').click(); await shoot('other-contact');
        }
      }
      await next.click();
      await asks('Sent. Thanks, Sam.');
      const post = posts.pop();
      const got = Object.entries(post.answers).map(([id, a]) => `${id}:${a.pick}:${a.text}`).join(' ');
      const want = steps.map((step) => `${step[0]}:${step[1] || ''}:${FLOW.questions[step[0]].text || saysSo(step) ? typed : ''}`).join(' ');
      if (post.path !== path.id || got !== want || post.email !== 'sam@example.com' || posts.length) fail(where, `sent ${post.path} ${got}, expected ${path.id} ${want}`);
      if (first || everyShot || path.id === 'other') await shoot(first ? 'sent' : `${path.id}-sent`);
      await popup.locator('[data-done]').click();
      await page.waitForTimeout(250);
      if (await isOpen()) fail(where, 'it did not close at the end');
      first = false;
    }
    const boxes = Object.entries(FLOW.questions).filter(([, q]) => q.pick === 'none' || q.options?.some((o) => /something else/i.test(o.label))).map(([id]) => id);
    if (boxes.some((id) => !looked.has(id))) fail(where, `no text box was checked for ${boxes.filter((id) => !looked.has(id)).join(', ')}`);
    if (seen.size !== Object.keys(FLOW.questions).length) fail(where, `only ${seen.size} of ${Object.keys(FLOW.questions).length} questions were reached`);

    // By keyboard, on the About page: Escape closes the popup and nothing else, the answers are kept, and focus goes back to the button.
    await page.goto(`${base}/about/`); await page.waitForTimeout(3500);
    const ask = page.locator('.wwm-ask [data-work-with-me]');
    await ask.scrollIntoViewIfNeeded(); await shoot('about');
    await ask.focus(); await page.keyboard.press('Enter');
    await asks('What do you need?');
    await popup.locator('[data-go="ai"]').focus(); await page.keyboard.press('Enter');
    await asks(FLOW.questions['ai-what'].ask);
    await popup.locator('[data-pick="files"]').focus(); await page.keyboard.press('Space');
    await asks(FLOW.questions['ai-files'].ask);
    await popup.locator('input[value="paper"]').focus(); await page.keyboard.press('Space');
    await page.keyboard.press('Escape'); await page.waitForTimeout(400);
    if (await isOpen()) fail(where, 'Escape did not close it');
    if (new URL(page.url()).pathname !== '/about/' || await page.evaluate(onScreen) === 'home') fail(where, 'Escape left the page behind the popup');
    if (!await ask.evaluate((el) => el === document.activeElement)) fail(where, 'focus did not go back to the button');
    await ask.press('Enter'); await asks(FLOW.questions['ai-files'].ask);
    if (!await popup.locator('input[value="paper"]').isChecked()) fail(where, 'closing it lost the answers');
    // The browser's Back: a question back, then the stamps, then closed, still on About.
    await page.goBack(); await asks(FLOW.questions['ai-what'].ask);
    await page.goBack(); await asks('What do you need?');
    await page.goBack(); await page.waitForTimeout(900);
    if (await isOpen() || new URL(page.url()).pathname !== '/about/') fail(where, `Back ended on ${page.url()}, popup ${await isOpen() ? 'open' : 'closed'}`);
    // "None of these" clears the others.
    await ask.press('Enter'); await popup.locator('[data-go="site"]').click(); await popup.locator('[data-pick="pages"]').click(); await popup.locator('[data-pick="first"]').click();
    await asks(FLOW.questions['site-have'].ask);
    await popup.locator('label.wwm-row').first().click(); await popup.locator('label.wwm-row').last().click();
    const on = await popup.locator('input:checked').evaluateAll((els) => els.map((e) => e.value).join());
    if (on !== 'nothing') fail(where, `"None of that yet" left ${on} ticked`);
    await popup.locator('.wwm-back').click(); await asks(FLOW.questions['site-now'].ask);
    await popup.locator('.wwm-close').click(); await page.waitForTimeout(400);
    // "Something else" by keyboard: ticking it leaves the focus where it is, with the text box one Tab away, and "Not yet" closes the box again.
    await ask.press('Enter'); await popup.locator('.wwm-back').click(); await popup.locator('.wwm-back').click();
    await popup.locator('[data-go="ai"]').click(); await popup.locator('[data-pick="files"]').click(); await asks(FLOW.questions['ai-files'].ask);
    await next.click(); await asks(FLOW.questions['ai-now'].ask);
    await popup.locator('input[value="else"]').focus(); await page.keyboard.press('Space');
    if (!await popup.locator('input[value="else"]').evaluate((el) => el === document.activeElement) || !await box.isVisible()) fail(where, 'ticking "Something else" from the keyboard moved the focus, or opened nothing');
    await page.keyboard.press('Tab'); await page.keyboard.type('Perplexity');
    if (await box.inputValue() !== 'Perplexity') fail(where, 'Tab did not reach the text box');
    await popup.locator('label.wwm-row').last().click();
    if (await box.isVisible()) fail(where, '"Not yet" left the text box open');
    await next.click(); await asks(FLOW.questions.for.ask);
    // Changing your mind from "Something else" to an ordinary answer moves on by itself.
    await popup.locator('[data-pick="else"]').click(); await box.fill('A club'); await popup.locator('[data-pick="me"]').click(); await asks(FLOW.questions.when.ask);
    await popup.locator('.wwm-back').click(); await asks(FLOW.questions.for.ask);
    if (await box.isVisible()) fail(where, 'the text box stayed open for another answer');
    await popup.locator('.wwm-back').click(); await popup.locator('.wwm-close').click(); await page.waitForTimeout(400);
    // Night colours, and the end of the Work list.
    await page.evaluate(() => { document.documentElement.dataset.theme = 'night'; });
    await ask.press('Enter'); await popup.locator('label.wwm-row:has([value="else"])').click(); await shoot('night');
    for (let i = 0; i < 3; i++) await popup.locator('.wwm-back').click();
    await shoot('night-start');
    await page.keyboard.press('Escape');
    // Closing steps the browser back over the popup's own entry. Let that finish, or it undoes the page change below.
    const closed = () => page.waitForFunction(() => !document.querySelector('dialog.wwm').open && !history.state?.workWithMe, null, { timeout: 5000 });
    await closed();
    // "Start over" on the last step: back to the stamps with nothing kept, for the same stamp or another one.
    await page.evaluate(() => { document.documentElement.dataset.theme = 'day'; });
    await ask.press('Enter'); while (await popup.locator('.wwm-back').isVisible()) await popup.locator('.wwm-back').click();
    const [site, siteSteps] = walks()[0];
    const toLast = async () => { await popup.locator(`[data-go="${site.id}"]`).click(); for (const step of siteSteps) { await asks(FLOW.questions[step[0]].ask); await answer(step); } await asks('Where should I write back?'); };
    await toLast();
    await popup.locator('[name="name"]').fill('Sam Test'); await popup.locator('[name="email"]').fill('sam@example.com'); await popup.locator('[name="note"]').fill('A note');
    const again = popup.locator('.wwm-again'), tap = await again.boundingBox();
    if (tap.height < 44) fail(where, `"Start over" is only ${tap.height}px tall`);
    await shoot('start-over');
    await page.evaluate(() => { document.documentElement.dataset.theme = 'night'; }); await shoot('night-start-over');
    await page.evaluate(() => { document.documentElement.dataset.theme = 'day'; }); await again.click(); await asks('What do you need?'); await shoot('started-over');
    if (await popup.locator('.wwm-count').textContent() || await popup.locator('.wwm-back').isVisible()) fail(where, 'starting over kept the count or Back');
    await popup.locator(`[data-go="${site.id}"]`).click(); await asks(FLOW.questions[siteSteps[0][0]].ask);
    if (await popup.locator('[aria-pressed="true"]').count()) fail(where, 'starting over kept an answer');
    await popup.locator('.wwm-back').click(); await toLast();
    if (await popup.locator('[name="name"], [name="email"], [name="note"]').evaluateAll((els) => els.some((e) => e.value))) fail(where, 'starting over kept the name, the email or the note');
    await popup.locator('.wwm-close').click();
    await closed();
    await page.goto(`${base}/work/`); await page.waitForTimeout(3500);
    if (new URL(page.url()).pathname !== '/work/') fail(where, `opened /work/ but ended on ${page.url()}`);
    await ask.scrollIntoViewIfNeeded(); await shoot('work');
  } catch (e) { fail(where, `popup check stopped (${e.message.split('\n')[0]})`); await shoot('stopped').catch(() => {}); }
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
      if (w === 1440 || w === 375) { console.log(`${name} ${w} work with me`); await checkWorkWithMe(context, base, `${name} ${w} work with me`, `${name}-${w}-wwm`, name === 'chromium', phone); }
      await context.close();
    }
    // The popup's button next to the footer at in-between sizes, and the popup on a short phone.
    await Promise.all([[375, 667], [320, 568], [900, 760], [1024, 768]].map(async ([w, h]) => {
      const context = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 500, locale: 'en-US', timezoneId: 'America/Denver' });
      await context.addInitScript(() => { try { localStorage.setItem('theme.v1', 'day'); } catch {} });
      const where = `${name} ${w}x${h} work with me`;
      const { page } = await visit(context, base, '/', where);
      await page.waitForTimeout(4000);
      for (const [tag, act] of [['home', null], ['start', '.footer [data-work-with-me]'], ['question', '[data-go="software"]'], ['many', '[data-pick="connect"]'],
        ['', '.wwm-back'], ['', '[data-pick="new"]'], ['else', '.wwm-row:has([value="else"])']]) {
        if (act) await page.locator(act).click({ timeout: 5000 }).catch((e) => fail(where, `could not press ${act} (${e.message.split('\n')[0]})`));
        await page.waitForTimeout(900);
        if (!tag) continue;
        if (tag === 'else' && w < 500) {
          const under = await keyboard(page, h - 260); // the keyboard with its row of suggestions
          if (under.length) fail(where, `the keyboard covers ${under.join(' and ')}`);
        }
        const file = `${name}-${w}x${h}-wwm-${tag}.jpg`;
        await page.screenshot({ path: join(OUT, file), type: 'jpeg', quality: 80, timeout: 60000 }); shots.push(file);
        if (act) continue;
        const covers = await page.evaluate(() => {
          const b = document.querySelector('.footer [data-work-with-me]').getBoundingClientRect();
          return [...document.querySelectorAll('#stamps .stamp')].filter((s) => { const r = s.getBoundingClientRect(); return r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top; }).map((s) => s.textContent.trim().slice(0, 30));
        });
        if (covers.length) fail(where, `the button covers a stamp: ${covers.join(', ')}`);
      }
      await context.close();
    }));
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
