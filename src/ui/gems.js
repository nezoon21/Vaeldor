// Panel „Kamienie broni” (okno ekwipunku, klawisz K): duża, animowana scena zamiast drobnej listy gniazd.
// Dwie koncepcje do wyboru (Tab albo ?gniazda=A|B): A „Ostrze” = broń w poprzek warsztatu, gniazda na łańcuchach do jej części,
// kamienie na tacy; B „Krąg” = broń unosi się w kręgu run, gniazda po bokach, żyły światła, kamienie na łuku.
// Sterowanie: A/D kamień, W/S gniazdo, E wpraw, Q wyjmij, Esc zamknij; mysz: klik w kamień lub gniazdo.
import { t } from '../core/i18n.js';
import { play } from './sfx.js';
import { ensureChar, socketGem, unsocketGem } from '../world/character.js';
import { ensureInv } from '../world/economy.js';
import { icon } from './icons.js';
import { drawBigSword, drawSupport, SUPPORT_COL } from '../gfx/big_swords.js';
import { ELEMS } from '../world/elements.js';

const W = 240, H = 132;
const BIG = { split_blade: 'A', fang_blade: 'B' };
const DUR = 0.5;                                   // lot kamienia (s)

function h(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
const hash = (n) => { const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s); };

// Duże rysunki kamieni (11x11): o obrys, h blask, c kolor, l cień
const ART = {
  fire:  ['.....o.....', '....oco....', '....ocho...', '...occhco..', '..occhhco..', '.occhhhcco.', '.occhhhclo.', '.olcchcclo.', '..olcccllo.', '...olllo...', '....ooo....'],
  frost: ['....ooo....', '...ohhco...', '..ohhccco..', '.ohhhcccco.', '.ohhcccllo.', '.ohccchllo.', '.ohcccclllo', '.occccllllo', '..occclllo.', '...oclllo..', '....ooo....'],
  storm: ['.....o.....', '....oco....', '...occco...', '..occhhco..', '.occhhccco.', 'occhhhhccco', '.ollchhclo.', '..olhhllo..', '...ohllo...', '....olo....', '.....o.....'],
  motyle: ['...........', '.oo.....oo.', 'ochco.ochco', 'ohhcoocchho', 'occchohccco', '.occcoccco.', '..oclolco..', '.occloclco.', '.olloololo.', '..oo...oo..', '...........'],
  sakura: ['....o.o....', '...ococo...', '...occco...', '.oo.oco.oo.', 'occoohoocco', 'occchhhccco', '.ooochcooo.', '...occcco..', '..occoocco.', '..olo..olo.', '...o....o..'],
  piora: ['........oo.', '......oohco', '.....ohhcco', '....ohhclo.', '...ohccllo.', '..ohcclllo.', '..occllo...', '.ohlloo....', '.ohoo......', 'oho........', 'oo.........'],
};
export const gemKind = (def) => def.gem.support || def.gem.elem;
export function gemColors(kind) {
  if (ELEMS[kind]) return ELEMS[kind];
  const c = SUPPORT_COL[kind] || '#c8c0d8';
  return { color: c, hi: '#ffffff', lo: kind === 'sakura' ? '#c0487c' : '#4c3a80' };
}
function drawGem(ctx, kind, x, y, s = 1, bright = 0) {
  const rows = ART[kind] || ART.storm, C = gemColors(kind);
  const pal = { o: '#140c18', h: C.hi, c: C.color, l: C.lo };
  const ox = Math.round(x - 5.5 * s), oy = Math.round(y - 5.5 * s);
  rows.forEach((row, j) => [...row].forEach((ch, i) => {
    if (!pal[ch]) return;
    ctx.fillStyle = bright > 0.5 && ch !== 'o' ? C.hi : pal[ch];
    ctx.fillRect(ox + i * s, oy + j * s, s, s);
  }));
}
function disc(ctx, x, y, r, col) {
  ctx.fillStyle = col;
  for (let j = -r; j <= r; j++) { const w = Math.floor(Math.sqrt(r * r - j * j + r * 0.6)); ctx.fillRect(x - w, y + j, w * 2 + 1, 1); }
}
function line(ctx, x0, y0, x1, y1, fn) {
  const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)));
  for (let i = 0; i <= n; i++) fn(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), i, n);
}
function glow(ctx, x, y, r, col, a) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}

