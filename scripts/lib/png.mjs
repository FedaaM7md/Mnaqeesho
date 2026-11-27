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
 * Brand social card: a cream paper field, an olive oven arch, a saffron sun
 * and a sesame-flecked manakish. Drawn from the same tokens as the site.
 */
export function makeSocialCard(theme = {}) {
  const width = 1200;
  const height = 630;
  const ink = hexToRgb(theme.ink, [38, 32, 24]);
  const brand = hexToRgb(theme.brand, [67, 80, 47]);
  const accent = hexToRgb(theme.accent, [217, 154, 43]);
  const paper = hexToRgb(theme.paper, [248, 240, 223]);
  const surface = hexToRgb(theme.surface, [255, 251, 242]);
  const crust = [223, 174, 103];
  const zaatar = [92, 108, 57];
  const crustDark = [185, 129, 63];

  const archX = 900;
  const archTop = 215;
  const archR = 235;
  const ring = 36;
  const seed = (x, y) => {
    const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
    return n - Math.floor(n);
  };

  return makePng(width, height, (x, y) => {
    let color = paper.slice();
    const glow = Math.max(0, 1 - Math.hypot(x - 330, y - 360) / 460);
    color = mix(color, surface, glow * 0.55);

    if (x % 24 === 0 || y % 24 === 0) color = mix(color, crustDark, 0.035);

    const inArchTop = y <= archTop && y >= archTop - archR - ring;
    const topDistance = Math.hypot(x - archX, y - archTop);
    const inLegs = y > archTop && y < height;
    const legDistance = Math.abs(Math.abs(x - archX) - archR);
    if ((inArchTop && Math.abs(topDistance - archR) < ring) || (inLegs && legDistance < ring)) {
      color = mix(color, brand, 0.96);
    }

    const sunDistance = Math.hypot(x - archX, y - 330);
    if (sunDistance < 88) color = mix(color, accent, 0.92);

    const breadDistance = Math.hypot(x - 330, y - 390);
    if (breadDistance < 182) color = mix(color, crustDark, 0.95);
    if (breadDistance < 174) color = mix(color, crust, 1);
    if (breadDistance < 150) color = mix(color, zaatar, 1);

    if (breadDistance < 160 && breadDistance > 150) color = mix(color, crustDark, 0.3);

    if (breadDistance < 146) {
      const fleck = seed(x, y);
      if (fleck > 0.94) color = mix(color, [74, 90, 45], 0.9);
      else if (fleck > 0.89) color = mix(color, [239, 192, 90], 0.55);
    }

    if (breadDistance < 190 && breadDistance > 182) {
      const fleck = seed(x + 40, y - 20);
      if (fleck > 0.93) color = mix(color, [248, 240, 223], 0.85);
    }

    for (let i = 0; i < 9; i += 1) {
      const sx = 520 + i * 63;
      const sy = 90 + ((i * 97) % 470);
      if (Math.hypot(x - sx, y - sy) < 4) color = mix(color, crust, 0.8);
    }

    const vignette = Math.max(0, (Math.hypot(x - width * 0.5, y - height * 0.5) - 380) / 500);
    color = mix(color, ink, Math.min(0.12, vignette * 0.12));

    return color.map((channel) => channel);
  });
}
