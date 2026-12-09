// Kreator postaci w Zasłonie Próżni (koncepcja A + scenki zamiast ankiety + broń jako wybór klasy).
// Zakładki: Rasa, Wygląd, Dusza (5 scenek -> archetyp bestii), Klasa (broń ze stojaka), Imię.
// Dane: data/creator.json (rasy, klasy, palety, sceny, bronie). Wyjście: flags.char (race, cls, look, beast, axes, name, equip).
import { t } from '../core/i18n.js';
import { play } from './sfx.js';
import { lookOf } from '../gfx/gear.js';
import { ATTRS, BASE_ATTR, derived, ensureChar, itemWeight } from '../world/character.js';

const TABS = ['race', 'look', 'soul', 'class', 'name'];
const ROWS = ['skin', 'hair', 'cut', 'beard', 'bcol', 'scar', 'shirt', 'pants'];
const STYLE = ['cut', 'beard', 'scar'];
const DIRS = ['down', 'right', 'up', 'left'];
const ARCH = ['predator', 'guardian', 'scout', 'trickster', 'healer', 'seeker'];

export async function loadCreatorData() {
  return (await fetch('data/creator.json')).json();
}
export function creatorRamps(data) {   // { id: [[r,g,b]...] } do Gear.addRamps
  const m = {};
  for (const list of Object.values(data.palettes.skin)) for (const p of list) m[p.id] = p.ramp;
  for (const p of data.palettes.hair) m[p.id] = p.ramp;
  return m;
}
const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
const h = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

export class Creator {
  constructor({ data, gear, hero, items, onDone }) {
    Object.assign(this, { data, gear, hero, items, onDone });
    this.el = document.getElementById('creator');
    this.open = false;
    this.races = Object.keys(data.races);
    this.reset();
    this.build();
  }

