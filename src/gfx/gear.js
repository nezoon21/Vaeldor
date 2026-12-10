// Ubieranie bohatera: nagi bohater (assets/gear/gearbase_*, gearmap_*) + moduły sprzętu (nakładki) z kolorami z rampy materiału.
// Generuje tools/art/export_gear.py. Klatki bohatera (canvasy w assets.hero) są przerysowywane w miejscu, więc reszta gry nic nie wie.
// Wygląd z przedmiotu (data/items.json -> look): { mods: ['A_helm'], mats: { metal: 'blacksteel' }, body: { shirt: 'gamb' } }.

const SHEETS = ['hero', 'attack', 'extra', 'sit'];

function loadImage(src) {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error(src)); i.src = src; });
}
function pixels(img) {
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const x = c.getContext('2d'); x.drawImage(img, 0, 0);
  return x.getImageData(0, 0, c.width, c.height);
}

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

  // ciało rasy: osobny zestaw obrazów (assets/gear/<rasa>/), meta (rampy, moduły) wspólne z korzenia
  async useRace(race) {
    race = race || 'human';
    while (!this.ready) await new Promise((r) => setTimeout(r, 50));
    if (this.race === race && this.ready) return false;
    if (!this.root) { this.root = this.dir; this.rootMeta = this.meta; }
    const dir = race === 'human' ? this.root : `${this.root}${race}/`;
    const base = {}, map = {};
    try {
      await Promise.all(SHEETS.map(async (sh) => { base[sh] = pixels(await loadImage(`${dir}gearbase_${sh}.png`)); map[sh] = pixels(await loadImage(`${dir}gearmap_${sh}.png`)); }));
    } catch (e) { console.warn('gear race', race, e); return false; }
    this.race = race; this.dir = dir; this.base = base; this.map = map; this.mods = {}; this.sig = null;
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
    look = { ...look, mods: look.mods.filter((m) => this.meta.mods[m.id]) };   // nieznany moduł (np. stary zapis) jest pomijany
    const sig = JSON.stringify(look);
    if (sig === this.sig) return false;
    this.sig = sig;
    await Promise.all(look.mods.map((m) => this.need(m.id)));
    if (sig !== this.sig) return false;                 // w międzyczasie zmiana
    this.render(look);
    return true;
  }

  ramp(name) { return this.extra[name] || this.meta.ramps[name] || this.meta.ramps.linen; }

  render(look) {
    const M = this.meta.mats, body = {};
    for (const [mat, d] of Object.entries(this.meta.default)) body[M[mat]] = this.ramp((look.body && look.body[mat]) || d.ramp);
    const mods = look.mods.map((m) => ({ ...m, layer: (this.meta.mods[m.id] || {}).layer || 3, weapon: !!(this.meta.mods[m.id] || {}).weapon }))
      .sort((a, b) => a.layer - b.layer);
    const sheets = {};
    for (const s of SHEETS) {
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
      for (const m of mods) {
        if (m.weapon && s === 'attack') continue;       // w ataku broń rysuje combat_fx
        if (!this.mods[m.id][s]) continue;
        const ov = this.mods[m.id][s].data, rm = {};
        for (const [mat, id] of Object.entries(M)) rm[id] = this.ramp((m.mats && m.mats[mat]) || (this.meta.mods[m.id].mats[mat]) || 'steel');
        for (let i = 0; i < o.length; i += 4) {
          if (!ov[i + 3]) continue;
          if (ov[i] === 250) { o[i + 3] = 0; continue; }       // moduł zdejmuje piksel ciała (łysina)
          const rp = rm[ov[i]]; if (!rp) continue;
          const c = rp[Math.min(ov[i + 1], rp.length - 1)];
          o[i] = c[0]; o[i + 1] = c[1]; o[i + 2] = c[2]; o[i + 3] = 255;
        }
      }
      const cv = document.createElement('canvas'); cv.width = B.width; cv.height = B.height;
      cv.getContext('2d').putImageData(out, 0, 0);
      sheets[s] = cv;
    }
    const w = this.hero.w, h = this.hero.h;
    for (const cut of this.hero._cuts) {
      const ctx = cut.cv.getContext('2d');
      ctx.clearRect(0, 0, w, h);
      if (cut.mirror) { ctx.save(); ctx.translate(w, 0); ctx.scale(-1, 1); }
      ctx.drawImage(sheets[cut.sheet], cut.x, cut.y, w, h, 0, 0, w, h);
      if (cut.mirror) ctx.restore();
    }
    if (this.hero.refreshGhost) this.hero.refreshGhost();
  }
}

// Z założonego sprzętu (flags.char.equip + items) buduje look
export function lookOf(equip, items, app) {
  const look = { body: {}, mods: [] };
  if (app) {   // wygląd z kreatora: skóra (też dłonie), włosy, koszula (też rękawy), spodnie
    if (app.skin) { look.body.skin = app.skin; look.body.hand = app.skin; }
    if (app.hair) look.body.hair = app.hair;
    if (app.shirt) { look.body.shirt = app.shirt; look.body.sleeve = app.shirt; }
    if (app.pants) look.body.pants = app.pants;
    for (const id of app.mods || []) look.mods.push({ id, mats: { skin: app.skin, hair: app.hair, hand: app.skin, gold: 'e_gold', ...(/^R_(bd_|durg_beard)/.test(id) ? { fur: app.beard || app.hair } : {}) } });   // moduły rasowe (uszy, kły, broda)
  }
  for (const id of Object.values(equip || {})) {
    const l = id && items[id] && items[id].look;
    if (!l) continue;
    Object.assign(look.body, l.body || {});
    for (const m of l.mods || []) look.mods.push({ id: m, mats: l.mats || null });
  }
  return look;
}
