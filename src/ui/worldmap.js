// Okno mapy świata (klawisz M): karta „Świat” (5 kontynentów z dokumentu świata, pozostałe pod mgłą, dopóki
// ich nie odkryjesz) i karta „Okolica” (prawdziwa mapa bieżącej lokacji z mgłą wojny, która znika, gdy tamtędy przejdziesz).
// Stan w flags.map (zapis gry): cont = odkryte kontynenty, fog[mapId] = {w,h,b:[0|1,...]} komórki 4x4 kafelki, last = ostatnia pozycja na zewnątrz.
// ZAŁOŻENIE: kształty kontynentów to moja propozycja (dokument świata nie ma mapy); układ: północny trójkąt
// Vinterhald–Ardenmark–Kazrath i południowa para Sahrun–Ilumbra, Thal'Mor pod środkiem.
import { t } from '../core/i18n.js';
import { play } from './sfx.js';
import { renderBase, plaques, drawPlaque, drawIcon } from './localmap.js';

const $ = (id) => document.getElementById(id);
const CELL = 4;          // kafelki na komórkę mgły
const REVEAL = 9;        // promień odkrywania w kafelkach
const SW = 224, SH = 136; // rozdzielczość mapy świata (skalowana w CSS bez wygładzania)

export function ensureMap(flags) {
  const m = flags.map || (flags.map = {});
  if (!m.cont) m.cont = { ardenmark: 1 };
  if (!m.fog) m.fog = {};
  return m;
}

// ---------------------------------------------------------------- kontynenty
const CONT = {
  vinterhald: { cx: 50, cy: 36, parts: [[0, 0, 38, 20], [-18, 8, 18, 14], [20, -6, 20, 12]], ramp: ['#cfe2ee', '#a9c8dc', '#7fa6c4', '#5a7fa4'], glyph: 'peak' },
  ardenmark:  { cx: 114, cy: 62, parts: [[0, 0, 34, 24], [-20, 10, 16, 14], [22, -10, 16, 14], [4, 18, 18, 10]], ramp: ['#b2d277', '#86b35a', '#5a8f47', '#3d6c3e'], glyph: 'tree' },
  kazrath:    { cx: 182, cy: 38, parts: [[0, 0, 32, 20], [10, 10, 20, 14], [-18, -4, 14, 12]], ramp: ['#8a7a78', '#6a4a46', '#8a2e2a', '#2a1a22'], glyph: 'volcano' },
  sahrun:     { cx: 56, cy: 106, parts: [[0, 0, 36, 18], [16, -6, 18, 12], [-20, 4, 16, 12]], ramp: ['#f0d89a', '#e0bc70', '#c8955a', '#9c6a40'], glyph: 'dune' },
  ilumbra:    { cx: 176, cy: 106, parts: [[-18, 0, 16, 12], [4, -4, 14, 10], [22, 6, 14, 10], [0, 12, 12, 8]], ramp: ['#9ae0c8', '#4fc0a0', '#2a9a86', '#1a6a64'], glyph: 'palm' },
};
const ORDER = ['ardenmark', 'vinterhald', 'kazrath', 'sahrun', 'ilumbra'];

function hash(x, y, s = 0) {
  let h = (x * 374761393 + y * 668265263 + s * 2246822519) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const vnoise = (x, y, s) => (hash(x >> 2, y >> 2, s) * 0.5 + hash(x >> 1, y >> 1, s + 1) * 0.3 + hash(x, y, s + 2) * 0.2);
const rgb = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];

function fieldAt(c, x, y) {
  let best = -9;
  for (const [dx, dy, rx, ry] of c.parts) {
    const u = (x - c.cx - dx) / rx, v = (y - c.cy - dy) / ry;
    best = Math.max(best, 1 - (u * u + v * v));
  }
  return best;
}

