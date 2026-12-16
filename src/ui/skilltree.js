// Okno „Sieć Zasłony” (P lub przycisk na karcie postaci). Przeciąganie / WASD = przesuwanie, kółko / +− = zoom,
// klik = wybór (podświetla drogę), przycisk / Enter = odblokowanie, Spacja = powrót na start, P / Esc = zamknij.
import { t, language } from '../core/i18n.js';
import { play, playWith } from './sfx.js';
import { ensureChar } from '../world/character.js';
import * as ST from '../world/skilltree.js';
import { SIZE, sky, drawNode, nodeArt, label } from './treefx.js';
import { FX, VARIANT_NAMES } from './unlockfx.js';
import { PACKS, PACK_NAMES } from './unlocksounds.js';
import { treeIcon, iconFor } from './treeicons.js';
import { pixelText, wrap } from './pixelfont.js';

// pikselowy napis jako element strony (nagłówek okna, nazwa węzła)
function pix(text, k, top, bottom) {
  const src = pixelText(text, top, bottom), cv = document.createElement('canvas');
  cv.width = src.width; cv.height = src.height; cv.getContext('2d').drawImage(src, 0, 0);
  cv.className = 'tx-pix'; cv.style.width = `${src.width * k}px`; cv.setAttribute('aria-label', text);
  return cv;
}

