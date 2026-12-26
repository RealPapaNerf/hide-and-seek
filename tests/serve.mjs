// A tiny static server and a browser, shared by the tests.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { createRequire } from 'node:module';
const root = path.resolve(import.meta.dirname, '..');
const type = { '.html': 'text/html', '.js': 'text/javascript' };
export async function start() {
  const server = http.createServer((q, s) => {
    const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
    if (!f.startsWith(root) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
    s.writeHead(200, { 'content-type': type[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(s);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const { chromium } = createRequire(import.meta.url)('playwright');
  const browser = await chromium.launch({ args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist'], executablePath: process.env.CHROMIUM || undefined });
  return { url: `http://127.0.0.1:${server.address().port}/`, browser, stop: async () => { await browser.close(); server.close(); } };
}
