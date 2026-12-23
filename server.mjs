// 依存ゼロの開発用サーバー。ES Modules は file:// で動かないため必要。
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { exec } from 'node:child_process';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const PORT = Number(process.env.PORT) || 5178;
const URL_ = `http://localhost:${PORT}`;
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
};

const openBrowser = () => {
  if (process.argv.includes('--open')) exec(`start "" ${URL_}`);
};

const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, URL_).pathname);
    const file = normalize(join(ROOT, path === '/' ? 'index.html' : path));
    const type = TYPES[extname(file)];
    if (!file.startsWith(ROOT.endsWith(sep) ? ROOT : ROOT + sep) || !type) throw new Error('not found');
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' }).end(body);
  } catch {
    res.writeHead(404).end('Not found');
  }
});

server.on('error', (e) => {
  if (e.code !== 'EADDRINUSE') throw e;
  console.log(`ポート ${PORT} は使用中です。すでに起動していれば ${URL_} で遊べます。`);
  openBrowser();
});
server.listen(PORT, '127.0.0.1', () => {
  console.log(`起動しました: ${URL_}  (終了: Ctrl+C)`);
  openBrowser();
});