export class GemPanel {
  constructor(sheet) {
    this.s = sheet;
    this.open = false;
    const q = new URLSearchParams(location.search).get('gniazda');
    this.variant = (q || localStorage.getItem('vaeldor.gniazda') || 'A').toUpperCase() === 'B' ? 'B' : 'A';
    this.sock = 0; this.sel = 0; this.parts = []; this.fly = null; this.flash = [];
    this.off = document.createElement('canvas'); this.off.width = 96; this.off.height = 96;   // broń rysowana osobno i powiększana 2x
  }

  has() {
    const c = ensureChar(this.s.flags), m = c.mods.weapon;
    return !!(c.equip.weapon && m && m.gems.length);
  }
  show(gemId) {
    if (!this.has()) { play('error'); return false; }
    this.open = true;
    const list = this.gems();
    this.sel = Math.max(0, list.findIndex((g) => g.id === gemId));
    const free = this.socks().findIndex((g) => !g);
    this.sock = free >= 0 ? free : 0;
    this.parts = []; this.flash = []; this.fly = null; this.t0 = performance.now(); this.last = this.t0;
    this.build();
    play('select');
    const loop = (now) => { if (!this.open) return; this.frame(now); this.raf = requestAnimationFrame(loop); };
    this.raf = requestAnimationFrame(loop);
    return true;
  }
  hide() {
    if (!this.open) return;
    this.open = false;
    cancelAnimationFrame(this.raf);
    if (this.el) this.el.remove();
    this.el = null;
  }

  socks() { const m = ensureChar(this.s.flags).mods.weapon; return m ? m.gems : []; }
  gems() {
    const items = this.s.hooks.items || {}, inv = ensureInv(this.s.flags);
    return Object.keys(inv.items).filter((id) => items[id] && items[id].gem).map((id) => ({ id, n: inv.items[id], def: items[id], kind: gemKind(items[id]) }));
  }
  gemEffect(def) { return def.gem.support ? t('support.' + def.gem.support) : `${t('elem.' + def.gem.elem)} +${def.gem.power}`; }

  // ───── układ sceny: pozycje w pikselach logicznych ─────
  sockPos(i) {
    if (this.variant === 'B') return i === 0 ? [44, 52] : [196, 52];
    return i === 0 ? [190, 68] : [52, 28];
  }
  trayPos(k, n) {
    const step = Math.min(28, 200 / Math.max(1, n));
    const x = 120 + (k - (n - 1) / 2) * step;
    if (this.variant === 'B') { const u = (x - 120) / 110; return [Math.round(x), Math.round(116 - u * u * 22)]; }
    return [Math.round(x), 112];
  }

