// Święta w Hollowmere (daty w calendar.js): wspólny mechanizm. Dzień święta = ozdoby, od 18:00 do 2:00 wieczór święta
// (mieszkańcy na rynek, muzyka, ogień lub lampiony). Noc Latarni (15 Paździerzeca) i Przesilenie (16 Grudzenia).
import { dateOf } from './calendar.js';

export const FEST_ON = true;
export const FEST_IDS = ['lanterns', 'solstice', 'harvest', 'thaw', 'smiths', 'archery', 'farmfair', 'hunt'];
export const EXHIBIT = [736, 592];          // stół wystawowy na Jarmarku Kowali
// kowale z „rankingu”: [wygląd, x, y]; kowadło stoi przed nimi
const GUESTS = [['guest_maja', 580, 574], ['guest_borys', 806, 682], ['guest_aldric', 520, 682]];
export const RIVER = [1188, 660];             // brzeg strumienia przy kuźni: stąd puszcza się wianek w Odwilż
const SFLAGS = ['fest_sflag_0', 'fest_sflag_1', 'fest_sflag_2', 'fest_sflag_3'];
const FLAGS = ['fest_flag_0', 'fest_flag_1', 'fest_flag_2', 'fest_flag_3'];
// Dożynki (21 Września) to święto dzienne: mieszkańcy zbierają się od 9 do 20
const GATHER = { lanterns: [18, 24], solstice: [18, 24], harvest: [9, 20], thaw: [18, 24], smiths: [10, 20], archery: [10, 20], farmfair: [9, 20], hunt: [8, 20] };
export const TABLE = [684, 584];                 // stolik z lampionami albo ognisko przesilenia (stopy)
const HANG = ['fest_round', 'fest_long', 'fest_hex', 'fest_bell', 'fest_moon'];
const hash = (n) => { let h = (n * 374761393) >>> 0; h = (h ^ (h >>> 13)) * 1274126177 >>> 0; return h >>> 0; };

let forced = null;                               // klawisz debug Shift+N (kolejne święto), ?swieto=latarnie|przesilenie
export const forceFestival = (id) => { forced = id !== undefined ? id : [null, ...FEST_IDS][(FEST_IDS.indexOf(forced) + 2) % (FEST_IDS.length + 1)]; return forced; };
// id święta danego dnia albo null
export const isFestivalDay = (day) => (!FEST_ON ? null : forced || (FEST_IDS.includes(dateOf(day).holiday) ? dateOf(day).holiday : null));
// { id, ph }: ph 0 = zwykły czas, 1 = dzień święta (ozdoby), 2 = godziny zgromadzenia
export function festivalAt(day, hour) {
  const today = isFestivalDay(day);
  if (hour < 2) { const y = isFestivalDay(day - 1); if (y && GATHER[y][1] === 24) return { id: y, ph: 2 }; }
  return today ? { id: today, ph: hour >= GATHER[today][0] && hour < GATHER[today][1] ? 2 : 1 } : { id: null, ph: 0 };
}
export const phase = (day, hour) => festivalAt(day, hour).ph;
export const eveningId = (day, hour) => { const f = festivalAt(day, hour); return f.ph === 2 ? f.id : null; };

export class Festival {
  constructor(sprites) {
    this.sp = sprites; this.sky = []; this.own = null; this.phase = 0; this.t = 0; this.built = null; this.items = []; this.lamps = []; this.cache = new Map();
    this.blocks = []; this.id = null; this.sparks = []; this.fireScale = 1; this.strings = []; this.mounted = [];
  }

