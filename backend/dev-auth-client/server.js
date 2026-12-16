import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

if (process.env.NODE_ENV === 'production') {
  throw new Error('The local auth client must not run in production');
}

const directory = dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.AUTH_TEST_CLIENT_PORT ?? 5173);
const assets = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/auth/callback', ['index.html', 'text/html; charset=utf-8']],
  ['/client.js', ['client.js', 'text/javascript; charset=utf-8']],
  ['/style.css', ['style.css', 'text/css; charset=utf-8']],
]);

const server = createServer(async (request, response) => {
  const pathname = new URL(request.url, 'http://localhost').pathname;
  const asset = assets.get(pathname);

  if (request.method !== 'GET' || !asset) {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('Not found');
    return;
  }

  try {
    const content = await readFile(join(directory, asset[0]));
    response.writeHead(200, {
      'Cache-Control': 'no-store',
      'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; connect-src http://localhost:3000; base-uri 'none'; frame-ancestors 'none'; object-src 'none'",
      'Content-Type': asset[1],
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
    });
    response.end(content);
  } catch {
    response.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('Could not load the local auth client');
  }
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Local auth client listening at http://localhost:${port}`);
});
