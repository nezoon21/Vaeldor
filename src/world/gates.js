// Mury i bramy Hollowmere: krata (6–21 otwarta), pochodnie zapalane jedna po drugiej o zmierzchu,
// strażnicy (patrole na murze, warta przy bramach, zmiana rano i wieczorem) i przepytanie nocą.
// Logika w pikselach mapy; geometrię rysuje src/r3d/walls3d.js.
import { t } from '../core/i18n.js';
import { play } from '../ui/sfx.js';

export const WALK = 2.0;        // wysokość chodnika na murze (kafelki)
export const FEE = 5;           // opłata za wejście nocą dla obcych (srebrniki)
const OPEN_FROM = 6, OPEN_TO = 21;
const TORCH_FROM = 19, TORCH_TO = 6;

// Obrys wsi (układ B): nieregularny wielokąt o bokach pionowych i poziomych, zgodnie z zegarem.
export const POLY = [[192, 176], [1056, 176], [1056, 272], [1152, 272], [1152, 944], [960, 944], [960, 1040], [256, 1040], [256, 928], [192, 928]];
// axis 'x': mur biegnie wzdłuż x (brama N/S), 'z': wzdłuż y (brama W/E). inward: strona wsi.
export const GATES = [
  { id: 'n', axis: 'x', line: 176, from: 606, to: 674, inward: 1 },
  { id: 's', axis: 'x', line: 1040, from: 606, to: 674, inward: -1 },
  { id: 'w', axis: 'z', line: 192, from: 574, to: 642, inward: 1 },
  { id: 'e', axis: 'z', line: 1152, from: 574, to: 642, inward: -1 },
];
// Odcinki muru (między wieżami i bramami), liczone z obrysu
export const WALLS = POLY.flatMap((a, i) => {
  const b = POLY[(i + 1) % POLY.length], axis = a[1] === b[1] ? 'x' : 'z', k = axis === 'x' ? 0 : 1;
  const line = a[axis === 'x' ? 1 : 0], fwd = b[k] > a[k];
  const inward = axis === 'x' ? (fwd ? 1 : -1) : (fwd ? -1 : 1);
  const lo = Math.min(a[k], b[k]) + 12, hi = Math.max(a[k], b[k]) - 12;
  const g = GATES.find((x) => x.axis === axis && x.line === line && x.from > lo && x.to < hi);
  return (g ? [[lo, g.from - 32], [g.to + 32, hi]] : [[lo, hi]]).map(([from, to]) => ({ axis, line, from, to, inward }));
});
export const CORNERS = POLY;

export const gatePoint = (g, along, across) => (g.axis === 'x' ? { x: along, y: g.line + across * g.inward } : { x: g.line + across * g.inward, y: along });
const mid = (g) => (g.from + g.to) / 2;

// Kolizje brył 3D (wieże i mur są grubsze niż palisada z mapy), żeby postać nie wchodziła w ścianę
function solidRects() {
  const list = [];
  const add = (seg, a0, a1, half) => list.push(seg.axis === 'x'
    ? { x: a0, y: seg.line - half, w: a1 - a0, h: half * 2 }
    : { x: seg.line - half, y: a0, w: half * 2, h: a1 - a0 });
  for (const g of GATES) { add(g, g.from - 32, g.from, 20); add(g, g.to, g.to + 32, 20); }
  for (const w of WALLS) add(w, w.from, w.to, 11);
  list.push({ x: 1218, y: 568, w: 40, h: 18 });      // koło wodne kuźni (src/r3d/waterwheel.js)
  for (const [x, y] of CORNERS) list.push({ x: x - 22, y: y - 22, w: 44, h: 44 });
  return list;
}

const DOOR = { x: 990, y: 798 };      // drzwi strażnicy (data/maps/hollowmere.json: guardhouse 990,792)
// Sieć dróg wsi (drzewo): po niej chodzą wartownicy i latarnik
const NODES = [[192, 608], [400, 604], [640, 608], [900, 604], [1152, 608], [640, 396], [630, 300], [640, 176], [640, 820], [632, 1040], [990, 820]];
const LINKS = [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [5, 6], [6, 7], [2, 8], [8, 9], [8, 10]];