  // Ozdoby liczone raz na mapę. Sznury i girlandy to punkty w przestrzeni świata (renderer3d.updateStrings):
  // zaczepione na czubkach sąsiednich latarni; wieńce i lampiony przy drzwiach leżą płasko na ścianie domu.
  build(world, id) {
    this.unblock();
    this.built = world; this.id = id; this.items = []; this.lamps = []; this.strings = []; this.mounted = []; this.sky.length = 0; this.sparks.length = 0; this.own = null;
    this.blocks = [];
    if (id === 'harvest') return this.buildHarvest(world);
    if (id === 'thaw') return this.buildThaw(world);
    if (id === 'smiths') return this.buildSmiths(world);
    if (id === 'farmfair') {                           // kramy z plonami, dynia-olbrzym na środku
      this.dress(world, 'farmfair', FLAGS, 'fest_ribbon', ['#c8a060', '#5a3420'], 'fest_hwreath', 24);
      this.put('fest_gpumpkin', TABLE[0], TABLE[1], 34, 10);
      this.put('market_b_warzywa', 496, 690, 40); this.put('market_a_piekarz', 580, 582, 40); this.put('market_b_piekarz', 806, 690, 40);
      this.put('pa_crate_veg', 640, 582, 14, 8); this.put('sack', 728, 582, 12, 8); this.put('pa_basket', 752, 580, 12, 6);
      return;
    }
    if (id === 'hunt') {                               // stojak z trofeami; tropy rysuje world/fairs.js
      this.dress(world, 'hunt', ['fest_aflag_0', 'fest_aflag_1'], null, ['#8a8478', '#3a2c28'], null, 30);
      this.put('fest_trophies', TABLE[0], TABLE[1], 38, 9); this.put('fest_quiver', 638, 582, 14, 6); this.put('fest_quiver', 732, 582, 14, 6);
      return;
    }
    if (id === 'archery') {                            // tarcze i łuczników rysuje world/contest.js
      this.dress(world, 'archery', ['fest_aflag_0', 'fest_aflag_1'], null, ['#8a8478', '#3a2c28'], null, 26);
      this.put('fest_quiver', 648, 674, 14, 6); this.put('fest_quiver', 796, 674, 14, 6);
      return;
    }
    const solst = id === 'solstice';
    let n = 0;
    const lantern = () => this.sp[HANG[hash(n++ + 7) % HANG.length]].frames[0];
    const posts = world.objects.filter((o) => /^(lamp|pa_torch)/.test(o.def.name)).sort((a, b) => a.y - b.y || a.x - b.x);
    for (const a of posts) {
      const b = posts.filter((q) => Math.abs(q.y - a.y) < 6 && q.x > a.x + 40).sort((p, q) => p.x - q.x)[0];
      if (!b || b.x - a.x > 250) continue;
      const len = b.x - a.x, ha = a.def.foot.y - 5, hb = b.def.foot.y - 5, sag = solst ? 9 : 11, hung = [];
      if (solst) {
        const count = Math.floor(len / 5);
        for (let i = 0; i <= count; i++) hung.push({ u: i / count, img: this.tuft(i), up: 4 });
      } else {
        const count = Math.max(2, Math.round(len / 30));
        for (let i = 0; i < count; i++) {
          const u = (i + 0.5) / count;
          hung.push({ u, img: lantern(), glow: true, up: 3 });
          if (i % 2 === 0) this.lamps.push({ x: a.x + len * u, y: a.y, r: 46, strength: 0.55 });
        }
      }
      this.strings.push({ key: `${id}:${a.x},${a.y}`, a: [a.x, a.y, ha], b: [b.x, b.y, hb], sag, rope: solst ? ['#2e764a', '#1e5640', '#143a34'] : ['#c08a5a', '#4a2a22'], hung });
    }
    for (const o of world.objects) {
      if (!o.interact || o.def.kind !== 'building') continue;
      const cx = o.interact.x + (o.interact.w >> 1), half = (o.interact.w >> 1) + 7, z = o.y + 1.5;
      if (solst) this.mounted.push({ key: `w${o.x},${o.y}`, x: cx, z, h: 34, img: this.sp[`fest_wreath_${n++ % 2}`].frames[0] });
      else for (const side of [-1, 1]) {
        this.mounted.push({ key: `d${o.x},${o.y},${side}`, x: cx + side * half, z, h: 34, img: lantern(), glow: true });
        if (side > 0) this.lamps.push({ x: cx + side * half, y: o.y + 4, r: 46, strength: 0.55 });
      }
    }
    if (!solst) {
      const d = this.sp.fest_table;
      this.items.push({ footX: TABLE[0], footY: TABLE[1], x: TABLE[0] - (d.w >> 1), y: TABLE[1] - d.h, img: d.frames[0], glow: d.frames[0] });
      this.lamps.push({ x: TABLE[0], y: TABLE[1], r: 50, strength: 0.8 });
    }
    this.block(TABLE[0], TABLE[1], solst ? 40 : 38, solst ? 12 : 8);
  }