  build() {
    if (this.el) this.el.remove();
    const el = h('div', `gp gp-${this.variant}`);
    el.addEventListener('mousedown', (e) => e.preventDefault());   // bez fokusu: Spacja nie klika drugi raz
    const head = h('div', 'gp-head');
    const wid = ensureChar(this.s.flags).equip.weapon;
    head.append(h('b', '', t('gems.title')), h('span', 'gp-weap', t(`item.${wid}`)));
    const tog = h('button', 'gp-tog', `${t('gems.look')}: ${this.variant} ⇆`); tog.addEventListener('click', () => this.toggle());
    const x = h('button', 'gp-x', '✕'); x.title = 'Esc'; x.addEventListener('click', () => this.close());
    head.append(tog, x);
    const stage = h('div', 'gp-stage');
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; this.cv = cv; this.g = cv.getContext('2d');
    stage.appendChild(cv);
    const place = (b, px, py, w, hh) => { b.style.left = `${(px - w / 2) / W * 100}%`; b.style.top = `${(py - hh / 2) / H * 100}%`; b.style.width = `${w / W * 100}%`; b.style.height = `${hh / H * 100}%`; };
    this.socks().forEach((g, i) => {
      const [px, py] = this.sockPos(i);
      const b = h('button', 'gp-hit sock'); place(b, px, py, 34, 34); b.dataset.sk = i;
      b.addEventListener('click', () => this.clickSock(i));
      const cap = h('span', `gp-cap${g ? ' full' : ''}`);
      cap.append(h('b', '', `${t('gems.socket')} ${['I', 'II', 'III'][i] || i + 1}`), h('small', '', g ? t(`item.${g}`) : t('equip.socketEmpty')));
      if (g) cap.appendChild(h('em', '', this.gemEffect(this.s.hooks.items[g])));
      cap.style.left = `${px / W * 100}%`; cap.style.top = `${(py + 17) / H * 100}%`;
      stage.append(b, cap);
    });
    const list = this.gems();
    list.forEach((gm, k) => {
      const [px, py] = this.trayPos(k, list.length);
      const b = h('button', 'gp-hit stone'); place(b, px, py, 22, 22); b.title = `${t(`item.${gm.id}`)} · ${this.gemEffect(gm.def)}`;
      b.addEventListener('click', () => this.clickGem(k));
      stage.appendChild(b);
      if (gm.n > 1) { const n = h('i', 'gp-n', `×${gm.n}`); n.style.left = `${(px + 4) / W * 100}%`; n.style.top = `${(py + 3) / H * 100}%`; stage.appendChild(n); }
    });
    const foot = h('div', 'gp-foot');
    const info = h('div', 'gp-info');
    const cur = list[this.sel];
    if (cur) {
      info.append(icon(cur.id, 3));
      const tx = h('div'); tx.append(h('b', '', t(`item.${cur.id}`)), h('em', '', ` ${this.gemEffect(cur.def)}`), h('small', '', t(`item.${cur.id}.d`))); info.appendChild(tx);
    } else info.appendChild(h('small', '', t('gems.none')));
    const acts = h('div', 'gp-acts');
    const put = h('button', 'gp-btn', `E · ${t('equip.socket')}`); put.disabled = !cur; put.addEventListener('click', () => this.insert());
    const out = h('button', 'gp-btn alt', `Q · ${t('equip.unsocket')}`); out.disabled = !this.socks()[this.sock]; out.addEventListener('click', () => this.remove());
    acts.append(put, out);
    foot.append(info, acts);
    el.append(head, stage, this.summary(), foot, h('div', 'gp-help', t('gems.help')));
    document.getElementById('sheet').appendChild(el);
    this.el = el;
  }
  summary() {
    const items = this.s.hooks.items || {}, pw = {}, sup = [];
    for (const id of this.socks()) if (id) { const g = items[id].gem; if (g.support) sup.push(g.support); else pw[g.elem] = (pw[g.elem] || 0) + g.power; }
    const row = h('div', 'gp-sum');
    row.appendChild(h('span', 'k', t('gems.blade')));
    const els = Object.keys(pw);
    if (!els.length) row.appendChild(h('span', 'none', t('gems.plain')));
    els.forEach((e) => { const b = h('b', '', `${t('elem.' + e)} +${pw[e]}`); b.style.color = gemColors(e).color; row.appendChild(b); });
    row.appendChild(h('span', 'k', t('gems.around')));
    if (!sup.length) row.appendChild(h('span', 'none', '—'));
    sup.forEach((s) => { const b = h('b', '', t('support.' + s)); b.style.color = gemColors(s).color; row.appendChild(b); });
    return row;
  }

