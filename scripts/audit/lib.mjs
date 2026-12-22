import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';
export const ROOT = new URL('../../out/', import.meta.url).pathname;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.pdf': 'application/pdf', '.txt': 'text/plain', '.xml': 'application/xml', '.ico': 'image/x-icon' };
export function serve() {
  const server = createServer(async (req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
    for (const f of [path, join(path, 'index.html'), path + '.html']) {
      const file = join(ROOT, f);
      try { if ((await stat(file)).isFile()) {
        const body = await readFile(file), type = TYPES[extname(file)] || 'application/octet-stream';
        const m = /bytes=(\d+)-(\d*)/.exec(req.headers.range || '');
        if (m) { const a = +m[1], b = m[2] ? +m[2] : body.length - 1; res.writeHead(206, { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${a}-${b}/${body.length}` }); return res.end(body.subarray(a, b + 1)); }
        res.writeHead(200, { 'Content-Type': type, 'Accept-Ranges': 'bytes' }); return res.end(body); } } catch {}
    }
    res.writeHead(404, { 'Content-Type': TYPES['.html'] });
    res.end(await readFile(join(ROOT, '404.html')).catch(() => 'not found'));
  });
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok(server)));
}
export async function routes() {
  const xml = await readFile(join(ROOT, 'sitemap.xml'), 'utf8');
  return [...xml.matchAll(/<loc>https?:\/\/[^/<]+([^<]*)<\/loc>/g)].map((m) => m[1] || '/');
}
export const HEIGHT = { 1440: 900, 768: 1024, 390: 844, 375: 812 };
export const slug = (p) => (p === '/' ? 'home' : p.replace(/^\/|\/$/g, '').replace(/\//g, '--'));
/** Lay buffers out on a sheet with the browser itself. */
export async function sheet(browser, bufs, file, cols, tileW, quality = 72, labels = []) {
  const ctx = await browser.newContext({ viewport: { width: cols * (tileW + 8), height: 600 }, deviceScaleFactor: 1 });
  const pg = await ctx.newPage();
  await pg.setContent(`<body style="margin:0;background:#f0f;display:grid;grid-template-columns:repeat(${cols},${tileW}px);gap:8px;width:max-content;font:11px monospace">` +
    bufs.map((b, i) => `<div>${labels[i] ? `<b>${labels[i]}</b>` : ''}<img style="display:block;width:${tileW}px" src="data:image/jpeg;base64,${b.toString('base64')}"></div>`).join('') + '</body>');
  await pg.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
  await pg.locator('body').screenshot({ path: file, type: 'jpeg', quality });
  await ctx.close();
}
