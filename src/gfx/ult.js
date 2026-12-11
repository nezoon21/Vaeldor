// Ult broni (prototyp: miecz). Osobny moduł: cała kinematografia (slow-mo, kamera, filtr, nakładki) i ładowanie.
// Dwa klimaty (?ult=A|B): A „Zasłona Próżni” (fiolet+złoto, pęknięcia rzeczywistości), B „Stalowy zmierzch” (brutalne anime: stop-klatka, kreski, wstrząs).
// Trzy ładowania (?lad=A|B|C): A Furia (pasek), B ładunki za serię bez trafień, C odnowienie + mana. Klawisz U = ult, F10 = klimat, Shift+F10 = ładowanie.
// Zasady: bez krwi, bez migania (jeden krótki błysk ≤0,5), całość ≤ ok. 3,5 s, pominięcie klawiszem U / Spacja.
const NAMES = { A: 'ROZCIĘCIE ZASŁONY', B: 'STALOWY ZMIERZCH' };
const LAD = { A: 'Furia', B: 'Ładunki', C: 'Odnowienie' };
// Wiersze: [t, czas gry, zoom (mnożnik dystansu), przechył, FOV, przesunięcie patrzenia w górę, mnożnik pochylenia, nasycenie, tint r g b a, winieta, aberracja, rozmycie radialne]
const KF = {
  A: [
    [0.0, 1.0, 1.0, 0, 40, 0, 1, 1.0, 1, 1, 1, 0, 0, 0, 0],
    [0.18, 0.1, 0.82, 0, 38, 0.1, 1, 0.55, 0.7, 0.55, 1, 0.5, 0.3, 0, 0],
    [0.7, 0.08, 0.5, 0, 33, 0.3, 0.92, 0.4, 0.75, 0.6, 1, 0.45, 0.5, 0.2, 0],
    [1.4, 0.06, 0.44, -0.03, 31, 0.3, 0.88, 0.35, 0.75, 0.6, 1, 0.5, 0.6, 0.5, 0],
    [1.98, 0.03, 0.4, 0, 30, 0.3, 0.86, 0.3, 0.75, 0.6, 1, 0.5, 0.7, 0.8, 0],
    [2.07, 0.25, 1.18, 0, 46, 0, 1, 1.1, 1, 0.9, 1, 0.15, 0.2, 1.0, 0.7],
    [2.7, 0.65, 1.04, 0, 42, 0, 1, 1.0, 1, 0.95, 1, 0.06, 0.1, 0.3, 0.1],
    [3.5, 1.0, 1.0, 0, 40, 0, 1, 1.0, 1, 1, 1, 0, 0, 0, 0],
  ],
  B: [
    [0.0, 1.0, 1.0, 0, 40, 0, 1, 1.0, 1, 1, 1, 0, 0, 0, 0],
    [0.07, 0.0, 0.6, 0.07, 32, 0.15, 0.78, 0.3, 1, 0.62, 0.55, 0.45, 0.4, 0.4, 0],
    [0.42, 0.0, 0.58, 0.07, 31, 0.15, 0.78, 0.3, 1, 0.62, 0.55, 0.45, 0.45, 0.4, 0],
    [0.5, 0.5, 0.68, 0.04, 36, 0.1, 0.85, 0.3, 1, 0.5, 0.45, 0.4, 0.55, 0.2, 0.6],
    [0.78, 0.35, 0.52, -0.05, 30, 0.2, 0.78, 0.3, 1, 0.5, 0.45, 0.35, 0.6, 0.4, 0.8],
    [0.84, 0.0, 0.5, -0.08, 28, 0.2, 0.75, 0.0, 1, 1, 1, 0, 0.6, 0.8, 0],
    [1.38, 0.0, 0.5, -0.08, 28, 0.2, 0.75, 0.0, 1, 1, 1, 0, 0.6, 0.8, 0],
    [1.46, 0.15, 1.2, 0, 46, 0, 1, 1.2, 1, 0.9, 0.8, 0.1, 0.2, 1.0, 0.8],
    [2.1, 0.6, 1.05, 0, 42, 0, 1, 1.0, 1, 1, 1, 0.04, 0.1, 0.3, 0.1],
    [2.9, 1.0, 1.0, 0, 40, 0, 1, 1.0, 1, 1, 1, 0, 0, 0, 0],
  ],
};
const END = { A: 3.5, B: 2.9 }, IMPACT = { A: 2.0, B: 1.4 };
const sm = (x) => x * x * (3 - 2 * x);
function sample(rows, t) {
  if (t <= rows[0][0]) return rows[0].slice(1);
  for (let i = 1; i < rows.length; i++) {
    if (t <= rows[i][0]) { const a = rows[i - 1], b = rows[i], k = sm((t - a[0]) / (b[0] - a[0] || 1)); return a.slice(1).map((v, j) => v + (b[j + 1] - v) * k); }
  }
  return rows[rows.length - 1].slice(1);
}
const rnd = (a, b) => a + Math.random() * (b - a);

