// Wczytywanie grafiki wygenerowanej przez tools/art/export_game.py (assets/manifest.json + PNG).
// Z każdego wpisu manifestu powstaje SpriteDef (opis pól: engine/objects.js).


// Ściana pod pasem dachu y1 rozciągnięta k razy przez powielanie rzędów (nie skalowanie), góra bez zmian
export const TILE = 16;

// Kolory emisyjne z biblii stylu (E['gold'][2] i [3]): silnik traktuje je jako świecące
const EMISSIVE = [[0xc8, 0x8a, 0x2a], [0xf0, 0xc8, 0x58]];

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Nie udało się wczytać ${src}`));
    img.src = src;
  });
}

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function toCanvas(img) {
  const [c, ctx] = makeCanvas(img.width, img.height);
  ctx.drawImage(img, 0, 0);
  return c;
}

// Same piksele świecące (reszta przezroczysta)
function emissiveOf(canvas) {
  const ctx = canvas.getContext('2d');
  const src = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const [c, cctx] = makeCanvas(canvas.width, canvas.height);
  const out = cctx.createImageData(canvas.width, canvas.height);
  let any = false;
  for (let i = 0; i < src.data.length; i += 4) {
    if (!src.data[i + 3]) continue;
    for (const [r, g, b] of EMISSIVE) {
      if (src.data[i] === r && src.data[i + 1] === g && src.data[i + 2] === b) {
        out.data.set([r, g, b, 255], i);
        any = true;
        break;
      }
    }
  }
  cctx.putImageData(out, 0, 0);
  return any ? c : null;
}

// Pikselowa elipsa cienia (cienie rzucane dodaje scena, sprite'y ich nie mają)
export function shadowEllipse(rx, ry) {
  const w = Math.ceil(rx * 2) + 2, h = Math.ceil(ry * 2) + 2;
  const [c, ctx] = makeCanvas(w, h);
  ctx.fillStyle = 'rgb(16, 22, 36)';
  const cx = w / 2, cy = h / 2;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
      if (dx * dx + dy * dy <= 1) ctx.fillRect(x, y, 1, 1);
    }
  }
  return { canvas: c, ox: cx, oy: cy };
}

// Kopia obrazka zabarwiona jednym kolorem (powidoki sprintu)
export function tinted(img, color) {
  const [c, ctx] = makeCanvas(img.width, img.height);
  ctx.drawImage(img, 0, 0);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, img.width, img.height);
  return c;
}

// Atlasy (tools/pack_atlas.py): jedno żądanie zamiast setek małych PNG. Zwraca { get(plik) -> canvas | null }.
// Brak atlasu albo pliku w nim = null, a wołający wczytuje plik osobno (gra działa też bez atlasu).
const atlases = {};
export async function loadAtlas(name, base = 'assets/') {
  if (atlases[name]) return atlases[name];
  return (atlases[name] = (async () => {
    try {
      const j = await (await fetch(`${base}atlas/${name}.json`)).json();
      const img = await loadImage(base + j.image);
      return { files: j.files, img, get(f) {
        const r = j.files[f]; if (!r) return null;
        const [c, ctx] = makeCanvas(r[2], r[3]);
        ctx.drawImage(img, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]);
        return c;
      } };
    } catch (e) { return { files: {}, img: null, get: () => null }; }
  })());
}
// Obraz z atlasu 'main' po ścieżce względem assets/ (np. 'sprites/house.png'); null gdy go tam nie ma
export function atlasImage(path) { const a = atlases.main; return a && a.get ? a.get(path) : null; }

export async function loadAssets(base = 'assets/') {
  const [m, atlas, bg] = await Promise.all([
    fetch(`${base}manifest.json`).then((r) => r.json()),
    loadAtlas('main', base),
    fetch(`${base}bg_manifest.json`).then((r) => r.json()).catch(() => null),   // NPC tła (tools/art/export_bg.py): brak = gra bez tła
  ]);
  atlases.main = atlas;
  if (bg) m.npcs = { ...(m.npcs || {}), ...bg.npcs };
  const files = new Set([m.tiles.image, m.hero.image, ...(m.hero_attack ? [m.hero_attack.image] : []), ...(m.hero_stance ? [m.hero_stance.image] : []), ...(m.hero_sit ? [m.hero_sit.image] : []), ...(m.hero_extra ? [m.hero_extra.image, m.hero_sleep.image] : []), ...Object.values(m.npcs || {}).map((n) => n.image)]);
  for (const s of Object.values(m.sprites)) {
    s.frames.forEach((f) => files.add(f));
    if (s.night) files.add(s.night);
  }
  const images = {};
  await Promise.all([...files].map(async (f) => { images[f] = atlas.get(f) || toCanvas(await loadImage(base + f)); }));

  const sprites = {};
  for (const [name, s0] of Object.entries(m.sprites)) {
    let s = s0;
    let frames = s.frames.map((f) => images[f]);
    const night = s.night ? images[s.night] : null;
    const def = {
      name, kind: s.kind || 'object', w: s.w, h: s.h, frames, night,
      foot: { x: s.foot[0], y: s.foot[1] },
      base: s.base ? { x: s.base[0], y: s.base[1], w: s.base[2], h: s.base[3] } : null,
      fade: s.fade ? { y0: s.fade[0], y1: s.fade[1] } : null,
      door: s.door ? { x0: s.door[0], x1: s.door[1] } : null,
      lights: s.lights || [],
      flat: !!s.flat,
      allowOnPath: !!s.allowOnPath,
      shadow: s.shadow || null,
      wallX: s.wallX || null,
      smoke: s.smoke || null,
      tag: s.tag || null,   // [x, y, w, h] kredowej tafli z ceną (sklep)
    };
    // Piksele świecące: z wersji nocnej budynku albo z każdej klatki latarni
    if (s.emissiveAlways) def.emis = frames.map(emissiveOf);
    if (night) def.emisNight = emissiveOf(night);
    if (def.shadow && def.shadow.type === 'ellipse') def.shadowImg = shadowEllipse(def.shadow.rx, def.shadow.ry);
    sprites[name] = def;
  }

  const sheet = images[m.hero.image];
  const hero = {
    w: m.hero.w, h: m.hero.h,
    foot: { x: m.hero.foot[0], y: m.hero.foot[1] },
    base: { x: m.hero.base[0], y: m.hero.base[1], w: m.hero.base[2], h: m.hero.base[3] },
    anims: {},
    ghost: {},
    _cuts: [],                      // [{cv, sheet, x, y, mirror}] — skąd wycięto klatki (src/gfx/gear.js przerysowuje je w miejscu)
    hands: m.hero.hands || null,    // punkty dłoni (idle/walk/run): tu wisi koszyk (tools/art/shop_hands.py)
  };
  // Każda klatka bohatera jako osobny canvas + chłodna wersja na powidoki sprintu
  for (const [dir, anims] of Object.entries(m.hero.anims)) {
    hero.anims[dir] = {};
    hero.ghost[dir] = {};
    for (const [anim, list] of Object.entries(anims)) {
      hero.anims[dir][anim] = list.map(([x, y]) => {
        const [c, ctx] = makeCanvas(hero.w, hero.h);
        ctx.drawImage(sheet, x, y, hero.w, hero.h, 0, 0, hero.w, hero.h);
        hero._cuts.push({ cv: c, sheet: 'hero', x, y });
        return c;
      });
      hero.ghost[dir][anim] = hero.anims[dir][anim].map((c) => tinted(c, 'rgb(110, 150, 230)'));
    }
  }
  hero.shadowImg = shadowEllipse(6.5, 2.5);
  hero.refreshGhost = () => {
    for (const [dir, anims] of Object.entries(hero.anims)) {
      for (const [anim, list] of Object.entries(anims)) hero.ghost[dir][anim] = list.map((c) => tinted(c, 'rgb(110, 150, 230)'));
    }
  };

  // NPC: ten sam format arkusza co bohater (tools/art/npc.py)
  const npcs = {};
  for (const [id, n] of Object.entries(m.npcs || {})) {
    const img = images[n.image];
    const def = {
      w: n.w, h: n.h,
      foot: { x: n.foot[0], y: n.foot[1] },
      base: { x: n.base[0], y: n.base[1], w: n.base[2], h: n.base[3] },
      anims: {},
      hands: n.hands || null,
      tag: n.tag || null,
      shadowImg: n.shadow ? shadowEllipse(n.shadow[0], n.shadow[1]) : shadowEllipse(7, 2.5),
    };
    for (const [dir, anims] of Object.entries(n.anims)) {
      def.anims[dir] = {};
      for (const [anim, list] of Object.entries(anims)) {
        def.anims[dir][anim] = list.map(([x, y]) => {
          const [c, ctx] = makeCanvas(n.w, n.h);
          ctx.drawImage(img, x, y, n.w, n.h, 0, 0, n.w, n.h);
          return c;
        });
      }
    }
    npcs[id] = def;
  }

  // Bohater siedzący (sit / hold / drink, tools/art/sitting.py): sit[kierunek][animacja] = [canvas]
  if (m.hero_sit) {
    const hs = m.hero_sit, sheetS = images[hs.image];
    hero.sit = {};
    for (const [dir, anims] of Object.entries(hs.anims)) {
      hero.sit[dir] = {};
      for (const [anim, list] of Object.entries(anims)) {
        hero.sit[dir][anim] = list.map(([x, y]) => {
          const [c, ctx] = makeCanvas(hs.w, hs.h);
          ctx.drawImage(sheetS, x, y, hs.w, hs.h, 0, 0, hs.w, hs.h);
          hero._cuts.push({ cv: c, sheet: 'sit', x, y });
          return c;
        });
      }
    }
  }

  // Dodatkowe animacje bohatera (tools/art/hero_extra.py): extra[kierunek][nazwa] = [canvas]; czasy klatek w frameTime
  if (m.hero_extra) {
    const he = m.hero_extra, sheetX = images[he.image];
    hero.extra = {}; hero.frameTime = he.frame_time || {};
    for (const [dir, anims] of Object.entries(he.anims)) {
      hero.extra[dir] = {};
      for (const [anim, list] of Object.entries(anims)) {
        hero.extra[dir][anim] = list.map(([x, y]) => {
          const [c, ctx] = makeCanvas(he.w, he.h);
          ctx.drawImage(sheetX, x, y, he.w, he.h, 0, 0, he.w, he.h);
          hero._cuts.push({ cv: c, sheet: 'extra', x, y });
          return c;
        });
      }
    }
    const hs = m.hero_sleep, sheetL = images[hs.image];
    hero.sleep = [];
    for (let i = 0; i < hs.n; i++) {
      const [c, ctx] = makeCanvas(hs.w, hs.h);
      ctx.drawImage(sheetL, i * hs.w, 0, hs.w, hs.h, 0, 0, hs.w, hs.h);
      hero.sleep.push(c);
    }
  }

  // Klatki ataku i gardu bohatera: attack[kierunek][wariant] = [{img, hand:{x,y}}]; lewy bok to odbicie prawego (dłoń też)
  if (m.hero_attack) {
    const ha = m.hero_attack, sheetA = images[ha.image];
    hero.attack = { ps: ha.ps, up: {}, down: {}, right: {}, left: {} };
    for (const dir of ['right', 'down', 'up']) {
      for (const [variant, col] of Object.entries(ha.rows[dir].cols)) {
        const list = [], mirror = [];
        for (let i = 0; i < col.n; i++) {
          const [c, ctx] = makeCanvas(ha.w, ha.h);
          ctx.drawImage(sheetA, col.x + i * ha.w, ha.rows[dir].y, ha.w, ha.h, 0, 0, ha.w, ha.h);
          hero._cuts.push({ cv: c, sheet: 'attack', x: col.x + i * ha.w, y: ha.rows[dir].y });
          const [hx, hy] = col.hands[i];
          list.push({ img: c, hand: { x: hx, y: hy } });
          if (dir === 'right') {
            const [c2, x2] = makeCanvas(ha.w, ha.h);
            x2.translate(ha.w, 0); x2.scale(-1, 1); x2.drawImage(c, 0, 0);
            hero._cuts.push({ cv: c2, sheet: 'attack', x: col.x + i * ha.w, y: ha.rows[dir].y, mirror: true });
            mirror.push({ img: c2, hand: { x: ha.w - hx, y: hy } });
          }
        }
        hero.attack[dir][variant] = list;
        if (dir === 'right') hero.attack.left[variant] = mirror;
      }
    }
  }

  // Postawy z bronią (tools/art/hero_stance.py): stance[kierunek][postawa] = {ang, behind, idle: [{img, hand}], walk: [...]}; lewy = odbicie prawego (kąt -> -kąt)
  if (m.hero_stance) {
    const hs = m.hero_stance, sheetS = images[hs.image];
    hero.stance = { order: hs.order, up: {}, down: {}, right: {}, left: {} };
    for (const dir of ['right', 'down', 'up']) {
      for (const [st, d] of Object.entries(hs.rows[dir].st)) {
        const o = { ang: d.ang, behind: !!d.behind }, om = { ang: -d.ang, behind: !!d.behind };
        for (const an of ['idle', 'walk']) {
          const col = d[an]; o[an] = []; om[an] = [];
          for (let i = 0; i < col.n; i++) {
            const sx = col.x + i * hs.w, sy = hs.rows[dir].y;
            const [c, ctx] = makeCanvas(hs.w, hs.h);
            ctx.drawImage(sheetS, sx, sy, hs.w, hs.h, 0, 0, hs.w, hs.h);
            hero._cuts.push({ cv: c, sheet: 'stance', x: sx, y: sy });
            const [hx, hy] = col.hands[i];
            o[an].push({ img: c, hand: { x: hx, y: hy } });
            if (dir === 'right') {
              const [c2, x2] = makeCanvas(hs.w, hs.h);
              x2.translate(hs.w, 0); x2.scale(-1, 1); x2.drawImage(c, 0, 0);
              hero._cuts.push({ cv: c2, sheet: 'stance', x: sx, y: sy, mirror: true });
              om[an].push({ img: c2, hand: { x: hs.w - hx, y: hy } });
            }
          }
        }
        hero.stance[dir][st] = o;
        if (dir === 'right') hero.stance.left[st] = om;
      }
    }
  }

  // Walka dużych mieczy (tools/art/hero_great.py): great[kierunek][miecz] = {rest, steps: [[klucz z img]]}; lewy = odbicie prawego
  const gj = await fetch(`${base}hero_great.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  if (gj) {
    const sheetG = toCanvas(await loadImage(base + gj.image));
    hero.great = { up: {}, down: {}, right: {}, left: {} };
    const cut = (k, mirror) => {
      const [c, ctx] = makeCanvas(gj.w, gj.h);
      if (mirror) { ctx.translate(gj.w, 0); ctx.scale(-1, 1); }
      ctx.drawImage(sheetG, k.fx, 0, gj.w, gj.h, 0, 0, gj.w, gj.h);
      hero._cuts.push({ cv: c, sheet: 'great', x: k.fx, y: 0, mirror });
      if (!mirror) return { ...k, img: c };
      const flip = (h) => [gj.w - h[0], h[1]];
      return { ...k, img: c, hand: flip(k.hand), hand2: flip(k.hand2), ang: 180 - k.ang };
    };
    for (const [sw, dirs] of Object.entries(gj.moves)) {
      for (const [dir, d] of Object.entries(dirs)) {
        for (const mirror of dir === 'right' ? [false, true] : [false]) {
          hero.great[mirror ? 'left' : dir][sw] = { rest: cut(d.rest, mirror), steps: d.steps.map((s) => s.map((k) => cut(k, mirror))),
            skills: d.skills && Object.fromEntries(Object.entries(d.skills).map(([id, s]) => [id, s.map((k) => cut(k, mirror))])) };
        }
      }
    }
  }

  // Pozy ultów włóczni (tools/art/hero_spear.py): spear[kierunek][nazwa] = { img, hand }; lewy = odbicie prawego
  const pj = await fetch(`${base}hero_spear.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  if (pj) {
    const sheetP = toCanvas(await loadImage(base + pj.image));
    hero.spear = {};
    for (const [dir, src, mirror] of [['right', 'right'], ['left', 'right', true], ['down', 'down'], ['up', 'up']]) {
      hero.spear[dir] = Object.fromEntries(pj.dirs[src].map((k) => {
        const [c, ctx] = makeCanvas(pj.w, pj.h);
        if (mirror) { ctx.translate(pj.w, 0); ctx.scale(-1, 1); }
        ctx.drawImage(sheetP, k.fx, 0, pj.w, pj.h, 0, 0, pj.w, pj.h);
        hero._cuts.push({ cv: c, sheet: 'spear', x: k.fx, y: 0, mirror: !!mirror });
        return [k.n, { img: c, hand: { x: mirror ? pj.w - k.hand[0] : k.hand[0], y: k.hand[1] } }];
      }));
    }
  }

  // Unik (tools/art/hero_roll.py): roll[kierunek] = { dive, rise, slide }
  const rj = await fetch(`${base}hero_roll.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  if (rj) {
    const sheetR = toCanvas(await loadImage(base + rj.image));
    const cut = (x, mirror) => {
      const [c, ctx] = makeCanvas(rj.w, rj.h);
      if (mirror) { ctx.translate(rj.w, 0); ctx.scale(-1, 1); }
      ctx.drawImage(sheetR, x, 0, rj.w, rj.h, 0, 0, rj.w, rj.h);
      hero._cuts.push({ cv: c, sheet: 'roll', x, y: 0, mirror });
      return c;
    };
    hero.roll = {};
    for (const [dir, src, mirror] of [['right', 'right'], ['left', 'right', true], ['down', 'down'], ['up', 'up']]) {
      hero.roll[dir] = Object.fromEntries(Object.entries(rj.frames[src]).map(([n, x]) => [n, cut(x, !!mirror)]));
    }
  }

  return { tile: m.tile, tiles: { ...m.tiles, image: images[m.tiles.image] }, sprites, hero, npcs };
}
