// Ubieranie bohatera: nagi bohater (assets/gear/gearbase_*, gearmap_*) + moduły sprzętu (nakładki) z kolorami z rampy materiału.
// Generuje tools/art/export_gear.py. Klatki bohatera (canvasy w assets.hero) są przerysowywane w miejscu, więc reszta gry nic nie wie.
// Wygląd z przedmiotu (data/items.json -> look): { mods: ['A_helm'], mats: { metal: 'blacksteel' }, body: { shirt: 'gamb' } }.

const SHEETS = ['hero', 'attack', 'extra', 'sit', 'stance', 'great', 'roll', 'spear'];   // great: walka dużych mieczy (hero_great.py)   // stance: postawy z bronią (hero_stance.py)

function loadImage(src) {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error(src)); i.src = src; });
}
function pixels(img) {
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const x = c.getContext('2d'); x.drawImage(img, 0, 0);
  return x.getImageData(0, 0, c.width, c.height);
}

export const bodyKey = (race, sex, build) => (race || 'human') + (sex === 'f' ? '_f' : '') + (build ? '_' + build : '');

export class Gear {
  constructor(hero) { this.hero = hero; this.ready = false; this.sig = null; this.mods = {}; this.last = null; this.extra = {}; }
  addRamps(map) { Object.assign(this.extra, map); this.sig = null; }   // własne rampy (kreator: skóra, włosy)

  async load(dir = 'assets/gear/') {
    this.dir = dir;
    this.meta = await (await fetch(dir + 'gear.json')).json();
    this.base = {}; this.map = {};
    await Promise.all(SHEETS.map(async (s) => {
      this.base[s] = pixels(await loadImage(`${dir}gearbase_${s}.png`));
      this.map[s] = pixels(await loadImage(`${dir}gearmap_${s}.png`));
    }));
    this.ready = true;
  }

  // ciało rasy: osobny zestaw obrazów (assets/gear/<rasa>/), meta (rampy, moduły) wspólne z korzenia.
  // Płeć i budowa (kreator) to dalsze warianty ciała: <rasa>_f, <rasa>_slim, <rasa>_f_heavy ... (tools/art/bodies.py body_key);
  // wybiera je look.sex / look.build w set(), więc wywołujący (main.js) woła tylko useRace(rasa).
  async useRace(race) {
    race = race || 'human';
    while (!this.ready) await new Promise((r) => setTimeout(r, 50));
    this.race = race;
    return this.useBody(bodyKey(race, this.sex, this.build));
  }

  async useBody(key) {
    if (this.body === key || (!this.body && key === 'human')) { this.body = key; return false; }
    if (!this.root) { this.root = this.dir; this.rootMeta = this.meta; }
    const dir = key === 'human' ? this.root : `${this.root}${key}/`;
    const base = {}, map = {};
    try {
      await Promise.all(SHEETS.map(async (sh) => { base[sh] = pixels(await loadImage(`${dir}gearbase_${sh}.png`)); map[sh] = pixels(await loadImage(`${dir}gearmap_${sh}.png`)); }));
    } catch (e) { console.warn('gear body', key, e); return false; }
    this.body = key; this.dir = dir; this.base = base; this.map = map; this.mods = {}; this.sig = null;
    return true;
  }

  async need(id) {                                      // nakładki modułu wczytywane na żądanie
    if (this.mods[id]) return this.mods[id];
    const o = {};
    await Promise.all(SHEETS.map(async (s) => { if (s === 'sit' && !id.startsWith('R_')) { o[s] = null; return; }   // zbroje i bronie nie mają pozy siedzącej (bez zbędnych 404)
      o[s] = await loadImage(`${this.dir}${id}_${s}.png`).then(pixels).catch(() => null); }));   // brak pliku (np. zbroja w pozie siedzącej) = bez nakładki
    return (this.mods[id] = o);
  }

