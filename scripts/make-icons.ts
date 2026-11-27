/** Generates the PWA icons (no native canvas needed). Run: bun scripts/make-icons.ts */
import fs from 'node:fs';
import path from 'node:path';
import { deflateSync } from 'node:zlib';

const crcTable = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Buffer) {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function png(size: number, pixel: (x: number, y: number) => [number, number, number, number]) {
  const stride = size * 4 + 1;
  const raw = Buffer.alloc(stride * size);
  for (let y = 0; y < size; y++) {
    raw[y * stride] = 0;
    for (let x = 0; x < size; x++) {
      const [r, g, b, a] = pixel(x, y);
      const o = y * stride + 1 + x * 4;
      raw[o] = r;
      raw[o + 1] = g;
      raw[o + 2] = b;
      raw[o + 3] = a;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function draw(size: number) {
  return png(size, (x, y) => {
    const u = x / size;
    const v = y / size;
    // diagonal indigo → violet gradient
    const t = Math.min(1, (u + v) / 2);
    let r = Math.round(79 + (124 - 79) * t);
    let g = Math.round(70 + (58 - 70) * t);
    let b = Math.round(229 + (237 - 229) * t);
    // soft glow in the top-right
    const dx = u - 0.8;
    const dy = v - 0.2;
    const glow = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) * 2.2) * 0.18;
    r = Math.min(255, Math.round(r + 60 * glow));
    g = Math.min(255, Math.round(g + 60 * glow));
    b = Math.min(255, Math.round(b + 60 * glow));
    // white "E" mark
    const inE =
      (u > 0.27 && u < 0.35 && v > 0.27 && v < 0.73) ||
      (u >= 0.35 && u < 0.72 && v > 0.27 && v < 0.35) ||
      (u >= 0.35 && u < 0.64 && v > 0.455 && v < 0.535) ||
      (u >= 0.35 && u < 0.72 && v > 0.65 && v < 0.73);
    if (inE) return [255, 255, 255, 255];
    // amber accent square
    if (u > 0.62 && u < 0.74 && v > 0.44 && v < 0.56) return [251, 191, 36, 255];
    return [r, g, b, 255];
  });
}

const dir = path.resolve(process.cwd(), 'public');
fs.mkdirSync(dir, { recursive: true });
for (const size of [192, 512]) {
  fs.writeFileSync(path.join(dir, `icon-${size}.png`), draw(size));
  console.log(`wrote public/icon-${size}.png`);
}