// Pochodnie: przy każdej bramie dwie od środka i dwie od zewnątrz, plus co kawałek na murze
function makeTorches() {
  const list = [];
  for (const g of GATES) for (const side of [22, -22]) for (const a of [g.from - 6, g.to + 6]) list.push({ ...gatePoint(g, a, side), h: 1.8, gate: g.id });
  for (const w of WALLS) {
    const len = w.to - w.from, n = Math.max(1, Math.round(len / 130));
    for (let i = 0; i < n; i++) list.push({ ...gatePoint(w, w.from + (len * (i + 0.5)) / n, 9), h: 1.75 });
  }
  // Kolejność zapalania: dookoła wsi (kąt wokół środka)
  list.sort((a, b) => Math.atan2(a.y - 608, a.x - 672) - Math.atan2(b.y - 608, b.x - 672));
  return list.map((p) => ({ ...p, lit: false }));
}

class Guard {
  constructor(gfx, x, y, o = {}) {
    this.gfx = gfx; this.x = x; this.y = y; this.lift = o.lift || 0; this.dir = o.dir || 'down';
    this.anim = 'idle'; this.t = Math.random() * 3; this.present = true; this.path = []; this.order = o.order || 1;
    this.speed = o.speed || 22; this.pause = Math.random() * 3; this.then = null;
  }
  walkTo(pts, then = null) { this.path = pts.slice(); this.then = then; }
  update(dt) {
    this.t += dt;
    const p = this.path[0];
    if (!p) { if (this.anim !== 'salute') this.anim = 'idle'; return; }
    const dx = p.x - this.x, dy = p.y - this.y, d = Math.hypot(dx, dy), s = this.speed * dt;
    this.anim = 'walk';
    this.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    if (d <= s) { this.x = p.x; this.y = p.y; this.path.shift(); if (!this.path.length) { this.anim = 'idle'; const f = this.then; this.then = null; if (f) f(); } }
    else { this.x += (dx / d) * s; this.y += (dy / d) * s; }
  }
  frame() {
    if (this.anim === 'salute') return this.salute();
    const set = this.gfx.anims[this.dir] || this.gfx.anims.down, f = set[this.anim] || set.idle;
    return f[Math.floor(this.t / (this.anim === 'walk' ? 0.17 : 0.7)) % f.length];
  }
  // Salut: postać w postawie „stój” z ręką w stalowej rękawicy przy hełmie (dorysowana na klatce)
  salute() {
    const set = this.gfx.anims[this.dir] || this.gfx.anims.down, base = set.idle[0];
    this.salutes = this.salutes || {};
    if (!this.salutes[this.dir]) {
      const c = document.createElement('canvas'); c.width = base.width; c.height = base.height;
      const g = c.getContext('2d'); g.drawImage(base, 0, 0);
      const f = this.gfx.foot, m = this.dir === 'left' ? -1 : 1;
      const px = (dx, dy, w, h, col) => { g.fillStyle = col; g.fillRect(f.x + (m < 0 ? -dx - w : dx), f.y - dy, w, h); };
      px(8, 22, 4, 4, '#14121c'); px(9, 21, 2, 3, '#4a4c5c');            // łokieć odsunięty od tułowia
      px(8, 28, 3, 7, '#14121c'); px(9, 27, 1, 6, '#aeb2c2');            // przedramię w górę
      px(5, 31, 5, 4, '#14121c'); px(6, 30, 3, 2, '#d8dcea');            // rękawica przy daszku hełmu
      this.salutes[this.dir] = c;
    }
    return this.salutes[this.dir];
  }
  sortable() {
    const f = this.gfx.foot;
    return {
      footX: Math.round(this.x), footY: Math.round(this.y), id: 1500 + this.order, lift: this.lift,
      x: Math.round(this.x) - f.x, y: Math.round(this.y) - f.y, img: this.frame(),
    };
  }
}

