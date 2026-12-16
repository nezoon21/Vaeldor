// Aura mistrzostwa (docs/bronie_aury.md, sekcja 3-4): płatki, liście, pióra krążące wokół postaci i broni.
// Koncepcja A „Wir płatków”: drobne piksele 1-2 px w 3 odcieniach krążą po elipsie (tył w drawBack, przód w drawFront),
// a przy ostrzu błyska przebiegający połysk. Poziom I: pojedyncze cząstki przy ostrzu, II: rój wokół ramienia i broni,
// III: pełna aura wokół postaci. Limit cząstek: 40 na gracza (niska jakość: połowa). Nigdy neon ani napisy.

export const THEMES = {
  sakura: { cols: ['#f6c6d4', '#e690ac', '#c4617f'], glint: '#fff0f4', shape: 'petal' },
  klon:   { cols: ['#e8b840', '#c8481c', '#8c2a14'], glint: '#ffe8a0', shape: 'leaf' },
  kruk:   { cols: ['#3c3c4c', '#23232e', '#6a6a82'], glint: '#c8cce0', shape: 'feather' },
};
export const MAX_PLAYER = 40;
const rnd = (a, b) => a + Math.random() * (b - a);

export class AuraFx {
  constructor() { this.ps = []; this.t = 0; this.st = null; this.density = 1; this.glintT = 0; }
  // st: { x, y (stopy), blade: {x0,y0,x1,y1}|null, theme, lvl 0..3, combat }
  set(st) { this.st = st && st.theme && st.lvl > 0 ? st : null; }

  _count() {
    const s = this.st; if (!s) return 0;
    const base = [0, 6, 18, MAX_PLAYER][s.lvl] || 0;
    return Math.floor(base * (s.combat ? 1 : s.lvl === 3 ? 0.3 : 0.5) * this.density);   // w mieście aura przygasa
  }
  _spawn(s) {
    const lvl = s.lvl, b = s.blade;
    const atBlade = b && (lvl === 1 || Math.random() < (lvl === 2 ? 0.6 : 0.3));
    const th = Math.random() * Math.PI * 2;
    if (atBlade) {                                 // przyczepiona do klingi: dryfuje w górę i w bok
      const u = Math.random();
      return { k: 'b', x: b.x0 + (b.x1 - b.x0) * u, y: b.y0 + (b.y1 - b.y0) * u, vx: rnd(-4, 4), vy: rnd(-6, 2), age: 0, life: rnd(0.9, 1.8), c: (Math.random() * 3) | 0, ph: Math.random() * 6.28 };
    }
    return { k: 'o', th, r: rnd(11, 21), h: rnd(2, 30), w: rnd(0.9, 1.7) * (Math.random() < 0.5 ? 1 : -1), dh: rnd(-3, 3), age: 0, life: rnd(2.2, 4.5), c: (Math.random() * 3) | 0, ph: Math.random() * 6.28 };
  }
  update(dt) {
    this.t += dt; this.glintT += dt;
    const s = this.st, want = this._count();
    for (const p of this.ps) {
      p.age += dt;
      if (p.k === 'o') { p.th += p.w * dt; p.h += p.dh * dt; if (s) { p.h = Math.min(32, Math.max(1, p.h)); } }
      else { p.x += p.vx * dt; p.y += p.vy * dt; p.vx += Math.sin(this.t * 2 + p.ph) * 6 * dt; }
    }
    this.ps = this.ps.filter((p) => p.age < p.life);
    if (!s) { this.ps.length = 0; return; }
    let guard = 4;
    while (this.ps.length < want && guard--) if (Math.random() < 0.35) this.ps.push(this._spawn(s));
    if (this.ps.length > want) this.ps.length = want;
  }
  _pos(p, s) { return p.k === 'o' ? { x: s.x + Math.cos(p.th) * p.r, y: s.y - p.h + Math.sin(p.th) * p.r * 0.45, z: Math.sin(p.th) } : { x: p.x, y: p.y, z: 1 }; }
  _dot(ctx, p, th, s, q) {
    const f = Math.min(1, p.age / 0.3, (p.life - p.age) / 0.5);
    const o = this._pos(p, s);
    const x = Math.round(o.x), y = Math.round(o.y);
    ctx.globalAlpha = Math.max(0, f) * (o.z < 0 ? 0.6 : 0.95);
    ctx.fillStyle = th.cols[p.c];
    const flip = Math.sin(this.t * 6 + p.ph) > 0;                 // obracanie: raz poziomo, raz pionowo
    if (th.shape === 'feather') ctx.fillRect(x, y, flip ? 2 : 1, flip ? 1 : 2);
    else if (th.shape === 'leaf') ctx.fillRect(x, y, 2, flip ? 1 : 2);
    else { ctx.fillRect(x, y, flip ? 2 : 1, flip ? 1 : 2); if (p.c === 0 && p.ph > 3) { ctx.fillStyle = th.cols[2]; ctx.globalAlpha *= 0.8; ctx.fillRect(x + (flip ? 2 : 0), y + (flip ? 0 : 2), 1, 1); } }   // wcięty koniec płatka w ciemniejszym różu
    if (q && Math.sin(this.t * 3 + p.ph * 2) > 0.92) { ctx.fillStyle = th.glint; ctx.globalAlpha *= 0.9; ctx.fillRect(x, y, 1, 1); }
  }
  _draw(ctx, front) {
    const s = this.st; if (!s) return;
    const th = THEMES[s.theme]; if (!th) return;
    ctx.save();
    for (const p of this.ps) { const z = this._pos(p, s).z; if ((z >= 0) === front) this._dot(ctx, p, th, s, true); }
    if (front && s.blade && s.lvl >= 1) {                         // przebiegający połysk na krawędzi ostrza
      const b = s.blade, u = (this.glintT * 0.55) % 1.6;
      if (u < 1) { const x = Math.round(b.x0 + (b.x1 - b.x0) * u), y = Math.round(b.y0 + (b.y1 - b.y0) * u); ctx.globalAlpha = 0.9 * Math.sin(u * Math.PI); ctx.fillStyle = th.glint; ctx.fillRect(x, y, 1, 1); ctx.globalAlpha *= 0.5; ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); }
    }
    ctx.restore(); ctx.globalAlpha = 1;
  }
  drawBack(ctx) { this._draw(ctx, false); }
  drawFront(ctx) { this._draw(ctx, true); }
}
