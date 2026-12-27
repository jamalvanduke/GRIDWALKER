// Just enough WebSocket for the local duel server: short text messages only.
import { createHash } from 'node:crypto';

const MAX_MESSAGE = 4096;

function frame(opcode, body) {
  const n = body.length;
  const head = n < 126 ? Buffer.from([0x80 | opcode, n])
    : n < 65536 ? Buffer.from([0x80 | opcode, 126, n >> 8, n & 255])
    : Buffer.from([0x80 | opcode, 127, 0, 0, 0, 0, n >>> 24, (n >> 16) & 255, (n >> 8) & 255, n & 255]);
  return Buffer.concat([head, body]);
}

/** Completes the handshake. Returns {send, close}, or null if the request is refused. */
export function accept(req, socket, onMessage, onClose) {
  const key = req.headers['sec-websocket-key'], origin = req.headers.origin;
  // Refuse pages from other sites that try to reach this server through a browser.
  let sameSite = !origin;
  try { sameSite = sameSite || new URL(origin).host === req.headers.host; } catch {}
  if (!key || !sameSite) { socket.destroy(); return null; }
  const answer = createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${answer}\r\n\r\n`);
  socket.setNoDelay(true);

  let buffer = Buffer.alloc(0), open = true;
  const end = () => { if (!open) return; open = false; socket.destroy(); onClose(); };
  socket.on('close', end).on('error', end);
  socket.on('data', data => {
    buffer = Buffer.concat([buffer, data]);
    while (open && buffer.length >= 2) {
      const opcode = buffer[0] & 15, masked = buffer[1] & 128;
      let n = buffer[1] & 127, at = 2;
      if (n === 126) { if (buffer.length < 4) return; n = buffer.readUInt16BE(2); at = 4; }
      if (!masked || n === 127 || n > MAX_MESSAGE || !(buffer[0] & 128)) return end();
      if (buffer.length < at + 4 + n) return;
      const mask = buffer.subarray(at, at + 4), body = Buffer.from(buffer.subarray(at + 4, at + 4 + n));
      for (let i = 0; i < n; i++) body[i] ^= mask[i % 4];
      buffer = buffer.subarray(at + 4 + n);
      if (opcode === 1) onMessage(body.toString('utf8'));
      else if (opcode === 9) socket.write(frame(10, body));
      else if (opcode === 8) return end();
    }
  });
  return {
    send: text => { if (open) socket.write(frame(1, Buffer.from(text))); },
    close: () => { if (open) { socket.write(frame(8, Buffer.alloc(0))); end(); } }
  };
}