export class Gates {
  // ctx: {gfx (assets.npcs.guard), bubbles, flags(), player(), time, isLocal(), wanted(), pay(n)->bool, warp(x,y), say(key)}
  constructor(ctx) {
    this.c = ctx;
    this.torches = makeTorches();
    this.gates = GATES.map((g) => ({ ...g, k: 0, want: 0, hold: 0 }));   // k: 0 krata podniesiona, 1 opuszczona
    this.blockers = this.gates.map((g) => ({
      present: false,
      baseRect: () => (g.axis === 'x' ? { x: g.from, y: g.line - 4, w: g.to - g.from, h: 8 } : { x: g.line - 4, y: g.from, w: 8, h: g.to - g.from }),
    }));
    this.chatT = 6; this.first = true; this.talk = null; this.el = null; this.near = null;
    this.spawnGuards();
  }

  attach(world) {
    this.world = world;
    this.solids = solidRects().map((r) => ({ present: true, baseRect: () => r }));
    for (const b of [...this.blockers, ...this.solids]) if (!world.collision.dynamic.includes(b)) world.collision.dynamic.push(b);
  }

  // Zapis sprzed pogrubienia murów mógł zostawić gracza wewnątrz bryły: wysuwamy go w stronę wsi
  unstick(p) {
    for (const b of this.solids || []) {
      const r = b.baseRect();
      if (p.x + 6 <= r.x || p.x - 6 >= r.x + r.w || p.y <= r.y || p.y - 5 >= r.y + r.h) continue;
      if (r.w >= r.h) p.y = r.y + r.h / 2 < 608 ? r.y + r.h + 6 : r.y - 1;
      else p.x = r.x + r.w / 2 < 672 ? r.x + r.w + 7 : r.x - 7;
    }
  }

  spawnGuards() {
    const g = this.c.gfx;
    this.patrol = [];
    let n = 1;
    const lift = WALK * 16;
    // patrole na najdłuższych odcinkach muru
    const long = [...WALLS].sort((p, q) => (q.to - q.from) - (p.to - p.from)).slice(0, 6);
    for (const w of long) {
      const a = gatePoint(w, w.from + 24, 0), b = gatePoint(w, w.to - 24, 0), k = Math.random();
      const gd = new Guard(g, a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, { lift, order: n++, speed: 14 + (n % 3) });
      gd.ends = [a, b]; gd.side = Math.random() < 0.5 ? 0 : 1;
      this.patrol.push(gd);
    }
    this.watch = []; this.leaving = [];
    for (const gt of this.gates) for (const [along, post] of [[gt.from - 6, 0], [gt.to + 6, 1]]) {
      const p = gatePoint(gt, along, gt.axis === 'x' ? 44 : 30);   // przy bramach E/W bliżej muru, żeby nie stać w ścianie domu
      const gd = new Guard(g, p.x, p.y, { order: n++, dir: gt.axis === 'x' ? 'down' : (gt.inward > 0 ? 'right' : 'left') });
      gd.gate = gt; gd.post = p; gd.slot0 = post; gd.face = gd.dir;
      this.watch.push(gd);
    }
    this.lighter = null;
  }

  // Miejsce przy pochodni bramy: w świetle bramy, a nie w wieży
  standAt(p) {
    const g = GATES.find((x) => x.id === p.gate), along = g.axis === 'x' ? p.x : p.y, across = ((g.axis === 'x' ? p.y : p.x) - g.line) * g.inward;
    return { ...gatePoint(g, along < mid(g) ? g.from + 8 : g.to - 8, across), axis: g.axis };
  }