function buildWorld() {
  const cv = document.createElement('canvas');
  cv.width = SW; cv.height = SH;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(SW, SH);
  const land = new Int8Array(SW * SH).fill(-1);
  const sea = [rgb('#1b3550'), rgb('#22456a'), rgb('#2c5a82')];
  const names = Object.keys(CONT);
  for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
    let col = null;
    for (let i = 0; i < names.length; i++) {
      const c = CONT[names[i]];
      const f = fieldAt(c, x, y) + (vnoise(x, y, 7 + i) - 0.5) * 0.45;
      if (f > 0) {
        land[y * SW + x] = i;
        const shade = f < 0.1 ? 0 : f < 0.3 ? 1 : f < 0.6 ? 2 : 3;   // 0 = brzeg
        const lit = ((x + y) & 1) && vnoise(x + 3, y + 5, 3) > 0.62 ? 1 : 0;
        col = rgb(c.ramp[Math.min(3, Math.max(0, shade - (shade === 0 ? 0 : lit ? 1 : 0)))]);
        if (shade >= 2 && ((x * 3 + y * 5) % 7 === 0)) col = col.map((v) => v * 0.9);
        break;
      }
    }
    if (!col) {
      // morze: ciemna głębia, jaśniejsze fale
      const n = vnoise(x, y, 21);
      col = sea[n > 0.78 && ((x + y * 2) % 4 === 0) ? 2 : n > 0.5 ? 1 : 0];
    }
    const k = (y * SW + x) * 4;
    img.data[k] = col[0]; img.data[k + 1] = col[1]; img.data[k + 2] = col[2]; img.data[k + 3] = 255;
  }
  // przybrzeżna piana: morze obok lądu
  for (let y = 1; y < SH - 1; y++) for (let x = 1; x < SW - 1; x++) {
    if (land[y * SW + x] >= 0) continue;
    if (land[y * SW + x - 1] >= 0 || land[y * SW + x + 1] >= 0 || land[(y - 1) * SW + x] >= 0 || land[(y + 1) * SW + x] >= 0) {
      const k = (y * SW + x) * 4;
      img.data[k] = 70; img.data[k + 1] = 120; img.data[k + 2] = 150;
    }
  }
  ctx.putImageData(img, 0, 0);
  // znaczniki terenu
  const put = (x, y, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1); };
  for (let i = 0; i < names.length; i++) {
    const c = CONT[names[i]];
    let n = 0, tries = 0;
    while (n < 16 && tries++ < 400) {
      const x = Math.floor(c.cx - 48 + hash(tries, i, 91) * 96), y = Math.floor(c.cy - 30 + hash(tries, i, 92) * 60);
      if (x < 4 || y < 4 || x >= SW - 4 || y >= SH - 4 || land[y * SW + x] !== i || land[(y + 2) * SW + x] !== i || land[y * SW + x - 3] !== i || land[y * SW + x + 3] !== i) continue;
      n++;
      switch (c.glyph) {
        case 'peak': put(x, y - 2, '#fff'); put(x - 1, y - 1, '#e6f0f8'); put(x, y - 1, '#fff'); put(x + 1, y - 1, '#a9c8dc'); put(x - 2, y, '#7fa6c4'); put(x - 1, y, '#a9c8dc'); put(x, y, '#cfe2ee'); put(x + 1, y, '#7fa6c4'); put(x + 2, y, '#5a7fa4'); break;
        case 'tree': put(x, y - 1, '#2e5e3f'); put(x - 1, y, '#2e5e3f'); put(x, y, '#43824c'); put(x + 1, y, '#1e3b33'); put(x, y + 1, '#56352b'); break;
        case 'volcano': put(x, y - 2, '#ff8a3a'); put(x - 1, y - 1, '#4a2a2a'); put(x, y - 1, '#ec6a3a'); put(x + 1, y - 1, '#3a2024'); put(x - 2, y, '#5a2a2a'); put(x - 1, y, '#4a2a2a'); put(x, y, '#3a2024'); put(x + 1, y, '#2a1a22'); put(x + 2, y, '#2a1a22'); break;
        case 'dune': put(x - 1, y, '#fff0c0'); put(x, y - 1, '#fff0c0'); put(x + 1, y, '#fff0c0'); put(x, y + 1, '#9c6a40'); put(x + 1, y + 1, '#9c6a40'); break;
        default: put(x, y - 2, '#1a6a3a'); put(x - 1, y - 1, '#2a9a4a'); put(x + 1, y - 1, '#2a9a4a'); put(x, y, '#744a36'); put(x, y + 1, '#744a36');
      }
    }
  }
  return { cv, land };
}

