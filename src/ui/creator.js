// Kreator postaci w Zasłonie Próżni (koncepcja A + Spotkanie w Zasłonie zamiast ankiety + broń jako wybór klasy).
// Zakładki: Rasa, Wygląd, Strój, Więź (sylwety bestii we mgle: podejdź i wyciągnij dłoń), Klasa (broń ze stojaka), Postawa, Imię.
// Dane: data/creator.json (rasy, klasy, palety, bronie). Wyjście: flags.char (race, cls, look, beast, axes, name, equip).
import { t } from '../core/i18n.js';
import { play } from './sfx.js';
import { icon } from './icons.js';
import { lookOf } from '../gfx/gear.js';
import { beastArt, beastColors, beastStyle, BW, BH, VARIANTS, BEASTS_ON } from './beasts.js';
import { compose, MARGIN } from '../gfx/combat_fx.js';
import { ATTRS, BASE_ATTR, derived, ensureChar, itemWeight, STANCE_UNLOCK } from '../world/character.js';

// Zakładki: Wygląd (ciało, włosy, twarz) i Strój (ubranie startowe), Postawa (jak bohater trzyma broń) po Klasie.
const TABS = ['race', 'look', 'outfit', 'soul', 'class', 'stance', 'name'].filter((id) => BEASTS_ON || id !== 'soul');   // bestie ukryte -> bez zakładki Więź
const ROWS_BY = {
  look: ['sex', 'build', 'skin', 'eyes', 'hair', 'cut', 'beard', 'bcol', 'scar', 'paint', 'pcol', 'acc'],
  outfit: ['shirt', 'pants', 'outfit', 'ocol', 'arms', 'belt'],
};
const STYLE = ['cut', 'beard', 'scar', 'paint', 'acc', 'outfit', 'arms', 'belt'];   // wybór z listy modułów (data.styles)
const TEXTROW = { sex: 'sexes', build: 'builds' };                                      // wybór z listy wartości (data.sexes / data.builds)
const PAL = { skin: null, eyes: 'eyes', hair: 'hair', bcol: 'hair', pcol: 'paint', ocol: 'outfit', shirt: 'shirt', pants: 'pants' };
const OUT_SLOT = { A_cloak: 'cloak', B_mantle: 'cloak', B_hood: 'head', B_bracers: 'hands' };
const SWING = { oak_club: 'club', hunting_knife: 'knife' };
const DIRS = ['down', 'right', 'up', 'left'];
const SW = 320, SH = 216;   // scena Więzi w pikselach sceny
const BEAST_POS = [[62, 100], [160, 92], [258, 100], [62, 184], [160, 176], [258, 184]];   // dwa rzędy po trzy (większe, mityczne bestie)   // stopy bestii (łuk w głąb mgły)
const BEAST_SCALE = 1;
const ARCH = ['predator', 'guardian', 'scout', 'trickster', 'healer', 'seeker'];

export async function loadCreatorData() {
  return (await fetch('data/creator.json')).json();
}
export function creatorRamps(data) {   // { id: [[r,g,b]...] } do Gear.addRamps
  const m = {};
  for (const list of Object.values(data.palettes.skin)) for (const p of list) m[p.id] = p.ramp;
  for (const p of data.palettes.hair) m[p.id] = p.ramp;
  for (const k of ['eyes', 'paint', 'outfit']) for (const p of data.palettes[k] || []) m[p.id] = p.ramp;
  return m;
}
const k2color = (id, col) => (id === 'B_bracers' ? null : col);   // karwasze: skóra i metal bez barwy tkaniny
const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
const h = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

export class Creator {
  constructor({ data, gear, hero, items, onDone }) {
    Object.assign(this, { data, gear, hero, items, onDone });
    this.el = document.getElementById('creator');
    this.open = false;
    this.races = Object.keys(data.races);
    // wygląd kart bocznych (koncepcje 10.12.2026): ?karty=1 „Tablica Zasłony”, ?karty=2 „Księga wędrowca”, ?karty=0 stare; zapamiętywane
    const q = new URLSearchParams(location.search).get('karty');
    if (q !== null) localStorage.setItem('vaeldor.crcards', q);
    this.cards = localStorage.getItem('vaeldor.crcards') || '1';
    if (this.cards !== '0') this.el.classList.add('cr-skin' + this.cards);
    this.reset();
    this.build();
  }

  reset() {
    this.tab = 0; this.cursor = 0; this.dir = 0; this.t = 0;
    this.race = 0; this.sel = { sex: 0, build: 0, skin: 0, eyes: 0, hair: 1, cut: 0, beard: 0, bcol: 1, scar: 0, paint: 0, pcol: 0, acc: 0, shirt: 0, pants: 0, outfit: 0, ocol: 0, arms: 0, belt: 0 }; this.bcolOwn = false;
    this.stance = 'base';
    this.bvar = {}; this.bond = -1; this.hold = 0; this.auto = false; this.hx = 160; this.hy = 208; this.reveal = 0; this.flash = 0; this.name = ''; this.weapon = 1;
  }