  // Trasa po drogach: najbliższe węzły sieci i ścieżka między nimi, bez przenikania przez domy i mury
  roadPath(from, to) {
    const near = (p) => NODES.reduce((b, n, i) => (Math.hypot(n[0] - p.x, n[1] - p.y) < Math.hypot(NODES[b][0] - p.x, NODES[b][1] - p.y) ? i : b), 0);
    const a = near(from), b = near(to), prev = { [b]: -1 }, q = [b];
    while (q.length) {
      const c = q.shift();
      for (const [u, v] of LINKS) { const n = u === c ? v : v === c ? u : null; if (n !== null && !(n in prev)) { prev[n] = c; q.push(n); } }
    }
    const path = [];
    for (let i = a; i !== -1; i = prev[i]) path.push({ x: NODES[i][0], y: NODES[i][1] });
    // Nie cofamy się do węzła w bramie, gdy start lub cel leży już po naszej stronie odcinka drogi
    const past = (p, n, m) => (p.x - n.x) * (m.x - n.x) + (p.y - n.y) * (m.y - n.y) > 0;
    if (path.length > 1 && past(from, path[0], path[1])) path.shift();
    if (path.length > 1 && past(to, path[path.length - 1], path[path.length - 2])) path.pop();
    return [...path, to];
  }

  // Zmiana warty: nowi wychodzą kolejno ze strażnicy, stają przed starymi, salutują, starzy wracają do koszar
  changeWatch() {
    this.cancelVisit();
    this.leaving = []; this.hand = [];
    this.watch = this.watch.map((old, i) => {
      const gd = new Guard(this.c.gfx, DOOR.x, DOOR.y, { order: old.order, speed: 46, dir: 'down' });
      Object.assign(gd, { gate: old.gate, post: old.post, slot0: old.slot0, face: old.face, hidden: true });
      gd.wait = 1 + i * 1.6; old.onReady = null; old.path = [];
      const g = old.gate, out = gatePoint(g, mid(g), 30), side = g.axis === 'x' ? { x: Math.sign(out.x - old.post.x), y: 0 } : { x: 0, y: Math.sign(out.y - old.post.y) };
      const meet = { x: old.post.x + side.x * 24, y: old.post.y + side.y * 24 };     // staje od strony środka bramy
      gd.onReady = () => { gd.hidden = false; gd.walkTo(this.roadPath(DOOR, meet), () => this.hand.push({ a: gd, b: old, t: 0 })); };
      this.leaving.push(old);
      return gd;
    });
    play('bell');
    this.c.say('gate.shift_toast');
  }

  updateWatch(dt) {
    const face = (p, q) => (Math.abs(q.x - p.x) > Math.abs(q.y - p.y) ? (q.x > p.x ? 'right' : 'left') : (q.y > p.y ? 'down' : 'up'));
    for (const h of this.hand || []) {
      const t0 = h.t; h.t += dt;
      h.a.dir = face(h.a, h.b); h.b.dir = face(h.b, h.a);
      if (t0 === 0) this.c.bubbles.show(h.a, t('gate.shift_new'), 1.8);
      if (t0 < 0.5 && h.t >= 0.5) { h.a.anim = h.b.anim = 'salute'; play('thock'); }
      if (t0 < 1.9 && h.t >= 1.9) { h.a.anim = h.b.anim = 'idle'; this.c.bubbles.show(h.b, t('gate.shift_old'), 2.2); }
      if (h.t >= 2.8) {
        h.done = true;
        h.b.speed = 36; h.b.walkTo(this.roadPath(h.b, DOOR), () => { h.b.gone = true; });
        h.a.speed = 22; h.a.walkTo([h.a.post], () => { h.a.dir = h.a.face; });
      }
    }
    this.hand = (this.hand || []).filter((h) => !h.done);
    for (const g of [...this.watch, ...this.leaving]) {
      if (g.onReady) { g.wait -= dt; if (g.wait <= 0) { const f = g.onReady; g.onReady = null; f(); } }
      g.update(dt);
    }
    this.leaving = this.leaving.filter((g) => !g.gone);
  }

