/**
 * Builds the original SVG food illustrations and branch map cards from the
 * same menu data the templates use. Run with `node scripts/make-visuals.mjs`
 * after changing an item's `art` block. The generated files are committed so
 * a static build never needs to run this step.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const menu = JSON.parse(fs.readFileSync(path.join(root, 'content', 'data', 'menu.json'), 'utf8'));
const menuDir = path.join(root, 'public', 'visuals', 'menu');
const mapDir = path.join(root, 'public', 'visuals', 'maps');
fs.mkdirSync(menuDir, { recursive: true });
fs.mkdirSync(mapDir, { recursive: true });

const P = {
  paper: '#F8F0DF',
  cream: '#FBF3E1',
  sand: '#EFE1C6',
  sand2: '#E4D2B0',
  olive: '#43502F',
  olive2: '#6B7A45',
  olive3: '#87965C',
  oliveSoft: '#DDE2C8',
  saffron: '#D99A2B',
  saffron2: '#EFC05A',
  saffronDeep: '#B9771C',
  crust: '#DFAE67',
  crustLight: '#EFCB90',
  crustDark: '#B9813F',
  wood: '#DDB27A',
  woodDark: '#B98950',
  cheese: '#F0CB6E',
  cheeseLight: '#F9E3A6',
  cheeseDark: '#DCA94A',
  meat: '#8C4A34',
  meat2: '#AE6247',
  tomato: '#C26848',
  white: '#FFFCF4',
  ink: '#2B241C',
  pistachio: '#7D8E4A',
  red: '#A9422E',
  berry: '#8D2F3A'
};

function hash(value) {
  let h = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rngFor(seed) {
  let state = seed || 1;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f = (value) => Number(value.toFixed(2));

function sesame(rng, count, cx, cy, rx, ry, size = 3.2) {
  let s = '';
  for (let i = 0; i < count; i += 1) {
    const angle = rng() * Math.PI * 2;
    const radius = Math.sqrt(rng());
    const x = cx + Math.cos(angle) * rx * radius;
    const y = cy + Math.sin(angle) * ry * radius;
    const rotation = f(rng() * 180);
    s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(size + rng() * 1.4)}" ry="${f(1.5 + rng())}" fill="${P.cream}" opacity=".88" transform="rotate(${rotation} ${f(x)} ${f(y)})"/>`;
  }
  return s;
}

function sesameSheet(seed) {
  const rng = rngFor(seed);
  let s = '';
  for (let i = 0; i < 16; i += 1) {
    const x = 35 + rng() * 530;
    const y = 35 + rng() * 530;
    const inCentre = Math.hypot(x - 300, y - 380) < 215;
    if (inCentre && rng() > 0.25) continue;
    s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(2.4 + rng() * 2)}" ry="${f(1.2 + rng())}" fill="${P.crustDark}" opacity=".28" transform="rotate(${f(rng() * 180)} ${f(x)} ${f(y)})"/>`;
  }
  return s;
}

function steam(seed, color = '#FFFDF6', x = 300, y = 190, scale = 1) {
  const rng = rngFor(seed);
  let s = `<g fill="none" stroke="${color}" stroke-linecap="round" opacity=".55">`;
  for (let i = 0; i < 3; i += 1) {
    const dx = (i - 1) * 42 * scale + (rng() - 0.5) * 12;
    const start = y + i * 10;
    s += `<path d="M${f(x + dx)} ${f(start)}c-16 -24 18 -38 2 -62c-10 -16 2 -28 12 -38" stroke-width="${f((3.4 - i * 0.5) * scale)}"/>`;
  }
  return `${s}</g>`;
}

function sprig(x, y, rotation = 0, scale = 1, color = P.olive2) {
  return `<g transform="translate(${x} ${y}) rotate(${rotation}) scale(${scale})" fill="none" stroke="${color}" stroke-width="3.4" stroke-linecap="round">
    <path d="M0 58C4 26 8 2 20 -24"/>
    <path d="M10 12c14-4 22 1 26 13-14 3-23-2-26-13Z" fill="${color}" stroke="none"/>
    <path d="M7 28c-12-5-20-1-24 10 12 4 20 0 24-10Z" fill="${color}" stroke="none"/>
    <path d="M14 2c12-7 21-4 27 7-12 6-21 3-27-7Z" fill="${color}" stroke="none"/>
    <path d="M4 44c-10-6-18-3-23 6 10 5 18 3 23-6Z" fill="${color}" stroke="none"/>
  </g>`;
}

function board() {
  const rng = rngFor(11);
  let grain = '';
  for (let i = 0; i < 5; i += 1) {
    const rx = 60 + i * 30;
    grain += `<path d="M${300 - rx} 422c${rx * 0.5} ${-16 - i * 4} ${rx * 1.5} ${-16 - i * 4} ${rx * 2} 0" fill="none" stroke="${P.woodDark}" stroke-width="2" opacity=".22"/>`;
  }
  return `<defs>
      <linearGradient id="boardGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#E1B077"/><stop offset=".55" stop-color="${P.wood}"/><stop offset="1" stop-color="#C08A4D"/>
      </linearGradient>
    </defs>
    <ellipse cx="300" cy="515" rx="215" ry="26" fill="#9E7A47" opacity=".22"/>
    <circle cx="300" cy="392" r="208" fill="url(#boardGrad)"/>
    <circle cx="300" cy="392" r="208" fill="none" stroke="${P.woodDark}" stroke-width="2" opacity=".55"/>
    <circle cx="300" cy="392" r="186" fill="none" stroke="${P.cream}" stroke-width="2" opacity=".28"/>
    ${grain}
    <g opacity=".3">${sesame(rng, 7, 300, 392, 195, 195, 2.4)}</g>`;
}

function plate() {
  return `<ellipse cx="300" cy="510" rx="205" ry="24" fill="#9E7A47" opacity=".18"/>
    <ellipse cx="300" cy="430" rx="238" ry="96" fill="${P.cream}" stroke="${P.sand2}" stroke-width="3"/>
    <ellipse cx="300" cy="424" rx="202" ry="74" fill="${P.white}" stroke="${P.sand}" stroke-width="2"/>`;
}

function frame(seed, inner, options = {}) {
  const arch = options.arch !== false;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600" role="img" aria-hidden="true">
  <defs>
    <radialGradient id="bg" cx="50%" cy="36%" r="78%">
      <stop offset="0" stop-color="#FDF8EC"/><stop offset=".72" stop-color="${P.paper}"/><stop offset="1" stop-color="#F1E3C8"/>
    </radialGradient>
    <radialGradient id="sun" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="${P.saffron2}" stop-opacity=".5"/><stop offset="1" stop-color="${P.saffron2}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="600" height="600" fill="url(#bg)"/>
  <circle cx="300" cy="255" r="235" fill="url(#sun)"/>
  ${arch ? `<path d="M50 590V283a250 250 0 0 1 500 0v307Z" fill="#EFE2C6" opacity=".5"/><path d="M50 590V283a250 250 0 0 1 500 0v307" fill="none" stroke="#D8C5A2" stroke-width="2.4"/>` : ''}
  <g opacity=".5">${sesameSheet(seed)}</g>
  ${inner}
</svg>
`;
}

function manakish(item) {
  const t = item.art?.tone || 'zaatar';
  const rng = rngFor(hash(item.id));
  const toppings = {
    zaatar: { base: '#5C6C39', fleck: ['#45552A', '#75854A'], oil: P.saffron2 },
    cheese: { base: P.cheese, fleck: [P.cheeseLight, P.cheeseDark] },
    mixed: { base: '#5C6C39', fleck: ['#45552A', P.cheeseLight] },
    meat: { base: P.tomato, fleck: [P.meat, P.meat2] },
    labneh: { base: '#FFFDF6', fleck: ['#F1E2C6', P.pistachio] },
    spinach: { base: '#6B7C45', fleck: ['#41552C', '#F0DFC0'] },
    muhammara: { base: P.red, fleck: ['#872F22', '#C05B3D'] },
    sujuk: { base: P.cheese, fleck: ['#A63E2E', '#8A2E24'] },
    chicken: { base: '#F4E4C4', fleck: [P.crustDark, P.pistachio] }
  };
  const tone = toppings[t] || toppings.zaatar;
  let top = '';

  if (t === 'mixed') {
    top += `<rect x="130" y="210" width="340" height="300" fill="${P.cheese}"/>`;
    top += `<rect x="130" y="210" width="172" height="300" fill="#5C6C39"/>`;
    top += sesame(rng, 18, 210, 356, 60, 90, 3.4);
    top += sesame(rng, 12, 385, 356, 55, 80, 3.4);
    top += `<ellipse cx="378" cy="340" rx="34" ry="18" fill="${P.cheeseLight}" opacity=".8"/>`;
  } else {
    top += `<rect x="130" y="210" width="340" height="300" fill="${tone.base}"/>`;
    if (t === 'zaatar' || t === 'spinach' || t === 'muhammara' || t === 'meat') {
      for (let i = 0; i < 54; i += 1) {
        const angle = rng() * Math.PI * 2;
        const radius = Math.sqrt(rng());
        const x = 300 + Math.cos(angle) * 152 * radius;
        const y = 356 + Math.sin(angle) * 118 * radius;
        top += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(2 + rng() * 5)}" ry="${f(1.6 + rng() * 3)}" fill="${tone.fleck[Math.floor(rng() * tone.fleck.length)]}" opacity=".8" transform="rotate(${f(rng() * 180)} ${f(x)} ${f(y)})"/>`;
      }
    }
    if (t === 'cheese') {
      for (let i = 0; i < 15; i += 1) {
        const angle = rng() * Math.PI * 2;
        const radius = Math.sqrt(rng()) * 0.8;
        top += `<ellipse cx="${f(300 + Math.cos(angle) * 150 * radius)}" cy="${f(356 + Math.sin(angle) * 114 * radius)}" rx="${f(18 + rng() * 26)}" ry="${f(12 + rng() * 18)}" fill="${rng() > 0.5 ? P.cheeseLight : P.cheeseDark}" opacity=".85"/>`;
      }
      top += `<g fill="${P.olive}">`;
      for (let i = 0; i < 12; i += 1) {
        top += `<circle cx="${f(190 + rng() * 220)}" cy="${f(270 + rng() * 170)}" r="2.6" opacity=".65"/>`;
      }
      top += '</g>';
    }
    if (t === 'meat') {
      for (let i = 0; i < 46; i += 1) {
        top += `<circle cx="${f(180 + rng() * 240)}" cy="${f(270 + rng() * 170)}" r="${f(5 + rng() * 6)}" fill="${rng() > 0.5 ? P.meat : P.meat2}" opacity=".9"/>`;
      }
      for (let i = 0; i < 16; i += 1) {
        top += `<ellipse cx="${f(190 + rng() * 220)}" cy="${f(280 + rng() * 150)}" rx="4.4" ry="3" fill="${P.cream}"/>`;
      }
    }
    if (t === 'labneh') {
      top += `<path d="M196 384c22-40 70-52 112-34 34 15 62 0 92-18 22-13 44 8 30 30-20 31-86 52-148 44-46-6-86-12-86-22Z" fill="${P.white}" opacity=".9"/>`;
      top += `<ellipse cx="306" cy="348" rx="52" ry="22" fill="${P.saffron2}" opacity=".55"/>`;
      top += `<g fill="${P.pistachio}"><circle cx="250" cy="348" r="4"/><circle cx="342" cy="330" r="3.4"/><circle cx="370" cy="362" r="3"/><circle cx="292" cy="384" r="3.6"/></g>`;
    }
    if (t === 'spinach') {
      for (let i = 0; i < 18; i += 1) {
        const x = 185 + rng() * 230;
        const y = 275 + rng() * 160;
        top += `<path d="M${f(x)} ${f(y)}c18-10 36-4 42 12" fill="none" stroke="#3E5228" stroke-width="6" stroke-linecap="round" opacity=".8"/>`;
      }
      for (let i = 0; i < 12; i += 1) {
        top += `<path d="M${f(190 + rng() * 220)} ${f(280 + rng() * 150)}c12-8 24-6 32 2" fill="none" stroke="${P.cream}" stroke-width="4" stroke-linecap="round" opacity=".85"/>`;
      }
    }
    if (t === 'muhammara') {
      for (let i = 0; i < 10; i += 1) {
        const x = 200 + rng() * 200;
        const y = 290 + rng() * 130;
        top += `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rng() * 180)})"><ellipse rx="13" ry="9" fill="#E7C08A"/><path d="M-10 0h20M0-7v14" stroke="#9A6A3B" stroke-width="2"/></g>`;
      }
    }
    if (t === 'sujuk') {
      for (let i = 0; i < 10; i += 1) {
        const x = 190 + rng() * 220;
        const y = 280 + rng() * 160;
        top += `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(-35 + rng() * 70)})"><rect x="-26" y="-9" width="52" height="18" rx="9" fill="${i % 3 === 0 ? '#8A2E24' : '#A63E2E'}"/><path d="M-14-2h28" stroke="#C7664A" stroke-width="2" opacity=".6"/></g>`;
      }
    }
    if (t === 'chicken') {
      for (let i = 0; i < 20; i += 1) {
        const x = 190 + rng() * 220;
        const y = 280 + rng() * 150;
        top += `<path d="M${f(x)} ${f(y)}c14-8 26-2 34 8" fill="none" stroke="${P.crustDark}" stroke-width="5" stroke-linecap="round" opacity=".9"/>`;
      }
      top += `<g fill="${P.pistachio}"><circle cx="240" cy="330" r="3.4"/><circle cx="330" cy="300" r="3"/><circle cx="360" cy="390" r="3.6"/><circle cx="280" cy="400" r="3"/></g>`;
    }
  }

  let s = board();
  s += `<ellipse cx="300" cy="382" rx="192" ry="158" fill="${P.crustDark}" opacity=".2"/>`;
  for (let i = 0; i < 18; i += 1) {
    const angle = (i / 18) * Math.PI * 2;
    s += `<circle cx="${f(300 + Math.cos(angle) * 181)}" cy="${f(356 + Math.sin(angle) * 149)}" r="${f(9 + (i % 3) * 2.5)}" fill="${P.crust}" opacity=".95"/>`;
  }
  s += `<ellipse cx="300" cy="356" rx="184" ry="152" fill="${P.crust}" transform="rotate(-4 300 356)"/>`;
  s += `<ellipse cx="300" cy="356" rx="182" ry="150" fill="${P.crustLight}" transform="rotate(-4 300 356)"/>`;
  s += `<clipPath id="top"><ellipse cx="300" cy="356" rx="178" ry="146" transform="rotate(-4 300 356)"/></clipPath>`;
  s += `<g clip-path="url(#top)">${top}</g>`;
  s += `<ellipse cx="300" cy="356" rx="178" ry="146" fill="none" stroke="${P.crustDark}" stroke-width="2.4" opacity=".45" transform="rotate(-4 300 356)"/>`;
  for (let i = 0; i < 9; i += 1) {
    const angle = rng() * Math.PI * 2;
    s += `<ellipse cx="${f(300 + Math.cos(angle) * 176)}" cy="${f(356 + Math.sin(angle) * 143)}" rx="${f(4 + rng() * 7)}" ry="${f(2 + rng() * 3)}" fill="${P.crustDark}" opacity=".28" transform="rotate(${f(rng() * 180)} ${f(300 + Math.cos(angle) * 176)} ${f(356 + Math.sin(angle) * 143)})"/>`;
  }
  s += sesame(rng, 10, 300, 356, 180, 146, 2.4);
  s += steam(hash(item.id) + 2, '#FFFDF6', 300, 185, 0.9);
  s += sprig(470, 455, -18, 0.72);
  return frame(hash(item.id), s);
}

function fatayer(item) {
  const rng = rngFor(hash(item.id));
  const fills = {
    spinach: '#4F6533',
    cheese: P.cheeseLight,
    meat: P.meat,
    zaatar: '#5C6C39',
    potato: '#F0E2C2',
    pumpkin: '#E39A3E'
  };
  const fill = fills[item.art?.tone] || '#5C6C39';

  const triangle = (cx, cy, scale, rotation, accent) => {
    const r = rngFor(hash(item.id) + cx + cy);
    let s = `<g transform="translate(${cx} ${cy}) rotate(${rotation}) scale(${scale})">
      <path d="M0-122C14-122 22-112 30-88L82 58C92 86 78 104 48 104H-48C-78 104-92 86-82 58L-30-88C-22-112-14-122 0-122Z" fill="${P.crust}" stroke="${P.crustDark}" stroke-width="3"/>
      <path d="M0-78C9-78 14-72 18-56L58 46C64 62 56 72 39 72H-39C-56 72-64 62-58 46L-18-56C-14-72-9-78 0-78Z" fill="${accent}"/>
      <path d="M-44 58C-20 70 20 70 44 58" fill="none" stroke="${P.crustLight}" stroke-width="6" stroke-linecap="round" opacity=".7"/>
    </g>`;
    for (let i = 0; i < 8; i += 1) {
      const fx = cx - 30 + r() * 60;
      const fy = cy - 30 + r() * 70;
      s += `<circle cx="${f(fx)}" cy="${f(fy)}" r="${f(2 + r() * 3)}" fill="${P.crustDark}" opacity=".22"/>`;
    }
    s += sesame(r, 7, cx, cy, 46, 58, 2.4);
    return s;
  };

  let s = board();
  s += `<ellipse cx="300" cy="420" rx="185" ry="58" fill="${P.woodDark}" opacity=".18"/>`;
  s += triangle(238, 438, 0.86, -10, fill);
  s += triangle(372, 420, 0.82, 8, fill);
  s += triangle(304, 304, 0.94, -2, fill);
  s += sprig(468, 455, -18, 0.68);
  s += steam(hash(item.id) + 3, '#FFFDF6', 300, 180, 0.7);
  return frame(hash(item.id), s);
}

function saj(item) {
  const rng = rngFor(hash(item.id));
  const fills = {
    chicken: P.crustDark,
    cheese: P.cheeseLight,
    meat: P.meat,
    halloumi: '#F3E3B8',
    honey: P.saffron2
  };
  const fill = fills[item.art?.tone] || P.cheese;

  let s = `<ellipse cx="300" cy="520" rx="230" ry="24" fill="#9E7A47" opacity=".2"/>`;
  s += `<ellipse cx="300" cy="398" rx="244" ry="146" fill="#3E3A30"/>`;
  s += `<ellipse cx="300" cy="392" rx="222" ry="128" fill="#5A5343"/>`;
  s += `<ellipse cx="300" cy="386" rx="198" ry="110" fill="#6E6450"/>`;
  s += `<path d="M426 300c66-18 108-8 132 12" fill="none" stroke="#3E3A30" stroke-width="18" stroke-linecap="round"/>`;
  s += `<g transform="translate(300 380) rotate(-12)">
    <rect x="-150" y="-62" width="300" height="124" rx="62" fill="${P.crust}" stroke="${P.crustDark}" stroke-width="3"/>
    <path d="M-120-30h240M-128 0h256M-120 30h240" stroke="${P.crustDark}" stroke-width="3" opacity=".28"/>
    <ellipse cx="148" cy="0" rx="18" ry="60" fill="${P.crustLight}"/>
    <ellipse cx="148" cy="0" rx="12" ry="48" fill="${fill}"/>
    <path d="M-64-50c34-16 78-16 112 0" fill="none" stroke="${P.crustLight}" stroke-width="7" stroke-linecap="round" opacity=".8"/>
  </g>`;
  s += `<g transform="translate(300 300) rotate(6)">
    <rect x="-126" y="-44" width="252" height="88" rx="44" fill="${P.crustLight}" stroke="${P.crustDark}" stroke-width="2.4" opacity=".92"/>
    <ellipse cx="-118" cy="0" rx="15" ry="42" fill="${fill}"/>
  </g>`;
  s += `<g fill="${P.pistachio}"><circle cx="240" cy="300" r="4"/><circle cx="270" cy="286" r="3"/><circle cx="392" cy="420" r="4"/></g>`;
  s += sesame(rng, 14, 300, 370, 160, 90, 3);
  s += steam(hash(item.id) + 4, '#FFFDF6', 300, 190, 0.9);
  s += sprig(478, 470, -20, 0.7);
  return frame(hash(item.id), s);
}

function pastry(item) {
  const rng = rngFor(hash(item.id));
  const tone = item.art?.tone || 'cinnamon';
  let s = plate();

  if (tone === 'znoud') {
    s += `<g transform="translate(300 390)">
      <g transform="rotate(-14)"><rect x="-150" y="-30" width="210" height="60" rx="30" fill="${P.crustLight}" stroke="${P.crustDark}" stroke-width="2.4"/><ellipse cx="60" cy="0" rx="26" ry="30" fill="${P.cream}"/></g>
      <g transform="rotate(6) translate(10 24)"><rect x="-140" y="-30" width="215" height="60" rx="30" fill="${P.crust}" stroke="${P.crustDark}" stroke-width="2.4"/><ellipse cx="75" cy="0" rx="26" ry="30" fill="${P.cream}"/></g>
      <g transform="rotate(-3) translate(-16 74)"><rect x="-130" y="-28" width="205" height="56" rx="28" fill="${P.crustLight}" stroke="${P.crustDark}" stroke-width="2.4"/><ellipse cx="75" cy="0" rx="24" ry="28" fill="${P.cream}"/></g>
    </g>`;
    for (let i = 0; i < 5; i += 1) {
      s += `<path d="M${190 + i * 42} 332c18 14 30 40 22 70" fill="none" stroke="${P.saffronDeep}" stroke-width="4" stroke-linecap="round" opacity=".7"/>`;
    }
    s += `<g fill="${P.pistachio}"><circle cx="248" cy="466" r="5"/><circle cx="286" cy="476" r="4"/><circle cx="330" cy="468" r="5"/><circle cx="368" cy="458" r="3.6"/></g>`;
  } else if (tone === 'date') {
    s += `<g transform="translate(300 400) rotate(-6)">
      <rect x="-170" y="-86" width="340" height="172" rx="86" fill="${P.crust}" stroke="${P.crustDark}" stroke-width="3"/>
      <path d="M-136-40c70-20 140-20 210 0M-150 4c80-22 160-22 240 0M-136 48c70-20 140-20 210 0" fill="none" stroke="${P.crustDark}" stroke-width="4" opacity=".28"/>
      <path d="M-150-52C-96-34-44-34 4-52M-160 4C-100 24-38 24 22 4M-142 56C-88 76-30 76 26 56" fill="none" stroke="${P.crustDark}" stroke-width="4" opacity=".28"/>
      <rect x="-54" y="-20" width="108" height="40" rx="20" fill="#7A4329"/>
      <path d="M-40 0h80" stroke="#5B2E1B" stroke-width="6" stroke-linecap="round" opacity=".5"/>
    </g>`;
    s += sesame(rng, 26, 300, 400, 150, 70, 3.2);
  } else if (tone === 'chocolate') {
    s += `<g transform="translate(300 390)">
      <path d="M-180 60C-190-40-110-120-10-120c74 0 132 38 170 96-46-22-94-20-124 10-30 30-56 62-104 70-52 8-88 2-112 4Z" fill="${P.crust}" stroke="${P.crustDark}" stroke-width="3"/>
      <path d="M-148 30C-150-36-92-92-18-92c50 0 92 20 124 60-40-14-80-10-106 16-22 22-48 46-86 52-26 4-46 2-62-6Z" fill="${P.crustLight}"/>
      <path d="M-96-44c36-24 82-24 120 0" fill="none" stroke="#6B3A22" stroke-width="8" stroke-linecap="round" opacity=".8"/>
      <path d="M-60-84c-2 30 6 56 24 78" fill="none" stroke="${P.crustDark}" stroke-width="4" opacity=".35"/>
      <path d="M-110-20c22-26 54-38 88-36M-92 16c18-20 42-30 70-30M100-32c-20-18-44-26-68-24" fill="none" stroke="${P.crustDark}" stroke-width="3" opacity=".3"/>
    </g>`;
  } else {
    s += `<g transform="translate(300 390)">
      <circle r="150" fill="${P.crust}" stroke="${P.crustDark}" stroke-width="3"/>
      <path d="M0 0c-26-56 52-70 68-18 16 52-42 76-70 34-28-42 18-86 48-58 30 28-2 66-30 50-24-14-8-44 8-36" fill="none" stroke="#8A5527" stroke-width="12" stroke-linecap="round"/>
      <path d="M-72-112c22 14 32 32 30 54M86-84c-18 6-30 18-34 38M104 78c-24-8-40-2-52 16M-98 62c20 10 30 24 30 44" fill="none" stroke="${P.white}" stroke-width="10" stroke-linecap="round" opacity=".85"/>
    </g>`;
  }

  s += steam(hash(item.id) + 5, '#FFFDF6', 300, 190, 0.7);
  s += sprig(470, 462, -18, 0.66);
  return frame(hash(item.id), s);
}

function oriental(item) {
  const rng = rngFor(hash(item.id));
  const tone = item.art?.tone || 'kunafa';
  let s = plate();

  if (tone === 'kunafa') {
    s += `<ellipse cx="300" cy="430" rx="190" ry="64" fill="${P.crustDark}" opacity=".18"/>`;
    s += `<circle cx="300" cy="406" r="162" fill="#D99A45"/>`;
    for (let i = 0; i < 110; i += 1) {
      const angle = rng() * Math.PI * 2;
      const radius = Math.sqrt(rng()) * 152;
      const x = 300 + Math.cos(angle) * radius;
      const y = 406 + Math.sin(angle) * radius * 0.86;
      s += `<path d="M${f(x)} ${f(y)}q${f(8 + rng() * 16)} ${f(-10 - rng() * 12)} ${f(22 + rng() * 20)} ${f(-2 + rng() * 8)}" fill="none" stroke="${rng() > 0.5 ? '#E7AE4A' : '#C9812F'}" stroke-width="${f(2 + rng() * 2)}" stroke-linecap="round" opacity=".9"/>`;
    }
    s += `<path d="M300 406m-120 0a120 90 0 1 0 240 0a120 90 0 1 0-240 0" fill="none" stroke="${P.cheeseLight}" stroke-width="14" opacity=".55"/>`;
    s += `<g fill="${P.pistachio}">`;
    for (let i = 0; i < 22; i += 1) {
      s += `<circle cx="${f(230 + rng() * 140)}" cy="${f(360 + rng() * 70)}" r="${f(3 + rng() * 3)}"/>`;
    }
    s += '</g>';
    s += `<path d="M210 390c30 14 60 20 90 18" fill="none" stroke="${P.saffronDeep}" stroke-width="5" stroke-linecap="round" opacity=".55"/>`;
  } else if (tone === 'baklava') {
    const diamond = (x, y, scale, rot) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${scale})">
      <path d="M0-92 128 0 0 92-128 0Z" fill="${P.crustLight}" stroke="${P.crustDark}" stroke-width="3"/>
      <path d="M-88 0 0-64 88 0 0 64Z" fill="${P.crust}"/>
      <path d="M-64 0 0-46 64 0 0 46Z" fill="${P.cheeseLight}"/>
      <path d="M-40 0h80" stroke="${P.pistachio}" stroke-width="8" stroke-linecap="round"/>
    </g>`;
    s += diamond(300, 410, 0.86, 0);
    s += diamond(204, 350, 0.6, -8);
    s += diamond(398, 350, 0.6, 8);
    s += `<g fill="${P.pistachio}"><circle cx="290" cy="404" r="5"/><circle cx="312" cy="414" r="4"/><circle cx="300" cy="432" r="5"/></g>`;
  } else if (tone === 'maamoul') {
    const dome = (x, y, scale, rot) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${scale})">
      <path d="M-78 36c0-66 28-102 78-102s78 36 78 102c0 18-14 28-34 28H-44c-20 0-34-10-34-28Z" fill="${P.crust}" stroke="${P.crustDark}" stroke-width="3"/>
      <path d="M-26-24h52M-38 2h76M-26 28h52" stroke="${P.crustDark}" stroke-width="4" opacity=".4"/>
    </g>`;
    s += dome(300, 400, 0.9, 0);
    s += dome(192, 400, 0.66, -8);
    s += dome(408, 400, 0.66, 8);
    s += `<g fill="${P.white}" opacity=".85">`;
    for (let i = 0; i < 18; i += 1) s += `<circle cx="${f(170 + rng() * 260)}" cy="${f(320 + rng() * 100)}" r="${f(1.5 + rng() * 2)}"/>`;
    s += '</g>';
  } else if (tone === 'basbousa') {
    s += `<g transform="translate(300 400)">
      <rect x="-170" y="-70" width="340" height="140" rx="18" fill="${P.crust}" stroke="${P.crustDark}" stroke-width="3"/>
      <rect x="-150" y="-52" width="300" height="104" rx="12" fill="${P.saffron2}"/>
      <path d="M-150 0h300M0-52v104" stroke="${P.crustDark}" stroke-width="3" opacity=".35"/>
      <g fill="${P.crustDark}" opacity=".25">
        ${Array.from({ length: 34 }, () => `<circle cx="${f(-140 + rng() * 280)}" cy="${f(-44 + rng() * 92)}" r="${f(1.5 + rng() * 2)}"/>`).join('')}
      </g>
      <g fill="${P.cream}"><ellipse cx="-100" cy="-24" rx="22" ry="12"/><ellipse cx="60" cy="-24" rx="22" ry="12"/><ellipse cx="-100" cy="26" rx="22" ry="12"/><ellipse cx="60" cy="26" rx="22" ry="12"/></g>
    </g>`;
    s += `<path d="M170 470c50 10 200 10 260 0" fill="none" stroke="${P.saffronDeep}" stroke-width="4" opacity=".4"/>`;
  } else {
    const roll = (x, y, rot) => `<g transform="translate(${x} ${y}) rotate(${rot})">
      <rect x="-92" y="-30" width="184" height="60" rx="30" fill="${P.cream}" stroke="${P.sand2}" stroke-width="2.4"/>
      <ellipse cx="70" cy="0" rx="20" ry="30" fill="${P.white}"/>
      <ellipse cx="70" cy="0" rx="12" ry="20" fill="${P.cheeseLight}"/>
      <path d="M-60-6c24-10 48-10 72 0" fill="none" stroke="${P.saffron2}" stroke-width="4" stroke-linecap="round" opacity=".6"/>
    </g>`;
    s += roll(300, 380, -8);
    s += roll(320, 440, 6);
    s += roll(270, 500, -4);
    s += `<g fill="${P.pistachio}"><circle cx="322" cy="364" r="5"/><circle cx="346" cy="422" r="4"/><circle cx="300" cy="486" r="4.6"/></g>`;
  }

  s += steam(hash(item.id) + 6, '#FFFDF6', 300, 180, 0.65);
  s += sprig(470, 468, -18, 0.66);
  return frame(hash(item.id), s);
}

function mezze(item) {
  const rng = rngFor(hash(item.id));
  const tone = item.art?.tone || 'hummus';
  const dips = {
    hummus: '#E9D3A0',
    mutabbal: '#D8C49C',
    tabbouleh: '#8CA254',
    fattoush: '#9AAC62',
    labneh: '#FFFCF2',
    pickles: '#C9D28D'
  };
  const dip = dips[tone] || dips.hummus;

  let s = plate();
  s += `<g>
    <ellipse cx="300" cy="352" rx="178" ry="62" fill="${P.crustDark}" opacity=".14"/>
    <path d="M126 356c0 88 70 142 174 142s174-54 174-142Z" fill="${P.white}" stroke="${P.sand2}" stroke-width="3"/>
    <ellipse cx="300" cy="356" rx="174" ry="62" fill="${P.cream}" stroke="${P.sand2}" stroke-width="3"/>
    <ellipse cx="300" cy="356" rx="150" ry="50" fill="${dip}"/>
  </g>`;

  if (tone === 'tabbouleh' || tone === 'fattoush') {
    for (let i = 0; i < 90; i += 1) {
      const angle = rng() * Math.PI * 2;
      const radius = Math.sqrt(rng()) * 140;
      const x = 300 + Math.cos(angle) * radius;
      const y = 356 + Math.sin(angle) * radius * 0.3;
      const color = rng() > 0.78 ? P.tomato : rng() > 0.5 ? '#6B843D' : '#A9B96C';
      s += `<rect x="${f(x)}" y="${f(y)}" width="${f(6 + rng() * 8)}" height="${f(5 + rng() * 6)}" rx="2" fill="${color}" transform="rotate(${f(rng() * 180)} ${f(x)} ${f(y)})"/>`;
    }
    if (tone === 'fattoush') {
      s += `<g fill="${P.crustLight}" stroke="${P.crustDark}" stroke-width="1.6"><path d="M180 286l36 20-32 24Z"/><path d="M386 276l-36 24 34 20Z"/></g>`;
    }
  } else if (tone === 'pickles') {
    const stick = (x, y, rot, color) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-12" y="-58" width="24" height="116" rx="12" fill="${color}" stroke="${P.olive2}" stroke-width="2"/><path d="M0-44v88" stroke="${P.olive3}" stroke-width="3" opacity=".5"/></g>`;
    s += stick(250, 348, -22, '#D8DF9C');
    s += stick(298, 338, 4, '#B9C879');
    s += stick(346, 352, 24, '#E7D49B');
    s += `<g fill="${P.olive3}" opacity=".7"><circle cx="220" cy="370" r="4"/><circle cx="380" cy="364" r="4"/></g>`;
  } else {
    s += `<ellipse cx="300" cy="352" rx="${tone === 'labneh' ? 100 : 88}" ry="${tone === 'labneh' ? 34 : 28}" fill="${P.saffron2}" opacity="${tone === 'labneh' ? 0.3 : 0.55}"/>`;
    s += `<path d="M214 354c28 18 56 24 86 20 28-4 50-14 72-30" fill="none" stroke="${P.cream}" stroke-width="8" stroke-linecap="round" opacity=".5"/>`;
    s += `<g fill="${P.olive}"><circle cx="252" cy="340" r="4"/><circle cx="300" cy="332" r="3.4"/><circle cx="344" cy="344" r="4"/><circle cx="272" cy="366" r="3"/><circle cx="326" cy="370" r="3.4"/></g>`;
    s += `<g fill="${P.tomato}"><circle cx="232" cy="364" r="3"/><circle cx="360" cy="362" r="3"/><circle cx="312" cy="380" r="2.6"/></g>`;
  }

  s += `<g transform="translate(454 436) rotate(8)"><path d="M-58-38 52-18 20 62-42 30Z" fill="${P.crustLight}" stroke="${P.crustDark}" stroke-width="2.4"/><path d="M-40-22 30-8 10 38-26 20Z" fill="${P.crust}"/></g>`;
  s += sprig(474, 466, -18, 0.62);
  return frame(hash(item.id), s, { arch: true });
}

function hotDrink(item) {
  const rng = rngFor(hash(item.id));
  const tone = item.art?.tone || 'coffee';
  let s = `<ellipse cx="300" cy="520" rx="210" ry="24" fill="#9E7A47" opacity=".18"/>`;
  s += `<ellipse cx="300" cy="440" rx="160" ry="40" fill="${P.cream}" stroke="${P.sand2}" stroke-width="2.4"/>`;

  if (tone === 'coffee') {
    s += `<g transform="translate(214 390)">
      <path d="M-58 62c-24-52-18-114 10-142l14-16h68l14 16c28 28 34 90 10 142Z" fill="${P.saffron}" stroke="${P.saffronDeep}" stroke-width="3"/>
      <path d="M-52 40c-14-38-10-82 10-104h84c20 22 24 66 10 104Z" fill="${P.crustLight}" opacity=".7"/>
      <path d="M-72 54c-30 10-34 44-4 58 22 10 40-2 44-22" fill="none" stroke="${P.saffronDeep}" stroke-width="8" stroke-linecap="round"/>
      <path d="M52 6c28-10 48 8 38 34-8 22-30 26-48 16" fill="none" stroke="${P.saffronDeep}" stroke-width="8" stroke-linecap="round"/>
      <path d="M-50-96-34-132h68l16 36Z" fill="${P.saffronDeep}"/>
      <circle cx="0" cy="-140" r="10" fill="${P.saffronDeep}"/>
    </g>`;
    s += `<g transform="translate(398 424)">
      <ellipse rx="54" ry="14" fill="${P.cream}" stroke="${P.sand2}" stroke-width="2"/>
      <path d="M-34-2c0 30 10 50 34 50s34-20 34-50Z" fill="${P.white}" stroke="${P.sand2}" stroke-width="2"/>
      <ellipse cy="0" rx="34" ry="10" fill="#6B3F22"/>
    </g>`;
    s += `<g fill="#7A4329"><ellipse cx="470" cy="470" rx="20" ry="12"/><ellipse cx="500" cy="480" rx="16" ry="9"/></g>`;
  } else if (tone === 'tea') {
    s += `<g transform="translate(300 390)">
      <path d="M-86-100h172l-16 144c-2 24-26 38-70 38s-68-14-70-38Z" fill="${P.cream}" stroke="${P.sand2}" stroke-width="3"/>
      <path d="M-76-88h152l-12 126c-2 18-22 28-64 28s-62-10-64-28Z" fill="#C57B31"/>
      <ellipse cy="-78" rx="70" ry="14" fill="#E4A953"/>
      <g fill="${P.olive2}"><path d="M-28-60c18-18 44-18 50 4-18 16-42 14-50-4Z"/><path d="M18-24c16-16 38-16 44 2-16 14-38 12-44-2Z"/></g>
      <path d="M-30-110v-44" stroke="${P.olive2}" stroke-width="5" stroke-linecap="round"/>
    </g>`;
    s += `<g transform="translate(410 430)"><ellipse rx="44" ry="12" fill="${P.cream}"/><path d="M-30 0c0 24 8 38 30 38s30-14 30-38Z" fill="${P.white}" stroke="${P.sand2}" stroke-width="2"/><ellipse cy="0" rx="30" ry="9" fill="#9B5B2A"/></g>`;
  } else if (tone === 'espresso') {
    s += `<g transform="translate(300 400)">
      <path d="M-96-50h192l-14 90c-4 30-32 46-82 46s-78-16-82-46Z" fill="${P.white}" stroke="${P.sand2}" stroke-width="3"/>
      <ellipse cy="-50" rx="96" ry="20" fill="${P.cream}" stroke="${P.sand2}" stroke-width="2"/>
      <ellipse cy="-48" rx="76" ry="14" fill="#6B3F22"/>
      <path d="M96-24c34-8 50 14 36 38-10 18-30 18-44 10" fill="none" stroke="${P.white}" stroke-width="9"/>
      <ellipse cx="0" cy="86" rx="134" ry="18" fill="${P.cream}" stroke="${P.sand2}" stroke-width="2"/>
    </g>`;
  } else if (tone === 'latte') {
    s += `<g transform="translate(300 396)">
      <path d="M-92-92h184l-18 104H-74Z" fill="${P.white}" stroke="${P.sand2}" stroke-width="3"/>
      <ellipse cy="-92" rx="92" ry="18" fill="${P.cream}"/>
      <ellipse cy="-88" rx="76" ry="12" fill="#D8B27A"/>
      <path d="M0-88c-32 10-34 38 0 48 34-10 32-38 0-48Z" fill="${P.cream}"/>
      <path d="M0-78c-18 6-18 22 0 28 18-6 18-22 0-28Z" fill="#C89A5C"/>
      <path d="M92-48c32-6 44 18 30 40-10 16-28 16-40 8" fill="none" stroke="${P.white}" stroke-width="9"/>
      <ellipse cx="0" cy="56" rx="126" ry="18" fill="${P.cream}" stroke="${P.sand2}" stroke-width="2"/>
    </g>`;
  } else {
    s += `<g transform="translate(300 396)">
      <path d="M-100-86h200l-12 132c-2 24-36 36-88 36s-86-12-88-36Z" fill="${P.white}" stroke="${P.sand2}" stroke-width="3"/>
      <ellipse cy="-86" rx="100" ry="20" fill="${P.cream}"/>
      <ellipse cy="-82" rx="84" ry="14" fill="#F7EBD3"/>
      <path d="M-52-82c26-8 52-8 78 0" fill="none" stroke="#B9771C" stroke-width="5" stroke-linecap="round" opacity=".5"/>
      <g fill="#7A4329"><circle cx="-30" cy="-76" r="2.4"/><circle cx="18" cy="-72" r="2"/><circle cx="46" cy="-80" r="2.4"/></g>
      <g fill="${P.pistachio}"><circle cx="-8" cy="-72" r="3"/><circle cx="34" cy="-84" r="2.6"/></g>
    </g>`;
  }

  s += steam(hash(item.id) + 7, '#FFFDF6', 300, 210, 0.9);
  return frame(hash(item.id), s, { arch: true });
}

function coldDrink(item) {
  const rng = rngFor(hash(item.id));
  const tone = item.art?.tone || 'lemon';
  const liquids = {
    lemon: '#EBCC55',
    ayran: '#FFFDF4',
    pomegranate: '#9D2F3C',
    coffee: '#8A5A38',
    herbal: '#C7CF73'
  };
  const liquid = liquids[tone] || liquids.lemon;
  let s = `<ellipse cx="300" cy="524" rx="180" ry="22" fill="#9E7A47" opacity=".18"/>`;
  s += `<ellipse cx="300" cy="470" rx="132" ry="28" fill="${P.cream}" stroke="${P.sand2}" stroke-width="2.4"/>`;
  s += `<g transform="translate(300 340)">
    <path d="M-104-150h208l-20 258c-2 26-34 42-84 42s-82-16-84-42Z" fill="#FFFDF7" opacity=".55" stroke="${P.sand2}" stroke-width="3"/>
    <path d="M-94-142h188l-18 246c-2 20-28 32-76 32s-74-12-76-32Z" fill="${liquid}" opacity="${tone === 'ayran' ? 0.95 : 0.9}"/>
    <ellipse cy="-142" rx="94" ry="16" fill="${P.white}" opacity=".55"/>
    <g fill="${P.white}" opacity=".4">
      <rect x="-74" y="-96" width="44" height="44" rx="8" transform="rotate(-14 -52 -74)"/>
      <rect x="6" y="-58" width="40" height="40" rx="8" transform="rotate(12 26 -38)"/>
      <rect x="-30" y="-8" width="36" height="36" rx="8" transform="rotate(-8 -12 10)"/>
    </g>
    <path d="M-56-164 54-128" stroke="${tone === 'pomegranate' ? P.cream : P.olive2}" stroke-width="10" stroke-linecap="round"/>
    <path d="M-58-162 18-186" stroke="${tone === 'pomegranate' ? P.cream : P.olive2}" stroke-width="8" stroke-linecap="round"/>
    <g transform="translate(82 -176)">
      <circle r="30" fill="${tone === 'pomegranate' ? '#B94B4B' : P.saffron2}" stroke="${P.cream}" stroke-width="4"/>
      <path d="M0-30v60M-30 0h60M-21-21 21 21M21-21-21 21" stroke="${P.cream}" stroke-width="3" opacity=".6"/>
    </g>
  </g>`;

  if (tone === 'coffee') {
    s += `<path d="M250 260c0 30 100 30 100 0" fill="none" stroke="${P.cream}" stroke-width="16" opacity=".7"/>`;
    s += `<g fill="${P.cream}" opacity=".5"><circle cx="272" cy="286" r="6"/><circle cx="300" cy="296" r="8"/><circle cx="326" cy="286" r="5"/></g>`;
  }
  if (tone === 'lemon' || tone === 'herbal') {
    s += `<g fill="${P.olive2}" opacity=".9"><path d="M236 300c18-20 42-20 52-2-18 18-42 16-52 2Z"/><path d="M356 340c16-16 38-16 46 0-16 14-38 12-46 0Z"/></g>`;
    if (tone === 'herbal') {
      s += `<g fill="${P.white}" opacity=".65"><circle cx="280" cy="360" r="5"/><circle cx="320" cy="390" r="4"/><circle cx="266" cy="410" r="3.4"/><circle cx="340" cy="330" r="3.8"/></g>`;
    }
  }
  if (tone === 'pomegranate') {
    s += `<g fill="${P.berry}"><circle cx="270" cy="300" r="6"/><circle cx="330" cy="360" r="5"/><circle cx="292" cy="420" r="6"/></g>`;
  }
  s += `<g fill="${P.white}" opacity=".5"><circle cx="238" cy="340" r="3"/><circle cx="356" cy="430" r="2.6"/><circle cx="252" cy="470" r="2.2"/></g>`;
  s += sprig(460, 470, -20, 0.6);
  return frame(hash(item.id), s, { arch: true });
}

function itemSvg(item) {
  const kind = item.art?.kind || 'manakish';
  if (kind === 'fatayer') return fatayer(item);
  if (kind === 'saj') return saj(item);
  if (kind === 'pastry') return pastry(item);
  if (kind === 'oriental') return oriental(item);
  if (kind === 'mezze') return mezze(item);
  if (kind === 'hot') return hotDrink(item);
  if (kind === 'cold') return coldDrink(item);
  return manakish(item);
}

let written = 0;
for (const category of menu.categories) {
  for (const item of category.items) {
    fs.writeFileSync(path.join(menuDir, `${item.id}.svg`), itemSvg(item), 'utf8');
    written += 1;
  }
}

/* ------------------------------------------------------------------ */
/* Branch map cards                                                    */
/* ------------------------------------------------------------------ */
function branchMap(branch, index) {
  const rng = rngFor(hash(branch.id) + 90);
  const w = 800;
  const h = 520;
  let blocks = '';
  for (let i = 0; i < 30; i += 1) {
    const x = 30 + rng() * 710;
    const y = 30 + rng() * 430;
    const bw = 34 + rng() * 86;
    const bh = 26 + rng() * 66;
    const rotation = rng() > 0.7 ? f(-8 + rng() * 16) : 0;
    const park = rng() > 0.82;
    blocks += `<rect x="${f(x)}" y="${f(y)}" width="${f(bw)}" height="${f(bh)}" rx="8" fill="${park ? P.oliveSoft : '#E7D6B5'}" stroke="${park ? '#C9D2AC' : '#DECBA7'}" stroke-width="1.6" transform="rotate(${rotation} ${f(x + bw / 2)} ${f(y + bh / 2)})"/>`;
    if (park) {
      blocks += `<g transform="translate(${f(x + bw / 2)} ${f(y + bh / 2)})" fill="${P.olive2}" opacity=".55"><circle cx="-10" cy="2" r="7"/><circle cx="4" cy="-4" r="9"/><circle cx="14" cy="6" r="6"/></g>`;
    }
  }

  const roads = `<g fill="none" stroke="#FFFCF2" stroke-linecap="round">
    <path d="M-20 ${120 + index * 14}C160 ${70 + index * 18} 290 ${210 - index * 8} 470 ${180 + index * 10}S700 ${120 + index * 20} 830 ${160 + index * 12}" stroke-width="34"/>
    <path d="M${120 + index * 26} -20C${150 + index * 20} 120 ${90 + index * 18} 300 ${160 + index * 24} 540" stroke-width="28"/>
    <path d="M${560 - index * 18} -20C${530 - index * 14} 140 ${640 - index * 10} 260 ${590 + index * 8} 540" stroke-width="22"/>
    <path d="M-20 ${360 - index * 12}C180 ${330 + index * 8} 360 ${400 - index * 6} 820 ${340 + index * 10}" stroke-width="18"/>
  </g>
  <g fill="none" stroke="#F2E2C4" stroke-width="2" stroke-dasharray="10 14">
    <path d="M-20 ${120 + index * 14}C160 ${70 + index * 18} 290 ${210 - index * 8} 470 ${180 + index * 10}S700 ${120 + index * 20} 830 ${160 + index * 12}"/>
    <path d="M${120 + index * 26} -20C${150 + index * 20} 120 ${90 + index * 18} 300 ${160 + index * 24} 540"/>
  </g>`;

  const pinX = 470 + index * 14;
  const pinY = 250 - index * 10;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-hidden="true">
  <defs>
    <radialGradient id="mapBg" cx="48%" cy="42%" r="72%"><stop offset="0" stop-color="#FBF5E7"/><stop offset="1" stop-color="#F1E2C5"/></radialGradient>
    <filter id="pinShadow" x="-60%" y="-60%" width="220%" height="220%"><feDropShadow dx="0" dy="8" stdDeviation="8" flood-color="#6B4E2E" flood-opacity=".28"/></filter>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#mapBg)"/>
  <g opacity=".5">
    <path d="M0 40h800M0 120h800M0 200h800M0 280h800M0 360h800M0 440h800M40 0v520M120 0v520M200 0v520M280 0v520M360 0v520M440 0v520M520 0v520M600 0v520M680 0v520M760 0v520" stroke="#E5D3B2" stroke-width="1"/>
  </g>
  ${blocks}
  ${roads}
  <g opacity=".85">
    <path d="M620 400c40-30 80-30 120 0" fill="none" stroke="#D9C8A6" stroke-width="3"/>
    <circle cx="680" cy="420" r="18" fill="${P.oliveSoft}" stroke="#C9D2AC" stroke-width="2"/>
  </g>
  <g transform="translate(140 ${410 - index * 10})">
    <circle r="16" fill="${P.olive}" opacity=".18"/>
    <circle r="7" fill="${P.olive}"/>
  </g>
  <path d="M140 ${410 - index * 10}C250 ${390 - index * 8} 360 ${330 + index * 4} ${pinX} ${pinY}" fill="none" stroke="${P.saffronDeep}" stroke-width="4" stroke-dasharray="8 12" stroke-linecap="round" opacity=".6"/>
  <g transform="translate(${pinX} ${pinY})" filter="url(#pinShadow)">
    <path d="M0 52C-10 38-40 8-40-12a40 40 0 0 1 80 0C40 8 10 38 0 52Z" fill="${P.saffron}" stroke="${P.cream}" stroke-width="6"/>
    <circle cy="-14" r="16" fill="${P.cream}"/>
    <path d="M-8-14a8 8 0 0 1 16 0v8H-8Z" fill="${P.olive}"/>
    <circle cy="-12" r="3" fill="${P.saffron}"/>
  </g>
  <g fill="none" stroke="${P.saffronDeep}" opacity=".35">
    <circle cx="${pinX}" cy="${pinY - 12}" r="58" stroke-width="2" stroke-dasharray="4 10"/>
    <circle cx="${pinX}" cy="${pinY - 12}" r="78" stroke-width="1.6" stroke-dasharray="3 12"/>
  </g>
  <g transform="translate(718 70)">
    <circle r="26" fill="${P.cream}" stroke="${P.sand2}" stroke-width="2"/>
    <path d="M0-14 7 8 0 4-7 8Z" fill="${P.olive}"/>
  </g>
</svg>
`;
}

const branches = JSON.parse(fs.readFileSync(path.join(root, 'content', 'data', 'branches.json'), 'utf8'));
branches.items.forEach((branch, index) => {
  fs.writeFileSync(path.join(mapDir, `branch-${branch.id}.svg`), branchMap(branch, index), 'utf8');
});

console.log(`Visuals written: ${written} menu illustrations, ${branches.items.length} branch maps.`);