  // ───── akcje ─────
  toggle() { this.variant = this.variant === 'A' ? 'B' : 'A'; localStorage.setItem('vaeldor.gniazda', this.variant); this.parts = []; play('select'); this.build(); }
  close() { this.hide(); play('close'); this.s.draw(); }
  clickSock(i) { if (this.sock === i && this.socks()[i]) { this.remove(); return; } this.sock = i; play('tick'); this.build(); }
  clickGem(k) { if (this.sel === k) { this.insert(); return; } this.sel = k; play('tick'); this.build(); }
  insert() {
    if (this.fly) return;
    const list = this.gems(), gm = list[this.sel];
    if (!gm) { play('error'); return; }
    const from = this.trayPos(this.sel, list.length), to = this.sockPos(this.sock), i = this.sock;
    this.fly = { kind: gm.kind, from, to, t: 0, done: () => {
      const old = this.socks()[i];
      if (!socketGem(this.s.flags, 'weapon', i, gm.id)) { play('error'); return; }
      play('stamp'); this.burst(to, gm.kind, 34); this.flash.push({ x: to[0], y: to[1], kind: gm.kind, t: 0 });
      this.after(); const free = this.socks().findIndex((g) => !g); if (free >= 0 && !old) this.sock = free; this.build();
    } };
    play('tick');
  }
  remove() {
    if (this.fly) return;
    const id = this.socks()[this.sock];
    if (!id) { play('error'); return; }
    const kind = gemKind(this.s.hooks.items[id]), from = this.sockPos(this.sock), i = this.sock;
    unsocketGem(this.s.flags, 'weapon', i);
    this.after(); this.burst(from, kind, 14); play('tick'); this.build();
    const list = this.gems(), k = list.findIndex((g) => g.id === id);
    this.fly = { kind, from, to: this.trayPos(Math.max(0, k), list.length), t: 0, done: () => {} };
  }
  after() {
    this.sel = Math.max(0, Math.min(this.sel, this.gems().length - 1));
    if (this.s.hooks.onEquip) this.s.hooks.onEquip();
  }
  key(input) {
    const n = this.gems().length, m = this.socks().length;
    if (input.wasPressed('Escape', 'KeyK')) { this.close(); return; }
    if (input.wasPressed('KeyT')) { this.toggle(); return; }
    if (n && input.wasPressed('KeyA', 'ArrowLeft')) { this.sel = (this.sel + n - 1) % n; play('tick'); this.build(); }
    if (n && input.wasPressed('KeyD', 'ArrowRight')) { this.sel = (this.sel + 1) % n; play('tick'); this.build(); }
    if (input.wasPressed('KeyW', 'ArrowUp', 'KeyS', 'ArrowDown')) { this.sock = (this.sock + 1) % m; play('tick'); this.build(); }
    if (input.wasPressed('KeyE', 'Enter', 'Space')) this.insert();
    if (input.wasPressed('KeyQ', 'Backspace')) this.remove();
  }