  // Wartownik podchodzi do gracza przy zamkniętej bramie; po rozmowie (albo gdy gracz odejdzie) wraca na posterunek
  updateVisit() {
    const n = this.near, v = this.visit, player = this.c.player();
    if (!n) this.wantTalk = false;
    if (v && (!n || n.gate !== v.gate)) return this.cancelVisit();
    if (v || !n || (!n.closed && !this.wantTalk)) return;     // przy zamkniętej bramie sam wychodzi, przy otwartej na wołanie
    const g = n.gate, busy = new Set((this.hand || []).flatMap((h) => [h.a, h.b]));
    const far = (w) => Math.hypot(w.x - player.x, w.y - player.y);
    const guard = [...this.watch, ...this.leaving].filter((w) => !w.hidden && !busy.has(w) && w.gate === g).sort((a, b) => far(a) - far(b))[0];
    if (!guard) return;
    const along = Math.max(g.from + 6, Math.min(g.to - 6, g.axis === 'x' ? player.x : player.y));
    const mine = ((g.axis === 'x' ? player.y : player.x) - g.line) * g.inward;
    const across = n.closed && n.outside ? 16 : mine + (mine > 34 ? -18 : 20);      // przez zamkniętą kratę rozmawia od środka
    this.visit = { guard, gate: g, ready: false, leaving: this.leaving.includes(guard) };
    guard.speed = 52; guard.onReady = null;
    this.c.bubbles.show(guard, t(!n.closed ? 'gate.coming' : n.outside ? 'gate.hail_in' : 'gate.hail_out'), 2.5);
    guard.walkTo([gatePoint(g, along, across)], () => {
      this.visit.ready = true;
      const dx = player.x - guard.x, dy = player.y - guard.y;
      guard.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    });
  }

  cancelVisit() {
    const v = this.visit; this.visit = null;
    if (!v) return;
    if (this.talk) this.closeTalk();
    const g = v.guard;
    if (v.leaving) { g.speed = 36; g.walkTo(this.roadPath(g, DOOR), () => { g.gone = true; }); } else { g.speed = 30; g.walkTo([g.post], () => { g.dir = g.face; }); }
  }

  isOpenHour(h) { return h >= OPEN_FROM && h < OPEN_TO; }
  isDarkHour(h) { return h >= TORCH_FROM || h < TORCH_TO; }

