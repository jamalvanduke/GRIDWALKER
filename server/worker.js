// The online duel server, for Cloudflare Workers. One Durable Object holds every room,
// so two players with the same code always meet and the number of rooms has a limit.
import { createRooms, roomCode } from './rooms.js';

const MAX_ROOMS = 20;
// Only pages from these sites may duel. This keeps other websites out; it cannot stop a script.
const allowed = (origin, env) => (env.ORIGINS || 'https://jamalvanduke.github.io').split(',').includes(origin);

export default {
  async fetch(req, env) {
    const url = new URL(req.url), origin = req.headers.get('Origin') || '';
    if (url.pathname === '/duel-info') {
      return new Response('{"duels":true}', { headers: { 'Content-Type': 'application/json', ...(allowed(origin, env) && { 'Access-Control-Allow-Origin': origin }) } });
    }
    if (url.pathname !== '/duel') return new Response('Not found', { status: 404 });
    if (!allowed(origin, env)) return new Response('Not allowed', { status: 403 });
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
    if (!roomCode(url.searchParams.get('room') || '')) return new Response('Bad room code', { status: 400 });
    return env.LOBBY.get(env.LOBBY.idFromName('lobby')).fetch(req);
  }
};

export class Lobby {
  rooms = createRooms({ max: MAX_ROOMS });
  async fetch(req) {
    const code = roomCode(new URL(req.url).searchParams.get('room'));
    const [client, server] = Object.values(new WebSocketPair());
    server.accept();
    const peer = {
      send(text) { try { server.send(text); } catch { /* already gone */ } },
      close() { try { server.close(1000); } catch { /* already gone */ } }
    };
    const link = this.rooms.connect(code, peer);
    server.addEventListener('message', e => link.message(e.data));
    server.addEventListener('close', () => { link.closed(); peer.close(); });
    server.addEventListener('error', () => link.closed());
    return new Response(null, { status: 101, webSocket: client });
  }
}