const $ = (id) => document.getElementById(id);
const h = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const L = (o) => (o ? o[language()] || o.pl : '');
const KIND_SIZE = SIZE;
const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export class SkillTree {
  constructor() {
    this.el = $('tree'); this.cv = $('tree-cv'); this.g = this.cv.getContext('2d');
    this.open = false; this.cam = { x: 0, y: 0 }; this.zoom = .8; this.sel = null; this.hover = null;
    let drag = null;
    this.cv.addEventListener('pointerdown', (e) => { if (this.anim?.big && performance.now() / 1000 - this.anim.t0 > 2.6) { this.anim = null; this.panel(); }   // klik pomija końcówkę
      drag = { x: e.clientX, y: e.clientY, moved: false }; this.cv.setPointerCapture(e.pointerId); });
    this.cv.addEventListener('pointermove', (e) => {
      if (!this.open || this.anim?.big) return;
      if (drag) {
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (drag.moved || Math.hypot(dx, dy) > 4) { drag.moved = true; this.cam.x -= dx / this.zoom; this.cam.y -= dy / this.zoom; drag.x = e.clientX; drag.y = e.clientY; this.clamp(); this.draw(); }
        return;
      }
      const seg = this.segment(e);
      if (seg !== this.seg) { this.seg = seg; if (seg) play('tick'); this.draw(); }
      const n = this.pick(e);
      if (n !== this.hover) { this.hover = n; if (n) play('tick'); if (!this.sel) this.panel(); this.draw(); }
    });
    this.cv.addEventListener('pointerup', (e) => {
      if (drag && !drag.moved && this.open && !this.anim?.big) { const n = this.pick(e); this.sel = n; this.hover = n; if (n) play('select'); this.panel(); this.draw(); }
      drag = null;
    });
    this.cv.addEventListener('pointerleave', () => { if (!drag) this.seg = null; if (this.hover && !drag) { this.hover = null; if (!this.sel) this.panel(); this.draw(); } });
    this.cv.addEventListener('wheel', (e) => { e.preventDefault(); if (this.open) this.zoomAt(Math.exp(-e.deltaY * .0015), e); }, { passive: false });
    $('tree-close').addEventListener('click', () => { if (this.open) this.hide(); });
    $('tree-side').addEventListener('click', (e) => { if (e.target.closest('#tree-buy')) this.buy();
      if (e.target.closest('#tree-wear')) { ST.wearTitle(this.char, this.sel || this.hover); play('stamp'); this.hooks.onApply?.(); this.panel(); }
    });
    window.addEventListener('resize', () => { if (this.open) this.draw(); });
  }

  show(flags, hooks = {}) {
    if (!ST.treeData()) return;
    this.flags = flags; this.hooks = hooks; this.char = ensureChar(flags);
    ST.ensureTree(this.char);
    this.open = true; this.sel = null; this.hover = null; this.anim = null; this.seg = null; this.lift = {}; this.liftAt = 0; this.plaqueKey = '';
    $('tree-name').classList.remove('on', 'pop');
    this.el.classList.remove('hidden');
    this.zoom = .8; this.home(); this.panel(); this.draw();
    document.fonts?.ready.then(() => { if (this.open) this.draw(); });
    play('system');
    this.testBar();
  }
  hide() { this.open = false; this.el.classList.add('hidden'); play('close'); }
  refresh() { if (this.open) { this.panel(); this.draw(); } }
  home() {
    const s = ST.treeNode(ST.startId(this.char));
    this.cam = s ? { x: s.x * .72, y: s.y * .72 } : { x: 0, y: 0 };
  }
  clamp() { this.cam.x = Math.max(-1150, Math.min(1150, this.cam.x)); this.cam.y = Math.max(-1150, Math.min(1150, this.cam.y)); }
  zoomAt(k, e) {
    const z = Math.max(.3, Math.min(2.2, this.zoom * k)), r = this.cv.getBoundingClientRect();
    if (e) {
      const dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2;
      this.cam.x += dx / this.zoom - dx / z; this.cam.y += dy / this.zoom - dy / z;
    }
    this.zoom = z; this.clamp(); this.draw();
  }
  // segment pod kursorem: rejon klasy, 'core' w środku albo null
  segment(e) {
    const r = this.cv.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / this.zoom + this.cam.x, y = (e.clientY - r.top - r.height / 2) / this.zoom + this.cam.y;
    const d = Math.hypot(x, y), D = ST.treeData(), half = Math.PI / D.regions.length;
    if (d < 232) return 'core';
    if (d > 1170) return null;
    const a = Math.atan2(y, x);
    return D.regions.find((R) => Math.abs(Math.atan2(Math.sin(a - R.angle), Math.cos(a - R.angle))) <= half)?.id || null;
  }
  // podniesiony segment wysuwa się od środka i lekko rośnie; węzły jadą razem z nim
  place(n) {
    const l = this.lift[n.r];
    if (!l || n.r === 'core') return n;
    const a = ST.treeData().regions.find((R) => R.id === n.r).angle, c = Math.cos(a), s = Math.sin(a), k = 1 + .025 * l;
    return { x: c * 700 + (n.x - c * 700) * k + c * 22 * l, y: s * 700 + (n.y - s * 700) * k + s * 22 * l };
  }
  easeLift() {
    const now = performance.now(), dt = Math.min(.05, (now - (this.liftAt || now)) / 1000); this.liftAt = now;
    for (const R of ST.treeData().regions) {
      const to = this.seg === R.id ? 1 : 0, v = this.lift[R.id] || 0;
      this.lift[R.id] = calm() || Math.abs(to - v) < .01 ? to : v + (to - v) * (1 - Math.exp(-dt * 14));
    }
  }

  pick(e) {
    const r = this.cv.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / this.zoom + this.cam.x, y = (e.clientY - r.top - r.height / 2) / this.zoom + this.cam.y;
    const seen = ST.visible(this.char);
    let best = null, bd = 1e9;
    for (const n of ST.treeData().nodes) {
      const q = this.place(n), d = Math.hypot(q.x - x, q.y - y);
      if (seen.has(n.id) && d < Math.max(KIND_SIZE[n.t] * .75, 9 / this.zoom) && d < bd) { best = n.id; bd = d; }
    }
    return best;
  }

  buy() {
    if (!this.sel) return;
    const id = this.sel, from = ST.neighbours(id).find((x) => ST.owned(this.char).has(x));
    if (!ST.allocate(this.char, id)) { play('error'); this.panel(); return; }
    const n = ST.treeNode(id), big = ['great', 'title', 'spec', 'key', 'mastery'].includes(n.t);
    this.anim = calm() ? null : { id, from, t0: performance.now() / 1000, big, played: 0 };
    if (!this.anim) play('stamp');
    this.hooks.onApply?.();
    this.panel(); this.draw();
  }

  update(input) {
    if (input.wasPressed('Escape', 'KeyP')) { this.hide(); return; }
    let dx = 0, dy = 0;
    if (input.isDown('KeyA', 'ArrowLeft')) dx--; if (input.isDown('KeyD', 'ArrowRight')) dx++;
    if (input.isDown('KeyW', 'ArrowUp')) dy--; if (input.isDown('KeyS', 'ArrowDown')) dy++;
    if (dx || dy) { this.cam.x += dx * 9 / this.zoom; this.cam.y += dy * 9 / this.zoom; this.clamp(); this.draw(); }
    if (input.wasPressed('Equal', 'NumpadAdd')) this.zoomAt(1.2);
    if (input.wasPressed('Minus', 'NumpadSubtract')) this.zoomAt(1 / 1.2);
    if (input.wasPressed('Space')) { this.home(); this.draw(); }
    if (input.wasPressed('Enter', 'KeyE')) this.buy();
    if (input.wasPressed('KeyR')) this.demo();
    const a = this.anim;
    if (a) {
      const t = performance.now() / 1000 - a.t0;
      const fx = FX, sounds = fx.sounds(a.big);
      while (a.played < sounds.length && t >= sounds[a.played][0]) { const name = sounds[a.played++][1]; if (a.big) playWith(PACKS[this.pref('snd2')][name]); else play(name); }
      if (t > fx.end(a.big)) { this.anim = null; if (a.big) this.panel(); }
    }
    this.draw();                       // niebo, poświaty i animacje żyją cały czas
  }

  // ---- panel: punkty i opis wskazanego węzła
  panel() {
    const c = this.char, D = ST.treeData(), p = ST.points(c);
    const title = $('tree-title'); title.innerHTML = ''; title.append(pix(t('tree.title'), 3));
    const head = $('tree-points');
    head.innerHTML = '';
    head.append(h('b', '', `${t('tree.points')}: ${p.level}`), h('b', 'q', `${t('tree.qpoints')}: ${p.quest}`), h('span', '', `${t('tree.lvl')} ${c.level}${c.cls ? ' · ' + t('cls.' + c.cls) : ''}`));
    const note = !ST.startId(c) ? t('tree.noclass') : c.level < D.openLevel ? t('tree.locked', { n: D.openLevel }) : '';
    $('tree-note').textContent = note; $('tree-note').classList.toggle('hidden', !note);
    $('tree-help').textContent = t('tree.help');
    const side = $('tree-side'), n = this.anim?.big ? null : ST.treeNode(this.sel || this.hover);   // wielka animacja ma ekran dla siebie
    side.classList.toggle('hidden', !n);
    side.innerHTML = '';
    if (!n) return;
    const q = this.place(n);                                                 // opis po przeciwnej stronie niż węzeł, żeby go nie przykrył
    side.classList.toggle('left', (q.x - this.cam.x) * this.zoom > 0);
    const ic = h('canvas', 'tn-icon'); ic.width = ic.height = 24; ic.getContext('2d').drawImage(treeIcon(iconFor(n)), 0, 0);
    const name = h('div', 'tn-name'); for (const line of wrap(L(n.name), 17)) name.append(pix(line, 2));
    side.append(ic, name, h('div', 'tn-kind', `${t('tree.kind.' + n.t)} · ${n.r === 'core' ? t('tree.core') : t('cls.' + n.r)}`));
    if (n.desc) side.append(h('p', '', L(n.desc)));
    if (n.spec) side.append(h('p', '', t('tree.spec.hint')));
    if (n.t === 'mod') side.append(h('p', '', t('tree.needs', { name: L(ST.treeNode(n.needs).name) })));
    if (!['small', 'start', 'notable'].includes(n.t)) side.append(h('p', 'tn-soon', t('tree.soon')));
    const have = ST.owned(c).has(n.id);
    if (have) {
      side.append(h('div', 'tn-own', t('tree.owned')));
      if (n.t === 'title') { const b = h('button', '', t(c.title === ST.titleKey(n.id) ? 'tree.worn' : 'tree.wear')); b.id = 'tree-wear'; b.disabled = c.title === ST.titleKey(n.id); side.append(b); }
      return;
    }
    side.append(h('div', 'tn-row', t(n.t === 'bridge' || n.t === 'mastery' ? 'tree.costq' : 'tree.cost', { n: n.cost })));
    if (ST.barred(c, n)) { side.append(h('div', 'tn-req no', t('tree.barred'))); return; }
    for (const r of ST.requirements(c, n)) {
      const text = r.k === 'level' ? t('tree.req.level', { n: r.v }) : r.k === 'attr' ? t('tree.req.attr', { a: t('attr.' + r.attr), n: r.v })
        : r.k === 'skill' ? t('tree.req.skill', { name: L(ST.treeNode(r.node).name) }) : r.k === 'rank' ? t('tree.req.rank', { w: t('wtype.' + r.w), n: ['I', 'II', 'III'][r.v - 1] }) : r.k === 'specother' ? t('tree.req.specother', { name: L(ST.treeNode(r.node).name) })
          : L(D.regions.find((x) => x.id === r.region).trial);
      side.append(h('div', `tn-req ${r.ok ? 'ok' : 'no'}`, `${r.ok ? '✓' : '✗'} ${text}`));
      if (r.k === 'trial') { const bar = h('div', 'tn-bar'); const i = h('i'); i.style.width = r.ok ? '100%' : '0%'; bar.append(i); side.append(bar, h('div', 'tn-small', t(r.ok ? 'tree.trial.done' : 'tree.trial.none'))); }
    }
    const path = ST.pathTo(c, n.id);
    if (path.length > 1) side.append(h('div', 'tn-row', t('tree.path', { n: path.length, p: path.reduce((a, id) => a + ST.treeNode(id).cost, 0) })));
    const can = ST.canAllocate(c, n.id);
    if (this.sel === n.id) {
      const b = h('button', '', t('tree.buy')); b.id = 'tree-buy'; b.disabled = !can.ok; side.append(b);
    } else side.append(h('div', 'tn-small', t('tree.clickhint')));
    if (!can.ok && ['points', 'path'].includes(can.why)) side.append(h('div', 'tn-small', t('tree.why.' + can.why)));
  }

  draw() {
    const cv = this.cv, g = this.g, W = cv.clientWidth, H = cv.clientHeight;
    if (!W || !H) return;
    const dpr = this.anim?.big ? 1 : Math.min(2, window.devicePixelRatio || 1);   // wielka animacja: mniej pikseli, płynniej
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const D = ST.treeData(), c = this.char, z = this.zoom, have = ST.owned(c), seen = ST.visible(c);
    const X = (x) => Math.round(W / 2 + (x - this.cam.x) * z), Y = (y) => Math.round(H / 2 + (y - this.cam.y) * z);
    this.easeLift();
    const now = calm() ? 0 : performance.now() / 1000, A = this.anim, at = A ? now - A.t0 : 0, F = A && FX, reveal = F ? F.reveal(A.big) : 0;
    const shake = F ? F.shake(at, A.big) * (A.big ? [1, .45, .2][this.pref('fx')] : 1) : 0, punch = F ? 1 + (F.zoom(at, A.big) - 1) * (A.big && this.pref('fx') ? .4 : 1) : 1;
    g.save(); if (shake) g.translate(Math.round(Math.sin(at * 83) * shake), Math.round(Math.cos(at * 61) * shake));
    if (punch !== 1) { g.translate(W / 2, H / 2); g.scale(punch, punch); g.translate(-W / 2, -H / 2); }
    sky(g, W, H, this.cam, z, now);
    // Zasłona w środku: świetlisty wir i obracające się kręgi run
    const veil = g.createRadialGradient(X(0), Y(0), 0, X(0), Y(0), 250 * z);
    veil.addColorStop(0, 'rgba(120,230,240,.34)'); veil.addColorStop(.4, 'rgba(110,80,210,.16)'); veil.addColorStop(1, 'rgba(110,80,210,0)');
    g.fillStyle = veil; g.fillRect(X(-260), Y(-260), 520 * z, 520 * z);
    for (const [r, col, dash, spin] of [[60, '#57c4d0', [2, 7], .25], [132, '#a8823a', [12, 8], -.12], [225, '#6a54a0', [3, 11], .07], [1160, '#8a6a30', [16, 12], .006]]) {
      g.strokeStyle = col; g.lineWidth = Math.max(1, 3 * z); g.setLineDash(dash.map((v) => v * z)); g.lineDashOffset = now * spin * r * z;
      g.beginPath(); g.arc(X(0), Y(0), r * z, 0, 7); g.stroke();
    }
    g.setLineDash([]); g.lineDashOffset = 0;
    // segmenty klas: łuna klina; wskazany ma grubość, cień i złotą krawędź
    const half = Math.PI / D.regions.length;
    for (const R of [...D.regions].sort((a, b) => (this.lift[a.id] || 0) - (this.lift[b.id] || 0))) {
      const l = this.lift[R.id] || 0, lit = D.nodes.some((n) => n.r === R.id && seen.has(n.id)), mine = R.id === c.cls;
      const k = 1 + .025 * l, co = Math.cos(R.angle), si = Math.sin(R.angle);
      const cx = X(co * 700 * (1 - k) + co * 22 * l), cy = Y(si * 700 * (1 - k) + si * 22 * l);      // środek klina po przesunięciu
      const wedge = (dy = 0) => { g.beginPath(); g.arc(cx, cy + dy, 1160 * z * k, R.angle - half + .006, R.angle + half - .006); g.arc(cx, cy + dy, 236 * z * k, R.angle + half - .02, R.angle - half + .02, true); g.closePath(); };
      if (l > .01) {
        g.save(); g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = 34 * l; g.shadowOffsetY = 18 * l; g.fillStyle = '#0c0914'; wedge(16 * l * Math.max(.5, z)); g.fill(); g.restore();
        for (let d = Math.round(16 * l * Math.max(.5, z)); d > 0; d -= 2) { g.fillStyle = d > 9 * l ? '#171024' : '#4a3418'; wedge(d); g.fill(); }   // bok płyty
        g.fillStyle = '#1b1430'; wedge(); g.fill();
      }
      const gr = g.createRadialGradient(cx, cy, 150 * z, cx, cy, 1160 * z * k);
      const hex = (v) => Math.round(Math.min(255, v)).toString(16).padStart(2, '0');
      gr.addColorStop(0, R.color + hex(40 * l)); gr.addColorStop(.75, R.color + hex((lit ? (mine ? 42 : 24) : 8) + 46 * l)); gr.addColorStop(1, R.color + hex((lit ? 10 : 3) + 34 * l));
      g.fillStyle = gr; wedge(); g.fill();
      if (l > .01) {
        g.globalAlpha = l; g.lineJoin = 'round';
        g.strokeStyle = R.color; g.lineWidth = 6; wedge(); g.stroke();
        g.strokeStyle = '#ffeab0'; g.lineWidth = 2; wedge(); g.stroke(); g.globalAlpha = 1;
      }
    }
    const path = this.sel ? ST.pathTo(c, this.sel) : [], onPath = new Set(path);
    const line = (p0, p1, col, w) => { const a = this.place(p0), b = this.place(p1); g.strokeStyle = col; g.lineWidth = Math.max(1, Math.round(w * z)); g.beginPath(); g.moveTo(X(a.x), Y(a.y)); g.lineTo(X(b.x), Y(b.y)); g.stroke(); };
    for (const [ia, ib] of D.edges) {
      const a = ST.treeNode(ia), b = ST.treeNode(ib), sa = seen.has(ia), sb = seen.has(ib);
      if (!sa && !sb) continue;
      if (!sa || !sb) {                              // droga ginąca we mgle
        const [p, q] = sa ? [a, b] : [b, a];
        const P = this.place(p), Q = this.place(q); line({ x: P.x, y: P.y }, { x: P.x + (Q.x - P.x) * .35, y: P.y + (Q.y - P.y) * .35 }, '#2c2430', 4); continue;
      }
      if (A && at < reveal && (ia === A.id && ib === A.from || ib === A.id && ia === A.from)) { line(a, b, '#1a141c', 7); line(a, b, '#66545a', 3); }
      else if (have.has(ia) && have.has(ib)) {
        line(a, b, '#3a2410', 9); line(a, b, '#d8982c', 5); line(a, b, '#ffeab0', 1.5);
        if (now) { const k = (now * .55 + (a.x + b.y) * .0021) % 1, P = this.place(a), Q = this.place(b); g.fillStyle = '#fffbe8'; g.fillRect(X(P.x + (Q.x - P.x) * k) - 2, Y(P.y + (Q.y - P.y) * k) - 2, 4, 4); }
      }
      else if ((onPath.has(ia) || have.has(ia)) && (onPath.has(ib) || have.has(ib))) { line(a, b, '#0c2a30', 8); line(a, b, '#4fc0cc', 3); }
      else { line(a, b, '#1a141c', 7); line(a, b, have.has(ia) || have.has(ib) ? '#a8823c' : '#66545a', 3); }
    }
    let tip = null;
    let fx = null;
    for (const n of D.nodes) {
      if (!seen.has(n.id)) continue;
      const pending = A && A.id === n.id && at < reveal;
      const state = have.has(n.id) && !pending ? 'own' : pending || ST.canAllocate(c, n.id).ok ? 'can' : 'locked';
      let size = KIND_SIZE[n.t] * z * 1.18;
      const q = this.place(n), x = X(q.x), y = Y(q.y);
      if (A && A.id === n.id) { fx = { x, y, size }; const k = (at - reveal) / .45; if (k > 0 && k < 1) size *= 1 + .7 * Math.sin(Math.PI * k) * (1 - k * .4); }
      if (x < -60 || y < -60 || x > W + 60 || y > H + 60) continue;
      drawNode(g, n, state, x, y, size, now);
      if (n.id === this.sel || n.id === this.hover) {
        g.fillStyle = n.id === this.sel ? '#8ff0f4' : '#f4e2b0';
        const d = size / 2 + 5 + (now ? Math.sin(now * 5) * 2 : 0), k = Math.max(4, size / 4);
        for (const sx of [-1, 1]) for (const sy of [-1, 1]) { g.fillRect(x + sx * d - (sx > 0 ? k : 0), y + sy * d - 1, k, 2); g.fillRect(x + sx * d - 1, y + sy * d - (sy > 0 ? k : 0), 2, k); }
      }
      if (n.id === (this.hover || this.sel)) tip = { n, x, y, size };
    }
    // mgła nad rejonami, których jeszcze nie widać
    for (const R of D.regions) {
      const hidden = !D.nodes.some((n) => n.r === R.id && seen.has(n.id));
      for (const [r, off, size] of [[330, -.2, 130], [520, .25, 190], [700, -.3, 230], [870, .2, 270], [1020, -.1, 250]]) {
        const fx = Math.cos(R.angle + off * half) * r, fy = Math.sin(R.angle + off * half) * r;
        if (D.nodes.some((n) => seen.has(n.id) && Math.hypot(n.x - fx, n.y - fy) < size * .8)) continue;
        const gr = g.createRadialGradient(X(fx), Y(fy), 0, X(fx), Y(fy), size * z);
        gr.addColorStop(0, 'rgba(92,84,110,.30)'); gr.addColorStop(1, 'rgba(92,84,110,0)');
        g.fillStyle = gr; g.fillRect(X(fx) - size * z, Y(fy) - size * z, size * 2 * z, size * 2 * z);
      }
    }
    this.plaque(seen);
    if (tip) this.nodeTip(g, W, H, tip);
    if (A && fx) {
      const n = ST.treeNode(A.id), P = (m) => { const q = this.place(m); return { x: X(q.x), y: Y(q.y) }; }, p = P(ST.treeNode(A.from) || n);
      F.draw(g, { ...fx, px: p.x, py: p.y, W, H, big: A.big, name: L(n.name), art: (state) => nodeArt(n, state), path: A.big ? (A.path || this.route(A.id)).map((id) => P(ST.treeNode(id))) : [],
        stars: A.big ? D.nodes.filter((m) => seen.has(m.id) && m.id !== A.id).map(P) : [],
        head: t(n.t === 'title' ? 'tree.got.title' : 'tree.got.skill'), sub: `${t('tree.kind.' + n.t)} · ${n.r === 'core' ? t('tree.core') : t('cls.' + n.r)}` }, at, this.pref('fx'));
    }
    g.restore();
  }

  // tymczasowe: próba wariantów animacji i dźwięku bez wydawania punktów (do usunięcia po wyborze)
  pref(k) { return Math.min(2, Math.max(0, +localStorage.getItem('vaeldor.tree.' + k) || 0)); }
  demo() {
    const c = this.char, id = `${c.cls || 'mage'}.title0`, n = ST.treeNode(id), start = ST.startId(c);
    this.sel = null; this.hover = null; this.cam = { x: n.x, y: n.y }; this.zoom = .9;
    this.anim = { id, from: start, t0: performance.now() / 1000, big: true, played: 0, path: ST.owned(c).has(id) ? null : [start, ...ST.pathTo(c, id)].filter(Boolean) };
    this.panel(); this.draw();
  }
  testBar() {
    const el = $('tree-test'); el.innerHTML = '';
    for (const [k, title, names] of [['fx', 'Animacja', VARIANT_NAMES], ['snd2', 'Dźwięk', PACK_NAMES]]) {
      const row = h('div', 'tt-row'); row.append(h('span', '', title));
      names.forEach((name, i) => { const b = h('button', this.pref(k) === i ? 'on' : '', `${i + 1}. ${name}`); b.addEventListener('click', () => { localStorage.setItem('vaeldor.tree.' + k, i); this.testBar(); this.demo(); }); row.append(b); });
      el.append(row);
    }
    const go = h('button', 'tt-go', '▶ Pokaż (R)'); go.addEventListener('click', () => this.demo()); el.append(go);
  }

  // zdobyta droga od początku sieci do węzła (dla światła w animacji)
  route(id) {
    const have = ST.owned(this.char), start = ST.startId(this.char), prev = new Map([[start, null]]), queue = [start];
    for (const a of queue) for (const b of ST.neighbours(a)) if (have.has(b) && !prev.has(b)) { prev.set(b, a); queue.push(b); }
    const way = []; for (let a = prev.has(id) ? id : null; a; a = prev.get(a)) way.unshift(a);
    return way;
  }

  // Jedna nazwa na mapie: wskazanego węzła, rysowana na samym wierzchu we własnej ramce
  nodeTip(g, W, H, { n, x, y, size }) {
    const lines = wrap(L(n.name), 18), k = 2, w = Math.max(...lines.map((l) => l.length)) * 6 * k + 22, hh = lines.length * 22 + 12;
    const gap = size * (n.t === 'title' || n.t === 'spec' ? .85 : .65) + 8;
    const cx = Math.max(w / 2 + 4, Math.min(W - w / 2 - 4, x)), cy = y - gap - hh / 2 > 4 ? y - gap - hh / 2 : y + gap + hh / 2;
    g.fillStyle = 'rgba(14,10,22,.96)'; g.fillRect(cx - w / 2, cy - hh / 2, w, hh);
    g.strokeStyle = '#c8923a'; g.lineWidth = 2; g.strokeRect(cx - w / 2, cy - hh / 2, w, hh);
    lines.forEach((l, i) => label(g, l, cx, cy - hh / 2 + 17 + i * 22, k));
  }

  // nazwa wskazanego segmentu: tabliczka w pasku nad mapą, czyli poza nią
  plaque(seen) {
    const D = ST.treeData(), id = this.seg, key = `${id}|${language()}`;
    if (key === this.plaqueKey) return;
    this.plaqueKey = key;
    const el = $('tree-name'), R = D.regions.find((r) => r.id === id);
    el.classList.toggle('on', !!id);
    if (!id) return;                                                         // znikająca tabliczka zachowuje napis
    const known = !R || D.nodes.some((n) => n.r === id && seen.has(n.id)), color = R ? (known ? R.color : '#8a80a0') : '#63ccd8';
    el.innerHTML = '';
    el.style.setProperty('--tone', color);
    el.append(h('i'), pix(R ? (known ? t('cls.' + id) : '???') : t('tree.core'), 4, '#fff6dc', color), h('i'));
    el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
  }


}