  update(dt, hour, worldId) {
    if (worldId !== 'hollowmere') { this.closeTalk(); return; }
    const player = this.c.player(), open = this.isOpenHour(hour), night = !open;
    this.unstick(player);
    if (this.first && this.world) {                 // zapis sprzed przebudowy wsi mógł zostawić gracza w domu lub w wodzie
      const w = this.world, hit = w.kindAt(Math.floor(player.x / 16), Math.floor((player.y - 2) / 16)) === 'water'
        || w.objects.some((o) => { const r = o.baseRect && o.baseRect(); return r && player.x > r.x && player.x < r.x + r.w && player.y - 2 > r.y && player.y - 2 < r.y + r.h; });
      if (hit) { player.x = w.spawn.x; player.y = w.spawn.y; }
    }
    const dist = (x, y) => Math.hypot(x - player.x, y - player.y);
    if (this.first) {
      this.first = false; this.wasOpen = open; this.shift = this.shiftOf(hour);
      for (const g of this.gates) g.k = open ? 0 : 1;
      if (this.isDarkHour(hour)) for (const p of this.torches) p.lit = true;
    }
    // Dzwon przy otwieraniu i zamykaniu
    if (open !== this.wasOpen) {
      this.wasOpen = open;
      play('bell');
      for (const g of this.watch) if (g.slot0 === 0) this.c.bubbles.show(g, t(open ? 'gate.shout_open' : 'gate.shout_close'), 4);
    }
    // Kraty
    this.gates.forEach((g, i) => {
      g.hold = Math.max(0, g.hold - dt);
      let want = open || g.hold > 0 ? 0 : 1;
      const r = this.blockers[i].baseRect();
      const inGap = player.x > r.x - 8 && player.x < r.x + r.w + 8 && player.y > r.y - 8 && player.y < r.y + r.h + 10;
      if (want === 1 && inGap) want = g.k;            // nie opuszczamy kraty na głowę
      if (want !== g.want) { g.want = want; const p = gatePoint(g, mid(g), 0); if (dist(p.x, p.y) < 260) play('chain'); }
      g.k += Math.sign(want - g.k) * Math.min(Math.abs(want - g.k), dt / (want ? 2.6 : 2.0));
      this.blockers[i].present = g.k > 0.35;
    });

    // Zmiana warty
    const shift = this.shiftOf(hour);
    if (shift !== this.shift) { this.shift = shift; this.changeWatch(); }

    // Latarnik: o zmierzchu obchodzi pochodnie, o świcie gasną
    if (!this.isDarkHour(hour)) {
      for (const p of this.torches) p.lit = false;
      this.lighter = null;
    } else if (!this.lighter && this.torches.some((p) => p.gate && !p.lit)) {
      const first = this.standAt(this.torches.find((p) => p.gate && !p.lit));
      this.lighter = new Guard(this.c.gfx, first.x, first.y, { order: 40, speed: 120 });
      this.c.bubbles.show(this.lighter, t('gate.lighter'), 3.5);
    }
    if (this.lighter && !this.lighter.path.length) {
      // latarnik chodzi tylko drogami i zapala pochodnie przy bramach; te na murze zapala straż na górze
      const next = this.torches.find((p) => p.gate && !p.lit);
      if (next) this.lighter.walkTo(this.roadPath(this.lighter, this.standAt(next)), () => {
        next.lit = true; if (dist(next.x, next.y) < 180) play('torch');
        for (const w of this.torches.filter((p) => !p.gate && !p.lit).slice(0, 3)) w.lit = true;
      });
      else this.lighter = null;
    }

    for (const g of this.patrol) {
      if (!g.path.length) {
        g.pause -= dt;
        g.dir = g.ends[0].y === g.ends[1].y ? 'down' : g.dir;
        if (g.pause <= 0) { g.side = 1 - g.side; g.pause = 2 + Math.random() * 4; g.walkTo([g.ends[g.side]]); }
      }
      g.update(dt);
    }
    this.updateWatch(dt);
    if (this.lighter) this.lighter.update(dt);

    // Pogaduszki strażników (tylko blisko gracza)
    this.chatT -= dt;
    if (this.chatT <= 0) {
      this.chatT = 9 + Math.random() * 9;
      const close = [...this.patrol, ...this.watch].filter((g) => dist(g.x, g.y) < 170);
      if (close.length && !this.talk) {
        const a = close[Math.floor(Math.random() * close.length)], i = 1 + Math.floor(Math.random() * 4);
        this.c.bubbles.show(a, t(`gate.chat_${night ? 'night' : 'day'}${i}`), 4.5);
      }
    }

    // Brama, przy której gracz może porozmawiać ze strażą
    this.near = null;
    for (const g of this.gates) {
      const along = g.axis === 'x' ? player.x : player.y, across = ((g.axis === 'x' ? player.y : player.x) - g.line) * g.inward;
      if (along > g.from - 16 && along < g.to + 16 && Math.abs(across) < 56) this.near = { gate: g, outside: across < 0, closed: g.want === 1 };
    }
    this.updateVisit();
    const v = this.visit;
    if (v && v.ready && this.wantTalk && !this.talk) { this.wantTalk = false; this.startTalk(); }
  }

  shiftOf(h) { return h >= 6 && h < 18 ? 'day' : 'night'; }

  sortables(worldId) {
    if (worldId !== 'hollowmere') return [];
    return [...this.patrol, ...this.watch.filter((g) => !g.hidden), ...this.leaving, ...(this.lighter ? [this.lighter] : [])].map((g) => g.sortable());
  }