  block(x, y, w, h) { const r = { x: x - (w >> 1), y: y - h, w, h }; this.blocks.push({ baseRect: () => r }); }
  unblock() {
    const d = this.built?.collision.dynamic;
    if (d) for (const b of this.blocks) { const i = d.indexOf(b); if (i >= 0) d.splice(i, 1); }
  }

  // chorągiewki i wstęgi na sznurach między latarniami oraz wieńce na drzwiach domów
  dress(world, key, flags, ribbon, rope, wreath, step = 11) {
    const posts = world.objects.filter((o) => /^(lamp|pa_torch)/.test(o.def.name)).sort((a, b) => a.y - b.y || a.x - b.x);
    const img = (name) => this.sp[name].frames[0];
    for (const a of posts) {
      const b = posts.filter((q) => Math.abs(q.y - a.y) < 6 && q.x > a.x + 40).sort((p, q) => p.x - q.x)[0];
      if (!b || b.x - a.x > 250) continue;
      const count = Math.round((b.x - a.x) / step), hung = [];
      for (let i = 1; i < count; i++) hung.push({ u: i / count, img: img(ribbon && i % 6 === 3 ? ribbon : flags[i % flags.length]), up: 1 });
      this.strings.push({ key: `${key}:${a.x},${a.y}`, a: [a.x, a.y, a.def.foot.y - 5], b: [b.x, b.y, b.def.foot.y - 5], sag: 12, rope, hung });
    }
    let n = 0;
    if (wreath) for (const o of world.objects) if (o.interact && o.def.kind === 'building') this.mounted.push({ key: `${key}${o.x},${o.y}`, x: o.interact.x + (o.interact.w >> 1), z: o.y + 1.5, h: 36, img: img(`${wreath}_${n++ % 2}`) });
  }
  put(name, x, y, bw, bh = 10) {
    const d = this.sp[name];
    this.items.push({ footX: x, footY: y, x: x - (d.w >> 1), y: y - d.h, img: d.frames[0] });
    if (bw) this.block(x, y, bw, bh);
  }

  // Odwilż: kamień pamięci z trzema świecami, donice z pierwszymi kwiatami, wianki na drzwiach
  buildThaw(world) {
    this.dress(world, 'thaw', SFLAGS, null, ['#b8c8e0', '#48506c'], 'fest_swreath');
    this.put('fest_shrine', TABLE[0], TABLE[1], 34);
    for (const [i, [x, y]] of [[650, 582], [718, 582], [580, 734], [534, 690], [848, 690], [580, 582]].entries()) this.put(`fest_tub_${i % 2}`, x, y, 14, 6);
    this.lamps.push({ x: TABLE[0], y: TABLE[1], r: 48, strength: 0.45 });
  }

  // Jarmark Kowali: palenisko polowe na rynku, kowadła gości i Brogana, stojak z bronią, stół wystawowy
  buildSmiths(world) {
    this.dress(world, 'smiths', ['fest_kflag_0', 'fest_kflag_1'], null, ['#8a8478', '#3a2c28'], null, 24);        // rzadziej: te chorągwie są większe
    this.block(TABLE[0], TABLE[1], 36, 12);
    for (const [, x, y] of GUESTS) { this.put('fest_anvil', x, y + 16, 16, 7); this.block(x, y, 12, 5); }
    this.put('fest_anvil', 646, 604, 16, 7);                 // kowadło Brogana
    this.put('fest_rack', 632, 576, 36, 8); this.put('fest_toolbench', 736, 578, 42, 9); this.put('fest_rack', 870, 690, 36, 8);
    this.smiths = GUESTS.map(([sprite, x, y], i) => ({ sprite, x, y, t: i * 0.37, id: i, here: true }));
    this.talkCd = 3;
  }

