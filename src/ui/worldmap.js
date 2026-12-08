// Okno mapy świata (klawisz M): karta „Świat” (5 kontynentów z dokumentu świata, pozostałe pod mgłą, dopóki
// ich nie odkryjesz) i karta „Okolica” (prawdziwa mapa bieżącej lokacji z mgłą wojny, która znika, gdy tamtędy przejdziesz).
// Stan w flags.map (zapis gry): cont = odkryte kontynenty, fog[mapId] = {w,h,b:[0|1,...]} komórki 4x4 kafelki, last = ostatnia pozycja na zewnątrz.
// ZAŁOŻENIE: kształty kontynentów to moja propozycja (dokument świata nie ma mapy); układ: północny trójkąt
// Vinterhald–Ardenmark–Kazrath i południowa para Sahrun–Ilumbra, Thal'Mor pod środkiem.
import { t } from '../core/i18n.js';
import { play } from './sfx.js';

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

  text(str, x, y, size = 10, color = '#ffe296', align = 'center') {
    const c = this.ctx;
    c.font = `bold ${size}px Alegreya, Georgia, serif`;
    c.textAlign = align; c.textBaseline = 'middle';
    c.lineWidth = 3; c.strokeStyle = 'rgba(20,12,8,.9)'; c.lineJoin = 'round';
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
    const mj = this.mapJson[id], W = mj.w, H = mj.h;
    const m = ensureMap(this.flags);
    const ts = Math.max(3, Math.min(8, Math.floor(Math.min(560 / W, 330 / H))));
    this.setSize(W * ts, H * ts);
    const c = this.ctx;
    const grass = ['#3f6f3c', '#447640', '#3b6a3a'];
    const pathc = ['#a27a55', '#9a7250'];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const isP = mj.legend[mj.ground[y][x]] === 'path';
      c.fillStyle = isP ? pathc[(x + y) & 1] : grass[(x * 7 + y * 3) % 3];
      c.fillRect(x * ts, y * ts, ts, ts);
    }
    const f = m.fog[id];
    const spr = this.manifest.sprites;
    const s = ts / 16;
    // obiekty: drzewa jako kropki, płoty i palisada jako kreski, budynki jako obrysy podstaw
    const BUILD = new Set(['tavern', 'house', 'smithy', 'shop', 'farmhouse', 'guardhouse']);
    const labels = [];
    for (const o of mj.objects) {
      const [x, y] = o.at, sp = o.sprite;
      if (BUILD.has(sp)) {
        const b = spr[sp].base;
        const bx = (x + b[0]) * s, by = (y + b[1]) * s, bw = b[2] * s, bh = b[3] * s;
        c.fillStyle = sp === 'smithy' || sp === 'guardhouse' ? '#5a6a82' : sp === 'farmhouse' ? '#c8a64a' : '#a0463e';
        c.fillRect(bx, by, bw, bh);
        c.strokeStyle = '#2a1a10'; c.lineWidth = 1; c.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
        if (o.name) labels.push([o.name, bx + bw / 2, by + bh / 2, x, y]);
      } else if (/^(tree|oak|pine|birch)/.test(sp)) {
        c.fillStyle = '#1e3b33'; c.fillRect(x * s - 1, (y - 8) * s - 1, Math.max(2, ts * 0.55), Math.max(2, ts * 0.55));
      } else if (/^(fence|pal_)/.test(sp)) {
        c.fillStyle = '#5c3a2a'; c.fillRect(x * s - ts / 2, y * s - 2, ts, Math.max(2, ts * 0.25));
      } else if (sp === 'well') {
        c.fillStyle = '#6aa2cc'; c.beginPath(); c.arc(x * s, (y - 5) * s, Math.max(2, ts * 0.45), 0, 7); c.fill();
      } else if (sp === 'signpost') {
        c.fillStyle = '#e0bc70'; c.fillRect(x * s - 1, (y - 6) * s, 3, 3);
      }
    }
    for (const rg of mj.regions || []) labels.push([rg.name, (rg.rect[0] + rg.rect[2] / 2) * ts, (rg.rect[1] + 1.2) * ts, 0, 0, true]);
    // mgła wojny
    if (f) {
      for (let cy = 0; cy < f.h; cy++) for (let cx = 0; cx < f.w; cx++) {
        if (f.b[cy * f.w + cx]) continue;
        const px = cx * CELL * ts, py = cy * CELL * ts, sz = CELL * ts;
        c.fillStyle = 'rgba(36,26,24,.94)'; c.fillRect(px, py, sz, sz);
        c.fillStyle = 'rgba(160,124,82,.16)';
        for (let yy = 0; yy < sz; yy += 6) for (let xx = (yy / 6) % 2 ? 0 : 6; xx < sz; xx += 12) c.fillRect(px + xx, py + yy, 3, 3);
      }
    } else {
      c.fillStyle = 'rgba(36,26,24,.94)'; c.fillRect(0, 0, W * ts, H * ts);
    }
    const seen = (px, py) => !f || f.b[Math.min(f.h - 1, Math.floor(py / ts / CELL)) * f.w + Math.min(f.w - 1, Math.floor(px / ts / CELL))];
    for (const [nm, lx, ly, , , rg] of labels) {
      if (!seen(lx, ly)) continue;
      this.text(t(nm), lx, ly, rg ? 12 : 9, rg ? '#e7d8a8' : '#ffe296');
    }
    // gracz (na zewnątrz) albo ostatnie znane miejsce (w środku)
    const pos = this.world && !this.world.indoor ? this.player : (m.last && m.last.id === id ? m.last : null);
    if (pos) {
      const px = pos.x * s, py = (pos.y - 8) * s, pulse = 0.5 + 0.5 * Math.sin(now / 260);
      c.fillStyle = `rgba(255,226,150,${0.25 + 0.3 * pulse})`; c.beginPath(); c.arc(px, py, ts * 1.2 + pulse * 3, 0, 7); c.fill();
      c.fillStyle = '#ffe296'; c.strokeStyle = '#2a1a10'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(px, py - 6); c.lineTo(px + 5, py); c.lineTo(px, py + 6); c.lineTo(px - 5, py); c.closePath(); c.stroke(); c.fill();
    }
  }
}