export class Ult {
  // h: { player, enemies(), hit(e, mult, cx, cy), vit(), say(text), play(name), fx, renderer, weaponOk(), facingVec() }
  constructor(h) {
    this.h = h;
    const q = new URLSearchParams(location.search);
    const pick = (k, ls, ok) => { const v = (q.get(k) || '').toUpperCase(); if (ok.includes(v)) { localStorage.setItem(ls, v); return v; } const s = localStorage.getItem(ls); return ok.includes(s) ? s : ok[0]; };
    this.style = pick('ult', 'vaeldor.ultStyle', ['A', 'B']);
    this.mode = pick('lad', 'vaeldor.ultMode', ['A', 'B', 'C']);
    this.meter = 0; this.pips = 0; this.streak = 0; this.cd = 0;
    this.cfg = { furyMax: 100, furyHit: 6, furyBig: 6, furyPerfect: 3, furyKill: 10, furyHurt: 4, hitsPerPip: 4, pipsNeed: 3, mana: 40, cd: 40 };
    this.cast = null; this.scale = 1; this.cracks = []; this.shards = []; this.motes = []; this.rings = []; this.lines = [];
    this.lastReady = false; this.tt = 0;
    if (q.get('ultfull') === '1') this.fill();
    this.buildDom();
  }

  get active() { return !!this.cast; }
  fill() { this.meter = this.cfg.furyMax; this.pips = this.cfg.pipsNeed; this.cd = 0; const v = this.h.vit(); if (v) v.mana = Math.max(v.mana, this.cfg.mana); }
  ready() {
    const c = this.cfg;
    if (this.mode === 'A') return this.meter >= c.furyMax;
    if (this.mode === 'B') return this.pips >= c.pipsNeed;
    const v = this.h.vit(); return this.cd <= 0 && v && v.mana >= c.mana;
  }
  toggleStyle() { this.style = this.style === 'A' ? 'B' : 'A'; localStorage.setItem('vaeldor.ultStyle', this.style); this.h.say(`Ult: ${NAMES[this.style]}`); this.refresh(); }
  toggleMode() { this.mode = this.mode === 'A' ? 'B' : this.mode === 'B' ? 'C' : 'A'; localStorage.setItem('vaeldor.ultMode', this.mode); this.h.say(`Ładowanie ulta: ${LAD[this.mode]}`); this.refresh(); }

  // ---- ładowanie
  onDeal(big, perfect, killed) {
    const c = this.cfg;
    if (this.cast) return;
    if (this.mode === 'A') this.meter = Math.min(c.furyMax, this.meter + c.furyHit + (big ? c.furyBig : 0) + (perfect ? c.furyPerfect : 0) + (killed ? c.furyKill : 0));
    else if (this.mode === 'B' && this.pips < c.pipsNeed) { this.streak++; if (this.streak >= c.hitsPerPip) { this.streak = 0; this.pips++; this.h.play('cue'); } }
    this.refresh();
  }
  onHurt() {
    if (this.cast) return;
    if (this.mode === 'A') this.meter = Math.min(this.cfg.furyMax, this.meter + this.cfg.furyHurt);
    else if (this.mode === 'B') { this.streak = 0; if (this.pips > 0) this.pips--; }
    this.refresh();
  }

