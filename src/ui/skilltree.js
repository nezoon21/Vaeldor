// Okno „Sieć Zasłony” (P lub przycisk na karcie postaci). Przeciąganie / WASD = przesuwanie, kółko / +− = zoom,
// klik = wybór (podświetla drogę), przycisk / Enter = odblokowanie, Spacja = powrót na start, P / Esc = zamknij.
import { t, language } from '../core/i18n.js';
import { play } from './sfx.js';
import { ensureChar } from '../world/character.js';
import * as ST from '../world/skilltree.js';

const $ = (id) => document.getElementById(id);
const h = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const L = (o) => (o ? o[language()] || o.pl : '');
const KIND_SIZE = { start: 22, small: 14, active: 22, mod: 16, key: 28, bridge: 20, mastery: 24, spec: 30, notable: 21, great: 30, title: 34 };   // bok w pikselach świata

// ---- piksele: kształt węzła (światło z lewej-góry) i glif rejonu
const SHAPE = {
  circle: (x, y) => Math.hypot(x, y), square: (x, y) => Math.max(Math.abs(x), Math.abs(y)) * 1.08,
  diamond: (x, y) => (Math.abs(x) + Math.abs(y)) * .9, octagon: (x, y) => Math.max(Math.abs(x), Math.abs(y), (Math.abs(x) + Math.abs(y)) * .72),
  arch: (x, y) => (y < 0 ? Math.hypot(x, y) : Math.max(Math.abs(x), y)), star: (x, y) => { const a = Math.atan2(y, x) + Math.PI / 2; return Math.hypot(x, y) * (1 + .22 * -Math.cos(a * 8)); },
};
const KIND_SHAPE = { start: 'star', small: 'circle', active: 'square', mod: 'diamond', key: 'octagon', bridge: 'arch', mastery: 'star', spec: 'octagon', notable: 'circle', great: 'diamond', title: 'star' };
const GLYPH = {   // 7x7
  defender: ['1111111', '1221221', '1222221', '1122211', '0122210', '0012100', '0001000'],
  warrior: ['0000011', '0000111', '0001110', '1011100', '0111000', '0110000', '1101000'],
  rogue: ['0001000', '0011100', '0011100', '0001000', '0111110', '0001000', '0001000'],
  hunter: ['0100010', '1101011', '0000000', '0011100', '0111110', '0111110', '0010100'],
  archer: ['0011100', '0000110', '0000011', '1111111', '0000011', '0000110', '0011100'],
  mage: ['0001000', '0001100', '0011100', '0111110', '1110111', '1100011', '0111110'],
  guardian: ['0000111', '0011111', '0111101', '1111011', '1110110', '0101100', '1000000'],
  core: ['0011100', '0100010', '1001001', '1010101', '1001101', '0100000', '0011110'],
};
const cache = new Map();
function sprite(kind, color, state) {
  const key = `${kind}|${color}|${state}`;
  if (cache.has(key)) return cache.get(key);
  const n = KIND_SIZE[kind], cv = document.createElement('canvas'); cv.width = cv.height = n;
  const g = cv.getContext('2d'), f = SHAPE[KIND_SHAPE[kind]], R = n / 2 - .2;
  const ramp = state === 'own' ? ['#3a2410', '#fff0b8', '#e6b344', '#8a5a1c'] : state === 'can' ? ['#1c1410', '#e8cf8e', '#a9833c', '#54391a']
    : ['#0e0b0d', '#b09a80', '#76655c', '#40343a'];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = i + .5 - n / 2, y = j + .5 - n / 2, d = f(x, y) / R;
    if (d > 1) continue;
    const lit = (-x - y) / n;                    // >0 lewa-góra
    let c;
    if (d > .84) c = ramp[0];
    else if (d > .6) c = lit > .18 ? ramp[1] : lit < -.18 ? ramp[3] : ramp[2];
    else if (d > .48) c = ramp[0];
    else c = state === 'locked' ? (n > 15 ? '#241c22' : '#3a2e34') : (i + j) % 2 && lit < -.08 ? '#141016' : color;
    g.fillStyle = c; g.fillRect(i, j, 1, 1);
  }
  cache.set(key, cv);
  return cv;
}
function glyph(g, rows, x, y, s, c1, c2) {
  rows.forEach((row, j) => [...row].forEach((v, i) => {
    if (v === '0') return;
    g.fillStyle = v === '2' ? c2 : c1;
    g.fillRect(Math.round(x + (i - 3.5) * s), Math.round(y + (j - 3.5) * s), Math.ceil(s), Math.ceil(s));
  }));
}