  lights(worldId) {
    if (worldId !== 'hollowmere') return [];
    return this.torches.filter((p) => p.lit).map((p) => ({ x: p.x, y: p.y, r: 56, strength: 0.45 }));
  }

  // ---------- przepytanie przy bramie ----------
  hint() { return this.near && !this.talk ? t(this.near.closed ? 'gate.hint' : 'gate.hint_call') : ''; }

  openTalk() {
    if (!this.near) return;
    if (this.visit?.ready) this.startTalk(); else this.wantTalk = true;
  }

  startTalk() {
    if (!this.near) return;
    const { gate, outside, closed } = this.near;
    this.wantTalk = false;
    this.talk = { gate, outside, speaker: this.visit.guard };
    if (this.c.wanted()) return this.node('gate.wanted', [['gate.opt_leave', () => this.closeTalk()]]);
    if (!closed) {
      const bye = ['gate.opt_bye', () => this.closeTalk()];
      return this.node('gate.day_hello', [
        ['gate.opt_news', () => this.node(`gate.news${1 + Math.floor(Math.random() * 3)}`, [bye])],
        ['gate.opt_rules', () => this.node('gate.rules', [bye])],
        bye,
      ]);
    }
    this.node(outside ? 'gate.who_in' : 'gate.who_out', [
      ['gate.opt_local', () => this.claimLocal()],
      ['gate.opt_traveller', () => this.askWhy()],
      ['gate.opt_rude', () => this.node('gate.rude', [['gate.opt_sorry', () => this.askWhy()], ['gate.opt_leave', () => this.closeTalk()]])],
      ['gate.opt_leave', () => this.closeTalk()],
    ]);
  }

  claimLocal() {
    if (this.c.isLocal()) {
      return this.node('gate.local_ok', [['gate.opt_thanks', () => {
        const g = this.talk.gate; g.hold = 9; this.closeTalk();
      }]]);
    }
    this.node('gate.local_no', [['gate.opt_traveller2', () => this.askWhy()], ['gate.opt_leave', () => this.closeTalk()]]);
  }

  askWhy() {
    const out = this.talk.outside;
    const reasons = out ? ['trade', 'bed', 'work'] : ['hunt', 'road', 'secret'];
    this.node(out ? 'gate.why_in' : 'gate.why_out',
      [...reasons.map((r) => [`gate.why_${r}`, () => this.verdict(r)]), ['gate.opt_leave', () => this.closeTalk()]]);
  }

  verdict(reason) {
    if (!this.talk.outside) return this.node(`gate.ans_${reason}`, [['gate.opt_wicket', () => this.wicket()], ['gate.opt_leave', () => this.closeTalk()]]);
    this.node(`gate.ans_${reason}`, [
      ['gate.opt_pay', () => {
        if (!this.c.pay(FEE)) return this.node('gate.poor', [['gate.opt_leave', () => this.closeTalk()]]);
        this.c.say('gate.paid', { n: FEE });
        this.wicket();
      }],
      ['gate.opt_leave', () => this.closeTalk()],
    ]);
  }

  // Furtka: przejście na drugą stronę bez podnoszenia kraty
  wicket() {
    const { gate, outside } = this.talk;
    this.closeTalk();
    play('door');
    const p = gatePoint(gate, mid(gate), outside ? 26 : -26);
    this.c.warp(p.x, p.y);
  }

  node(line, options) {
    const guard = this.talk.speaker;
    this.c.dialogue.ask(
      { name: t('gate.guard'), title: t('gate.guard_title'), portrait: () => guard.gfx.anims.down.idle[0] },
      t(line, { n: FEE }), options.map(([key, fn]) => [t(key, { n: FEE }), fn]),
      () => { this.talk = null; });
  }

  closeTalk() {
    this.wantTalk = false;
    if (this.talk) { this.talk = null; this.c.dialogue.close(); }
  }

  // Stan dla renderera
  view() { return { gates: this.gates, torches: this.torches }; }
}