  // look = { body: { mat: ramp }, mods: [{ id, mats: { mat: ramp } }] }
  async set(look) {
    if (!this.ready) return false;
    if ((look.sex || 'm') !== (this.sex || 'm') || (look.build || '') !== (this.build || '')) {   // inne ciało (płeć, budowa)
      this.sex = look.sex || 'm'; this.build = look.build || '';
      await this.useBody(bodyKey(this.race || 'human', this.sex, this.build));
    }
    look = { ...look, mods: look.mods.filter((m) => this.meta.mods[m.id]) };   // nieznany moduł (np. stary zapis) jest pomijany
    const sig = JSON.stringify(look);
    if (sig === this.sig) return false;
    this.sig = sig;
    await Promise.all(look.mods.map((m) => this.need(m.id)));
    if (sig !== this.sig) return false;                 // w międzyczasie zmiana
    this.render(look);
    this.drawn = sig;
    return true;
  }

  ramp(name) { return this.extra[name] || this.meta.ramps[name] || this.meta.ramps.linen; }

  render(look) {
    const M = this.meta.mats, body = {};
    for (const [mat, d] of Object.entries(this.meta.default)) body[M[mat]] = this.ramp((look.body && look.body[mat]) || d.ramp);
    const mods = look.mods.map((m) => ({ ...m, layer: (this.meta.mods[m.id] || {}).layer || 3, weapon: !!(this.meta.mods[m.id] || {}).weapon }))
      .sort((a, b) => a.layer - b.layer);
    const sheets = {}, masks = {};
    const bare = mods.some((m) => m.weapon) ? {} : null;     // bez broni na ciele: gdy broń jest w drodze do dłoni (chowanie)
    const paint = (s, list, maskOut) => {
      const B = this.base[s], Mp = this.map[s], out = new ImageData(B.width, B.height);
      const o = out.data, bd = B.data, md = Mp.data;
      for (let i = 0; i < o.length; i += 4) {
        if (!bd[i + 3]) continue;
        const r = md[i];
        const rp = r && body[r];
        if (rp) { const c = rp[Math.min(md[i + 1], rp.length - 1)]; o[i] = c[0]; o[i + 1] = c[1]; o[i + 2] = c[2]; }
        else { o[i] = bd[i]; o[i + 1] = bd[i + 1]; o[i + 2] = bd[i + 2]; }
        o[i + 3] = 255;
      }
      for (const m of list) {
        if (m.weapon && (s === 'attack' || s === 'stance' || s === 'great' || s === 'spear')) continue;       // w ataku i w postawie broń rysuje combat_fx
        if (!this.mods[m.id][s]) continue;
        const ov = this.mods[m.id][s].data, rm = {};
        if (m.weapon && !maskOut[s]) maskOut[s] = new Uint8Array(B.width * B.height);
        for (const [mat, id] of Object.entries(M)) rm[id] = this.ramp((m.mats && m.mats[mat]) || (this.meta.mods[m.id].mats[mat]) || 'steel');
        for (let i = 0; i < o.length; i += 4) {
          if (!ov[i + 3]) continue;
          if (ov[i] === 250) { o[i + 3] = 0; continue; }       // moduł zdejmuje piksel ciała (łysina)
          const rp = rm[ov[i]]; if (!rp) continue;
          const c = rp[Math.min(ov[i + 1], rp.length - 1)];
          o[i] = c[0]; o[i + 1] = c[1]; o[i + 2] = c[2]; o[i + 3] = 255;
          if (m.weapon) maskOut[s][i >> 2] = 1;
        }
      }
      const cv = document.createElement('canvas'); cv.width = B.width; cv.height = B.height;
      cv.getContext('2d').putImageData(out, 0, 0);
      return cv;
    };
    for (const s of SHEETS) sheets[s] = paint(s, mods, masks);
    if (bare) bare.hero = paint('hero', mods.filter((m) => !m.weapon), {});
    // Rozmiar z płótna klatki (ataki i postawy są szersze niż chód), a przekształcenie zawsze od zera:
    // odbite klatki (lewo) mają w kontekście zostawione odbicie z assets.js, które znosiło nasze (lewo = prawo)
    for (const cut of this.hero._cuts) {
      const ctx = cut.cv.getContext('2d'), w = cut.cv.width, h = cut.cv.height;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      cut.cv.ver = (cut.cv.ver | 0) + 1;                      // renderer 3D wgra klatkę ponownie
      ctx.clearRect(0, 0, w, h);
      if (cut.mirror) ctx.setTransform(-1, 0, 0, 1, w, 0);
      ctx.drawImage(sheets[cut.sheet], cut.x, cut.y, w, h, 0, 0, w, h);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      delete cut.cv.bare;
      if (bare && bare[cut.sheet]) {
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const b = c.getContext('2d');
        if (cut.mirror) b.setTransform(-1, 0, 0, 1, w, 0);
        b.drawImage(bare[cut.sheet], cut.x, cut.y, w, h, 0, 0, w, h);
        cut.cv.bare = c;
      }
      cut.cv.blade = bladeOf(masks[cut.sheet], sheets[cut.sheet].width, cut, w, h);       // oś klingi w klatce (aura żywiołu)
    }
    if (this.hero.refreshGhost) this.hero.refreshGhost();
  }
}

