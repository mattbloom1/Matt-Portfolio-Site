import { mkdir, writeFile } from 'node:fs/promises';
import { execFileSync, spawn } from 'node:child_process';
import { join } from 'node:path';
import { serve } from './serve.mjs';
const OUT = 'safari-results';
await mkdir(OUT, { recursive: true });
const driver = spawn('safaridriver', ['-p', '4555'], { stdio: 'inherit' });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await wait(3000);
const call = async (method, path, body) => {
  const r = await fetch(`http://127.0.0.1:4555${path}`, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
  const { value } = await r.json();
  if (value?.error) throw new Error(`${path}: ${value.error} ${value.message}`);
  return value;
};
const s = await call('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'safari' } } });
console.log(JSON.stringify(s.capabilities));
const at = `/session/${s.sessionId}`;
const run = (script, ...args) => call('POST', `${at}/execute/sync`, { script, args });
const go = (url) => call('POST', `${at}/url`, { url });
const click = async (css) => { const e = await call('POST', `${at}/element`, { using: 'css selector', value: css }); await call('POST', `${at}/element/${Object.values(e)[0]}/click`, {}); };
const shot = async (tag) => {
  execFileSync('screencapture', ['-x', join(OUT, `${tag}-screen.png`)]);
  await writeFile(join(OUT, `${tag}-driver.png`), Buffer.from(await call('GET', `${at}/screenshot`), 'base64'));
};
// Does this Mac draw anything at all?
await call('POST', `${at}/window/rect`, { x: 0, y: 30, width: 1000, height: 640 });
await go('data:text/html,<body style="background:gold"><h1>plain page</h1><div style="will-change:transform;width:200px;height:200px;background:teal">layer</div>'); await wait(1500); await shot('plain');
await go('https://www.matthewsbloomfield.com/'); await wait(5000); console.log('visible', await run('return document.visibilityState + " " + document.querySelectorAll(".stamp").length + document.documentElement.className + JSON.stringify(document.documentElement.dataset)')); await shot('small');
const walk = async (base, pre) => {
  const snap = (t) => shot(`${pre}-${t}`);
  const log = async (t) => console.log(pre, t, await run(`const d=document.querySelector('.detail:not([hidden])'), b=d&&d.querySelector('.detail-steps'); return JSON.stringify([innerWidth, innerHeight, devicePixelRatio, d&&d.getBoundingClientRect(), b&&b.getBoundingClientRect(), document.elementFromPoint(innerWidth/2, innerHeight-10)?.className])`));
  await go(base + '/');
  await run(`localStorage.setItem('theme.v1', 'day')`);
  await call('POST', `${at}/window/rect`, { x: 60, y: 30, width: 1323, height: 840 });
  const h = await run('return innerHeight');
  await call('POST', `${at}/window/rect`, { x: 60, y: 30, width: 1323, height: 840 + 753 - h });
  await go(base + '/'); await wait(5000); await log('home'); await snap('home');
  await run(`document.querySelector('.stamp[data-id="posters"]').dispatchEvent(new PointerEvent('pointermove', {bubbles:true, clientX: 700, clientY: 300}))`); await wait(700); await snap('home-hover');
  await click('.stamp[data-id="work"]'); await wait(3000); await snap('work');
  await run(`document.querySelector('[data-detail="d-docuease"]').scrollIntoView({block:'center'})`); await wait(800);
  await click('[data-detail="d-docuease"]'); await wait(2500); await log('docuease'); await snap('docuease');
  await run(`const d=document.querySelector('.detail:not([hidden])'); (d.querySelector('.detail-scroll')||d).scrollTop = 300`); await wait(800); await snap('docuease-scrolled');
  await call('POST', `${at}/window/rect`, { x: 60, y: 30, width: 1100, height: 700 }); await wait(800); await log('smaller'); await snap('docuease-smaller');
  await go(base + '/work/docuease/'); await wait(4000); await snap('docuease-direct');
  await run(`localStorage.setItem('theme.v1', 'night')`); await go(base + '/'); await wait(5000); await snap('home-night');
  await run(`document.querySelector('.footer [data-work-with-me]').click()`); await wait(1500); await snap('popup');
  await run(`localStorage.setItem('theme.v1', 'day')`);
};
try {
  await walk('https://www.matthewsbloomfield.com', 'live');
  const server = await serve();
  await walk(`http://127.0.0.1:${server.address().port}`, 'new');
} catch (e) { console.log(e); await writeFile(join(OUT, 'error.txt'), String(e.stack)); }
await call('DELETE', at).catch(() => {});
driver.kill();
process.exit(0);
