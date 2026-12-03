import { deflateSync } from 'node:zlib';

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

const crc32 = (buffer) => {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
};

const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
};

// Muted tones that sit comfortably next to the gold accent: umber, sage, slate, wine, olive, plum.
const PALETTE = [
  { from: [0x4a, 0x3a, 0x2e], to: [0x1d, 0x18, 0x14] },
  { from: [0x38, 0x48, 0x42], to: [0x16, 0x1b, 0x19] },
  { from: [0x37, 0x41, 0x52], to: [0x14, 0x17, 0x1c] },
  { from: [0x4c, 0x35, 0x3a], to: [0x1c, 0x13, 0x15] },
  { from: [0x47, 0x42, 0x2e], to: [0x1b, 0x19, 0x12] },
  { from: [0x3b, 0x35, 0x4b], to: [0x16, 0x14, 0x1c] },
];
const GOLD = [0xc2, 0xa4, 0x68];

const hash = (text) => [...text].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) >>> 0, 7);
const clamp01 = (value) => Math.min(Math.max(value, 0), 1);
const mix = (a, b, t) => Math.round(a + (b - a) * t);

// Deterministic 600x450 PNG: a muted diagonal gradient with a thin gold ring and a small gold diamond,
// echoing the storefront logo. The tone is picked from the seed so products stay distinguishable.
export const createPlaceholderPng = (seed, width = 600, height = 450) => {
  const digest = hash(seed);
  const { from, to } = PALETTE[digest % PALETTE.length];
  // A second, independent slice of the hash varies the ring size so every product gets its own image.
  const variant = Math.floor(digest / PALETTE.length) % 6;
  const cx = width / 2;
  const cy = height / 2;
  const ringRadius = height * (0.24 + variant * 0.025);
  const ringHalfWidth = 1.5;
  const diamondRadius = height * 0.1;

  const raw = Buffer.alloc((width * 3 + 1) * height);
  let offset = 0;
  for (let y = 0; y < height; y += 1) {
    raw[offset++] = 0;
    for (let x = 0; x < width; x += 1) {
      const t = (x / width + y / height) / 2;
      const dx = x - cx;
      const dy = y - cy;

      // Anti-aliased coverage (0..1) of the ring and the diamond.
      const ring = clamp01(ringHalfWidth + 0.5 - Math.abs(Math.hypot(dx, dy) - ringRadius));
      const diamond = clamp01(diamondRadius + 0.5 - (Math.abs(dx) + Math.abs(dy)));
      const gold = Math.max(ring * 0.75, diamond * 0.9);

      for (let c = 0; c < 3; c += 1) {
        raw[offset++] = mix(mix(from[c], to[c], t), GOLD[c], gold);
      }
    }
  }

  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8; // bit depth
  header[9] = 2; // colour type: RGB

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
};
