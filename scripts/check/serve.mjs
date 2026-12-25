import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';

export const ROOT = new URL('../../out/', import.meta.url).pathname;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.mp4': 'video/mp4',
  '.woff2': 'font/woff2', '.pdf': 'application/pdf', '.txt': 'text/plain', '.xml': 'application/xml', '.ico': 'image/x-icon' };

/** Serves ./out the way Vercel does for this export: /path/ -> /path/index.html, unknown -> 404.html. */
export function serve() {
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