  // goście kują (iskry przy każdym uderzeniu), czasem coś rzucą; w deszczu jeden zwija kram, w burzy wszyscy pod dachy
  smithsUpdate(dt, weather, player) {
    const storm = weather.storm > 0.5, rain = weather.rain > 0.3;
    this.fireScale = storm ? 0.55 : rain ? 0.8 : 1;
    for (const s of this.smiths) {
      s.here = this.phase === 2 && !storm && !(rain && s.id === 2);
      if (!s.here) continue;
      const g = this.npcGfx[s.sprite].anims.down, before = Math.floor(s.t / 0.16) % g.hammer.length;
      s.t += dt;
      const now = Math.floor(s.t / 0.16) % g.hammer.length;
      if (now !== before && now === 2) for (let i = 0; i < 5; i++) this.sparks.push({ x: s.x + (Math.random() - 0.5) * 6, y: s.y + 17, lift: 18, v: 20 + Math.random() * 40, vx: (Math.random() - 0.5) * 50, ph: Math.random() * 7, top: 40 });
    }
    if (this.sparks.length < 30 && Math.random() < dt * 9 * this.fireScale) this.sparks.push({ x: TABLE[0] + (Math.random() - 0.5) * 20, y: TABLE[1] + 1, lift: 26, v: 16 + Math.random() * 20, vx: 0, ph: Math.random() * 7, top: 80 });
    for (const p of this.sparks) { p.lift += p.v * dt; p.x += ((p.vx || 0) + Math.sin(this.t * 3 + p.ph) * 6) * dt; }
    this.sparks = this.sparks.filter((p) => p.lift < p.top);
    this.talkCd -= dt;
    if (this.talkCd > 0 || !this.bubbles) return;
    this.talkCd = 8 + Math.random() * 8;
    const near = this.smiths.filter((s) => s.here && Math.hypot(s.x - player.x, s.y - player.y) < 100);
    if (!near.length) return;
    const s = near[Math.floor(Math.random() * near.length)];
    s.gfx = this.npcGfx[s.sprite];
    const text = this.say(`fest.smith.${s.sprite.slice(6)}${1 + Math.floor(Math.random() * 2)}`);
    this.bubbles.show(s, text, 3.5 + text.length * 0.05);
  }

  smithsSprites(out) {
    const d = this.sp[`fest_forge_${Math.floor(this.t * 8) % 3}`];
    out.push({ footX: TABLE[0], footY: TABLE[1], x: TABLE[0] - (d.w >> 1), y: TABLE[1] - d.h, img: d.frames[0], id: 4700 });
    for (const s of this.smiths) {
      if (!s.here) continue;
      const g = this.npcGfx[s.sprite], list = g.anims.down.hammer;
      out.push({ footX: s.x, footY: s.y, x: s.x - g.foot.x, y: s.y - g.foot.y, img: list[Math.floor(s.t / 0.16) % list.length], id: 4750 + s.id });
    }
    this.sparks.forEach((p, i) => out.push({ footX: p.x, footY: p.y + 1, x: p.x, y: p.y - 1, lift: p.lift, img: this.spark(), glow: this.spark(), alpha: Math.min(1, (p.top - p.lift) / 14) + 0.001, id: 4710 + i }));
    return out;
  }