  // ───── cząsteczki ─────
  burst([x, y], kind, n) {
    for (let i = 0; i < n; i++) { const a = hash(i + this.t0) * 6.283, v = 14 + hash(i * 7) * 46; this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 30, life: 0.4 + hash(i * 3) * 0.6, age: 0, col: i % 3 ? gemColors(kind).color : gemColors(kind).hi }); }
  }
  ambient(x, y, kind, dt) {
    if (Math.random() > dt * 9) return;
    const C = gemColors(kind), r = Math.random;
    const p = { x: x + (r() - 0.5) * 14, y: y + (r() - 0.5) * 8, vx: (r() - 0.5) * 4, vy: 0, g: 0, life: 0.7 + r() * 0.7, age: 0, col: r() < 0.3 ? C.hi : C.color };
    if (kind === 'fire') p.vy = -10 - r() * 12;
    else if (kind === 'frost' || kind === 'sakura' || kind === 'piora') { p.vy = 5 + r() * 6; p.y -= 6; }
    else if (kind === 'storm') { p.vx = (r() - 0.5) * 40; p.vy = (r() - 0.5) * 40; p.life = 0.16 + r() * 0.15; p.arc = true; }
    else p.vy = -4;
    this.parts.push(p);
  }

  // ───── rysowanie sceny ─────
  frame(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000), time = (now - this.t0) / 1000, g = this.g;
    this.last = now;
    if (!this.s.open || !this.el) return;
    g.clearRect(0, 0, W, H);
    if (this.variant === 'A') this.sceneA(g, time, dt); else this.sceneB(g, time, dt);
    this.drawTray(g, time);
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i];
      p.age += dt; if (p.age > p.life) { this.parts.splice(i, 1); continue; }
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      g.globalAlpha = 1 - p.age / p.life; g.fillStyle = p.col; g.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
      if (p.arc) g.fillRect(Math.round(p.x - p.vx * 0.02), Math.round(p.y - p.vy * 0.02), 1, 1);
      g.globalAlpha = 1;
    }
    for (let i = this.flash.length - 1; i >= 0; i--) {
      const f = this.flash[i];
      f.t += dt; if (f.t > 0.55) { this.flash.splice(i, 1); continue; }
      const k = f.t / 0.55, R = 8 + k * 30, C = gemColors(f.kind);
      g.fillStyle = C.hi; g.globalAlpha = 1 - k;
      for (let a = 0; a < 6.283; a += 1.6 / R) g.fillRect(Math.round(f.x + Math.cos(a) * R), Math.round(f.y + Math.sin(a) * R), 1, 1);
      g.globalAlpha = 1;
      glow(g, f.x, f.y, 36, C.color, 1 - k);
    }
    if (this.fly) {
      const f = this.fly; f.t += dt / DUR;
      const k = Math.min(1, f.t), e = k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k);
      const x = f.from[0] + (f.to[0] - f.from[0]) * e, y = f.from[1] + (f.to[1] - f.from[1]) * e - Math.sin(e * Math.PI) * 26;
      glow(g, x, y, 18, gemColors(f.kind).color, 0.9);
      this.parts.push({ x, y, vx: (Math.random() - 0.5) * 10, vy: (Math.random() - 0.5) * 10, g: 0, life: 0.35, age: 0, col: gemColors(f.kind).color });
      drawGem(g, f.kind, x, y, 1);
      if (f.t >= 1) { this.fly = null; f.done(); }
    }
  }

  // broń w skali 2x, obrócona o th (kąt), środek w (x, y)
  weapon(g, x, y, th, time) {
    const wid = ensureChar(this.s.flags).equip.weapon, o = this.off.getContext('2d');
    const list = this.socks().filter(Boolean).map((id) => this.s.hooks.items[id].gem);
    const main = list.filter((q) => ELEMS[q.elem] && !q.support).sort((a, b) => b.power - a.power)[0];
    const sup = list.find((q) => q.support);
    o.clearRect(0, 0, 96, 96);
    if (BIG[wid]) {
      const mid = 17;                                  // środek broni wzdłuż osi (od jelca)
      drawBigSword(o, BIG[wid], 48 - Math.cos(th) * mid, 48 - Math.sin(th) * mid, th, main ? ELEMS[main.elem] : null, time);
    } else {
      const src = icon(wid, 4);                        // zwykła broń: powiększona ikona (ostrze w ikonie idzie pod -45°)
      o.save(); o.imageSmoothingEnabled = false; o.translate(48, 48); o.rotate(th + Math.PI / 4);
      o.drawImage(src, -src.width / 2, -src.height / 2); o.restore();
      if (main) glow(o, 48, 48, 30, ELEMS[main.elem].color, 0.5);
    }
    if (sup) drawSupport(o, sup.support, 48, 48, time);
    g.imageSmoothingEnabled = false;
    g.drawImage(this.off, Math.round(x - 96), Math.round(y - 96), 192, 192);
  }

  socket(g, i, time, dt, round) {
    const [x, y] = this.sockPos(i), id = this.socks()[i], sel = this.sock === i;
    const kind = id ? gemKind(this.s.hooks.items[id]) : null, C = kind ? gemColors(kind) : null;
    if (kind) glow(g, x, y, 30, C.color, 0.45 + Math.sin(time * 3 + i) * 0.12);
    if (round) { disc(g, x, y, 15, '#0b0810'); disc(g, x, y, 14, '#8a6a34'); disc(g, x, y - 1, 13, '#d8b466'); disc(g, x, y, 12, '#5a4220'); disc(g, x, y, 11, '#0e0a14'); disc(g, x, y + 2, 8, '#1a1424'); }
    else {                                             // ośmiokątna oprawa z czterema łapkami
      const oct = (r, col) => { g.fillStyle = col; for (let j = -r; j <= r; j++) { const w = Math.min(r, Math.round(r * 1.5) - Math.abs(j)); g.fillRect(x - w, y + j, w * 2 + 1, 1); } };
      oct(15, '#0b0810'); oct(14, '#7c8098'); oct(13, '#474a60'); oct(11, '#0e0a14'); oct(8, '#171220');
      for (const [ax, ay] of [[0, -13], [13, 0], [0, 13], [-13, 0]]) { g.fillStyle = '#0b0810'; g.fillRect(x + ax - 3, y + ay - 3, 7, 7); g.fillStyle = '#d8b466'; g.fillRect(x + ax - 2, y + ay - 2, 5, 5); g.fillStyle = '#fff0c0'; g.fillRect(x + ax - 1, y + ay - 1, 2, 2); }
    }
    if (kind) { drawGem(g, kind, x, y + Math.round(Math.sin(time * 2.2 + i * 2)), 1, Math.sin(time * 1.4 + i * 3) - 0.93 > 0 ? 1 : 0); this.ambient(x, y, kind, dt); }
    else { g.fillStyle = `rgba(216, 190, 140, ${0.25 + Math.sin(time * 4) * 0.12})`; g.fillRect(x - 3, y, 7, 1); g.fillRect(x, y - 3, 1, 7); }
    if (sel) {                                         // kursor: cztery pulsujące narożniki
      const r = 17 + Math.round((Math.sin(time * 6) + 1));
      g.fillStyle = '#fff2b8';
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) { g.fillRect(sx < 0 ? x - r : x + r - 5, y + sy * r, 6, 2); g.fillRect(x + sx * r, sy < 0 ? y - r : y + r - 4, 2, 6); }
    }
  }

  // A: warsztat. Deski, ciemny aksamit, broń po skosie, łańcuchy od gniazd do części broni
  sceneA(g, time, dt) {
    g.fillStyle = '#1a1018'; g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 14) {
      g.fillStyle = y % 28 ? '#24161a' : '#2a1a1c'; g.fillRect(0, y, W, 13);
      g.fillStyle = '#342224'; g.fillRect(0, y, W, 1);
      for (let i = 0; i < 9; i++) { g.fillStyle = '#1c1014'; g.fillRect(Math.floor(hash(y + i) * W), y + 3 + Math.floor(hash(y * 3 + i) * 8), 6 + (i % 4) * 3, 1); }
    }
    g.fillStyle = '#0c0810'; g.fillRect(12, 6, 216, 90); g.fillStyle = '#1c1630'; g.fillRect(14, 8, 212, 86);
    g.fillStyle = '#231c3c'; for (let y = 10; y < 92; y += 3) for (let x = 16 + (y % 2) * 2; x < 224; x += 5) g.fillRect(x, y, 1, 1);
    g.fillStyle = '#a8843c'; g.fillRect(14, 8, 212, 1); g.fillRect(14, 93, 212, 1); g.fillRect(14, 8, 1, 86); g.fillRect(225, 8, 1, 86);
    for (const [x, y] of [[14, 8], [225, 8], [14, 93], [225, 93]]) { disc(g, x, y, 3, '#0b0810'); disc(g, x, y, 2, '#d8b466'); g.fillStyle = '#fff0c0'; g.fillRect(x - 1, y - 1, 1, 1); }
    glow(g, 120, 50, 80, '#4a3a70', 0.5);
    this.weapon(g, 118, 52, -0.42, time);
    const ends = [[134, 45], [84, 66]];               // gniazdo I -> ostrze, II -> rękojeść
    this.socks().forEach((id, i) => {
      const [x, y] = this.sockPos(i), [ex, ey] = ends[i] || ends[0];
      const C = id ? gemColors(gemKind(this.s.hooks.items[id])) : null;
      line(g, x, y, ex, ey, (px, py, k, n) => {
        if (k % 4 < 3) { g.fillStyle = '#0b0810'; g.fillRect(px - 1, py - 1, 3, 3); g.fillStyle = k % 8 < 4 ? '#8a8ea8' : '#5a5e76'; g.fillRect(px, py, 1, 1); }
        if (C && Math.abs(((time * 0.9) % 1) * n - k) < 3) { g.fillStyle = C.hi; g.fillRect(px - 1, py - 1, 3, 3); }
      });
      disc(g, ex, ey, 2, '#0b0810'); disc(g, ex, ey, 1, C ? C.color : '#d8b466');
    });
    this.socks().forEach((_, i) => this.socket(g, i, time, dt, false));
  }

  // B: krąg run w ciemności, broń pionowo, żyły światła od gniazd
  sceneB(g, time, dt) {
    g.fillStyle = '#08060e'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) { g.fillStyle = hash(i + 4) > 0.8 ? '#8a7ab8' : '#372c54'; if (Math.sin(time * 1.5 + i * 2) > -0.7) g.fillRect(Math.floor(hash(i) * W), Math.floor(hash(i + 99) * H), 1, 1); }
    const cx = 120, cy = 52;
    glow(g, cx, cy, 70, '#3a2a6a', 0.7);
    const ring = (R, col, dash, rot) => { g.fillStyle = col; for (let a = 0; a < 6.283; a += 0.9 / R) if (!dash || Math.floor((a + rot) * dash) % 2 === 0) g.fillRect(Math.round(cx + Math.cos(a) * R), Math.round(cy + Math.sin(a) * R), 1, 1); };
    ring(50, '#a8843c', 0, 0); ring(47, '#5a4a2c', 0, 0); ring(38, '#8a7ac8', 9, time * 0.25); ring(33, '#4a3c7a', 0, 0);
    const RUNES = [['x.x', '.x.', 'x.x', '.x.'], ['xx.', 'x.x', 'xx.', 'x..'], ['.x.', 'xxx', '.x.', '.x.'], ['x..', 'xx.', 'x.x', 'x..']];
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * 6.283 - time * 0.12, x = Math.round(cx + Math.cos(a) * 43) - 1, y = Math.round(cy + Math.sin(a) * 43) - 2;
      g.fillStyle = Math.floor(time * 3) % 12 === i ? '#fff2b8' : '#b89cf0';
      RUNES[i % 4].forEach((row, j) => [...row].forEach((ch, k) => { if (ch === 'x') g.fillRect(x + k, y + j, 1, 1); }));
    }
    this.socks().forEach((id, i) => {
      const [x, y] = this.sockPos(i), dir = i === 0 ? 1 : -1;
      const C = id ? gemColors(gemKind(this.s.hooks.items[id])) : null;
      for (const off of [-1, 1]) line(g, x + dir * 15, y, cx - dir * 6, y + off * 14, (px, py, k, n) => {
        const wave = Math.round(Math.sin(k * 0.22 + i) * 3 * off * (1 - k / n));
        g.fillStyle = C ? C.lo : '#2c2244'; g.fillRect(px, py + wave, 1, 2);
        if (C && (k - Math.floor(time * 34)) % 17 === 0) { g.fillStyle = C.hi; g.fillRect(px, py + wave, 2, 2); }
      });
    });
    this.weapon(g, cx, cy + Math.round(Math.sin(time * 1.6) * 2), -Math.PI / 2, time);
    this.socks().forEach((_, i) => this.socket(g, i, time, dt, true));
  }

  drawTray(g, time) {
    const list = this.gems();
    if (this.variant === 'A') {
      g.fillStyle = '#0b0810'; g.fillRect(14, 101, 212, 25); g.fillStyle = '#5a3a24'; g.fillRect(15, 102, 210, 23); g.fillStyle = '#7a5232'; g.fillRect(15, 102, 210, 1); g.fillStyle = '#2a1414'; g.fillRect(18, 105, 204, 17);
    }
    list.forEach((gm, k) => {
      const [x, y] = this.trayPos(k, list.length), sel = this.sel === k;
      if (this.variant === 'B') { disc(g, x, y, 10, sel ? '#d8b466' : '#4a3c6a'); disc(g, x, y, 9, '#110c1c'); }
      else { g.fillStyle = '#1a0c10'; g.fillRect(x - 8, y - 8, 17, 16); g.fillStyle = '#40222a'; g.fillRect(x - 8, y + 7, 17, 1); }
      const lift = sel ? -2 + Math.round(Math.sin(time * 5)) : 0;
      if (sel) { glow(g, x, y, 16, gemColors(gm.kind).color, 0.8); g.fillStyle = '#fff2b8'; g.fillRect(x - 3, y - 14 + lift, 7, 1); g.fillRect(x - 2, y - 13 + lift, 5, 1); g.fillRect(x - 1, y - 12 + lift, 3, 1); }
      drawGem(g, gm.kind, x, y + lift);
    });
  }
}