  reset() {
    this.tab = 0; this.cursor = 0; this.dir = 0; this.t = 0;
    this.race = 0; this.sel = { skin: 0, hair: 1, cut: 0, beard: 0, bcol: 1, scar: 0, shirt: 0, pants: 0 }; this.bcolOwn = false;
    this.answers = []; this.weapon = 1; this.name = ''; this.scene = 0;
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
    this.mid.append(this.canvas, this.pedestal, h('div', 'cr-turn'));
    this.foot = h('div', 'cr-foot');
    this.el.append(this.head, this.left, this.mid, this.right, this.foot, this.hint);
    this.left.addEventListener('mousemove', (e) => { const li = e.target.closest('[data-i]'); if (li && this.open && +li.dataset.i !== this.cursor) { this.cursor = +li.dataset.i; this.mark(); play('tick'); } });
    this.left.addEventListener('click', (e) => {
      const li = e.target.closest('[data-i]'); if (!li || !this.open) return;
      const sw = e.target.closest('[data-sw]');
      this.cursor = +li.dataset.i; if (sw) this.change(+sw.dataset.sw, true); else this.activate();
    });
    this.tabsEl.addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) this.go(+b.dataset.tab); });
    this.mid.addEventListener('click', () => this.turn(1));
    this.foot.addEventListener('click', (e) => { if (e.target.closest('button')) this.next(); });
  }

  // ---- stan pochodny
  raceId() { return this.races[this.race]; }
  skinList() { return this.data.palettes.skin[this.raceId()]; }
  appearance() {
    const p = this.data.palettes;
    return { skin: this.skinList()[this.sel.skin % this.skinList().length].id, hair: p.hair[this.sel.hair].id, beard: p.hair[this.sel.bcol].id, mods: [...this.data.races[this.raceId()].mods_gear, ...STYLE.map((k) => this.data.styles[k][this.sel[k]]).filter(Boolean)], shirt: p.shirt[this.sel.shirt], pants: p.pants[this.sel.pants] };
  }
  weaponDef() { return this.data.weapons[this.weapon]; }
  scores() {
    const sc = Object.fromEntries(ARCH.map((a) => [a, 0]));
    this.answers.forEach((a, i) => { const o = this.data.scenes[i].opts[a]; for (const [k, v] of Object.entries(o)) sc[k] += v; });
    return sc;
  }
  archetype() { const sc = this.scores(); let best = ARCH[0]; for (const a of ARCH) if (sc[a] > sc[best]) best = a; return best; }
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
  go(i) { if (i < 0 || i >= TABS.length || i === this.tab) return; if (i > this.tab + 1 && !this.ready(this.tab)) return; this.tab = i; this.cursor = TABS[i] === 'class' ? this.weapon : 0; play('select'); this.draw(); }
  ready(tab) { return TABS[tab] !== 'soul' || this.answers.length >= 5; }
  turn(d) { this.dir = (this.dir + d + 4) % 4; play('tick'); }
  rows() {
    const k = TABS[this.tab];
    if (k === 'race') return this.races.length;
    if (k === 'look') return ROWS.length;
    if (k === 'soul') return this.answers.length >= 5 ? 0 : 3;
    if (k === 'class') return this.data.weapons.length;
    return 0;
  }
  change(d, abs) {   // zmiana wartości w zakładce Wygląd (d = kierunek lub, gdy abs, numer próbki)
    if (TABS[this.tab] !== 'look') return;
    const row = ROWS[this.cursor], len = row === 'skin' ? this.skinList().length : STYLE.includes(row) ? this.data.styles[row].length : this.data.palettes[row === 'bcol' ? 'hair' : row].length;
    if (row === 'bcol') this.bcolOwn = true;
    this.sel[row] = abs ? d : (this.sel[row] + d + len) % len;
    if (row === 'hair' && !this.bcolOwn) this.sel.bcol = this.sel.hair;
    play('tick'); this.refreshLook(); this.draw();
  }
  activate() {
    const k = TABS[this.tab];
    play('select');
    if (k === 'race' || k === 'class') this.next();
    else if (k === 'soul') {
      if (this.answers.length < 5) { this.answers.push(this.cursor); this.cursor = 0; if (this.answers.length >= 5) play('stamp'); this.draw(); }
    } else this.next();
  }
  next() {
    const k = TABS[this.tab];
    if (k === 'name') { if (this.nameOk()) this.finish(); else { play('error'); this.inp?.focus(); } return; }
    if (k === 'race') this.race = this.cursor;
    if (k === 'class') this.weapon = this.cursor;
    if (!this.ready(this.tab)) return;
    this.tab++; this.cursor = TABS[this.tab] === 'class' ? this.weapon : 0;
    if (TABS[this.tab] === 'name') setTimeout(() => this.inp?.focus(), 50);
    play('select'); this.refreshLook(); this.draw();
  }
  nameOk() { const n = this.name.trim(); return n.length >= 2 && n.length <= 16; }
  randomize() {
    const r = () => Math.floor(Math.random() * 1000);
    this.race = r() % this.races.length; this.sel = { skin: r() % 4, hair: r() % this.data.palettes.hair.length, cut: r() % this.data.styles.cut.length, beard: r() % 3 ? 0 : r() % this.data.styles.beard.length, scar: r() % 3 ? 0 : r() % this.data.styles.scar.length, shirt: r() % this.data.palettes.shirt.length, pants: r() % this.data.palettes.pants.length };
    this.sel.bcol = this.sel.hair; this.bcolOwn = false;
    play('stamp'); this.refreshLook(); this.draw();
  }

  update(input, dt) {
    if (!this.open) return false;
    this.t += dt;
    this.paint();
    const typing = document.activeElement === this.inp;
    if (typing) {
      if (input.wasPressed('Enter')) this.next();
      if (input.wasPressed('Escape')) { this.inp.blur(); this.tab = 3; this.cursor = this.weapon; this.draw(); }
      return true;
    }
    const n = this.rows();
    if (n) {
      if (input.wasPressed('KeyW', 'ArrowUp')) { this.cursor = (this.cursor + n - 1) % n; this.mark(); play('tick'); this.previewCursor(); }
      if (input.wasPressed('KeyS', 'ArrowDown')) { this.cursor = (this.cursor + 1) % n; this.mark(); play('tick'); this.previewCursor(); }
    }
    if (TABS[this.tab] === 'look') {
      if (input.wasPressed('KeyA', 'ArrowLeft')) this.change(-1);
      if (input.wasPressed('KeyD', 'ArrowRight')) this.change(1);
    } else {
      if (input.wasPressed('KeyA', 'ArrowLeft')) this.turn(-1);
      if (input.wasPressed('KeyD', 'ArrowRight')) this.turn(1);
    }
    if (input.wasPressed('KeyR')) this.randomize();
    if (input.wasPressed('KeyQ')) this.go(this.tab - 1);
    if (input.wasPressed('KeyZ')) this.go(this.tab + 1);
    for (let i = 0; i < Math.min(9, n); i++) if (input.wasPressed(`Digit${i + 1}`)) { this.cursor = i; this.activate(); }
    if (input.wasPressed('KeyE', 'Enter', 'Space')) { if (TABS[this.tab] === 'soul' && this.answers.length >= 5) this.next(); else if (TABS[this.tab] === 'look') this.next(); else this.activate(); }
    if (input.wasPressed('Escape')) {
      if (TABS[this.tab] === 'soul' && this.answers.length) { this.answers.pop(); this.draw(); }
      else if (this.tab > 0) { this.tab--; this.cursor = TABS[this.tab] === 'class' ? this.weapon : 0; this.draw(); }
    }
    return true;
  }
  previewCursor() {   // najechanie na broń/rasę pokazuje podgląd od razu
    const k = TABS[this.tab];
    if (k === 'class') { this.weapon = this.cursor; this.refreshLook(); this.draw(true); }
    if (k === 'race') { this.race = this.cursor; this.sel.skin = 0; this.sel.hair = this.data.races[this.raceId()].hair ?? this.sel.hair; if (!this.bcolOwn) this.sel.bcol = this.sel.hair; this.sel.beard = this.data.races[this.raceId()].beard ?? 0; this.refreshLook(); this.draw(true); }
  }

  finish() {
    const w = this.weaponDef(), r = this.raceId(), rd = this.data.races[r], cd = this.data.classes[w.cls];
    const attrs = {};
    for (const a of ATTRS) attrs[a] = BASE_ATTR + (rd.mods[a] || 0);   // premia klasy tylko z preferowaną bronią (c.pref)
    const eq = {}; for (const id of w.items) { const it = this.items[id]; if (it) eq[it.slot === 'offhand' ? 'offhand' : 'weapon'] = id; }
    play('stamp');
    this.onDone({ name: this.name.trim(), race: r, cls: w.cls, attrs, look: this.appearance(), equip: eq, pref: { wtype: w.wtype, weapon: w.id, mods: { ...cd.mods } }, beast: { arch: this.archetype(), rarity: this.rollRarity() }, axes: this.scores() });
    this.hide();
  }
  rollRarity() {
    let x = Math.random() * 100;
    for (const [k, v] of Object.entries(this.data.rarity)) { if ((x -= v) < 0) return k; }
    return 'common';
  }

  // ---- rysowanie
  paint() {
    const sheet = this.hero.anims[DIRS[this.dir]].idle, f = sheet[Math.floor(this.t * 1.6) % sheet.length];
    const cx = this.canvas.getContext('2d'); cx.clearRect(0, 0, 24, 40); cx.drawImage(f, 0, 0);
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
    } else if (k === 'look') {
      L.appendChild(h('div', 'cr-h', t('creator.tab.look')));
      ROWS.forEach((row, i) => {
        const e = li('', i); e.append(h('span', 'cr-lab', t('creator.' + row)), ...this.swatches(row, i)); L.appendChild(e);
      });
      R.append(h('div', 'cr-h', t('creator.tab.look')), h('p', 'cr-p', t('creator.rand')), h('p', 'cr-p cr-dim', '◀ ▶ A/D'), this.statBlock());
    } else if (k === 'soul') {
      L.appendChild(h('div', 'cr-h', t('creator.scene', { n: Math.min(this.answers.length + 1, 5) })));
      if (this.answers.length < 5) {
        const s = this.answers.length;
        L.appendChild(h('p', 'cr-q', t(`creator.s${s + 1}.q`)));
        for (let j = 0; j < 3; j++) L.appendChild(li(`${j + 1}. ${t(`creator.s${s + 1}.o${j}`)}`, j));
        R.append(h('div', 'cr-h', t('creator.tab.soul')), h('p', 'cr-p cr-dim', this.answers.map((_, i) => '◆').join(' ') + ' ' + '◇ '.repeat(5 - this.answers.length)), this.statBlock());
      } else {
        const a = this.archetype();
        L.append(h('p', 'cr-q', t('creator.verdict')), h('p', 'cr-p', t(`beast.${a}.lore`)));
        R.append(h('div', 'cr-h', t('beast.' + a)), h('div', 'cr-sub', t(`beast.${a}.species`)), h('p', 'cr-p', t(`beast.${a}.desc`)), this.statBlock());
      }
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
        h('p', 'cr-p', `${t('beast.' + this.archetype())}: ${t('beast.' + this.archetype() + '.species')}`), this.statBlock());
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
    const showPref = ['class', 'name'].includes(TABS[this.tab]);
    const box = h('div', 'cr-stats'), c = this.statChar(), w = this.weaponDef(), cd = this.data.classes[w.cls], rd = this.data.races[this.raceId()];
    box.appendChild(h('div', 'cr-h2', t('creator.sheet')));
    const d = derived(c), d0 = derived({ ...c, pref: null });
    for (const a of ATTRS) {
      const r = rd.mods[a] || 0, p = cd.mods[a] || 0, row = h('div', 'cr-st');
      row.append(h('span', 'cr-sk', t('attr.' + a)), h('b', 'cr-sv', String(c.attrs[a])));
      if (r) row.appendChild(h('span', `cr-mod ${r > 0 ? 'up' : 'dn'}`, `${r > 0 ? '+' : ''}${r}`));
      if (p && showPref) row.appendChild(h('span', 'cr-mod pref', `${t('creator.prefbonus')}: +${p}`));
      box.appendChild(row);
    }
    const hp = h('div', 'cr-st cr-dim'); hp.textContent = `${t('creator.hp')} ${d0.hp} · ${t('creator.mana')} ${d0.mana} · ${t('creator.sta')} ${d0.stamina} · ${t('creator.carry')} ${d0.carry}`; box.appendChild(hp);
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
    if (STYLE.includes(row)) { const b = h('b', 'cr-opt', `◀ ${t(`style.${row}.${this.sel[row]}`)} ▶`); b.dataset.sw = (this.sel[row] + 1) % this.data.styles[row].length; return [b]; }
    const list = row === 'skin' ? this.skinList().map((s) => rgb(s.ramp[2])) : (row === 'hair' || row === 'bcol') ? p.hair.map((s) => rgb(s.ramp[2]))
      : p[row].map((id) => rgb((this.gear.meta?.ramps?.[id] || [[120, 120, 120], [120, 120, 120], [120, 120, 120]])[2]));
    return list.map((c, j) => { const s = h('i', `cr-sw${j === this.sel[row] ? ' on' : ''}`); s.style.background = c; s.dataset.sw = j; return s; });
  }
}
