// Custom minimalist mailbox-slot & parcel icon for nl-postnl-size (#f5f3ec + #d9a441 on #2f5746).
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const stroke = n * 0.038;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = x + 0.5;
      const v = y + 0.5;
      // Outer rounded parcel box outline (0.20..0.80 x, 0.24..0.76 y)
      const bx1 = n * 0.20, bx2 = n * 0.80;
      const by1 = n * 0.24, by2 = n * 0.76;
      const dTop = distToSegment(u, v, bx1, by1, bx2, by1);
      const dBot = distToSegment(u, v, bx1, by2, bx2, by2);
      const dL = distToSegment(u, v, bx1, by1, bx1, by2);
      const dR = distToSegment(u, v, bx2, by1, bx2, by2);
      // Mailbox slot slit bar inside top third
      const dSlot = distToSegment(u, v, n * 0.30, n * 0.41, n * 0.70, n * 0.41);
      // Dimension tick mark lines below
      const dMeasure = distToSegment(u, v, n * 0.30, n * 0.61, n * 0.70, n * 0.61);
      const dTickL = distToSegment(u, v, n * 0.30, n * 0.56, n * 0.30, n * 0.66);
      const dTickR = distToSegment(u, v, n * 0.70, n * 0.56, n * 0.70, n * 0.66);

      const isBox = Math.min(dTop, dBot, dL, dR) < stroke;
      const isSlot = dSlot < stroke * 1.15;
      const isMeasure = Math.min(dMeasure, dTickL, dTickR) < stroke * 0.72;
      const color = isSlot ? 0xd9a441 : (isBox || isMeasure) ? 0xf5f3ec : 0x2f5746;
      data.writeUIntBE(color, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