// Oś klingi z maski pikseli broni w wycinku klatki: dwa najdalsze punkty; czubek = wyższy (przy poziomej: dalszy od środka)
function bladeOf(mask, SW, cut, w, h) {
  if (!mask) return null;
  const pts = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (mask[(cut.y + y) * SW + cut.x + x]) pts.push([cut.mirror ? w - 1 - x : x, y]);
  if (pts.length < 6) return null;
  let a = pts[0], b = pts[0], best = -1;
  for (let i = 0; i < pts.length; i += 1) for (let j = i + 1; j < pts.length; j++) { const d = (pts[i][0] - pts[j][0]) ** 2 + (pts[i][1] - pts[j][1]) ** 2; if (d > best) { best = d; a = pts[i]; b = pts[j]; } }
  const flat = Math.abs(a[1] - b[1]) < 4, tip = flat ? (Math.abs(a[0] - w / 2) > Math.abs(b[0] - w / 2) ? a : b) : (a[1] < b[1] ? a : b), base = tip === a ? b : a;
  return best < 196 ? null : { tx: tip[0], ty: tip[1], bx: base[0], by: base[1] };
}

// Z założonego sprzętu (flags.char.equip + items) buduje look
export function lookOf(equip, items, app) {
  const look = { body: {}, mods: [] };
  if (app) {   // wygląd z kreatora: skóra (też dłonie), włosy, koszula (też rękawy), spodnie
    if (app.skin) { look.body.skin = app.skin; look.body.hand = app.skin; }
    if (app.hair) look.body.hair = app.hair;
    if (app.shirt) { look.body.shirt = app.shirt; look.body.sleeve = app.shirt; }
    if (app.pants) look.body.pants = app.pants;
    if (app.sex === 'f') look.sex = 'f';
    if (app.build) look.build = app.build;
    for (const id of app.mods || []) look.mods.push({ id, mats: { skin: app.skin, hair: app.hair, hand: app.skin, gold: 'e_gold', lacq: 'leather2', void: app.eyes || 'void', cloth2: app.paint || 'crimson', cloth: app.ocol || 'crimson',
      ...(/^R_(bd_|durg_beard)/.test(id) ? { fur: app.beard || app.hair } : {}) } });   // moduły wyglądu (uszy, kły, broda, oczy, malunek, ozdoby, owijki, pas)
    const worn = new Set(Object.keys(equip || {}).filter((k) => equip[k]));
    for (const o of app.outfit || []) {   // strój startowy z kreatora (okrycie, karwasze): znika, gdy w tym slocie jest prawdziwy przedmiot
      if (o && o.id && !(o.slot && worn.has(o.slot))) look.mods.push({ id: o.id, mats: o.color ? { cloth: o.color } : null });
    }
  }
  for (const id of Object.values(equip || {})) {
    const l = id && items[id] && items[id].look;
    if (!l) continue;
    Object.assign(look.body, l.body || {});
    for (const m of l.mods || []) look.mods.push({ id: m, mats: l.mats || null });
  }
  return look;
}