// ---------------------------------------------------------------- okno
export class WorldMap {
  constructor() {
    this.el = $('wmap');
    this.cvs = $('wmap-cv');
    this.ctx = this.cvs.getContext('2d');
    this.open = false;
    this.tab = 'world';
    this.flags = null; this.world = null; this.player = null;
    this.base = null;
    this.mapJson = {}; this.manifest = null;
    this.raf = 0;
    this.hover = null;
    this.cvs.addEventListener('mousemove', (e) => { const r = this.cvs.getBoundingClientRect(); this.hover = this.tab === 'local' && r.width ? { x: (e.clientX - r.left) * this.cvs.width / r.width, y: (e.clientY - r.top) * this.cvs.height / r.height } : null; });
    this.cvs.addEventListener('mouseleave', () => { this.hover = null; });
    $('wmap-seal').addEventListener('click', () => { if (this.open) this.hide(); });
    $('wmap-tabs').addEventListener('click', (e) => {
      const s = e.target.closest('[data-tab]');
      if (s && this.open) this.setTab(s.dataset.tab);
    });
  }

  // wołane co klatkę na zewnątrz: odkrywa komórki wokół gracza
  track(flags, world, player) {
    if (!world || world.indoor) return;
    const m = ensureMap(flags);
    const w = Math.ceil(world.w / CELL), h = Math.ceil(world.h / CELL);
    let f = m.fog[world.id];
    if (f && f.w === w && f.h < h) { f.b = f.b.concat(new Array(w * (h - f.h)).fill(0)); f.h = h; }   // mapa urosła w dół
    if (!f || f.w !== w || f.h !== h) f = m.fog[world.id] = { w, h, b: new Array(w * h).fill(0) };
    const tx = player.x / 16, ty = player.y / 16;
    m.last = { id: world.id, x: Math.round(player.x), y: Math.round(player.y) };
    const x0 = Math.max(0, Math.floor((tx - REVEAL) / CELL)), x1 = Math.min(w - 1, Math.floor((tx + REVEAL) / CELL));
    const y0 = Math.max(0, Math.floor((ty - REVEAL) / CELL)), y1 = Math.min(h - 1, Math.floor((ty + REVEAL) / CELL));
    for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
      const dx = (cx + 0.5) * CELL - tx, dy = (cy + 0.5) * CELL - ty;
      if (dx * dx + dy * dy <= (REVEAL + 1) * (REVEAL + 1)) f.b[cy * w + cx] = 1;
    }
  }

  discover(flags, id) {
    ensureMap(flags).cont[id] = 1;
  }

  async load(id) {
    if (!this.manifest) this.manifest = await (await fetch('assets/manifest.json')).json();
    if (!this.mapJson[id]) this.mapJson[id] = await (await fetch(`data/maps/${id}.json`)).json();
    return this.mapJson[id];
  }

  show(flags, world, player) {
    this.flags = flags; this.world = world; this.player = player;
    ensureMap(flags);
    if (!this.base) this.base = buildWorld();
    this.open = true;
    this.el.classList.remove('hidden', 'closing');
    void this.el.offsetWidth;
    this.el.classList.add('opening');
    play('system');
    this.setTab(this.tab, true);
  }

  hide() {
    this.open = false;
    cancelAnimationFrame(this.raf);
    this.el.classList.remove('opening');
    this.el.classList.add('closing');
    play('close');
    setTimeout(() => { if (!this.open) this.el.classList.add('hidden'); }, 300);
  }

  setTab(tab, silent) {
    this.tab = tab;
    if (!silent) play('tick');
    this.drawChrome();
    this.loop();
  }

  update(input) {
    if (!this.open) return false;
    if (input.wasPressed('Escape', 'KeyM')) { this.hide(); return true; }
    if (input.wasPressed('KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight', 'Tab')) this.setTab(this.tab === 'world' ? 'local' : 'world');
    return true;
  }

  localId() { const m = ensureMap(this.flags); return (this.world && !this.world.indoor ? this.world.id : null) || (m.last && m.last.id) || 'hollowmere'; }
  localStyle() { return 'chart'; }

  refresh() { if (this.open) this.drawChrome(); }

  drawChrome() {
    $('wmap-sys').textContent = t('sheet.sys');
    $('wmap-title').textContent = t('wm.title');
    $('wmap-help').textContent = t('wm.help');
    const tabs = $('wmap-tabs');
    tabs.innerHTML = '';
    for (const id of ['world', 'local']) {
      const s = document.createElement('span');
      s.dataset.tab = id; s.textContent = t(`wm.tab.${id}`);
      if (id === this.tab) s.className = 'on';
      tabs.appendChild(s);
    }
    this.drawLegend();
  }

  drawLegend() {
    const box = $('wmap-legend');
    box.innerHTML = '';
    if (this.tab !== 'world') {
      const p = document.createElement('div');
      p.className = 'wm-note';
      p.textContent = t('wm.local.note');
      box.appendChild(p);
      const mj = this.mapJson[this.localId()];
      if (mj && this.manifest) {
        const list = document.createElement('div'); list.className = 'wm-places';
        const lb = this.localBases && this.localBases[this.localId() + ':' + this.localStyle()];
        for (const p of (lb ? lb.plaques : [])) {
          const chip = document.createElement('span'), ic = document.createElement('canvas');
          ic.width = ic.height = 20; drawIcon(ic.getContext('2d'), p.kind, 10, 10, 8, '#4a1a16');
          chip.append(ic, document.createTextNode(t(p.key))); list.appendChild(chip);
        }
        box.appendChild(list);
      }
      return;
    }
    const m = ensureMap(this.flags);
    for (const id of ORDER) {
      const known = !!m.cont[id];
      const row = document.createElement('div');
      row.className = 'wm-row' + (known ? '' : ' dim');
      const sw = document.createElement('i');
      sw.style.background = known ? CONT[id].ramp[2] : '#6b5a48';
      const nm = document.createElement('b');
      nm.textContent = known ? t(`wm.cont.${id}`) : t('wm.unknown');
      const d = document.createElement('span');
      d.textContent = known ? t(`wm.cont.${id}.d`) : t('wm.unknown.d');
      row.append(sw, nm, d);
      box.appendChild(row);
    }
  }

  loop() {
    cancelAnimationFrame(this.raf);
    const frame = () => {
      if (!this.open) return;
      if (this.tab === 'world') this.drawWorld(performance.now());
      else this.drawLocal(performance.now());
      this.raf = requestAnimationFrame(frame);
    };
    frame();
  }

  setSize(w, h) {
    if (this.cvs.width !== w || this.cvs.height !== h) { this.cvs.width = w; this.cvs.height = h; }
    this.ctx.imageSmoothingEnabled = false;
  }

  text(str, x, y, size = 10, color = '#ffe296', align = 'center', halo = 'rgba(20,12,8,.9)') {
    const c = this.ctx;
    c.font = `bold ${size}px Grenze, Georgia, serif`;
    c.textAlign = align; c.textBaseline = 'middle';
    c.lineWidth = 3; c.strokeStyle = halo; c.lineJoin = 'round';
    c.strokeText(str, x, y);
    c.fillStyle = color; c.fillText(str, x, y);
  }

  drawWorld(now) {
    this.setSize(SW * 4, SH * 4);
    const c = this.ctx, S = 4, m = ensureMap(this.flags);
    c.drawImage(this.base.cv, 0, 0, SW, SH, 0, 0, SW * S, SH * S);
    // mgła nad nieodkrytymi kontynentami: ciemny pergamin z kratką i znakiem zapytania
    for (const id of ORDER) {
      const co = CONT[id];
      if (m.cont[id]) continue;
      const i = Object.keys(CONT).indexOf(id);
      c.save();
      c.beginPath();
      for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) if (this.base.land[y * SW + x] === i) c.rect(x * S, y * S, S, S);
      c.clip();
      c.fillStyle = 'rgba(38,28,26,.88)'; c.fillRect(0, 0, SW * S, SH * S);
      c.fillStyle = 'rgba(160,124,82,.22)';
      for (let y = 0; y < SH; y += 3) for (let x = (y / 3) % 2 ? 0 : 3; x < SW; x += 6) c.fillRect(x * S, y * S, S, S);
      c.restore();
      this.text('?', co.cx * S, co.cy * S, 34, '#a07c52');
    }
    // Thal'Mor: ukryty korzeń pod środkiem (runiczny krąg widoczny dopiero po odkryciu)
    if (m.cont.thalmor) {
      c.strokeStyle = 'rgba(60,200,215,.8)'; c.lineWidth = 2;
      c.beginPath(); c.arc(116 * S, 100 * S, 14 * S, 0, 7); c.stroke();
      this.text(t('wm.thalmor'), 116 * S, 100 * S, 12, '#7fe0e8');
    }
    // nazwy
    for (const id of ORDER) {
      if (!m.cont[id]) continue;
      const co = CONT[id];
      this.text(t(`wm.cont.${id}`).toUpperCase(), co.cx * S, (co.cy - 22) * S, 13, '#ffe296');
    }
    // Westerdale i Hollowmere na Ardenmarku
    if (m.cont.ardenmark) {
      const a = CONT.ardenmark, hx = (a.cx - 14) * S, hy = (a.cy + 8) * S;
      c.strokeStyle = 'rgba(255,226,150,.55)'; c.setLineDash([6, 5]); c.lineWidth = 2;
      c.beginPath(); c.ellipse(hx + 10, hy - 2, 30 * S / 2, 20 * S / 2, 0, 0, 7); c.stroke(); c.setLineDash([]);
      this.text(t('wm.province'), hx + 10, hy - 34, 10, '#e7d8a8');
      const pulse = 0.5 + 0.5 * Math.sin(now / 260);
      c.fillStyle = `rgba(255,226,150,${0.25 + 0.3 * pulse})`;
      c.beginPath(); c.arc(hx, hy, 8 + pulse * 5, 0, 7); c.fill();
      c.fillStyle = '#ffe296'; c.strokeStyle = '#2a1a10'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(hx, hy - 7); c.lineTo(hx + 6, hy); c.lineTo(hx, hy + 7); c.lineTo(hx - 6, hy); c.closePath(); c.stroke(); c.fill();
      this.text(t('wm.here'), hx, hy + 20, 11, '#fff');
    }
    // róża wiatrów
    this.rose(SW * S - 34, SH * S - 34);
  }

  rose(x, y) {
    const c = this.ctx;
    c.fillStyle = 'rgba(255,226,150,.85)'; c.strokeStyle = '#2a1a10'; c.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) {
      c.save(); c.translate(x, y); c.rotate(i * Math.PI / 2);
      c.beginPath(); c.moveTo(0, -20); c.lineTo(4, -4); c.lineTo(-4, -4); c.closePath(); c.fill(); c.stroke();
      c.restore();
    }
    this.text('N', x, y - 28, 10, '#ff8a6a');
  }

  drawLocal(now) {
    const id = (this.world && !this.world.indoor ? this.world.id : null) || (ensureMap(this.flags).last && ensureMap(this.flags).last.id) || 'hollowmere';
    if (!this.mapJson[id] || !this.manifest) {
      if (!this.loading) { this.loading = this.load(id).finally(() => { this.loading = null; }); }
      return;
    }
    const mj = this.mapJson[id], W = mj.w, H = mj.h, TW = 16;
    const m = ensureMap(this.flags), st = this.localStyle(), chart = st === 'chart';
    this.localBases = this.localBases || {};
    const key = id + ':' + st;
    const lb = this.localBases[key] || (this.localBases[key] = renderBase(mj, this.manifest.sprites, st));
    this.setSize(W * TW, H * TW);
    this.cvs.style.imageRendering = 'auto';
    const c = this.ctx;
    c.imageSmoothingEnabled = true;
    c.drawImage(lb.cv, 0, 0);
    if (!lb.plaques) { lb.plaques = plaques(lb.a, st); this.drawLegend(); }
    const f = m.fog[id];
    // mgła odkrywania: miękka maska z komórek (skalowana z wygładzaniem), ciemny pergamin z kropkowaniem
    const sig = f ? f.b.reduce((p, v) => p + v, 0) : -1;
    if (!lb.fog || lb.fogSig !== sig) {
      if (!lb.fogTex) {
        const ft = document.createElement('canvas'); ft.width = W * TW; ft.height = H * TW;
        const g = ft.getContext('2d');
        g.fillStyle = chart ? '#2a1c14' : '#10161c'; g.fillRect(0, 0, ft.width, ft.height);
        g.fillStyle = chart ? 'rgba(170,130,80,.14)' : 'rgba(110,140,170,.10)';
        for (let y = 0; y < ft.height; y += 14) for (let x = (y / 14) % 2 ? 0 : 14; x < ft.width; x += 28) g.fillRect(x, y, 6, 6);
        g.strokeStyle = chart ? 'rgba(170,130,80,.12)' : 'rgba(110,140,170,.10)'; g.lineWidth = 2;
        for (let i = 0; i < 30; i++) { g.beginPath(); g.arc(Math.random() * ft.width, Math.random() * ft.height, 30 + Math.random() * 80, 0, 7); g.stroke(); }
        lb.fogTex = ft;
      }
      const mask = document.createElement('canvas');
      const fw = f ? f.w : 1, fh = f ? f.h : 1;
      mask.width = fw + 2; mask.height = fh + 2;           // ramka 1 komórki: brzeg mapy zostaje ciemny
      const mc = mask.getContext('2d'), mi = mc.createImageData(fw + 2, fh + 2);
      for (let y = 0; y < fh + 2; y++) for (let x = 0; x < fw + 2; x++) {
        const inside = x > 0 && y > 0 && x <= fw && y <= fh, seen = f && inside ? f.b[(y - 1) * fw + (x - 1)] : 0;
        mi.data[(y * (fw + 2) + x) * 4 + 3] = seen ? 0 : 242;
      }
      mc.putImageData(mi, 0, 0);
      const fc = document.createElement('canvas'); fc.width = W * TW; fc.height = H * TW;
      const g = fc.getContext('2d'); g.imageSmoothingEnabled = true;
      const cell = 4 * TW;
      g.drawImage(mask, 0, 0, fw + 2, fh + 2, -cell, -cell, (fw + 2) * cell, (fh + 2) * cell);
      g.globalCompositeOperation = 'source-in'; g.drawImage(lb.fogTex, 0, 0);
      lb.fog = fc; lb.fogSig = sig;
    }
    c.drawImage(lb.fog, 0, 0);
    // plakietki z ikonami zamiast pełnych nazw; pełna nazwa w dymku po najechaniu i w legendzie
    const seen = (px, py) => !f || f.b[Math.min(f.h - 1, Math.max(0, Math.floor(py / TW / CELL))) * f.w + Math.min(f.w - 1, Math.max(0, Math.floor(px / TW / CELL)))];
    if (!lb.plaques) lb.plaques = plaques(lb.a, st);
    const hv = this.hover; let hot = null;
    for (const p of lb.plaques) {
      if (!seen(p.x, p.y + 20)) continue;
      const on = hv && (hv.x - p.x) ** 2 + (hv.y - p.y) ** 2 < 22 * 22;
      if (on) hot = p;
      drawPlaque(c, p, chart, on);
    }
    this.localPlaques = lb.plaques;
    this.cvs.style.cursor = hot ? 'help' : '';
    for (const rg of mj.regions || []) {
      const rx = (rg.rect[0] + rg.rect[2] / 2) * TW, ry = (rg.rect[1] + rg.rect[3] * 0.45) * TW;
      if (seen(rx, ry)) this.text(t(rg.name).toUpperCase().split('').join(' '), rx, ry, 19, chart ? '#6a4a24' : '#b8c8a0', 'center', chart ? 'rgba(236,222,180,.8)' : 'rgba(10,20,14,.85)');
    }
    // tytuł z wstęgą
    const title = t(mj.defaultRegion || 'region.hollowmere'), tx = W * TW / 2, ty = 44;
    c.font = 'bold 32px Grenze, Georgia, serif';
    const tw = c.measureText(title).width + 56;
    c.fillStyle = chart ? '#ead9a8' : 'rgba(22,16,14,.88)'; c.strokeStyle = chart ? '#33200f' : '#c88a2a'; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(tx - tw / 2 - 14, ty - 16); c.lineTo(tx - tw / 2, ty - 16); c.lineTo(tx + tw / 2, ty - 16); c.lineTo(tx + tw / 2 + 14, ty - 16); c.lineTo(tx + tw / 2 + 4, ty); c.lineTo(tx + tw / 2 + 14, ty + 16); c.lineTo(tx + tw / 2, ty + 16); c.lineTo(tx - tw / 2, ty + 16); c.lineTo(tx - tw / 2 - 14, ty + 16); c.lineTo(tx - tw / 2 - 4, ty); c.closePath(); c.fill(); c.stroke();
    this.text(title, tx, ty + 1, 32, chart ? '#4a1a16' : '#ffe296', 'center', chart ? 'rgba(236,222,180,0)' : 'rgba(20,12,8,.9)');
    this.legendBox(c, chart, H * TW);
    // gracz (na zewnątrz) albo ostatnie znane miejsce (w środku)
    const pos = this.world && !this.world.indoor ? this.player : (m.last && m.last.id === id ? m.last : null);
    if (pos) {
      const px = pos.x, py = pos.y - 8, pulse = 0.5 + 0.5 * Math.sin(now / 260);
      c.fillStyle = `rgba(255,226,150,${0.25 + 0.3 * pulse})`; c.beginPath(); c.arc(px, py, 14 + pulse * 7, 0, 7); c.fill();
      c.fillStyle = '#ffe296'; c.strokeStyle = '#2a1a10'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(px, py - 12); c.lineTo(px + 9, py); c.lineTo(px, py + 12); c.lineTo(px - 9, py); c.closePath(); c.stroke(); c.fill();
      this.text(t('wm.here'), px, py - 30, 19, '#fff', 'center', 'rgba(20,12,8,.95)');
    }
    if (hot) this.tip(c, t(hot.key), hot.x, hot.y - 26, chart, W * TW);
  }

  tip(c, txt, x, y, chart, WW) {
    c.font = 'bold 22px Grenze, Georgia, serif';
    const w = c.measureText(txt).width + 24, h = 34, tx = Math.max(w / 2 + 14, Math.min(WW - w / 2 - 14, x)), ty = Math.max(h / 2 + 14, y);
    c.fillStyle = chart ? '#ead9a8' : 'rgba(18,14,14,.95)'; c.strokeStyle = chart ? '#33200f' : '#e0a838'; c.lineWidth = 2.5;
    c.fillRect(tx - w / 2, ty - h / 2, w, h); c.strokeRect(tx - w / 2, ty - h / 2, w, h);
    c.fillStyle = chart ? '#33200f' : '#ffe296'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, tx, ty + 1);
  }

  legendBox(c, chart, HH) {
    const rows = [['tree', 'wm.lg.tree'], ['house', 'wm.lg.house'], ['wall', 'wm.lg.wall'], ['fence', 'wm.lg.fence'], ['path', 'wm.lg.path'], ['field', 'wm.lg.field'], ['well', 'wm.lg.well'], ['lamp', 'wm.lg.lamp']];
    const x = 26, rh = 26, w = 196, h = rows.length * rh + 14, y = HH - h - 26;
    c.fillStyle = chart ? 'rgba(234,217,168,.94)' : 'rgba(18,14,14,.84)'; c.strokeStyle = chart ? '#33200f' : '#c88a2a'; c.lineWidth = 2;
    c.fillRect(x, y, w, h); c.strokeRect(x, y, w, h);
    const ink = chart ? '#33200f' : '#2a1a10';
    rows.forEach(([k, lab], i) => {
      const cy = y + 19 + i * rh, ix = x + 21;
      c.strokeStyle = ink; c.lineWidth = 1.5; c.fillStyle = '#888';
      if (k === 'tree') { c.fillStyle = chart ? '#8fa65e' : '#3d7a42'; c.beginPath(); c.arc(ix, cy, 7, 0, 7); c.fill(); c.stroke(); }
      else if (k === 'house') { c.fillStyle = chart ? '#b4503a' : '#8a3a30'; c.fillRect(ix - 9, cy - 6, 18, 12); c.strokeRect(ix - 9, cy - 6, 18, 12); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(ix - 9, cy - 6, 18, 4); }
      else if (k === 'wall') { c.fillStyle = chart ? '#d2c298' : '#6b4a30'; c.fillRect(ix - 10, cy - 4, 20, 8); c.strokeRect(ix - 10, cy - 4, 20, 8); }
      else if (k === 'fence') { c.strokeStyle = chart ? ink : '#9a7248'; c.lineWidth = 2; c.beginPath(); c.moveTo(ix - 10, cy); c.lineTo(ix + 10, cy); c.stroke(); for (const d of [-9, 0, 9]) c.fillRect(ix + d - 1, cy - 4, 2, 8); }
      else if (k === 'path') { c.fillStyle = chart ? '#e2c892' : '#a58660'; c.fillRect(ix - 10, cy - 4, 20, 8); c.strokeStyle = chart ? ink : '#6e5238'; c.setLineDash([3, 2]); c.strokeRect(ix - 10, cy - 4, 20, 8); c.setLineDash([]); }
      else if (k === 'field') { c.fillStyle = chart ? 'rgba(130,100,50,.4)' : '#4b3722'; c.fillRect(ix - 10, cy - 6, 20, 12); c.strokeStyle = chart ? ink : '#7fae47'; c.lineWidth = 1; for (let r = -4; r <= 4; r += 4) { c.beginPath(); c.moveTo(ix - 10, cy + r); c.lineTo(ix + 10, cy + r); c.stroke(); } }
      else if (k === 'well') { c.fillStyle = chart ? '#7ea2b4' : '#6fb4dc'; c.beginPath(); c.arc(ix, cy, 6, 0, 7); c.fill(); c.strokeStyle = chart ? ink : '#8a9096'; c.lineWidth = 2; c.stroke(); }
      else { c.fillStyle = '#ffd36a'; c.beginPath(); c.arc(ix, cy, 4, 0, 7); c.fill(); c.strokeStyle = chart ? ink : 'rgba(255,214,120,.5)'; c.lineWidth = 1.5; c.stroke(); }
      c.font = 'bold 18px Grenze, Georgia, serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = chart ? '#33200f' : '#e7d8a8'; c.fillText(t(lab), x + 40, cy + 1);
    });
  }
}