  // ---- rzucenie
  tryCast() {
    if (this.cast) return;
    const h = this.h;
    if (!h.weaponOk()) { h.say('Ult miecza: załóż miecz (I).'); h.play('error'); return; }
    if (!this.ready()) { h.say(this.mode === 'C' && this.cd > 0 ? `Ult odnawia się jeszcze ${Math.ceil(this.cd)} s.` : 'Ult jeszcze niegotowy.'); h.play('error'); return; }
    const c = this.cfg;
    if (this.mode === 'A') this.meter = 0; else if (this.mode === 'B') { this.pips = 0; this.streak = 0; } else { h.vit().mana -= c.mana; this.cd = c.cd; }
    const p = h.player, f = h.facingVec();
    let tx = f[0], ty = f[1], best = 150;
    for (const e of h.enemies()) { if (!e.present) continue; const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < best) { best = d; tx = (e.x - p.x) / (d || 1); ty = (e.y - p.y) / (d || 1); } }
    this.cast = { t: 0, style: this.style, fired: {}, dx: tx, dy: ty, ox: p.x, oy: p.y };
    this.cracks = []; this.shards = []; this.motes = []; this.rings = []; this.lines = [];
    p.invuln = Math.max(p.invuln, END[this.style] + 0.3); p.atk = null; p.stumble = 0;
    h.play('cue'); this.refresh();
  }
  skip() { const c = this.cast; if (c && !c.skipped) { c.skipped = true; c.t = Math.max(c.t, IMPACT[c.style] - 0.12); } }

  strike(big, dur) { const p = this.h.player; p.startAttack('sword', big, { durMul: dur, force: true, noMove: true, skill: 'ult' }); p.lastKind = 'sword'; p.lastBig = big; p.lastSkill = null; p.lastTiming = 'ok'; }
  damageAll(radius, mult, cx, cy) {
    for (const e of this.h.enemies()) {
      if (!e.present) continue;
      if (Math.hypot(e.x - cx, e.centerY() - cy) <= radius) this.h.hit(e, mult, cx, cy);
    }
  }

  // ---- co klatkę (dt = czas rzeczywisty), zwraca mnożnik czasu gry
  update(dt) {
    const h = this.h, R = h.renderer;
    this.tt += dt;
    if (this.cd > 0 && !this.cast) this.cd = Math.max(0, this.cd - dt);
    const rd = this.ready(); if (rd !== this.lastReady) { this.lastReady = rd; this.refresh(); } else if (this.mode === 'C') this.refresh(true);
    const c = this.cast;
    if (!c) { this.scale = 1; if (R.camFx) R.camFx = null; this.fade(dt); return 1; }
    c.t += dt;
    const st = c.style, p = h.player, t = c.t, fire = (k, at, fn) => { if (!c.fired[k] && t >= at) { c.fired[k] = 1; fn(); } };
    if (st === 'A') {
      fire('r', 0.05, () => { for (let i = 0; i < 3; i++) this.rings.push({ r: 4, v: 0, age: -i * 0.18, kind: 'rune' }); });
      fire('c1', 0.7, () => { this.strike(false, 0.55); this.crack(-1, 0.55); h.fx.shake(2); h.play('swing'); });
      fire('c2', 1.05, () => { this.strike(false, 0.55); this.crack(1, 0.45); h.fx.shake(2.5); h.play('swing'); });
      fire('c3', 1.4, () => { this.strike(true, 0.8); this.crack(0, 0.5); h.fx.shake(3); h.play('finish'); });
      fire('boom', 2.0, () => {
        this.damageAll(125, 5.0, p.x, p.y - 8); this.rings.push({ r: 6, v: 260, age: 0, kind: 'void' }); this.rings.push({ r: 4, v: 150, age: -0.05, kind: 'gold' });
        for (let i = 0; i < 16; i++) this.shards.push({ a: rnd(0, 6.283), s: rnd(40, 150), r: rnd(10, 34), rot: rnd(-3, 3), age: 0 });
        for (let i = 0; i < 40; i++) this.motes.push({ x: p.x + rnd(-12, 12), y: p.y + rnd(-6, 6), vx: rnd(-60, 60), vy: rnd(-90, -20), age: 0, c: Math.random() < 0.5 ? '#ffd870' : '#b890ff' });
        h.fx.flashWhite(0.4); h.fx.shake(7); h.play('shatter'); h.play('finish');
      });
      if (t < 1.9 && Math.random() < dt * 30) this.motes.push({ x: p.x + rnd(-16, 16), y: p.y + rnd(0, 6), vx: rnd(-6, 6), vy: rnd(-34, -12), age: 0, c: Math.random() < 0.6 ? '#ffd870' : '#b890ff' });
    } else {
      fire('s', 0.1, () => { h.fx.shake(2); h.play('finish'); });
      fire('dash', 0.5, () => { p.startDash(c.dx, c.dy, 82, 0.3, 0.6, null); h.play('swing'); for (let i = 0; i < 26; i++) this.lines.push({ a: rnd(-0.22, 0.22), y: rnd(0.08, 0.92), l: rnd(0.2, 0.55), w: Math.random() < 0.3 ? 2 : 1 }); });
      fire('cut', 0.84, () => { this.strike(true, 0.9); h.fx.shake(2); h.play('crit'); });
      fire('boom', 1.4, () => {
        this.damageAll(130, 5.5, p.x, p.y - 8); this.rings.push({ r: 5, v: 320, age: 0, kind: 'steel' }); this.rings.push({ r: 3, v: 190, age: -0.04, kind: 'white' });
        for (let i = 0; i < 30; i++) this.motes.push({ x: p.x + rnd(-6, 6), y: p.y - 6, vx: rnd(-150, 150), vy: rnd(-90, 20), age: 0, c: Math.random() < 0.5 ? '#ffffff' : '#ffb050' });
        h.fx.flashWhite(0.35); h.fx.shake(8); h.play('shatter');
      });
    }
    // Filtr, kamera i czas z tabeli klatek kluczowych
    const s = sample(KF[st], t);
    this.scale = s[0];
    R.camFx = { zoom: s[1], roll: s[2], fov: s[3], lookY: s[4], pitchMul: s[5], sat: s[6], tint: [s[7], s[8], s[9], s[10]], vig: s[11], ca: s[12], rb: s[13] };
    this.fade(dt);
    if (t >= END[st]) { this.cast = null; R.camFx = null; this.scale = 1; this.refresh(); }
    return this.scale;
  }
  fade(dt) {
    for (const m of this.motes) { m.age += dt; m.x += m.vx * dt; m.y += m.vy * dt; m.vy += 40 * dt; }
    this.motes = this.motes.filter((m) => m.age < 1.2);
    for (const r of this.rings) { r.age += dt; if (r.age > 0) r.r += r.v * dt * (r.kind === 'rune' ? 0 : 1) * Math.max(0.15, 1 - r.age / 0.9); }
    this.rings = this.rings.filter((r) => (r.kind === 'rune' ? this.cast : r.age < 0.9));
    for (const s of this.shards) s.age += dt;
    this.shards = this.shards.filter((s) => s.age < 0.9);
  }
  crack(dir, yOff) {
    // pęknięcie w przestrzeni ekranu (0..1): od krawędzi do krawędzi przez okolice środka, postrzępione
    const pts = [], a = dir === 0 ? [0.5 + rnd(-0.04, 0.04), -0.05, 0.5 + rnd(-0.04, 0.04), 1.05] : dir < 0 ? [-0.05, 0.1 + rnd(0, 0.1), 1.05, 0.85 + rnd(-0.05, 0.05)] : [-0.05, 0.9 - rnd(0, 0.1), 1.05, 0.15 + rnd(-0.05, 0.05)];
    const n = 9; for (let i = 0; i <= n; i++) { const k = i / n; pts.push([a[0] + (a[2] - a[0]) * k + (i && i < n ? rnd(-0.03, 0.03) : 0), a[1] + (a[3] - a[1]) * k + (i && i < n ? rnd(-0.03, 0.03) : 0)]); }
    this.cracks.push({ pts, age: 0, branches: [2, 5, 7].map((i) => [pts[i], [pts[i][0] + rnd(-0.1, 0.1), pts[i][1] + rnd(-0.12, 0.12)]]) });
  }

  // ---- rysowanie: ziemia (w układzie świata) i nakładka ekranu
  drawGround(ctx) {
    const p = this.h.player, c = this.cast;
    const dot = (x, y, col, a = 1) => { ctx.globalAlpha = a; ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); };
    const ring = (x, y, r, col, a, n = 48, sq = 0.5) => { for (let i = 0; i < n; i++) { const th = i * Math.PI * 2 / n; dot(x + Math.cos(th) * r, y + Math.sin(th) * r * sq, col, a); } };
    for (const r of this.rings) {
      if (r.age < 0 && r.kind !== 'rune') continue;
      if (r.kind === 'rune' && c) {                                   // krąg runiczny: dwa pierścienie, znaki obracające się
        const k = Math.min(1, c.t / 0.5), R = (10 + 22 * k) + r.age * 0 + (r.age > 0 ? 0 : 0), rot = this.tt * 1.2;
        ring(p.x, p.y, R, '#d8b0ff', 0.55 * k, 56); ring(p.x, p.y, R * 0.62, '#ffd870', 0.7 * k, 40);
        for (let i = 0; i < 8; i++) { const th = rot + i * Math.PI / 4; dot(p.x + Math.cos(th) * R * 0.81, p.y + Math.sin(th) * R * 0.81 * 0.5, '#fff0b0', 0.9 * k); dot(p.x + Math.cos(th) * R * 0.81, p.y + Math.sin(th) * R * 0.81 * 0.5 + 1, '#ffd870', 0.6 * k); }
        break;
      }
    }
    for (const r of this.rings) {
      if (r.kind === 'rune') continue;
      const a = Math.max(0, 1 - r.age / 0.9), col = r.kind === 'void' ? '#a070f0' : r.kind === 'gold' ? '#ffe090' : r.kind === 'steel' ? '#9ab0d8' : '#ffffff';
      ring(p.x, p.y, r.r, col, a, 90); ring(p.x, p.y, r.r - 2, '#ffffff', a * 0.7, 80); if (r.kind !== 'white') ring(p.x, p.y, r.r * 0.8, col, a * 0.4, 60);
    }
    for (const m of this.motes) { const a = Math.max(0, 1 - m.age / 1.2); dot(m.x, m.y, m.c, a); if (m.age < 0.5) dot(m.x, m.y - 1, m.c, a * 0.6); }
    ctx.globalAlpha = 1;
  }
  drawPost(ctx, w, h) {
    const c = this.cast;
    if (!c) { this.shardsDraw(ctx, w, h); return; }
    const t = c.t, st = c.style, X = (u) => Math.round(u * w), Y = (u) => Math.round(u * h);
    // pasy kinowe
    const inK = Math.min(1, t / 0.25), outK = Math.min(1, Math.max(0, (END[st] - t) / 0.35)), bar = Math.round(h * 0.115 * sm(Math.min(inK, outK)));
    ctx.fillStyle = '#05030a'; ctx.fillRect(0, 0, w, bar); ctx.fillRect(0, h - bar, w, bar);
    const line = (pts, wd, col, a) => { ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.lineCap = 'butt'; ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(Math.round(q[0] * w) + 0.5, Math.round(q[1] * h) + 0.5) : ctx.moveTo(Math.round(q[0] * w) + 0.5, Math.round(q[1] * h) + 0.5))); ctx.stroke(); };
    ctx.imageSmoothingEnabled = false;
    if (st === 'A') {
      for (const k of this.cracks) {
        k.age += 1 / 60; const g = Math.min(1, k.age / 0.14), cut = k.pts.slice(0, Math.max(2, Math.ceil(k.pts.length * g)));
        const fadeOut = t > IMPACT.A ? Math.max(0, 1 - (t - IMPACT.A) / 0.25) : 1;
        if (fadeOut <= 0) continue;
        line(cut, 5, '#7a4ad0', 0.35 * fadeOut); line(cut, 3, '#c8a0ff', 0.7 * fadeOut); line(cut, 1, '#fff6d0', fadeOut);
        if (g >= 1) for (const b of k.branches) { line(b, 3, '#7a4ad0', 0.3 * fadeOut); line(b, 1, '#ffe090', 0.9 * fadeOut); }
      }
      this.shardsDraw(ctx, w, h);
      const ta = Math.min(1, Math.max(0, (t - 0.85) / 0.3)) * Math.min(1, Math.max(0, (2.25 - t) / 0.4));
      if (ta > 0) this.banner(ctx, w, h, NAMES.A, 'ult miecza', '#ffe6a0', '#4a2a8a', ta, 0);
    } else {
      // kreski prędkości: promieniowe w stop-klatce, poziome w ruchu
      const frozen = (t > 0.06 && t < 0.46), moving = t >= 0.46 && t < 0.84;
      if (frozen || moving) {
        const a = frozen ? Math.min(1, (t - 0.06) / 0.1) : 0.8;
        ctx.globalAlpha = a * 0.8; ctx.fillStyle = '#ffffff';
        for (const L of this.lines.length ? this.lines : (this.lines = Array.from({ length: 26 }, () => ({ a: rnd(0, 6.283), y: rnd(0.08, 0.92), l: rnd(0.2, 0.55), w: Math.random() < 0.3 ? 2 : 1 })))) {
          if (frozen) { const cx = w / 2, cy = h / 2, r0 = Math.min(w, h) * (0.42 + (L.l - 0.2) * 0.4), r1 = r0 + Math.min(w, h) * L.l * 0.6; for (let s = r0; s < r1; s += 1.5) ctx.fillRect(Math.round(cx + Math.cos(L.a * 28) * s * 1.55), Math.round(cy + Math.sin(L.a * 28) * s * 0.9), L.w, L.w); }
          else { const dir = Math.abs(c.dx) >= Math.abs(c.dy) ? 'h' : 'v', yy = Y(L.y), xx = X(L.y), len = X(L.l); if (dir === 'h') ctx.fillRect(Math.round((c.dx > 0 ? w - len * ((t - 0.46) / 0.38 + 0.4) : len * ((t - 0.46) / 0.38 - 0.4))), yy, len, L.w); else ctx.fillRect(xx, Math.round(L.y * h * 0.5 + (t - 0.46) * 200), L.w, Y(L.l * 0.5)); }
        }
      }
      // wielkie cięcie na ekranie: biała przekątna rośnie w 0,08 s i zostaje do wybicia
      if (t >= 0.84 && t < 1.46) {
        const g = Math.min(1, (t - 0.84) / 0.08), fo = t > 1.38 ? Math.max(0, 1 - (t - 1.38) / 0.08) : 1, x0 = -0.05, y0 = 0.95, x1 = x0 + 1.1 * g, y1 = y0 - 0.9 * g;
        line([[x0, y0], [x1, y1]], 9, '#10060c', fo); line([[x0, y0], [x1, y1]], 5, '#ffffff', fo); line([[x0, y0], [x1, y1]], 2, '#ffb050', 0.9 * fo);
      }
      const ta = Math.min(1, Math.max(0, (t - 0.1) / 0.08)) * Math.min(1, Math.max(0, (1.25 - t) / 0.2));
      if (ta > 0) this.banner(ctx, w, h, NAMES.B, 'ult miecza', '#ffffff', '#c01820', ta, -0.1, Math.min(1.25, 1 + (0.4 - Math.min(0.4, t - 0.1)) * 1.2));
      if (t >= IMPACT.B && t < IMPACT.B + 0.5) { const k = (t - IMPACT.B) / 0.5; ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283 + 0.1, r0 = Math.min(w, h) * (0.15 + 0.7 * k), r1 = r0 + Math.min(w, h) * 0.18; ctx.beginPath(); ctx.moveTo(w / 2 + Math.cos(a) * r0 * 1.5, h / 2 + Math.sin(a) * r0 * 0.9); ctx.lineTo(w / 2 + Math.cos(a) * r1 * 1.5, h / 2 + Math.sin(a) * r1 * 0.9); ctx.stroke(); } }
    }
    ctx.globalAlpha = 1;
  }
  shardsDraw(ctx, w, h) {
    for (const s of this.shards) {
      const k = s.age / 0.9, cx = w / 2 + Math.cos(s.a) * s.s * k * 2.2, cy = h / 2 + Math.sin(s.a) * s.s * k * 1.3 + k * k * 30, rr = s.r * (1 - k * 0.4);
      ctx.globalAlpha = 0.65 * (1 - k); ctx.fillStyle = k < 0.3 ? '#fff0c0' : '#9a70e8';
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(s.rot * k) * rr, cy + Math.sin(s.rot * k) * rr); ctx.lineTo(cx + Math.cos(s.rot * k + 2.3) * rr * 0.7, cy + Math.sin(s.rot * k + 2.3) * rr * 0.7); ctx.lineTo(cx + Math.cos(s.rot * k + 4.2) * rr * 0.9, cy + Math.sin(s.rot * k + 4.2) * rr * 0.9); ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  banner(ctx, w, h, text, sub, col, edge, a, yOff, pop = 1) {
    ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const sz = Math.max(10, Math.round(h * 0.075 * pop)), y = Math.round(h * (0.34 + yOff * 0.2));
    if (this.cast && this.cast.style === 'B') { ctx.translate(w / 2, y); ctx.rotate(-0.07); ctx.translate(-w / 2, -y); }
    ctx.font = `800 ${sz}px Grenze, serif`;
    ctx.lineJoin = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = '#05030a'; ctx.strokeText(text, w / 2, y);
    ctx.lineWidth = 2; ctx.strokeStyle = edge; ctx.strokeText(text, w / 2, y);
    ctx.fillStyle = col; ctx.fillText(text, w / 2, y);
    ctx.font = `600 ${Math.max(7, Math.round(sz * 0.42))}px Grenze, serif`; ctx.fillStyle = '#c8b8e8'; ctx.fillText(sub.toUpperCase(), w / 2, y + sz * 0.8);
    ctx.restore();
  }

  // ---- mały wskaźnik ulta (DOM)
  buildDom() {
    const st = document.createElement('style');
    st.textContent = `#ult-hud{position:fixed;left:50%;bottom:calc(var(--px,3px)*6 + 64px);transform:translateX(-50%);z-index:5;display:flex;align-items:center;gap:8px;padding:4px 10px;background:rgba(10,6,16,.78);border:2px solid #5a4a30;border-radius:3px;font:700 13px Grenze,serif;color:#c8b890;pointer-events:none;letter-spacing:.05em}
#ult-hud .k{border:1px solid #8a7a50;padding:0 5px;color:#ffe6a0}
#ult-hud .bar{width:110px;height:8px;background:#1a1220;border:1px solid #3a2e24;position:relative}
#ult-hud .bar i{position:absolute;inset:0 auto 0 0;background:linear-gradient(90deg,#7a4ad0,#ffd870);width:0}
#ult-hud .pip{display:inline-block;width:10px;height:10px;margin:0 2px;transform:rotate(45deg);border:1px solid #8a7a50;background:#1a1220}
#ult-hud .pip.on{background:#ffd870;box-shadow:0 0 6px #ffd870}
#ult-hud.ready{border-color:#ffd870;color:#fff0c0;animation:ultp 1.6s ease-in-out infinite}
@keyframes ultp{50%{box-shadow:0 0 12px #ffd87099}}
#ult-hud.cast{display:none}`;
    document.head.appendChild(st);
    this.el = document.createElement('div'); this.el.id = 'ult-hud'; document.body.appendChild(this.el);
    this.refresh();
  }
  refresh() {
    if (!this.el) return;
    const c = this.cfg, v = this.h.vit();
    let mid = '';
    if (this.mode === 'A') mid = `<span class="bar"><i style="width:${Math.round(this.meter / c.furyMax * 100)}%"></i></span>`;
    else if (this.mode === 'B') mid = Array.from({ length: c.pipsNeed }, (_, i) => `<span class="pip${i < this.pips ? ' on' : ''}"></span>`).join('');
    else mid = this.cd > 0 ? `<span>${Math.ceil(this.cd)} s</span>` : `<span>mana ${Math.floor(v ? v.mana : 0)}/${c.mana}</span>`;
    this.el.className = (this.ready() ? 'ready ' : '') + (this.cast ? 'cast' : '');
    const key = `${this.mode}|${mid}|${this.ready()}|${!!this.cast}|${this.style}`;
    if (key === this.domKey) return; this.domKey = key;
    this.el.innerHTML = `<span class="k">U</span><span>${NAMES[this.style]}</span>${mid}`;
  }
}
