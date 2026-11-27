import zlib from 'node:zlib';

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let index = 0; index < 256; index += 1) {
    let value = index;
    for (let bit = 0; bit < 8; bit += 1) {
      value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    }
    table[index] = value >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeBuffer = Buffer.from(type, 'ascii');
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 0);
  return Buffer.concat([length, typeBuffer, data, crc]);
}

function hexToRgb(hex, fallback = [15, 29, 42]) {
  const value = String(hex || '').replace('#', '');
  if (!/^[0-9a-f]{6}$/i.test(value)) return fallback;
  return [
    parseInt(value.slice(0, 2), 16),
    parseInt(value.slice(2, 4), 16),
    parseInt(value.slice(4, 6), 16)
  ];
}

function mix(a, b, amount) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * amount),
    Math.round(a[1] + (b[1] - a[1]) * amount),
    Math.round(a[2] + (b[2] - a[2]) * amount)
  ];
}

function clamp(value) {
  return Math.max(0, Math.min(255, Math.round(value)));
}

export function makePng(width, height, paint) {
  const raw = Buffer.alloc((width * 3 + 1) * height);
  let offset = 0;
  for (let y = 0; y < height; y += 1) {
    raw[offset] = 0;
    offset += 1;
    for (let x = 0; x < width; x += 1) {
      const [r, g, b] = paint(x, y);
      raw[offset] = clamp(r);
      raw[offset + 1] = clamp(g);
      raw[offset + 2] = clamp(b);
      offset += 3;
    }
  }

  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 2;
  header[10] = 0;
  header[11] = 0;
  header[12] = 0;

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

/**
 * Brand-neutral social card: a deep gradient, a fine grid and three
 * concentric rings. Deliberately no text, so it suits any brand tokens.
 */
export function makeSocialCard(theme = {}) {
  const width = 1200;
  const height = 630;
  const ink = hexToRgb(theme.ink, [15, 29, 42]);
  const brand = hexToRgb(theme.brand, [31, 111, 92]);
  const accent = hexToRgb(theme.accent, [217, 116, 74]);
  const paper = hexToRgb(theme.paper, [247, 245, 240]);

  const ringX = width * 0.76;
  const ringY = height * 0.5;

  return makePng(width, height, (x, y) => {
    const gx = x / width;
    const gy = y / height;
    let color = mix(ink, brand, Math.min(1, (gx * 0.7 + gy * 0.75) * 0.9));
    color = mix(color, [4, 10, 18], Math.min(0.45, Math.max(0, (gx - 0.42) * 0.75)));

    const glowDistance = Math.hypot(x - width * 0.82, y - height * 0.2);
    const glow = Math.max(0, 1 - glowDistance / 520);
    color = mix(color, accent, glow * glow * 0.22);

    const grid = (x % 72 === 0 || y % 72 === 0) ? 0.045 : 0;
    color = mix(color, paper, grid);

    const distance = Math.hypot(x - ringX, y - ringY);
    const rings = [168, 244, 320];
    for (const radius of rings) {
      const edge = Math.abs(distance - radius);
      if (edge < 1.15) {
        color = mix(color, accent, 0.55);
      } else if (edge < 2.4) {
        color = mix(color, accent, 0.18);
      }
    }

    if (distance < 6) color = mix(color, paper, 0.9);

    const barDistance = Math.abs(x - width * 0.085);
    if (barDistance < 3 && y > height * 0.16 && y < height * 0.84) {
      color = mix(color, accent, 0.9);
    }

    const vignette = Math.max(0, (Math.hypot(gx - 0.5, gy - 0.5) - 0.35) / 0.55);
    color = mix(color, [3, 8, 14], Math.min(0.3, vignette * 0.3));

    return color.map((channel) => channel);
  });
}
