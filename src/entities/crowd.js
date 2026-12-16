// Tłum na ulicach Hollowmere: losowi przechodnie (warianty z tools/art/export_bg.py, ~28 wyglądów) idą trasami z data/crowd.json.
// Liczba zależy od godziny i pogody, wygląd od pory roku (zimą kaptury i długie rękawy), wieczorem część wchodzi do tawerny
// i wychodzi z niej. Co jakiś czas rzucają krótką uwagę (dymek) zależną od pory dnia, pogody, pory roku i dnia targowego.
import { rect } from '../engine/objects.js';
import { reactOffset } from '../world/emotes.js';
import { snowed } from '../gfx/season_look.js';
import { marketScale, CROWD_MULT, VENDORS, STALLS } from '../world/market.js';

const FR = { idle: 0.7, walk: 0.15 };
const dirOf = (dx, dy) => (Math.abs(dx) > Math.abs(dy) * 1.2 ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'));
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export class Crowd {
  constructor({ npcGfx, sprites, cfg, bubbles, t }) {
    this.gfxSprites = sprites; this.stalls = []; this.fresh = true;
    this.cfg = cfg; this.bubbles = bubbles; this.t = t;
    this.variants = Object.entries(npcGfx).filter(([id]) => id.startsWith('cr_')).map(([id, g]) => ({ id, g, tag: g.tag }));
    this.walkers = [];
    this.spawnCd = 2; this.talkCd = 8; this.uid = 0; this.world = null;
    this.counts = {};
    this.balls = []; this.puffs = []; this.snowmen = []; this.eventCd = 6; this.pushed = false; this.sprites = {};
  }

  line(prefix) {        // losowa linijka z pliku tekstów: prefix1, prefix2, ... do pierwszego brakującego
    if (this.counts[prefix] === undefined) { let n = 0; while (this.t(`${prefix}${n + 1}`) !== `${prefix}${n + 1}`) n++; this.counts[prefix] = n; }
    const n = this.counts[prefix];
    return n ? this.t(`${prefix}${1 + Math.floor(Math.random() * n)}`) : null;
  }

  // Pasiaste kramy: po wejściu na mapę stoją od razu, potem rozkładają się i zwijają tylko poza wzrokiem gracza
  placeStalls(scale, ctx) {
    const want = Math.round(STALLS.length * scale), { player } = ctx;
    const unseen = (x, y) => this.fresh || Math.hypot(x - player.x, y - player.y) > 260;
    if (this.stalls.length > want) {
      const s = this.stalls.find((o, i) => i >= want && unseen(o.x, o.y));
      if (s) this.dropStall(s);
    }
    for (const [i, [x, y, name, half]] of STALLS.slice(0, want).entries()) {
      if (this.stalls.some((s) => s.i === i) || !unseen(x, y)) continue;
      const d = this.gfxSprites[name], r = rect(x - half, y - 12, half * 2, 12), p = player.baseRect();
      if (!d || (r.x < p.x + p.w && p.x < r.x + r.w && r.y < p.y + p.h && p.y < r.y + r.h)) continue;
      const s = { i, x, y, img: d.frames[0], w: d.w, h: d.h, baseRect: () => r };
      this.stalls.push(s);
      this.world.collision.dynamic.push(s);
    }
    this.fresh = false;
  }

  dropStall(s) {
    this.stalls.splice(this.stalls.indexOf(s), 1);
    const d = this.world?.collision.dynamic, i = d ? d.indexOf(s) : -1;
    if (i >= 0) d.splice(i, 1);
  }

  // Kupcy dnia targowego: stoją przy wozach, pojawiają się i znikają, gdy gracz nie patrzy
  vendors(scale, ctx) {
    const want = Math.round(VENDORS.length * scale);
    const here = this.walkers.filter((w) => w.vendor);
    const far = (x, y) => Math.hypot(x - ctx.player.x, y - ctx.player.y) > 150;
    if (here.length > want) { const w = here.find((v) => far(v.x, v.y)); if (w) this.remove(w); return; }
    for (const [x, y] of VENDORS.slice(0, want)) {
      if (here.some((w) => w.x === x && w.y === y) || !far(x, y) || !this.variants.length) continue;
      const v = pick(this.variants);
      const w = { id: this.uid++, v, gfx: v.g, vendor: true, route: { pts: [[x, y]] }, i: 0, x, y, present: true, alpha: 1, speed: 0,
        facing: 'down', anim: 'idle', animTime: Math.random() * 2, wait: 0, blocked: 0, spoke: -99, def: { order: 3000 + this.uid % 900 } };
      const b = w.gfx.base;
      if (this.world.collision.hit(rect(x + b.x, y + b.y, b.w, b.h), w)) continue;    // zajęte miejsce: bez kupca
      w.baseRect = () => rect(w.x + b.x, w.y + b.y, b.w, b.h);
      this.walkers.push(w);
      this.world.collision.dynamic.push(w);
    }
  }

  target(hour, weather) {
    const d = this.cfg.density;
    let a = d[0], b = d[d.length - 1];
    for (let i = 0; i < d.length; i++) { if (d[i][0] <= hour) a = d[i]; if (d[i][0] > hour) { b = d[i]; break; } }
    let n = a[1];
    if (weather.storm > 0.5 || weather.snow > 1.05) n *= 0.08; else if (weather.rain > 0.3) n *= 0.35; else if (weather.snow > 0.3) n *= 0.6;
    return Math.round(n);
  }

  weightOf(v, season, weather) {
    const cold = season === 'winter' || weather.snow > 0.3 || (season === 'autumn' && Math.random() < 0.4);
    const wet = weather.rain > 0.3;
    if (v.tag === 'cold') return cold || wet ? 4 : 0.5;
    if (v.tag === 'warm') return cold ? 0.1 : (season === 'summer' ? 3 : 1.4);
    return 1;
  }

  spawn(ctx) {
    const { hour, season, weather, player } = ctx;
    const evening = hour >= 17 && hour < 24;
    const rs = this.cfg.routes.filter((r) => !r.evening || evening);
    let tot = rs.reduce((s, r) => s + r.w, 0), x = Math.random() * tot, route = rs[0];
    for (const r of rs) { x -= r.w; if (x <= 0) { route = r; break; } }
    const start = route.pts[0];
    if (Math.hypot(start[0] - player.x, start[1] - player.y) < 230) return;      // nie pojawiają się na oczach gracza (poza drzwiami)
    if (!route.leave && this.walkers.some((w) => Math.hypot(w.x - start[0], w.y - start[1]) < 24)) return;
    const vs = this.variants, ws = vs.map((v) => this.weightOf(v, season, weather));
    let s = ws.reduce((a, b) => a + b, 0) * Math.random(), v = vs[0];
    for (let i = 0; i < vs.length; i++) { s -= ws[i]; if (s <= 0) { v = vs[i]; break; } }
    const w = {
      id: this.uid++, v, gfx: v.g, route, i: 0, x: start[0], y: start[1], present: true, alpha: route.leave ? 0 : 1,
      speed: (19 + Math.random() * 11) * (weather.rain > 0.3 ? 1.35 : 1), facing: 'down', anim: 'walk', animTime: Math.random() * 2,
      wait: 0, blocked: 0, spoke: -99, def: { order: 3000 + this.uid % 900 },
    };
    w.baseRect = () => { const b = w.gfx.base; return rect(w.x + b.x, w.y + b.y, b.w, b.h); };
    this.walkers.push(w);
    this.world.collision.dynamic.push(w);
  }

  remove(w) {
    this.walkers.splice(this.walkers.indexOf(w), 1);
    if (this.world) { const d = this.world.collision.dynamic, i = d.indexOf(w); if (i >= 0) d.splice(i, 1); }
    if (this.bubbles.has(w)) this.bubbles.list.filter((b) => b.owner === w).forEach((b) => { b.t = 0; });
  }

  clear() { for (const w of [...this.walkers]) this.remove(w); }

  update(dt, ctx) {
    const { worldId, world, player } = ctx;
    if (worldId !== this.cfg.map) { if (this.walkers.length) this.clear(); for (const s of [...this.stalls]) this.dropStall(s); this.fresh = true; this.world = null; this.pushed = false; this.balls.length = 0; this.puffs.length = 0; return; }
    this.world = world;
    if (!this.pushed) { for (const m of this.snowmen) world.collision.dynamic.push(m); this.pushed = true; }
    const scale = marketScale(ctx.day, ctx.hour, ctx.weather);
    this.placeStalls(scale, ctx);
    this.vendors(scale, ctx);
    let want = Math.round(this.target(ctx.hour, ctx.weather) * (1 + (CROWD_MULT - 1) * scale));
    if (ctx.festival) want = Math.max(want * 2, this.target(12, ctx.weather) + 3);      // święto: ulice pełne także nocą
    const walking = () => this.walkers.filter((w) => !w.vendor);
    this.spawnCd -= dt;
    if (this.spawnCd <= 0) {
      this.spawnCd = (3 + Math.random() * 6) * (1 - 0.6 * scale);
      if (walking().length < want && this.variants.length) this.spawn(ctx);
    }
    // zbyt wielu na raz (zmiana godziny / pogody): najdalsze odchodzą (poza zasięgiem wzroku gracza)
    if (walking().length > want) {
      const d = (w) => Math.hypot(w.x - ctx.player.x, w.y - ctx.player.y);
      const far = walking().filter((w) => d(w) > 230).sort((a, b) => d(b) - d(a))[0];
      if (far) this.remove(far);
    }
    for (const w of [...this.walkers]) if (w.vendor) w.animTime += dt; else this.step(w, dt, ctx);
    this.snow(dt, ctx);
    this.chatter(dt, ctx);
  }

  step(w, dt, ctx) {
    const { player } = ctx, pts = w.route.pts;
    w.animTime += dt;
    if (w.emoCd > 0) w.emoCd -= dt;
    if (w.react) reactOffset(w, dt);
    if (w.act && this.act(w, dt)) return;
    if (w.alpha < 1 && w.i === 0 && w.route.leave) w.alpha = Math.min(1, w.alpha + dt * 2.2);
    if (w.wait > 0) { w.wait -= dt; w.anim = 'idle'; if (w.wait <= 0) w.anim = 'walk'; return; }
    const [tx, ty] = pts[w.i + 1];
    const dx = tx - w.x, dy = ty - w.y, dist = Math.hypot(dx, dy), step = w.speed * dt;
    const f = dirOf(dx, dy);
    const nx = dist ? w.x + (dx / dist) * Math.min(step, dist) : w.x, ny = dist ? w.y + (dy / dist) * Math.min(step, dist) : w.y;
    const b = w.gfx.base, r = rect(nx + b.x, ny + b.y, b.w, b.h);
    const doorEnd = w.route.enter && w.i + 1 === pts.length - 1;
    const hit = this.world.collision.hit(r, w);
    const nearPlayer = Math.hypot(player.x - nx, player.y - ny) < 13 && Math.hypot(player.x - nx, player.y - ny) < Math.hypot(player.x - w.x, player.y - w.y) + 0.01;
    if ((hit && !doorEnd) || nearPlayer) {
      w.blocked += dt; w.anim = 'idle'; w.facing = f;
      if (w.blocked > 9) this.remove(w);
      return;
    }
    w.blocked = 0;
    w.facing = f; w.anim = 'walk';
    if (dist <= step) {
      w.x = tx; w.y = ty; w.i++;
      if (w.i >= pts.length - 1) { this.remove(w); return; }
      if (w.i >= 1 && Math.random() < 0.16) { w.wait = 2 + Math.random() * 5; w.facing = pick(['down', 'left', 'right', 'up']); }
    } else { w.x = nx; w.y = ny; }
    if (doorEnd) w.alpha = Math.max(0, Math.min(1, Math.hypot(tx - w.x, ty - w.y) / 14));
  }

  chatter(dt, ctx) {
    this.talkCd -= dt;
    if (this.talkCd > 0) return;
    const { player, npcs, hour, season, weather, market } = ctx;
    const near = (o) => Math.hypot(o.x - player.x, o.y - player.y);
    const cands = [...this.walkers.filter((w) => w.vendor || w.alpha > 0.9 && w.wait <= 0.01 || w.wait > 0), ...(npcs || []).filter((n) => n.present && n.def.bg && n.def.bark && !n.talking)]
      .filter((o) => near(o) < 96 && !this.bubbles.has(o));
    if (!cands.length) { this.talkCd = 1.5; return; }
    cands.sort((a, b) => near(a) - near(b));
    const o = cands[0];
    this.talkCd = 7 + Math.random() * 12;
    if (Math.random() < 0.3) return;
    let text = null;
    if (o.def.bark) {
      const key = pick(o.def.bark);
      text = this.t(key, { who: '' }).replace(/^[:\s]+/, '');
    } else {
      const cats = [];
      if (near(o) < 40) cats.push('hello', 'hello');
      if (weather.rain > 0.3) cats.push('rain', 'rain', 'rain');
      if (weather.snow > 0.3) cats.push('snow', 'snow');
      if (market) cats.push('market', 'market');
      if (o.vendor) cats.push('vendor', 'vendor', 'vendor', 'vendor', 'vendor', 'vendor');
      if (o.route.enter) cats.push('tavern', 'tavern', 'tavern');
      cats.push(season);
      cats.push(hour < 8 ? 'morning' : hour < 17 ? 'day' : hour < 21 ? 'evening' : 'night');
      if (hour >= 8 && hour < 17) cats.push('day');
      text = this.line(`crowd.${pick(cats)}.`);
    }
    if (text) this.bubbles.show(o, text, 3.2 + text.length * 0.05);
  }

  // ---- zima: bitwy na śnieżki i lepienie bałwanów (tylko przy opadach, śnieżki znikają, bałwany topnieją po ~4 h gry)
  snow(dt, ctx) {
    const { weather, gameMin } = ctx;
    for (const b of this.balls) b.t += dt;
    for (const b of [...this.balls]) if (b.t >= b.dur) {
      this.balls.splice(this.balls.indexOf(b), 1);
      for (let i = 0; i < 7; i++) this.puffs.push({ x: b.tx, y: b.ty, vx: (Math.random() - .5) * 26, vy: -Math.random() * 20 - 4, t: 0 });
      const p = b.target;
      if (p && this.walkers.includes(p) && !this.bubbles.has(p) && Math.random() < 0.3) this.bubbles.show(p, this.line('crowd.fight.'), 2.2);
    }
    for (const q of this.puffs) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 60 * dt; }
    this.puffs = this.puffs.filter((q) => q.t < 0.5);
    for (const m of [...this.snowmen]) {                       // topnienie: mniejszy, aż znika
      const left = m.expires - gameMin;
      m.stage = Math.min(m.built, left < 20 ? 1 : left < 60 ? 2 : 3);
      if (left <= 0) { this.snowmen.splice(this.snowmen.indexOf(m), 1); if (this.world) { const d = this.world.collision.dynamic, i = d.indexOf(m); if (i >= 0) d.splice(i, 1); } }
    }
    if (weather.snow < 0.3) return;
    this.eventCd -= dt;
    if (this.eventCd > 0) return;
    this.eventCd = 7 + Math.random() * 12;
    const free = this.walkers.filter((w) => !w.act && w.alpha > 0.99 && !w.blocked && !(w.route.enter && w.i >= w.route.pts.length - 2));
    if (Math.random() < 0.55 && free.length >= 2) {
      const a = pick(free), b = free.filter((w) => w !== a && Math.hypot(w.x - a.x, w.y - a.y) < 90 && Math.hypot(w.x - a.x, w.y - a.y) > 26).sort(() => Math.random() - .5)[0];
      if (b) { const t = 9 + Math.random() * 6; a.act = { type: 'fight', p: b, t, cd: 0.5 }; b.act = { type: 'fight', p: a, t, cd: 1.2 }; }
    } else if (free.length && this.snowmen.length < 3) {
      const w = pick(free);
      for (const [dx, dy] of [[0, -16], [0, 16], [-16, 0], [16, 0]].sort(() => Math.random() - .5)) {
        const m = { x: w.x + dx, y: w.y + dy, stage: 0, built: 0, expires: gameMin + 240, present: true, def: { order: 3900 }, baseRect: () => rect(m.x - 5, m.y - 4, 10, 4) };
        if (this.world.collision.hit(m.baseRect(), w) || this.snowmen.some((o) => Math.hypot(o.x - m.x, o.y - m.y) < 30)) continue;
        this.snowmen.push(m); this.world.collision.dynamic.push(m);
        w.act = { type: 'build', m, t: 0 };
        this.bubbles.show(w, this.line('crowd.snowman.'), 3.4);
        break;
      }
    }
  }

  // Zwraca true, gdy postać zajęta (nie idzie dalej)
  act(w, dt) {
    const a = w.act;
    w.anim = 'idle';
    if (a.type === 'fight') {
      a.t -= dt; a.cd -= dt;
      if (a.t <= 0 || !this.walkers.includes(a.p) || !a.p.act) { w.act = null; return false; }
      w.facing = dirOf(a.p.x - w.x, a.p.y - w.y);
      if (a.cd <= 0) {
        a.cd = 1.1 + Math.random() * 1.4;
        const tx = a.p.x + (Math.random() - .5) * 6, ty = a.p.y - 20 + (Math.random() - .5) * 6;
        this.balls.push({ x: w.x, y: w.y - 24, tx, ty, t: 0, dur: 0.5, target: a.p });
      }
      return true;
    }
    if (a.type === 'build') {
      a.t += dt;
      a.m.built = Math.min(3, Math.floor(a.t / 2) + 1); a.m.stage = a.m.built;
      w.facing = dirOf(a.m.x - w.x, a.m.y - w.y);
      w.animTime += dt * 2;                               // żwawsze ruchy rąk (klatki idle)
      if (a.t >= 7) { w.act = null; return false; }
      return true;
    }
    w.act = null; return false;
  }

  snowmanSprite(stage) {
    if (this.sprites[stage]) return this.sprites[stage];
    const W = 20, H = 28, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), S = ['#3a4a68', '#8fa6c4', '#b6c9de', '#dce8f2', '#f8fcff'];
    const ball = (cx, cy, r) => {
      for (let y = Math.floor(cy - r) - 1; y <= cy + r + 1; y++) for (let x = Math.floor(cx - r) - 1; x <= cx + r + 1; x++) {
        const dx = x + .5 - cx, dy = y + .5 - cy, d = Math.hypot(dx, dy);
        if (d > r) continue;
        const k = d > r - 1 ? 0 : Math.max(1, Math.min(4, Math.round(3 - (dx * .6 + dy * .8) / r * 1.6 + (d / r) * .3)));
        g.fillStyle = S[k]; g.fillRect(x, y, 1, 1);
      }
    };
    const px = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
    ball(10, 22.5, 5.2);
    if (stage >= 2) ball(10, 14, 4.2);
    if (stage >= 3) {
      ball(10, 7.6, 3.2);
      px(9, 7, '#1a1620'); px(12, 7, '#1a1620');                                       // oczy z węgla
      px(10, 9, '#1a1620'); px(11, 9, '#1a1620');                                      // uśmiech
      px(11, 8, '#e0782a'); px(12, 8, '#c8581c'); px(13, 8, '#a8441a');                // marchewka
      for (let x = 7; x <= 13; x++) px(x, 11, x < 10 ? '#c24a46' : '#8a2a34');         // szalik
      px(13, 12, '#8a2a34'); px(13, 13, '#8a2a34'); px(14, 12, '#6a1e2a');
      for (let x = 7; x <= 12; x++) px(x, 4, '#2a2230');                               // kapelusz
      for (let y = 1; y <= 3; y++) for (let x = 8; x <= 11; x++) px(x, y, y === 1 ? '#3c3244' : '#2a2230');
      px(10, 15, '#1a1620'); px(10, 18, '#1a1620');                                    // guziki
      for (let i = 0; i < 4; i++) { px(5 - i, 14 - i, '#5a3a24'); px(15 + i, 14 - i, '#5a3a24'); }   // patyki-ręce
      px(1, 9, '#7a5030'); px(18, 9, '#7a5030');
    } else if (stage === 2) { px(9, 13, '#1a1620'); px(10, 16, '#1a1620'); }
    return (this.sprites[stage] = c);
  }

  snowmanSortables() {
    return this.snowmen.filter((m) => m.stage > 0).map((m) => ({ footY: Math.round(m.y), footX: Math.round(m.x), id: 3900, x: Math.round(m.x) - 10, y: Math.round(m.y) - 26, img: this.snowmanSprite(m.stage) }));
  }

  drawWorld(ctx) {
    for (const b of this.balls) {
      const u = b.t / b.dur, x = Math.round(b.x + (b.tx - b.x) * u), y = Math.round(b.y + (b.ty - b.y) * u - Math.sin(u * Math.PI) * 10);
      ctx.fillStyle = '#4a5a78'; ctx.fillRect(x - 1, y - 1, 3, 3);
      ctx.fillStyle = '#f4f8fc'; ctx.fillRect(x - 1, y - 1, 2, 2);
    }
    for (const q of this.puffs) {
      ctx.globalAlpha = Math.max(0, 1 - q.t * 2);
      ctx.fillStyle = '#eef4fa'; ctx.fillRect(Math.round(q.x), Math.round(q.y), 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  sortables(winter = false) {
    const stalls = this.stalls.map((s) => ({ footY: s.y, footX: s.x, id: 3950 + s.i, x: s.x - (s.w >> 1), y: s.y - s.h, img: winter ? snowed(s.img) : s.img }));
    return stalls.concat([...this.snowmanSortables(), ...this.walkers.map((w) => {
      const list = w.gfx.anims[w.facing][w.anim] || w.gfx.anims[w.facing].idle;
      const img = list[Math.floor(w.animTime / FR[w.anim]) % list.length];
      const ro = w.react ? reactOffset(w, 0) || { x: 0, y: 0 } : { x: 0, y: 0 };
      return { footY: Math.round(w.y), footX: Math.round(w.x), id: 3000 + w.id, alpha: w.alpha, x: Math.round(w.x) - w.gfx.foot.x + ro.x, y: Math.round(w.y) - w.gfx.foot.y + ro.y, img };
    })]);
  }

  drawUnderlay(ctx) {
    for (const w of this.walkers) {
      const sh = w.gfx.shadowImg;
      ctx.globalAlpha = 0.4 * w.alpha;
      ctx.drawImage(sh.canvas, Math.round(w.x + 1 - sh.ox), Math.round(w.y - 1 - sh.oy));
    }
    ctx.globalAlpha = 1;
  }
}