export class SkillTree {
  constructor() {
    this.el = $('tree'); this.cv = $('tree-cv'); this.g = this.cv.getContext('2d');
    this.open = false; this.cam = { x: 0, y: 0 }; this.zoom = .8; this.sel = null; this.hover = null;
    let drag = null;
    this.cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, moved: false }; this.cv.setPointerCapture(e.pointerId); });
    this.cv.addEventListener('pointermove', (e) => {
      if (!this.open) return;
      if (drag) {
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (drag.moved || Math.hypot(dx, dy) > 4) { drag.moved = true; this.cam.x -= dx / this.zoom; this.cam.y -= dy / this.zoom; drag.x = e.clientX; drag.y = e.clientY; this.clamp(); this.draw(); }
        return;
      }
      const n = this.pick(e);
      if (n !== this.hover) { this.hover = n; if (n) play('tick'); if (!this.sel) this.panel(); this.draw(); }
    });
    this.cv.addEventListener('pointerup', (e) => {
      if (drag && !drag.moved && this.open) { const n = this.pick(e); this.sel = n; this.hover = n; if (n) play('select'); this.panel(); this.draw(); }
      drag = null;
    });
    this.cv.addEventListener('pointerleave', () => { if (this.hover && !drag) { this.hover = null; if (!this.sel) this.panel(); this.draw(); } });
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
    this.open = true; this.sel = null; this.hover = null;
    this.el.classList.remove('hidden');
    this.zoom = .8; this.home(); this.panel(); this.draw();
    document.fonts?.ready.then(() => { if (this.open) this.draw(); });
    play('system');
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
  pick(e) {
    const r = this.cv.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / this.zoom + this.cam.x, y = (e.clientY - r.top - r.height / 2) / this.zoom + this.cam.y;
    const seen = ST.visible(this.char);
    let best = null, bd = 1e9;
    for (const n of ST.treeData().nodes) {
      const d = Math.hypot(n.x - x, n.y - y);
      if (seen.has(n.id) && d < Math.max(KIND_SIZE[n.t] * .75, 9 / this.zoom) && d < bd) { best = n.id; bd = d; }
    }
    return best;
  }

  buy() {
    if (!this.sel) return;
    if (ST.allocate(this.char, this.sel)) { play('stamp'); this.hooks.onApply?.(); } else play('error');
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
  }

  // ---- panel: punkty i opis wskazanego węzła
  panel() {
    const c = this.char, D = ST.treeData(), p = ST.points(c);
    $('tree-title').textContent = t('tree.title');
    const head = $('tree-points');
    head.innerHTML = '';
    head.append(h('b', '', `${t('tree.points')}: ${p.level}`), h('b', 'q', `${t('tree.qpoints')}: ${p.quest}`), h('span', '', `${t('tree.lvl')} ${c.level}${c.cls ? ' · ' + t('cls.' + c.cls) : ''}`));
    const note = !ST.startId(c) ? t('tree.noclass') : c.level < D.openLevel ? t('tree.locked', { n: D.openLevel }) : '';
    $('tree-note').textContent = note; $('tree-note').classList.toggle('hidden', !note);
    $('tree-help').textContent = t('tree.help');
    const side = $('tree-side'), n = ST.treeNode(this.sel || this.hover);
    side.classList.toggle('hidden', !n);
    side.innerHTML = '';
    if (!n) return;
    side.append(h('div', 'tn-name', L(n.name)), h('div', 'tn-kind', `${t('tree.kind.' + n.t)} · ${n.r === 'core' ? t('tree.core') : t('cls.' + n.r)}`));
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
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const D = ST.treeData(), c = this.char, z = this.zoom, have = ST.owned(c), seen = ST.visible(c);
    const X = (x) => Math.round(W / 2 + (x - this.cam.x) * z), Y = (y) => Math.round(H / 2 + (y - this.cam.y) * z);
    g.imageSmoothingEnabled = false;
    g.fillStyle = '#0f0c12'; g.fillRect(0, 0, W, H);
    // kamienny pył w tle (stały względem świata)
    for (let i = 0; i < 1400; i++) {
      const x = ((i * 7919) % 2600) - 1300, y = ((i * 104729) % 2600) - 1300;
      g.fillStyle = i % 11 ? '#1c1720' : '#3a2e2a'; g.fillRect(X(x), Y(y), i % 5 ? 2 : 3, i % 7 ? 2 : 3);
    }
    // Zasłona: kręgi run w środku
    for (const [r, col, dash] of [[60, '#2f6d78', [2, 5]], [132, '#6a5424', [10, 6]], [225, '#3a2f4a', [3, 9]], [1160, '#4a3a20', [14, 10]]]) {
      g.strokeStyle = col; g.lineWidth = Math.max(1, 3 * z); g.setLineDash(dash.map((v) => v * z)); g.beginPath(); g.arc(X(0), Y(0), r * z, 0, 7); g.stroke();
    }
    g.setLineDash([]);
    // barwa rejonu: blada poświata klina
    const half = Math.PI / D.regions.length;
    for (const R of D.regions) {
      const lit = D.nodes.some((n) => n.r === R.id && seen.has(n.id));
      g.fillStyle = R.color + (lit ? (R.id === c.cls ? '16' : '0d') : '05');
      g.beginPath(); g.moveTo(X(0), Y(0)); g.arc(X(0), Y(0), 1160 * z, R.angle - half + .006, R.angle + half - .006); g.closePath(); g.fill();
    }
    const path = this.sel ? ST.pathTo(c, this.sel) : [], onPath = new Set(path);
    const line = (a, b, col, w) => { g.strokeStyle = col; g.lineWidth = Math.max(1, Math.round(w * z)); g.beginPath(); g.moveTo(X(a.x), Y(a.y)); g.lineTo(X(b.x), Y(b.y)); g.stroke(); };
    for (const [ia, ib] of D.edges) {
      const a = ST.treeNode(ia), b = ST.treeNode(ib), sa = seen.has(ia), sb = seen.has(ib);
      if (!sa && !sb) continue;
      if (!sa || !sb) {                              // droga ginąca we mgle
        const [p, q] = sa ? [a, b] : [b, a];
        line(p, { x: p.x + (q.x - p.x) * .35, y: p.y + (q.y - p.y) * .35 }, '#2c2430', 4); continue;
      }
      if (have.has(ia) && have.has(ib)) { line(a, b, '#3a2410', 9); line(a, b, '#c88a2a', 5); line(a, b, '#ffe6a0', 1.5); }
      else if ((onPath.has(ia) || have.has(ia)) && (onPath.has(ib) || have.has(ib))) { line(a, b, '#0c2a30', 8); line(a, b, '#4fc0cc', 3); }
      else { line(a, b, '#1a141c', 7); line(a, b, have.has(ia) || have.has(ib) ? '#a8823c' : '#66545a', 3); }
    }
    for (const n of D.nodes) {
      if (!seen.has(n.id)) continue;
      const R = D.regions.find((r) => r.id === n.r), color = R ? R.color : '#2f8a94';
      const state = have.has(n.id) ? 'own' : ST.canAllocate(c, n.id).ok ? 'can' : 'locked';
      const size = KIND_SIZE[n.t] * z * 1.5, x = X(n.x), y = Y(n.y);
      if (x < -40 || y < -40 || x > W + 40 || y > H + 40) continue;
      if (state === 'can') { g.fillStyle = 'rgba(255,214,120,.16)'; g.beginPath(); g.arc(x, y, size * .85, 0, 7); g.fill(); }
      g.drawImage(sprite(n.t, color, state), Math.round(x - size / 2), Math.round(y - size / 2), Math.round(size), Math.round(size));
      if (['active', 'mastery', 'spec', 'key', 'start', 'great', 'title', 'notable'].includes(n.t) && size > 13) {
        const s = Math.max(1, size / 17);
        glyph(g, GLYPH[n.r], x + s / 2, y + s / 2, s, '#140e12', '#140e12');
        glyph(g, GLYPH[n.r], x, y, s, state === 'locked' ? '#8a7a72' : '#fff2cc', state === 'locked' ? '#5a4c4c' : '#d9a840');
      }
      if (n.id === this.sel || n.id === this.hover) {
        g.fillStyle = n.id === this.sel ? '#8ff0f4' : '#f4e2b0';
        const d = size / 2 + 4, k = Math.max(3, size / 5);
        for (const sx of [-1, 1]) for (const sy of [-1, 1]) { g.fillRect(x + sx * d - (sx > 0 ? k : 0), y + sy * d - 1, k, 2); g.fillRect(x + sx * d - 1, y + sy * d - (sy > 0 ? k : 0), 2, k); }
      }
      if ((n.t === 'title' || n.t === 'great' ? z > .55 : z > 1.05) && n.t !== 'small') this.label(L(n.name), x, y + size / 2 + 12, '13px', state === 'locked' ? '#9a8a80' : '#f0dcae');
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
      this.label(hidden ? '? ? ?' : t('cls.' + R.id), X(Math.cos(R.angle) * 1215), Y(Math.sin(R.angle) * 1215), `${Math.round(Math.max(18, 40 * z))}px`, hidden ? '#6a6076' : R.color);
    }
    if (this.zoom > .5) this.label(t('tree.core'), X(0), Y(0), `${Math.round(19 * z)}px`, '#7fd0d8');
  }
  label(text, x, y, size, color) {
    const g = this.g;
    g.font = `${size} Grenze, Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#0a070c'; g.fillText(text, x + 2, y + 2);
    g.fillStyle = color; g.fillText(text, x, y);
  }
}