  // Dożynki: na rynku ołtarzyk plonów, stół biesiadny, wóz, stogi i snopy
  buildHarvest(world) {
    this.dress(world, 'harvest', FLAGS, 'fest_ribbon', ['#c8a060', '#5a3420'], 'fest_hwreath');
    const put = (...args) => this.put(...args);
    put('fest_altar', TABLE[0], TABLE[1], 36);
    put('fest_feast', 580, 582, 60); put('fest_hcart', 806, 690, 52, 12); put('fest_bales', 496, 690, 42, 12);
    for (const [i, [x, y]] of [[548, 582], [616, 582], [534, 690], [766, 690], [848, 690], [580, 734]].entries()) put(`fest_sheaf_${i % 2}`, x, y, 14, 6);
  }

  // Kępka świerkowa girlandy (co któraś z owocami ostrokrzewu i śniegiem)
  tuft(i) {
    const key = `t${i % 6}`;
    if (this.cache.has(key)) return this.cache.get(key);
    const c = document.createElement('canvas'); c.width = 8; c.height = 8;
    const g = c.getContext('2d'), col = ['#0c2028', '#143a34', '#1e5640', '#2e764a', '#56985a'];
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const d = Math.hypot(x - 3.5, y - 3.5), h = hash(x * 13 + y * 71 + (i % 6) * 997);
      if (d < 2.4 || (d < 4.2 && h % 3 === 0)) { g.fillStyle = col[Math.max(0, Math.min(4, 2 + (x + y < 6 ? 1 : x + y > 9 ? -1 : 0) + (h % 5 === 0 ? 1 : 0) - (h % 7 === 0 ? 1 : 0)))]; g.fillRect(x, y, 1, 1); }
    }
    if (i % 6 === 2) { g.fillStyle = '#a01c28'; g.fillRect(3, 4, 3, 2); g.fillStyle = '#ff9080'; g.fillRect(3, 4, 1, 1); }
    if (i % 6 === 5) { g.fillStyle = '#e8f0fa'; g.fillRect(2, 1, 4, 1); g.fillRect(3, 0, 2, 1); }
    this.cache.set(key, c);
    return c;
  }

  spark() {
    if (!this.sparkImg) { const c = document.createElement('canvas'); c.width = 1; c.height = 2; const g = c.getContext('2d'); g.fillStyle = '#ffd24a'; g.fillRect(0, 0, 1, 1); g.fillStyle = '#f07a1c'; g.fillRect(0, 1, 1, 1); this.sparkImg = c; }
    return this.sparkImg;
  }

  rope(w, dy) {
    const key = `${w},${dy}`;
    if (this.cache.has(key)) return this.cache.get(key);
    const c = document.createElement('canvas'); c.width = w; c.height = Math.abs(dy) + 2;
    const g = c.getContext('2d');
    for (let x = 0; x < w; x++) { const y = Math.round((dy >= 0 ? 0 : -dy) + (dy * x) / Math.max(1, w - 1)); g.fillStyle = '#2a1418'; g.fillRect(x, y, 1, 2); g.fillStyle = '#7a4a34'; g.fillRect(x, y, 1, 1); }
    this.cache.set(key, c);
    return c;
  }

  update(dt, { worldId, world, day, hour, weather, player }) {
    this.t += dt;
    const f = worldId === 'hollowmere' ? festivalAt(day, hour) : { id: null, ph: 0 }, ph = f.ph;
    if (ph && (this.built !== world || this.id !== f.id)) this.build(world, f.id);
    if (this.built) {                                        // świąteczne sprzęty mają kolizję tylko w święto
      if (!ph) this.unblock(); else for (const b of this.blocks) if (!this.built.collision.dynamic.includes(b)) this.built.collision.dynamic.push(b);
    }
    const fresh = this.phase !== 2 && ph === 2;
    if (!ph) this.float = null;
    else if (this.float && (this.float.t += dt) > 40) this.float = null;
    this.phase = ph;
    if (!ph) this.sparks.length = 0;
    if (ph && this.id === 'smiths') { this.smithsUpdate(dt, weather, player); return; }
    if (ph !== 2 || this.id === 'harvest' || this.id === 'thaw' || this.id === 'archery' || this.id === 'farmfair' || this.id === 'hunt') { this.sky.length = 0; this.sparks.length = 0; this.own = null; return; }
    if (this.id === 'solstice') {                            // ognisko: w śnieżycy i deszczu mniejsze, iskry lecą w górę
      this.fireScale = weather.snow > 1.05 || weather.storm > 0.5 ? 0.65 : weather.rain > 0.3 || weather.snow > 0.3 ? 0.85 : 1;
      if (this.sparks.length < 18 * this.fireScale && Math.random() < dt * 14) this.sparks.push({ x: TABLE[0] + (Math.random() - 0.5) * 18, y: TABLE[1], lift: 20 + Math.random() * 20, v: 18 + Math.random() * 22, ph: Math.random() * 7 });
      for (const p of this.sparks) { p.lift += p.v * dt; p.x += (Math.sin(this.t * 3 + p.ph) * 8 + (weather.wind || 0) * 14) * dt; }
      this.sparks = this.sparks.filter((p) => p.lift < 110);
      return;
    }
    const wet = weather.storm > 0.5 ? 0 : weather.rain > 0.3 || weather.snow > 0.3 ? 0.35 : 1;
    const want = Math.round(26 * wet);
    const spawn = (lift) => this.sky.push({ x: player.x + (Math.random() - 0.5) * 520, y: player.y + 60 - Math.random() * 300, lift, v: 6 + Math.random() * 8, ph: Math.random() * 7, k: Math.floor(Math.random() * 3) });
    if (fresh) for (let i = 0; i < want; i++) spawn(20 + Math.random() * 150);
    else if (this.sky.length < want && Math.random() < dt * 2) spawn(12);
    for (const s of this.sky) { s.lift += s.v * dt; s.x += (Math.sin(this.t * 0.7 + s.ph) * 4 + (weather.wind || 0) * 10) * dt; }
    this.sky = this.sky.filter((s) => s.lift < 190);
    if (this.own) { this.own.lift += 9 * dt; this.own.x += Math.sin(this.t) * 3 * dt; if (this.own.lift > 230) this.own = null; }
  }

  release(x, y) { this.own = { x, y: y - 4, lift: 18 }; }

  sortables(walkers) {
    if (!this.phase) return [];
    const out = this.items.map((o, i) => ({ ...o, id: 4000 + i }));
    if (['harvest', 'archery', 'farmfair', 'hunt'].includes(this.id)) return out;
    if (this.id === 'thaw') return this.thawSprites(out);
    if (this.id === 'smiths') return this.smithsSprites(out);
    if (this.id === 'solstice') {
      const lit = this.phase === 2, d = this.sp[`fest_fire_${Math.floor(this.t * (lit ? 9 : 3)) % 4}`], k = lit ? this.fireScale : 0.45;
      out.push({ footX: TABLE[0], footY: TABLE[1], x: TABLE[0] - (d.w >> 1), y: TABLE[1] - d.h, img: d.frames[0], glow: d.frames[0], sy: k, id: 4700 });
      this.sparks.forEach((p, i) => out.push({ footX: p.x, footY: p.y + 1, x: p.x, y: p.y - 1, lift: p.lift, img: this.spark(), glow: this.spark(), alpha: Math.min(1, (110 - p.lift) / 30) + 0.001, id: 4710 + i }));
      return out;
    }
    const fly = (s, name, i) => { const d = this.sp[name]; const flick = 0.85 + Math.sin(this.t * 9 + i * 3) * 0.15;
      return { footX: s.x, footY: s.y, x: s.x - (d.w >> 1), y: s.y - d.h, lift: s.lift, img: d.frames[0], glow: d.frames[0], alpha: Math.min(1, (190 - s.lift) / 40) * flick + 0.001, id: 4600 + i }; };
    if (this.phase === 2) {
      this.sky.forEach((s, i) => out.push(fly(s, `fest_sky_${s.k}`, i)));
      if (this.own) out.push({ ...fly(this.own, 'fest_sky_own', 99), alpha: 1 });
      const d = this.sp.fest_round;
      for (const w of walkers) if (w.id % 3 !== 0 && !w.vendor) {           // przechodnie z ręcznymi lampionami
        const s = this.sp[HANG[w.id % HANG.length]] || d, side = w.facing === 'left' ? -8 : 8;
        out.push({ footX: w.x + side, footY: w.y + 0.6, x: w.x + side - (s.w >> 1), y: w.y + 0.6 - s.h, lift: 3, img: s.frames[0], glow: s.frames[0], alpha: w.alpha, id: 4900 + w.id });
      }
    }
    return out;
  }

  // Ciepłe światła: renderer bierze najbliższe tylu, ile pozwala jakość (F8), więc nie obciążają gry
  // wianki na strumieniu cały dzień; o zmierzchu błędne światełka i mgiełka nad rynkiem
  thawSprites(out) {
    const add = (name, x, y, lift, alpha, id, glow = true) => {
      const d = this.sp[name];
      out.push({ footX: x, footY: y, x: x - (d.w >> 1), y: y - d.h, lift, img: d.frames[0], glow: glow ? d.frames[0] : null, alpha, id });
    };
    const f = Math.floor(this.t * 2) % 2;
    for (let i = 0; i < 3; i++) {                            // cudze wianki płyną w kółko między mostkiem a zakrętem
      const u = (this.t * 0.018 + i / 3) % 1;
      add(`fest_wwreath_${i % 2}${(f + i) % 2}`, 1216 + Math.sin(this.t * 0.6 + i * 2) * 5, 626 + u * 74, 0, Math.min(1, u * 8, (1 - u) * 8) + 0.001, 4800 + i, false);
    }
    if (this.float) {                                        // własny wianek: z brzegu na nurt i w dół strumienia
      const t = this.float.t, k = Math.min(1, t / 3);
      add(`fest_wwreath_0${f}`, RIVER[0] + 26 * k + Math.sin(t) * 3 * k, RIVER[1] + Math.max(0, t - 2) * 4, 8 * (1 - k), Math.min(1, (40 - t) / 5) + 0.001, 4803, false);
    }
    if (this.phase !== 2) return out;
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4 + this.t * (0.09 + (i % 3) * 0.03), r = 34 + (i % 5) * 26;
      add(`fest_wisp_${i % 2}`, TABLE[0] + Math.cos(a) * r, TABLE[1] + 24 + Math.sin(a) * r * 0.55, 14 + (i % 4) * 9 + Math.sin(this.t * 1.3 + i) * 5, 0.65 + Math.sin(this.t * 2.2 + i * 1.7) * 0.3, 4810 + i);
    }
    for (let i = 0; i < 6; i++) add('fest_mist', TABLE[0] - 130 + ((i * 53 + this.t * 5) % 260), TABLE[1] - 6 + (i % 3) * 34, 2, 0.45, 4830 + i);
    return out;
  }
  launch() { this.float = { t: 0 }; }

  lights() {
    if (this.phase && this.id === 'smiths') {
      const k = (this.phase === 2 ? this.fireScale : 0.4) * (1 + Math.sin(this.t * 11) * 0.08 + Math.sin(this.t * 17.3) * 0.06);
      return [{ x: TABLE[0], y: TABLE[1], r: 90 * k, strength: 0.9 * k }];
    }
    if (this.phase && this.id === 'solstice') {
      const k = (this.phase === 2 ? this.fireScale : 0.4) * (1 + Math.sin(this.t * 11) * 0.08 + Math.sin(this.t * 17.3) * 0.06);
      return [{ x: TABLE[0], y: TABLE[1] - 4, r: 130 * k, strength: 1.2 * k }];       // jedno mocne, migoczące światło
    }
    return this.phase ? [...this.lamps, ...this.sky.slice(0, 4).map((s) => ({ x: s.x, y: s.y, r: 36, strength: 0.4 }))] : [];
  }
}
