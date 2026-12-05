// LAN host for a computer (or Termux). No packages needed: node scripts/serve.mjs
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';

const PORT = Number(process.env.PORT) || 8357;
const WWW = fileURLToPath(new URL('../www/', import.meta.url));
const FILES = { '/': 'index.html', '/index.html': 'index.html', '/icon.png': 'icon.png', '/small-icon.png': 'small-icon.png' };
let state = null;
const players = new Map();

const ips = () => Object.entries(networkInterfaces())
  .flatMap(([name, list]) => (list || []).filter(a => a.family === 'IPv4' && !a.internal).map(a => ({ name, ip: a.address })))
  .sort((a, b) => rank(a) - rank(b));
const rank = a => (/^(docker|br-|veth|virbr|tun|tap|wg|proton)/.test(a.name) ? 2 : /^(wl|wi-?fi)/i.test(a.name) ? 0 : 1);

const send = (res, code, body, type = 'application/json') => {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(type === 'application/json' ? JSON.stringify(body) : body);
};
const readBody = req => new Promise((ok, no) => {
  let s = '';
  req.on('data', d => { s += d; if (s.length > 20000) { req.destroy(); no(new Error('too big')); } });
  req.on('end', () => { try { ok(JSON.parse(s || '{}')); } catch (e) { no(e); } });
  req.on('error', no);
});
function prune() {
  const now = Date.now();
  for (const [id, p] of players) if (now - p.seen > (p.claim ? 60000 : 12000)) players.delete(id);
}

createServer(async (req, res) => {
  try {
    const path = new URL(req.url, 'http://x').pathname;
    const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress)
      && /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host || '');
    if (path === '/api/info') return send(res, 200, { canHost: local, port: PORT, ips: local ? ips().map(a => a.ip) : [] });
    if (path === '/api/host' && req.method === 'POST') {
      if (!local || !(req.headers['content-type'] || '').startsWith('application/json')) return send(res, 403, { error: 'host only' });
      const b = await readBody(req);
      if (!b.state || state?.code !== b.state.code) players.clear();
      state = b.state || null;
      prune();
      return send(res, 200, { players: [...players.values()] });
    }
    if (path === '/api/poll' && req.method === 'POST') {
      const b = await readBody(req);
      if (!state || b.code !== state.code) return send(res, 404, { error: 'no game' });
      const id = String(b.id || '').slice(0, 24);
      if (!id) return send(res, 400, { error: 'no id' });
      if (b.leave) { players.delete(id); return send(res, 200, {}); }
      prune();
      if (!players.has(id) && players.size >= 100) return send(res, 429, { error: 'full' });
      const old = players.get(id);
      const claim = b.claim || null;
      const at = claim ? (old?.claim?.id === claim.id ? old.at : Date.now()) : 0;
      players.set(id, { id, name: String(b.name || 'Player').slice(0, 16), claim, at, seen: Date.now() });
      return send(res, 200, { state });
    }
    const file = FILES[path];
    if (!file) return send(res, 404, 'Not found', 'text/plain');
    const data = await readFile(WWW + file).catch(() => null);
    if (!data) return send(res, 404, 'Not found', 'text/plain');
    send(res, 200, data, file.endsWith('.png') ? 'image/png' : 'text/html; charset=utf-8');
  } catch {
    if (!res.headersSent) send(res, 400, { error: 'bad request' });
  }
}).listen(PORT, '0.0.0.0', () => {
  console.log(`\nBOBCAT BINGO is running.\n  Host screen (this computer): http://localhost:${PORT}`);
  for (const a of ips()) console.log(`  Players (same Wi-Fi):        http://${a.ip}:${PORT}   [${a.name}]`);
  console.log('\nPress Ctrl+C to stop.\n');
});
