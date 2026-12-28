// Duel rooms for local play; the rooms themselves are in server/rooms.js.
import { accept } from './socket.js';
import { createRooms, roomCode } from '../server/rooms.js';

const rooms = createRooms();

export function upgrade(req, socket) {
  const url = new URL(req.url, 'http://x'), code = roomCode(url.searchParams.get('room') || '');
  if (url.pathname !== '/duel' || !code) return socket.destroy();
  let link = null;
  const peer = accept(req, socket, text => link.message(text), () => link.closed());
  link = rooms.connect(code, peer);
}