  build() {
    this.el.innerHTML = '';
    const mist = h('div', 'cr-mist'); this.el.appendChild(mist);
    for (let i = 0; i < 26; i++) {
      const s = h('i'); s.style.left = `${(i * 37 + 11) % 100}%`; s.style.top = `${(i * 53 + 5) % 100}%`;
      s.style.animationDelay = `${-(i % 9)}s`; this.el.appendChild(s);
    }
    this.head = h('div', 'cr-head frame-sm');
    this.tabsEl = h('div', 'cr-tabs'); this.voice = h('div', 'cr-voice');
    this.head.append(h('b', 'cr-title', ''), this.tabsEl, this.voice);
    this.titleEl = this.head.firstChild;
    this.left = h('div', 'cr-left frame-md'); this.mid = h('div', 'cr-mid'); this.right = h('div', 'cr-right frame-md');
    this.canvas = h('canvas', 'cr-canvas'); this.canvas.width = 24; this.canvas.height = 40;
    this.pedestal = h('div', 'cr-ped'); this.hint = h('div', 'cr-hint');
    // zbliżenie twarzy (zakładki Wygląd/Strój): głowa z bieżącej klatki powiększona, żeby było widać oczy, blizny i malunki
    this.face = h('canvas', 'cr-face'); this.face.width = 16; this.face.height = 16;
    this.faceBox = h('div', 'cr-facebox'); this.faceBox.append(this.face, h('span', 'cr-facelab', t('creator.face')));
    this.stage = h('canvas', 'cr-stage'); this.stage.width = SW; this.stage.height = SH;   // scena Więzi (zakładka 4): mgła, sylwety bestii, bohater
    this.stage.addEventListener('mousemove', (e) => { if (!this.open || this.bond >= 0) return; const r = this.stage.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * SW, y = (e.clientY - r.top) / r.height * SH; let b = 0, bd = 1e9; BEAST_POS.forEach(([bx, by], i) => { const d = Math.hypot(bx - x, (by - 30 - y) * 1.3); if (d < bd) { bd = d; b = i; } }); if (b !== this.cursor) { this.cursor = b; this.hold = 0; this.auto = false; play('tick'); this.draw(); } });
    this.stage.addEventListener('mousedown', () => { this.mouseHold = true; });
    addEventListener('mouseup', () => { this.mouseHold = false; });
    this.mid.append(this.faceBox, this.canvas, this.pedestal, this.stage, h('div', 'cr-turn'));
    this.foot = h('div', 'cr-foot');
    this.el.append(this.head, this.left, this.mid, this.right, this.foot, this.hint);
    this.left.addEventListener('mousemove', (e) => { const li = e.target.closest('[data-i]'); if (li && this.open && +li.dataset.i !== this.cursor) { this.cursor = +li.dataset.i; this.mark(); play('tick'); } });
    this.left.addEventListener('click', (e) => {
      const vv = e.target.closest('[data-var]'); if (vv && this.open) { this.setVar(+vv.dataset.var); return; }
      const li = e.target.closest('[data-i]'); if (!li || !this.open) return;
      const sw = e.target.closest('[data-sw]');
      this.cursor = +li.dataset.i; if (sw) this.change(+sw.dataset.sw, true); else this.activate();
    });
    this.tabsEl.addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) this.go(+b.dataset.tab); });
    this.mid.addEventListener('click', () => { if (TABS[this.tab] !== 'soul') this.turn(1); });
    this.foot.addEventListener('click', (e) => { if (e.target.closest('button')) this.next(); });
  }

  // ---- stan pochodny
  raceId() { return this.races[this.race]; }
  skinList() { return this.data.palettes.skin[this.raceId()]; }
  appearance() {
    const p = this.data.palettes, d = this.data, st = d.styles, sel = this.sel;
    const mods = [...d.races[this.raceId()].mods_gear, 'R_eyes', ...['cut', 'beard', 'scar', 'paint', 'acc', 'belt', 'arms'].map((k) => st[k][sel[k]]).filter((id) => id && id.startsWith('R_'))];
    const outfit = ['outfit', 'arms'].map((k) => st[k][sel[k]]).filter((id) => id && !id.startsWith('R_')).map((id) => ({ id, slot: OUT_SLOT[id] || null, color: k2color(id, p.outfit[sel.ocol].id) }));
    return { sex: d.sexes[sel.sex], build: d.builds[sel.build] || '', skin: this.skinList()[sel.skin % this.skinList().length].id, eyes: p.eyes[sel.eyes].id, hair: p.hair[sel.hair].id, beard: p.hair[sel.bcol].id,
      paint: p.paint[sel.pcol].id, ocol: p.outfit[sel.ocol].id, mods, outfit, shirt: p.shirt[sel.shirt], pants: p.pants[sel.pants], stance: this.stance !== 'base' ? this.stance : null };
  }
  swingOf() { const it = this.items[this.weaponDef().items[0]]; return !it ? 'fist' : it.swing || SWING[it.id] || SWING[this.weaponDef().items[0]] || 'sword'; }
  stanceList() { return (this.data.stances[this.weaponDef().wtype] || ['base']); }
  stanceLocked(id) { return !!STANCE_UNLOCK[id]; }
  weaponDef() { return this.data.weapons[this.weapon]; }
  archetype() { return ARCH[Math.max(0, this.bond)]; }
  scores() { return Object.fromEntries(ARCH.map((a, i) => [a, i === this.bond ? 3 : 0])); }
  equipPreview() {
    const eq = {}; const w = this.weaponDef();
    for (const id of w.items) { const it = this.items[id]; if (it) eq[it.slot === 'offhand' ? 'offhand' : 'weapon'] = id; }
    return eq;
  }

  show() {
    this.open = true; this.reset();
    this.el.classList.remove('hidden'); document.body.classList.add('on-title');
    this.refreshLook(); this.draw();
  }
  hide() { this.open = false; document.body.classList.remove('on-title'); this.el.classList.add('hidden'); }

  refreshLook() { this.gear.useRace(this.raceId()).then(() => this.gear.set(lookOf(this.equipPreview(), this.items, this.appearance()))); }

  // ---- sterowanie
  go(i) { if (i < 0 || i >= TABS.length || i === this.tab) return; if (i > this.tab + 1 && !this.ready(this.tab)) return; this.tab = i; this.cursor = TABS[i] === 'class' ? this.weapon : TABS[i] === 'stance' ? Math.max(0, this.stanceList().indexOf(this.stance)) : 0; play('select'); this.draw(); }
  ready(tab) { return TABS[tab] !== 'soul' || this.bond >= 0; }
  turn(d) { this.dir = (this.dir + d + 4) % 4; play('tick'); }
  rows() {
    const k = TABS[this.tab];
    if (k === 'race') return this.races.length;
    if (ROWS_BY[k]) return ROWS_BY[k].length;
    if (k === 'stance') return this.stanceList().length;
    if (k === 'soul') return ARCH.length;
    if (k === 'class') return this.data.weapons.length;
    return 0;
  }
  rowLen(row) {
    if (row === 'skin') return this.skinList().length;
    if (STYLE.includes(row)) return this.data.styles[row].length;
    if (TEXTROW[row]) return this.data[TEXTROW[row]].length;
    return this.data.palettes[PAL[row]].length;
  }
  change(d, abs) {   // zmiana wartości w zakładkach Wygląd/Strój (d = kierunek lub, gdy abs, numer próbki)
    const rows = ROWS_BY[TABS[this.tab]];
    if (!rows) { if (TABS[this.tab] === 'stance') { this.cursor = (this.cursor + d + this.rows()) % this.rows(); this.pickStance(); } return; }
    const row = rows[this.cursor], len = this.rowLen(row);
    if (row === 'bcol') this.bcolOwn = true;
    const prev = this.sel[row];
    this.sel[row] = abs ? d : (this.sel[row] + d + len) % len;
    if (row === 'hair' && !this.bcolOwn) this.sel.bcol = this.sel.hair;
    if (row === 'sex' && this.sel.sex !== prev) {   // kobieta: domyślnie długie włosy i bez brody (można zmienić)
      const cut = this.data.styles.cut;
      if (this.data.sexes[this.sel.sex] === 'f') { if (!this.sel.cut) this.sel.cut = Math.max(0, cut.indexOf('R_hs_long')); this.sel.beard = 0; }
      else if (cut[this.sel.cut] === 'R_hs_long') this.sel.cut = 0;
    }
    play('tick'); this.refreshLook(); this.draw();
  }
  pickStance() {
    const id = this.stanceList()[this.cursor];
    if (this.stanceLocked(id)) { play('error'); this.draw(true); return false; }
    this.stance = id; play('tick'); this.draw(true); return true;
  }
  activate() {
    const k = TABS[this.tab];
    play('select');
    if (k === 'race' || k === 'class') this.next();
    else if (k === 'stance') { if (this.pickStance()) this.next(); }
    else if (k === 'soul') { if (this.bond < 0) { this.auto = true; this.hold = Math.max(this.hold, 0.02); } else this.next(); }
    else this.next();
  }
  next() {
    const k = TABS[this.tab];
    if (k === 'name') { if (this.nameOk()) this.finish(); else { play('error'); this.inp?.focus(); } return; }
    if (k === 'race') this.race = this.cursor;
    if (k === 'class') { if (this.weapon !== this.cursor) this.stance = 'base'; this.weapon = this.cursor; }
    if (!this.ready(this.tab)) return;
    this.tab++; this.cursor = TABS[this.tab] === 'class' ? this.weapon : TABS[this.tab] === 'stance' ? Math.max(0, this.stanceList().indexOf(this.stance)) : 0;
    if (TABS[this.tab] === 'name') setTimeout(() => this.inp?.focus(), 50);
    play('select'); this.refreshLook(); this.draw();
  }
  nameOk() { const n = this.name.trim(); return n.length >= 2 && n.length <= 16; }
  randomize() {
    const r = () => Math.floor(Math.random() * 1000);
    const d = this.data, P = d.palettes, S = d.styles, sex = r() % 2;
    this.race = r() % this.races.length;
    this.sel = { sex, build: r() % 3 ? 0 : r() % d.builds.length, skin: r() % 4, eyes: r() % 4 ? r() % 5 : r() % P.eyes.length, hair: r() % P.hair.length, cut: r() % S.cut.length, beard: sex || r() % 3 ? 0 : r() % S.beard.length, scar: r() % 3 ? 0 : r() % S.scar.length,
      paint: r() % 3 ? 0 : r() % S.paint.length, pcol: r() % P.paint.length, acc: r() % 2 ? 0 : r() % S.acc.length, shirt: r() % P.shirt.length, pants: r() % P.pants.length,
      outfit: r() % S.outfit.length, ocol: r() % P.outfit.length, arms: r() % S.arms.length, belt: r() % S.belt.length };
    this.sel.bcol = this.sel.hair; this.bcolOwn = false;
    play('stamp'); this.refreshLook(); this.draw();
  }

  update(input, dt) {
    if (!this.open) return false;
    this.t += dt; this.dt = dt;
    this.paint();
    const typing = document.activeElement === this.inp;
    if (typing) {
      if (input.wasPressed('Enter')) this.next();
      if (input.wasPressed('Escape')) { this.inp.blur(); this.tab = TABS.indexOf('stance'); this.cursor = Math.max(0, this.stanceList().indexOf(this.stance)); this.draw(); }
      return true;
    }
    const n = this.rows();
    if (n) {
      if (TABS[this.tab] === 'soul') { if (this.bond < 0 && input.wasPressed('KeyW', 'ArrowUp', 'KeyS', 'ArrowDown')) { this.cursor = (this.cursor + 3) % 6; this.hold = 0; this.auto = false; play('tick'); this.draw(); } }
      else if (input.wasPressed('KeyW', 'ArrowUp')) { this.cursor = (this.cursor + n - 1) % n; this.mark(); play('tick'); this.previewCursor(); }
      if (TABS[this.tab] !== 'soul' && input.wasPressed('KeyS', 'ArrowDown')) { this.cursor = (this.cursor + 1) % n; this.mark(); play('tick'); this.previewCursor(); }
    }
    if (TABS[this.tab] === 'soul') {
      const step = (d) => { if (this.bond >= 0) return; this.cursor = (this.cursor + d + ARCH.length) % ARCH.length; this.hold = 0; this.auto = false; play('tick'); this.draw(); };
      if (input.wasPressed('KeyA', 'ArrowLeft')) step(-1);
      if (input.wasPressed('KeyD', 'ArrowRight')) step(1);
      if (this.bond < 0) {   // przytrzymanie E / spacji / myszy: bohater wyciąga dłoń, po sekundzie bestia się odsłania
        const held = input.isDown('KeyE', 'Space') || this.mouseHold;
        if (held || this.auto) this.hold = Math.min(1, this.hold + dt / (this.auto && !held ? 1.4 : 1.0));
        else this.hold = Math.max(0, this.hold - dt * 1.6);
        if (this.hold >= 1) this.chooseBeast();
      }
    } else if (ROWS_BY[TABS[this.tab]]) {
      if (input.wasPressed('KeyA', 'ArrowLeft')) this.change(-1);
      if (input.wasPressed('KeyD', 'ArrowRight')) this.change(1);
    } else {
      if (input.wasPressed('KeyA', 'ArrowLeft')) this.turn(-1);
      if (input.wasPressed('KeyD', 'ArrowRight')) this.turn(1);
    }
    if (TABS[this.tab] === 'soul' && input.wasPressed('KeyC')) this.setVar((this.bvar[ARCH[this.cursor]] || 0) + 1);
    if (input.wasPressed('KeyR') && TABS[this.tab] !== 'soul') this.randomize();
    if (input.wasPressed('KeyQ')) this.go(this.tab - 1);
    if (input.wasPressed('KeyZ')) this.go(this.tab + 1);
    for (let i = 0; i < Math.min(9, n); i++) if (input.wasPressed(`Digit${i + 1}`)) { this.cursor = i; if (TABS[this.tab] === 'soul') { if (this.bond < 0) { this.hold = 0; this.auto = false; play('tick'); this.draw(); } } else this.activate(); }
    if (input.wasPressed('KeyE', 'Enter', 'Space')) { if (TABS[this.tab] === 'soul') { if (this.bond >= 0) this.next(); } else if (ROWS_BY[TABS[this.tab]]) this.next(); else this.activate(); }
    if (input.wasPressed('Escape')) {
      if (TABS[this.tab] === 'soul' && this.bond >= 0) { this.bond = -1; this.hold = 0; this.auto = false; this.reveal = 0; this.draw(); }
      else if (this.tab > 0) { this.tab--; this.cursor = TABS[this.tab] === 'class' ? this.weapon : TABS[this.tab] === 'stance' ? Math.max(0, this.stanceList().indexOf(this.stance)) : 0; this.draw(); }
    }
    return true;
  }
  previewCursor() {   // najechanie na broń/rasę pokazuje podgląd od razu
    const k = TABS[this.tab];
    if (k === 'class') { this.weapon = this.cursor; this.stance = 'base'; this.refreshLook(); this.draw(true); }
    if (k === 'stance') { const id = this.stanceList()[this.cursor]; if (!this.stanceLocked(id)) this.stance = id; this.draw(true); }
    if (k === 'race') { this.race = this.cursor; this.sel.skin = 0; this.sel.hair = this.data.races[this.raceId()].hair ?? this.sel.hair; if (!this.bcolOwn) this.sel.bcol = this.sel.hair; this.sel.beard = this.data.races[this.raceId()].beard ?? 0; this.refreshLook(); this.draw(true); }
  }

  finish() {
    const w = this.weaponDef(), r = this.raceId(), rd = this.data.races[r], cd = this.data.classes[w.cls];
    const attrs = {};
    for (const a of ATTRS) attrs[a] = BASE_ATTR + (rd.mods[a] || 0);   // premia klasy tylko z preferowaną bronią (c.pref)
    const eq = {}; for (const id of w.items) { const it = this.items[id]; if (it) eq[it.slot === 'offhand' ? 'offhand' : 'weapon'] = id; }
    play('stamp');
    this.onDone({ name: this.name.trim(), race: r, cls: w.cls, attrs, look: this.appearance(), equip: eq, pref: { wtype: w.wtype, weapon: w.id, mods: { ...cd.mods } }, beast: BEASTS_ON ? { arch: this.archetype(), rarity: this.rollRarity(), color: this.bvar[this.archetype()] || 0, style: beastStyle(this.archetype(), this.bvar[this.archetype()] || 0) } : null, axes: this.scores() });
    this.hide();
  }
  rollRarity() {
    let x = Math.random() * 100;
    for (const [k, v] of Object.entries(this.data.rarity)) { if ((x -= v) < 0) return k; }
    return 'common';
  }

  // ---- rysowanie
  setVar(v) { const id = ARCH[this.cursor], n = (VARIANTS[id] || []).length; if (!n) return; this.bvar[id] = ((v % n) + n) % n; play('tick'); this.draw(); }
  chooseBeast() {
    this.bond = this.cursor; this.hold = 1; this.auto = false; this.flash = 1; this.reveal = 0; play('stamp'); this.draw();
  }
  paintBond() {
    const cx = this.stage.getContext('2d'), t = this.t, dt = this.dt || 0.016, g = (v) => Math.round(v);
    cx.imageSmoothingEnabled = false; cx.clearRect(0, 0, SW, SH);
    this.reveal = Math.min(1, this.reveal + dt * 1.1); this.flash = Math.max(0, this.flash - dt * 1.4);
    const fog = (a, y0, k, sp, col) => {   // pasy mgły: bloki 4 px przesuwane powoli, jedna warstwa = jedno przesunięcie
      cx.fillStyle = col;
      for (let i = 0; i < 9; i++) { const x = ((i * 53 + t * sp * 6) % (SW + 60)) - 30, y = y0 + Math.sin(t * 0.3 * k + i * 1.7) * 3 + (i % 3) * 5, w = 40 + (i * 17) % 30;
        cx.globalAlpha = a * (0.7 + 0.3 * Math.sin(t * 0.5 + i)); cx.fillRect(g(x / 2) * 2, g(y / 2) * 2, w, 5); cx.fillRect(g((x + 8) / 2) * 2, g(y / 2) * 2 - 3, w - 16, 3); }
      cx.globalAlpha = 1;
    };
    { const gr = cx.createLinearGradient(0, 40, 0, SH); gr.addColorStop(0, 'rgba(40,30,90,0)'); gr.addColorStop(0.45, 'rgba(40,30,90,.3)'); gr.addColorStop(1, 'rgba(40,30,90,.1)'); cx.fillStyle = gr; cx.fillRect(0, 40, SW, SH - 40); }
    fog(0.16, 70, 1, 1, '#7d6ad0'); fog(0.14, 104, 1.3, -1.4, '#8f84dc'); fog(0.12, 140, 1.1, 1.2, '#8f84dc');
    // cień pod bestiami i światło wybranej
    ARCH.forEach((id, i) => {
      const [bx, by] = BEAST_POS[i], sel = i === this.cursor, chosen = this.bond === i, gone = this.bond >= 0 && !chosen;
      const art = beastArt(id, Math.floor(t * 2.4 + i * 0.9) % 4, this.bvar[id] || 0), blink = !chosen && (t * 0.8 + i * 1.7) % 4.3 < 0.13;
      const hop = chosen ? -Math.abs(Math.sin(Math.min(this.reveal, 1) * Math.PI * 2)) * 4 : 0;
      const bob = g(Math.sin(t * 1.7 + i * 1.3) * 0.7 + 0.5);
      cx.globalAlpha = gone ? 0.35 : 1;
      // aura: poświata w kolorze oczu za bestią (słaba we mgle, mocna po najechaniu i po więzi), cień i krąg run pod łapami
      { const ga = gone ? 0.05 : chosen ? 0.34 : sel ? 0.2 + 0.05 * Math.sin(t * 3) : 0.07, gr = cx.createRadialGradient(bx, by - 28, 3, bx, by - 28, 46);
        gr.addColorStop(0, art.eyeCol); gr.addColorStop(1, 'rgba(0,0,0,0)'); cx.globalAlpha = ga * (gone ? 1 : 1); cx.fillStyle = gr; cx.fillRect(bx - 48, by - 76, 96, 96); cx.globalAlpha = gone ? 0.35 : 1; }
      cx.fillStyle = 'rgba(8,6,24,.55)'; cx.beginPath(); cx.ellipse(bx, by + 1, 28, 5.5, 0, 0, 7); cx.fill();
      if ((sel || chosen) && !gone) {
        cx.fillStyle = `rgba(190,170,255,${chosen ? 0.2 : 0.1 + 0.04 * Math.sin(t * 4)})`; cx.beginPath(); cx.ellipse(bx, by + 1, 36, 8, 0, 0, 7); cx.fill();
        cx.fillStyle = art.eyeCol; cx.globalAlpha = chosen ? 0.9 : 0.55;
        for (let r = 0; r < 20; r++) { const an = t * (chosen ? 0.9 : 0.5) + r * 0.314; cx.fillRect(g(bx + Math.cos(an) * 38), g(by + 1 + Math.sin(an) * 8.4), 1, 1); }
        cx.globalAlpha = gone ? 0.35 : 1;
      }
      const x0 = g(bx - 42), y0 = g(by - 62 + hop);
      cx.drawImage(art.sil, x0, y0 + (chosen ? 0 : bob));
      if (chosen) {   // odsłanianie: ditheringiem 4x4 od światła do koloru
        const bay = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], tmp = this.bondTmp || (this.bondTmp = document.createElement('canvas'));
        tmp.width = BW; tmp.height = BH; const tc = tmp.getContext('2d'); tc.drawImage(art.full, 0, 0);
        const im = tc.getImageData(0, 0, BW, BH), r = this.reveal * 17;
        for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) if (bay[(y & 3) * 4 + (x & 3)] >= r) im.data[(y * BW + x) * 4 + 3] = 0;
        tc.putImageData(im, 0, 0); cx.drawImage(tmp, x0, y0);
      }
      // oczy świecą we mgle: najechana mocniej, wybrana pulsuje, reszta ledwie
      const eyeA = blink ? 0 : chosen ? 1 : gone ? 0.15 : sel ? 0.85 + 0.15 * Math.sin(t * 5) : 0.22 + 0.12 * Math.sin(t * 1.3 + i * 2);
      if (!(chosen && this.reveal > 0.95)) { cx.globalAlpha = eyeA; cx.fillStyle = art.eyeCol; for (const [ex, ey] of art.eyes) cx.fillRect(x0 + ex, y0 + ey + (chosen ? 0 : bob), art.eyeSize, art.eyeSize); }
      else { cx.globalAlpha = 1; cx.fillStyle = art.eyeCol; for (const [ex, ey] of art.eyes) cx.fillRect(x0 + ex, y0 + ey, art.eyeSize, art.eyeSize); }
      cx.globalAlpha = 1;
    });
    fog(0.12, 160, 0.8, 1.8, '#a89ae8');
    // bohater (od tyłu), podchodzi do wybranej bestii proporcjonalnie do przytrzymania
    const [tx, ty] = BEAST_POS[this.bond >= 0 ? this.bond : this.cursor], k = this.bond >= 0 ? 0.8 : 0.42 + 0.42 * this.hold;
    const gx = 160 + (tx - 160) * k, gy = 208 + (ty + 30 - 208) * k;
    const mv = Math.hypot(gx - this.hx, gy - this.hy); this.hx += (gx - this.hx) * Math.min(1, dt * 3.2); this.hy += (gy - this.hy) * Math.min(1, dt * 3.2);
    const A = this.hero.anims, face = this.hx < tx - 3 ? 'right' : this.hx > tx + 3 ? 'left' : 'up';
    const an = (A[face] || A.up), sheet = (mv > 0.7 && an.walk) ? an.walk : an.idle, fr = sheet[Math.floor(t * (mv > 0.7 ? 14 : 3.2)) % sheet.length];
    cx.fillStyle = 'rgba(8,6,24,.5)'; cx.beginPath(); cx.ellipse(this.hx, this.hy, 8, 2.4, 0, 0, 7); cx.fill();
    cx.drawImage(fr, g(this.hx - fr.width / 2), g(this.hy - fr.height + 3));
    // pasek wyciągnięcia dłoni
    if (this.bond < 0 && this.hold > 0) { const w = 36, x = g(this.hx - w / 2), y = g(this.hy + 6); cx.fillStyle = 'rgba(10,8,30,.8)'; cx.fillRect(x - 1, y - 1, w + 2, 5); cx.fillStyle = '#e8c870'; cx.fillRect(x, y, g(w * this.hold), 3); cx.fillStyle = '#fff4c0'; cx.fillRect(x, y, g(w * this.hold), 1); }
    if (this.flash > 0) { cx.fillStyle = `rgba(255,244,210,${this.flash * 0.5})`; cx.fillRect(0, 0, SW, SH); }
    fog(0.1, 200, 0.6, -2.2, '#b8acf0');
  }
  paint() {   // podgląd: od zakładki Postawa bohater stoi w wybranej postawie z bronią (jak w grze, combat_fx.compose)
    const bond = TABS[this.tab] === 'soul';
    this.mid.classList.toggle('bond', bond);
    if (bond) { this.faceBox.classList.remove('on'); this.paintBond(); return; }
    const dir = DIRS[this.dir], i = Math.floor(this.t * 1.6);
    const cx = this.canvas.getContext('2d');
    const showSt = TABS.indexOf('stance') <= this.tab && this.stance !== 'base' && this.hero.stance && this.hero.stance[dir] && this.hero.stance[dir][this.stance];
    const want = showSt ? 60 : 24, wantH = showSt ? 60 : 40;   // z bronią: kadr 60x60, stopy w (30, 52)
    if (this.canvas.width !== want) { this.canvas.width = want; this.canvas.height = wantH; this.canvas.classList.toggle('wide', !!showSt); }
    cx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    if (showSt) {
      const S = this.hero.stance[dir][this.stance], fr = S.idle[i % S.idle.length];
      cx.drawImage(compose(fr.img, { foot: this.hero.foot, facing: dir, hand: fr.hand, hold: { kind: this.swingOf(), ang: S.ang, behind: S.behind } }), 30 - MARGIN - this.hero.foot.x, 52 - MARGIN - this.hero.foot.y);
      return;
    }
    const sheet = this.hero.anims[dir].idle, f = sheet[i % sheet.length];
    cx.drawImage(f, 0, 0);
    const showFace = ['look', 'outfit'].includes(TABS[this.tab]);
    this.faceBox.classList.toggle('on', showFace);
    if (showFace) {   // twarz zawsze od przodu (tam widać oczy i blizny), bez kołysania oddechu
      const fc = this.face.getContext('2d'), ff = this.hero.anims.down.idle[0];
      fc.clearRect(0, 0, 16, 16); fc.drawImage(ff, 4, 3, 16, 16, 0, 0, 16, 16);
    }
  }
  mark() {
    this.left.querySelectorAll('[data-i]').forEach((li) => li.classList.toggle('sel', +li.dataset.i === this.cursor));
  }
  draw() {
    const k = TABS[this.tab];
    this.titleEl.textContent = t('creator.title'); this.voice.textContent = t('creator.voice');
    this.tabsEl.innerHTML = '';
    TABS.forEach((id, i) => { const b = h('span', `cr-tab${i === this.tab ? ' on' : ''}${i > this.tab && !this.ready(this.tab) ? ' off' : ''}`, `${i + 1} ${t('creator.tab.' + id)}`); b.dataset.tab = i; this.tabsEl.appendChild(b); });
    this.left.innerHTML = ''; this.right.innerHTML = '';
    const L = this.left, R = this.right, d = this.data;
    const li = (txt, i, cls) => { const e = h('div', `cr-li ${cls || ''}`, txt); e.dataset.i = i; return e; };
    if (k === 'race') {
      L.appendChild(h('div', 'cr-h', t('creator.tab.race')));
      this.races.forEach((r, i) => L.appendChild(li(`${i + 1}. ${t('race.' + r)}`, i, i === this.race ? 'cur' : '')));
      L.append(h('div', 'cr-h2', t('creator.lore')), h('p', 'cr-p', t(`race.${this.races[this.cursor]}.lore`)));
      const r = this.races[this.cursor], rd = d.races[r];
      R.append(h('div', 'cr-h', t('race.' + r)), h('p', 'cr-p', t(`race.${r}.desc`)), h('div', 'cr-sub', t(rd.skill)), h('div', 'cr-h2', t('creator.bonus')), this.mods(rd.mods), this.statBlock());
    } else if (ROWS_BY[k]) {
      L.appendChild(h('div', 'cr-h', t('creator.tab.' + k)));
      const GROUP = { sex: 'creator.g.body', hair: 'creator.g.hair', scar: 'creator.g.face', shirt: 'creator.g.clothes', outfit: 'creator.g.cover' };
      ROWS_BY[k].forEach((row, i) => {
        if (GROUP[row]) L.appendChild(h('div', 'cr-h2 cr-grp', t(GROUP[row])));
        const e = li('', i, 'cr-row'); e.append(h('span', 'cr-lab', t('creator.' + row)), ...this.swatches(row, i)); L.appendChild(e);
      });
      R.append(h('div', 'cr-h', t('creator.tab.' + k)), h('p', 'cr-p', t(k === 'outfit' ? 'creator.outfitnote' : 'creator.rand')), h('p', 'cr-p cr-dim', '◀ ▶ A/D'), this.statBlock());
    } else if (k === 'stance') {
      L.appendChild(h('div', 'cr-h', t('creator.tab.stance')));
      L.appendChild(h('p', 'cr-p cr-dim', t('creator.stancenote')));
      const wt = this.weaponDef().wtype;
      this.stanceList().forEach((id, i) => {
        const lock = this.stanceLocked(id), nm = id === 'base' ? t('stance.base.' + (d.poses[wt] || 'guard')) : t('stance.' + id);
        L.appendChild(li(`${i + 1}. ${nm}${lock ? ' ' + t('stance.locked') : ''}`, i, `${id === this.stance ? 'cur' : ''}${lock ? ' cr-lock' : ''}`));
      });
      const id = this.stanceList()[this.cursor] || 'base', lock = this.stanceLocked(id);
      R.append(h('div', 'cr-h', id === 'base' ? t('stance.base.' + (d.poses[wt] || 'guard')) : t('stance.' + id)), h('p', 'cr-p', t(id === 'base' ? 'stance.base.desc' : `stance.${id}.desc`)));
      if (lock) R.appendChild(h('div', 'cr-sub', `${t('stance.unlock')}: ${t('feat.' + STANCE_UNLOCK[id])}`));
      R.append(h('p', 'cr-p cr-dim', t('creator.stancelater')), this.statBlock());
    } else if (k === 'soul') {
      const a = ARCH[this.cursor], got = this.bond >= 0;
      L.appendChild(h('div', 'cr-h', t('creator.tab.soul')));
      L.appendChild(h('p', 'cr-p cr-dim', t(got ? 'creator.bonddone' : 'creator.bondhint')));
      ARCH.forEach((id, i) => L.appendChild(li(`${i + 1}. ${got ? (i === this.bond ? t('beast.' + id + '.species') : '···') : t('beast.' + id)}`, i, i === this.bond ? 'cur' : '')));
      { const cur = this.bvar[a] || 0, row = h('div', 'cr-row');
        row.append(h('span', 'cr-lab', t('creator.beastcol')));
        (VARIANTS[a] || []).forEach((vr, j) => { const [c1, c2] = beastColors(a, j), sw = h('i', `cr-sw${j === cur ? ' on' : ''}`); sw.style.background = `linear-gradient(135deg, ${c1} 50%, ${c2} 50%)`; sw.dataset.var = j; sw.title = t(`beast.${a}.v${j}`); row.appendChild(sw); });
        row.appendChild(h('span', 'cr-dim', ' ' + t(`beast.${a}.v${cur}`) + ((VARIANTS[a] || []).length > 1 ? ' (C)' : ''))); L.appendChild(row);
        const st = h('div', 'cr-row'); st.append(h('span', 'cr-lab', t('creator.beaststyle'))); beastStyle(a, cur).forEach((el) => st.appendChild(h('span', 'cr-mod up', t('elem.' + el)))); L.appendChild(st); }
      L.append(h('p', 'cr-q', t(got ? `beast.${a}.lore` : `beast.${a}.omen`)));
      R.append(h('div', 'cr-h', t('beast.' + a)), h('div', 'cr-sub', got && this.bond === this.cursor ? t(`beast.${a}.species`) : t('creator.bondunknown')), h('p', 'cr-p', t(`beast.${a}.desc`)), this.statBlock());
    } else if (k === 'class') {
      L.appendChild(h('div', 'cr-h', t('creator.tab.class')));
      L.appendChild(h('p', 'cr-p cr-dim', t('creator.stand')));
      L.appendChild(h('p', 'cr-p', t('creator.prefnote')));
      d.weapons.forEach((w, i) => L.appendChild(li(`${i + 1}. ${t('creator.w.' + w.id)}${w.items.length ? '' : ' ' + t('creator.noweapon')}`, i, i === this.weapon ? 'cur' : '')));
      const w = d.weapons[this.cursor], cd = d.classes[w.cls];
      R.append(h('div', 'cr-h', t('cls.' + w.cls)), h('p', 'cr-p', t(`cls.${w.cls}.desc`)), h('div', 'cr-sub', `${t('creator.prefbonus')}: ${t('wtype.' + w.wtype)}`), this.mods(cd.mods),
        ...[0, 1, 2].map((i) => h('div', 'cr-skill', '◆ ' + t(`cls.${w.cls}.skill${i}`))), this.statBlock());
    } else {
      const w = this.weaponDef();
      L.append(h('div', 'cr-h', t('creator.nameval')));
      const inp = h('input', 'cr-name'); inp.maxLength = 16; inp.placeholder = t('creator.nameph'); inp.value = this.name;
      inp.addEventListener('input', () => { this.name = inp.value; });
      L.appendChild(inp); this.inp = inp;
      R.append(h('div', 'cr-h', this.name.trim() || '…'), h('div', 'cr-sub', `${t('race.' + this.raceId())} · ${t('cls.' + w.cls)}`),
        ...(BEASTS_ON ? [h('p', 'cr-p', `${t('beast.' + this.archetype())}: ${t('beast.' + this.archetype() + '.species')}`)] : []), this.statBlock());
    }
    this.foot.innerHTML = '';
    const b = h('button', 'cr-btn', k === 'name' ? t('creator.done') : t('creator.next'));
    if (!this.ready(this.tab)) b.classList.add('off');
    this.foot.appendChild(b);
    this.hint.textContent = t('creator.hint');
    this.mark();
  }
  statChar() {   // podgląd postaci startowej: baza + rasa, premia klasy tylko z preferowaną bronią
    const w = this.weaponDef(), rd = this.data.races[this.raceId()], cd = this.data.classes[w.cls];
    const attrs = {}; for (const a of ATTRS) attrs[a] = BASE_ATTR + (rd.mods[a] || 0);
    const flags = { char: { attrs, race: this.raceId(), level: 1, equip: { chest: 'linen_shirt', legs: 'wool_trousers', boots: 'leather_boots', ...this.equipPreview() }, pref: { wtype: w.wtype, mods: cd.mods } } };
    return ensureChar(flags);
  }
  statBlock() {
    const showPref = ['class', 'stance', 'name'].includes(TABS[this.tab]);
    const box = h('div', 'cr-stats'), c = this.statChar(), w = this.weaponDef(), cd = this.data.classes[w.cls], rd = this.data.races[this.raceId()];
    box.appendChild(h('div', 'cr-h2', t('creator.sheet')));
    const d = derived(c), d0 = derived({ ...c, pref: null });
    for (const a of ATTRS) {
      const r = rd.mods[a] || 0, p = cd.mods[a] || 0, row = h('div', 'cr-st');
      const ic = h('span', 'cr-ic'); ic.appendChild(icon(`attr_${a}`, 2));
      const pips = h('span', 'cr-pips'), base = BASE_ATTR + Math.min(0, r);
      for (let k = 0; k < 10; k++) pips.appendChild(h('i', k < base ? 'b' : k < c.attrs[a] ? 'r' : (showPref && k < c.attrs[a] + p) ? 'p' : ''));
      row.append(ic, h('span', 'cr-sk', t('attr.' + a)), pips, h('b', 'cr-sv', String(c.attrs[a])));
      if (r) row.appendChild(h('span', `cr-mod ${r > 0 ? 'up' : 'dn'}`, `${r > 0 ? '+' : ''}${r}`));
      if (p && showPref) row.appendChild(h('span', 'cr-mod pref', `${t('creator.prefbonus')}: +${p}`));
      box.appendChild(row);
    }
    const hp = h('div', 'cr-st cr-dim cr-ders');
    [['hp', d0.hp], ['mana', d0.mana], ['sta', d0.stamina], ['carry', d0.carry]].forEach(([k, v], i) => { const e = h('span', 'cr-der cr-der-' + k); e.append(h('em', null, t('creator.' + k)), h('b', null, ' ' + v)); if (i) hp.append(h('span', 'cr-dot', ' · ')); hp.appendChild(e); });
    box.appendChild(hp);
    return box;
  }
  mods(m) {
    const w = h('div', 'cr-mods');
    const ks = Object.keys(m);
    if (!ks.length) w.appendChild(h('span', 'cr-dim', '—'));
    for (const k of ks) w.appendChild(h('span', `cr-mod ${m[k] > 0 ? 'up' : 'dn'}`, `${t('attr.' + k)} ${m[k] > 0 ? '+' : ''}${m[k]}`));
    return w;
  }
  swatches(row, i) {
    const p = this.data.palettes;
    if (STYLE.includes(row) || TEXTROW[row]) {
      const lab = TEXTROW[row] ? t(`creator.${row}.${this.data[TEXTROW[row]][this.sel[row]] || 'normal'}`) : t(`style.${row}.${this.sel[row]}`);
      const b = h('b', 'cr-opt', `◀ ${lab} ▶`); b.dataset.sw = (this.sel[row] + 1) % this.rowLen(row); return [b];
    }
    const pal = PAL[row];
    const list = row === 'skin' ? this.skinList().map((s) => rgb(s.ramp[2])) : (pal === 'hair' || pal === 'paint' || pal === 'outfit') ? p[pal].map((s) => rgb(s.ramp[2]))
      : pal === 'eyes' ? p.eyes.map((s) => rgb(s.ramp[1]))
      : p[row].map((id) => rgb((this.gear.meta?.ramps?.[id] || [[120, 120, 120], [120, 120, 120], [120, 120, 120]])[2]));
    return list.map((c, j) => { const s = h('i', `cr-sw${j === this.sel[row] ? ' on' : ''}`); s.style.background = c; s.dataset.sw = j; return s; });
  }
}
