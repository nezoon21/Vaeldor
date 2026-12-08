// Grafika rysowana kodem: kafelki proceduralne i sprite'y z map znaków 16x16.
import { PAL } from './palette.js';

export const TILE = 16;

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(w = TILE, h = TILE) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function px(ctx, x, y, color, w = 1, h = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

// Sprite z mapy znaków: każdy znak to kolor z przekazanej mapy, '.' = przezroczysty.
export function charSprite(rows, colors) {
  const [c, ctx] = canvas(rows[0].length, rows.length);
  rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      if (ch !== '.' && colors[ch]) px(ctx, x, y, colors[ch]);
    });
  });
  return c;
}

export function flipH(src) {
  const [c, ctx] = canvas(src.width, src.height);
  ctx.translate(src.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(src, 0, 0);
  return c;
}

// ---------- Kafelki terenu ----------

function noiseTile(seed, base, specks) {
  const [c, ctx] = canvas();
  const r = rng(seed);
  px(ctx, 0, 0, base, TILE, TILE);
  for (const [color, count] of specks) {
    for (let i = 0; i < count; i++) px(ctx, Math.floor(r() * TILE), Math.floor(r() * TILE), color);
  }
  return c;
}

function grassTile(seed) {
  const [c, ctx] = canvas();
  const r = rng(seed);
  px(ctx, 0, 0, PAL.grass, TILE, TILE);
  for (let i = 0; i < 12; i++) {
    const x = Math.floor(r() * TILE), y = Math.floor(r() * 15);
    px(ctx, x, y, PAL.grassLight);
    px(ctx, x, y + 1, PAL.grassDark);
  }
  return c;
}

function flowerTile(seed) {
  const c = grassTile(seed);
  const ctx = c.getContext('2d');
  const r = rng(seed * 7);
  const colors = [PAL.flowerRed, PAL.flowerYellow, PAL.flowerWhite];
  for (let i = 0; i < 3; i++) {
    const x = 2 + Math.floor(r() * 11), y = 2 + Math.floor(r() * 11);
    const col = colors[Math.floor(r() * colors.length)];
    px(ctx, x, y - 1, col); px(ctx, x - 1, y, col); px(ctx, x + 1, y, col); px(ctx, x, y + 1, col);
    px(ctx, x, y, PAL.flowerYellow);
  }
  return c;
}

function cobbleTile(seed) {
  const [c, ctx] = canvas();
  const r = rng(seed);
  px(ctx, 0, 0, PAL.cobbleDark, TILE, TILE);
  for (let row = 0; row < 4; row++) {
    const off = row % 2 ? 4 : 0;
    for (let col = -1; col < 3; col++) {
      const x = col * 8 + off, y = row * 4;
      const shade = r() < 0.3 ? PAL.cobbleLight : PAL.cobble;
      px(ctx, x + 1, y + 1, shade, 6, 2);
      px(ctx, x + 1, y + 1, PAL.cobbleLight, 2, 1);
    }
  }
  return c;
}

function waterTile(frame) {
  const [c, ctx] = canvas();
  px(ctx, 0, 0, PAL.water, TILE, TILE);
  const r = rng(99 + frame * 13);
  for (let i = 0; i < 5; i++) {
    const x = Math.floor(r() * 12), y = Math.floor(r() * 15);
    px(ctx, x, y, PAL.waterLight, 3, 1);
    px(ctx, x + 1, y + 1, PAL.waterDark, 3, 1);
  }
  return c;
}

function soilTile() {
  const [c, ctx] = canvas();
  px(ctx, 0, 0, PAL.soil, TILE, TILE);
  for (let y = 1; y < TILE; y += 4) px(ctx, 0, y, PAL.soilDark, TILE, 1);
  return c;
}

function cropTile(seed) {
  const c = soilTile();
  const ctx = c.getContext('2d');
  const r = rng(seed);
  for (let i = 0; i < 4; i++) {
    const x = 2 + (i % 2) * 8 + Math.floor(r() * 2);
    const y = 3 + Math.floor(i / 2) * 8;
    px(ctx, x, y + 2, PAL.leafDark, 3, 2);
    px(ctx, x + 1, y, PAL.leaf, 2, 3);
    px(ctx, x, y + 1, PAL.leafLight);
  }
  return c;
}

// ---------- Budynki ----------

function wallTile(timber) {
  const [c, ctx] = canvas();
  px(ctx, 0, 0, PAL.wall, TILE, TILE);
  px(ctx, 0, 15, PAL.wallDark, TILE, 1);
  if (timber) {
    px(ctx, 0, 0, PAL.timber, TILE, 2);
    px(ctx, 0, 0, PAL.timber, 2, TILE);
    px(ctx, 14, 0, PAL.timber, 2, TILE);
    px(ctx, 0, 14, PAL.timberDark, TILE, 2);
  }
  return c;
}

function windowTile(lit) {
  const c = wallTile(true);
  const ctx = c.getContext('2d');
  px(ctx, 4, 4, PAL.timberDark, 8, 8);
  px(ctx, 5, 5, lit ? PAL.glow : PAL.glass, 6, 6);
  if (!lit) px(ctx, 5, 5, PAL.white, 2, 1);
  px(ctx, 7, 5, PAL.timberDark, 2, 6);
  px(ctx, 5, 7, PAL.timberDark, 6, 2);
  return c;
}

function doorTile() {
  const c = wallTile(true);
  const ctx = c.getContext('2d');
  px(ctx, 3, 2, PAL.outline, 10, 14);
  px(ctx, 4, 3, PAL.wood, 8, 13);
  for (let x = 5; x < 12; x += 3) px(ctx, x, 3, PAL.woodDark, 1, 13);
  px(ctx, 4, 3, PAL.woodLight, 8, 1);
  px(ctx, 10, 9, PAL.glow, 1, 2);
  return c;
}

// Dach: part = 'top' (kalenica), 'mid' (gont), 'eave' (okap nad ścianą)
function roofTile(colors, part) {
  const [light, mid, dark] = colors;
  const [c, ctx] = canvas();
  px(ctx, 0, 0, mid, TILE, TILE);
  for (let row = 0; row < 4; row++) {
    const y = row * 4;
    const off = row % 2 ? 4 : 0;
    px(ctx, 0, y + 3, dark, TILE, 1);
    for (let x = off; x < TILE; x += 8) px(ctx, x, y, dark, 1, 3);
    px(ctx, 0, y, light, TILE, 1);
  }
  if (part === 'top') {
    px(ctx, 0, 0, PAL.outline, TILE, 1);
    px(ctx, 0, 1, light, TILE, 2);
  }
  if (part === 'eave') {
    px(ctx, 0, 12, dark, TILE, 3);
    px(ctx, 0, 15, PAL.outline, TILE, 1);
  }
  return c;
}

// ---------- Obiekty ----------

const TREE = [
  '......kkkk......', '....kkMMMMkk....', '...kMMHHMMMMk...', '..kMHHMMMMMMLk..',
  '.kMMHMMMMMMMLLk.', '.kMMMMMMMMMLLLk.', 'kMMMMMMMMMMLLLLk', 'kLMMMMMMMMLLLLLk',
  'kLLMMMMMMLLLLLLk', '.kLLLLLLLLLLLLk.', '..kkLLLLLLLLkk..', '......kttk......',
  '......kttk......', '.....kttttk.....', '....kkkkkkkk....', '................',
];

const FENCE = [
  '................', '................', '................', '................',
  '.kk.......kk....', 'kffk.....kffk...', 'kffkkkkkkkffkkkk', 'kfffffffffffffff',
  'kffkkkkkkkffkkkk', 'kffk.....kffk...', 'kffkkkkkkkffkkkk', 'kfffffffffffffff',
  'kffkkkkkkkffkkkk', 'kffk.....kffk...', 'kFFk.....kFFk...', '.kk.......kk....',
];

const WELL = [
  '................', '...kkkkkkkkkk...', '..kRRRRRRRRRRk..', '.kRRRRRRRRRRRRk.',
  '..kkkkkkkkkkkk..', '...kf......fk...', '...kf......fk...', '...kf..kk..fk...',
  '..kkkkkkkkkkkk..', '.kSSSSSSSSSSSSk.', '.kSxSSxSSSxSSSk.', '.kSSSSSSSSSSSSk.',
  '.kxSSxSSSxSSxSk.', '.kSSSSSSSSSSSSk.', '..kkkkkkkkkkkk..', '................',
];

const SIGN = [
  '................', '................', '..kkkkkkkkkkkk..', '.kffffffffffffk.',
  '.kfFFFFfFFFFffk.', '.kffffffffffffk.', '.kfFFFfFFFFFffk.', '.kffffffffffffk.',
  '..kkkkkkkkkkkk..', '......kffk......', '......kffk......', '......kffk......',
  '......kffk......', '.....kFffFk.....', '.....kkkkkk.....', '................',
];

// ---------- Gracz ----------

const P_DOWN_A = [
  '................', '.....kkkkkk.....', '....khhhhhhk....', '...khhhhhhhhk...',
  '...khsssssshk...', '...kskssssksk...', '...kssssssssk...', '....kssssssk....',
  '...kkbbbbbbkk...', '..kbbbbbbbbbbk..', '..ksbbbbbbbbsk..', '...kllllllllk...',
  '...kBBBBBBBBk...', '...kBBBkkBBBk...', '...klllkklllk...', '...kkkkkkkkkk...',
];
const P_DOWN_B = [...P_DOWN_A.slice(0, 13), '...kBBBk.kBBk...', '...klllk.kllk...', '...kkkkk..kkk...'];

const P_UP_A = [
  '................', '.....kkkkkk.....', '....khhhhhhk....', '...khhhhhhhhk...',
  '...khhhhhhhhk...', '...khhhhhhhhk...', '...kshhhhhhsk...', '....khhhhhhk....',
  '...kkbbbbbbkk...', '..kbbbbbbbbbbk..', '..ksbbbbbbbbsk..', '...kllllllllk...',
  '...kBBBBBBBBk...', '...kBBBkkBBBk...', '...klllkklllk...', '...kkkkkkkkkk...',
];
const P_UP_B = [...P_UP_A.slice(0, 13), '...kBBk.kBBBk...', '...kllk.klllk...', '...kkk..kkkkk...'];

const P_SIDE_A = [
  '................', '.....kkkkkk.....', '....khhhhhhk....', '...khhhhhhhhk...',
  '...khhhhhsssk...', '...khhhhsskssk..', '...khhhsssssssk.', '....khsssssk....',
  '....kkbbbbbk....', '....kbbbbbbbk...', '....kbbsbbbbk...', '....kllllllk....',
  '....kBBBBBBk....', '....kBBkkBBk....', '....kllkklllk...', '....kkkkkkkkk...',
];
const P_SIDE_B = [...P_SIDE_A.slice(0, 13), '...kBBk..kBBk...', '...kllk..kllk...', '...kkkk..kkkk...'];

const PLAYER_COLORS = {
  k: PAL.outline, s: PAL.skin, h: PAL.hair, b: PAL.tunic, B: PAL.tunicDark, l: PAL.leather,
};

// ---------- Budowanie zestawu grafik ----------

export function buildGraphics() {
  const g = {};

  g.grass = [1, 2, 3, 4].map(grassTile);
  g.flowers = [5, 6].map(flowerTile);
  g.path = [11, 12, 13].map((s) => noiseTile(s, PAL.path, [[PAL.pathDark, 10], [PAL.pathLight, 8]]));
  g.cobble = [21, 22].map(cobbleTile);
  g.water = [0, 1].map(waterTile);
  g.soil = soilTile();
  g.crop = [31, 32].map(cropTile);

  g.wall = wallTile(true);
  g.window = windowTile(false);
  g.windowLit = windowTile(true);
  g.door = doorTile();

  g.roof = {};
  for (const [name, colors] of Object.entries({
    red: PAL.roofRed, blue: PAL.roofBlue, gray: PAL.roofGray, thatch: PAL.roofThatch,
  })) {
    g.roof[name] = { top: roofTile(colors, 'top'), mid: roofTile(colors, 'mid'), eave: roofTile(colors, 'eave') };
  }

  g.tree = charSprite(TREE, { k: PAL.outline, M: PAL.treeM, H: PAL.treeH, L: PAL.treeL, t: PAL.trunk });
  g.fence = charSprite(FENCE, { k: PAL.outline, f: PAL.woodLight, F: PAL.woodDark });
  g.well = charSprite(WELL, { k: PAL.outline, R: PAL.roofRed[1], f: PAL.wood, S: PAL.stone, x: PAL.stoneDark });
  g.sign = charSprite(SIGN, { k: PAL.outline, f: PAL.woodLight, F: PAL.woodDark });

  const make = (rows) => charSprite(rows, PLAYER_COLORS);
  const down = [make(P_DOWN_A), make(P_DOWN_B)];
  const up = [make(P_UP_A), make(P_UP_B)];
  const right = [make(P_SIDE_A), make(P_SIDE_B)];
  g.player = {
    down: [down[0], down[1], down[0], flipH(down[1])],
    up: [up[0], up[1], up[0], flipH(up[1])],
    right: [right[0], right[1], right[0], right[1]],
    left: [flipH(right[0]), flipH(right[1]), flipH(right[0]), flipH(right[1])],
  };

  return g;
}
