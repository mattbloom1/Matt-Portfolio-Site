import { mkdir, writeFile } from 'node:fs/promises';
import { execFileSync, spawn } from 'node:child_process';
import { join } from 'node:path';
const OUT = 'safari-results';
const base = process.env.CHECK_URL;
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
try {
  await go(base + '/');
  await run(`localStorage.setItem('theme.v1', 'day')`);
  await call('POST', `${at}/window/rect`, { x: 60, y: 30, width: 1323, height: 840 });
  const h = await run('return innerHeight');
  await call('POST', `${at}/window/rect`, { x: 60, y: 30, width: 1323, height: 840 + 753 - h });
  await go(base + '/'); await wait(5000);
  console.log(await run('return JSON.stringify([innerWidth, innerHeight, devicePixelRatio, navigator.userAgent])'));
  await shot('home');
  await click('.stamp[data-id="work"]'); await wait(3000); await shot('work');
  await run(`document.querySelector('.content').scrollTop = 500`); await wait(800);
  await run(`document.querySelector('[data-detail="d-docuease"]').scrollIntoView({block:'center'})`); await wait(800);
  await click('[data-detail="d-docuease"]'); await wait(2500); await shot('docuease');
  await run(`document.querySelector('.detail:not([hidden])').scrollTop = 300`); await wait(800); await shot('docuease-scrolled');
  await go(base + '/work/docuease/'); await wait(4000); await shot('docuease-direct');
} catch (e) { console.log(e); await writeFile(join(OUT, 'error.txt'), String(e.stack)); }
await call('DELETE', at).catch(() => {});
driver.kill();
