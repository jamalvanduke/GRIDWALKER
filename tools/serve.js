// Serves the game and duel rooms. Usage: node tools/serve.js [port] [--lan]
// Without --lan only this computer can connect. With it, anyone on your network can.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { networkInterfaces } from 'node:os';
import { upgrade } from './duel.js';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const args = process.argv.slice(2), lan = args.includes('--lan');
const port = Number(args.find(a => a !== '--lan')) || 8000;

createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(req.url.split('?')[0]);
    if (path === '/duel-info') return res.writeHead(200, { 'Content-Type': 'application/json' }).end('{"duels":true}');
    const file = join(root, path === '/' ? 'index.html' : path);
    const type = types[extname(file)];
    if (!type || !file.startsWith(root + sep)) throw new Error('not served');
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' }).end(body);
  } catch {
    res.writeHead(404).end('Not found');
  }
}).on('error', e => { console.error(e.code === 'EADDRINUSE' ? `Port ${port} is already in use.` : e.message); process.exit(1); })
  .on('upgrade', upgrade)
  .listen(port, lan ? '0.0.0.0' : '127.0.0.1', () => {
    console.log(`Gridwalkers is running at http://localhost:${port}  (close this window to stop)`);
    if (lan) for (const a of Object.values(networkInterfaces()).flat()) if (a.family === 'IPv4' && !a.internal) console.log(`Phones on your network: http://${a.address}:${port}`);
  });
