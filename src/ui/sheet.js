// Okno Systemu „Vaeldor Online”: karta postaci (klawisz C). Styl średniowieczny (ramka, pergamin, pieczęć), System zaznaczają tylko runy.
// Karty: Postać (poziom, PD, rasa, klasa, atrybuty, wartości), Zawody, Księga Czynów (zalążek).
// Klawisze: A/D karta, W/S atrybut, ←/→ (lub +/−) rozdaj punkt, E/Enter zatwierdź, Esc/C zamknij. Myszka: karty, +/−, pieczęć.
import { t } from '../core/i18n.js';
import { play } from './sfx.js';
import { ATTRS, PROFESSIONS, MAX_LEVEL, RACES, SLOTS, ensureChar, derived, gear, carried, itemWeight, equipItem, unequipSlot, xpToNext, raceXpToNext, profXpToNext } from '../world/character.js';
import { ensureInv } from '../world/economy.js';
import { icon } from './icons.js';

// liczby pochodne bez brzydkich ułamków (2.9888 → 3, 6.4 zostaje)
const fmt1 = (v) => String(Math.round(v * 10) / 10);

const $ = (id) => document.getElementById(id);
const TABS = ['char', 'equip', 'prof', 'feats'];
const LEFT_SLOTS = ['head', 'chest', 'legs', 'boots'], RIGHT_SLOTS = ['weapon', 'offhand', 'amulet', 'ring'];

function h(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
function bar(frac, cls = '') {
  const b = h('div', `sw-bar ${cls}`);
  const i = h('i');
  i.style.width = `${Math.max(0, Math.min(1, frac)) * 100}%`;
  b.appendChild(i);
  return b;
}

export class Sheet {
  constructor() {
    this.el = $('sheet');
    this.body = $('sheet-body');
    this.open = false;
    this.tab = 'char';
    this.cursor = 0;
    this.pending = {};
    this.pane = 'slots'; this.slotCur = 0; this.bagCur = 0;
    $('sheet-seal').addEventListener('click', () => { if (this.open) this.hide(); });
    $('sheet-tabs').addEventListener('click', (e) => {
      const b = e.target.closest('[data-tab]');
      if (b && this.open) this.setTab(b.dataset.tab);
    });
    this.body.addEventListener('click', (e) => {
      if (!this.open) return;
      const btn = e.target.closest('[data-step]');
      if (btn) { this.cursor = Number(btn.dataset.row); this.step(Number(btn.dataset.step)); return; }
      if (e.target.closest('#sheet-apply')) { this.apply(); return; }
      if (e.target.closest('#equip-act')) { this.equipAct(); return; }
      const sl = e.target.closest('[data-slot]');
      if (sl) { this.pane = 'slots'; this.slotCur = SLOTS.indexOf(sl.dataset.slot); play('tick'); this.draw(); return; }
      const bg = e.target.closest('[data-bag]');
      if (bg) { this.pane = 'bag'; this.bagCur = Number(bg.dataset.bag); play('tick'); this.draw(); return; }
      const row = e.target.closest('[data-row]');
      if (row) { this.cursor = Number(row.dataset.row); this.draw(); }
    });
  }

  show(flags, hooks = {}, tab = 'char') {
    this.flags = flags;
    this.tab = tab;
    this.pane = 'slots'; this.slotCur = 0; this.bagCur = 0;
    this.hooks = hooks;           // { onApply }
    this.char = ensureChar(flags);
    this.pending = {};
    this.cursor = 0;
    this.open = true;
    this.el.classList.remove('hidden', 'closing');
    void this.el.offsetWidth;
    this.el.classList.add('opening');
    play('system');
    this.draw();
  }

  hide() {
    this.open = false;
    this.pending = {};
    this.el.classList.remove('opening');
    this.el.classList.add('closing');
    play('close');
    setTimeout(() => { if (!this.open) this.el.classList.add('hidden'); }, 300);
  }

  spent() { return Object.values(this.pending).reduce((a, b) => a + b, 0); }
  freeLeft() { return this.char.free - this.spent(); }

  setTab(tab) {
    if (tab === this.tab) return;
    this.tab = tab;
    this.cursor = 0;
    play('select');
    this.draw();
  }

  // Zmiana punktu w wybranym atrybucie (tylko dodawanie; „−” cofa niezatwierdzone punkty)
  step(d) {
    if (this.tab !== 'char') return;
    const a = ATTRS[this.cursor];
    if (!a) return;
    const cur = this.pending[a] || 0;
    if (d > 0 && this.freeLeft() > 0) this.pending[a] = cur + 1;
    else if (d < 0 && cur > 0) this.pending[a] = cur - 1;
    else { play('error'); return; }
    play('tick');
    this.draw();
  }

  apply() {
    const n = this.spent();
    if (!n) return;
    for (const a of ATTRS) this.char.attrs[a] += this.pending[a] || 0;
    this.char.free -= n;
    this.pending = {};
    play('stamp');
    if (this.hooks.onApply) this.hooks.onApply(n);
    this.draw();
  }

  update(input) {
    if (!this.open) return false;
    if (input.wasPressed('Escape', 'KeyC')) { this.hide(); return true; }
    if (input.wasPressed('KeyA', 'KeyD')) {
      const dir = input.wasPressed('KeyD') ? 1 : -1;
      this.setTab(TABS[(TABS.indexOf(this.tab) + dir + TABS.length) % TABS.length]);
    }
    if (this.tab === 'equip') {
      if (input.wasPressed('ArrowLeft', 'ArrowRight')) { this.pane = this.pane === 'slots' ? 'bag' : 'slots'; play('tick'); this.draw(); }
      const n = this.pane === 'slots' ? SLOTS.length : this.bagRows().length;
      if (n && input.wasPressed('KeyW', 'ArrowUp')) { this.moveCur((this.cur() + n - 1) % n); }
      if (n && input.wasPressed('KeyS', 'ArrowDown')) { this.moveCur((this.cur() + 1) % n); }
      if (input.wasPressed('KeyE', 'Enter', 'Space')) this.equipAct();
    }
    if (this.tab === 'char') {
      if (input.wasPressed('KeyW', 'ArrowUp')) { this.cursor = (this.cursor + ATTRS.length - 1) % ATTRS.length; play('tick'); this.draw(); }
      if (input.wasPressed('KeyS', 'ArrowDown')) { this.cursor = (this.cursor + 1) % ATTRS.length; play('tick'); this.draw(); }
      if (input.wasPressed('ArrowRight', 'Equal', 'NumpadAdd')) this.step(1);
      if (input.wasPressed('ArrowLeft', 'Minus', 'NumpadSubtract')) this.step(-1);
      if (input.wasPressed('KeyE', 'Enter', 'Space')) this.apply();
    }
    return true;
  }

  refresh() { if (this.open) this.draw(); }

  draw() {
    const c = this.char;
    $('sheet-sys').textContent = t('sheet.sys');
    $('sheet-title').textContent = t('sheet.title');
    const tabs = $('sheet-tabs');
    tabs.innerHTML = '';
    for (const id of TABS) {
      const s = h('span', id === this.tab ? 'on' : '', t(`sheet.tab.${id}`));
      s.dataset.tab = id;
      tabs.appendChild(s);
    }
    this.body.innerHTML = '';
    if (this.tab === 'char') this.drawChar(c);
    else if (this.tab === 'equip') this.drawEquip(c);
    else if (this.tab === 'prof') this.drawProf(c);
    else this.drawFeats(c);
    $('sheet-help').textContent = t(this.tab === 'char' ? 'sheet.help' : this.tab === 'equip' ? 'equip.help' : 'sheet.help2');
  }

  drawChar(c) {
    const left = h('div', 'sw-col');
    const right = h('div', 'sw-col');

    // tożsamość i poziom
    left.appendChild(h('div', 'sw-name', t('sheet.name')));
    const lv = h('div', 'sw-line');
    lv.append(h('span', 'k', t('sheet.level')), h('b', 'v big', String(c.level)));
    left.appendChild(lv);
    const max = c.level >= MAX_LEVEL;
    left.appendChild(bar(max ? 1 : c.xp / xpToNext(c.level)));
    left.appendChild(h('div', 'sw-sub', max ? t('sheet.maxlvl') : `${t('sheet.xp')} ${c.xp} / ${xpToNext(c.level)}`));

    // rasa
    left.appendChild(h('div', 'sw-sec', t('sheet.race')));
    const rc = h('div', 'sw-line');
    rc.append(h('span', 'k', t(`race.${c.race}`)), h('b', 'v', `${t('sheet.rank')} ${c.raceRank}`));
    left.appendChild(rc);
    left.appendChild(bar(c.raceXp / raceXpToNext(c.raceRank), 'alt'));
    left.appendChild(h('div', 'sw-sub', t(RACES[c.race].skill)));

    // klasa i tytuł
    left.appendChild(h('div', 'sw-sec', t('sheet.class')));
    left.appendChild(h('div', 'sw-line', c.cls ? t(`cls.${c.cls}`) : t('sheet.noclass')));
    if (!c.cls) left.appendChild(h('div', 'sw-sub', t('sheet.classhint')));
    const tl = h('div', 'sw-line');
    tl.append(h('span', 'k', t('sheet.titlelbl')), h('b', 'v', c.title ? t(`title.${c.title}`) : t('sheet.notitle')));
    left.appendChild(tl);

    // atrybuty
    right.appendChild(h('div', 'sw-sec first', t('sheet.attrs')));
    ATTRS.forEach((a, i) => {
      const add = this.pending[a] || 0;
      const row = h('div', `sw-attr${i === this.cursor ? ' sel' : ''}`);
      row.dataset.row = i;
      const ab = h('span', 'ab'); ab.title = t(`attr.${a}.s`); ab.appendChild(icon(`attr_${a}`, 2));
      row.append(ab, h('span', 'nm', t(`attr.${a}`)));
      const minus = h('button', 'step minus', '−'); minus.dataset.step = -1; minus.dataset.row = i; minus.disabled = !add;
      const gb = gear(c).bonus[a] || 0;
      const val = h('b', `val${add ? ' up' : ''}`, String(c.attrs[a] + add));
      if (gb) { const bo = h('small', 'gearb', ` +${gb}`); val.appendChild(bo); }
      const plus = h('button', 'step plus', '+'); plus.dataset.step = 1; plus.dataset.row = i; plus.disabled = this.freeLeft() <= 0;
      row.append(minus, val, plus);
      right.appendChild(row);
    });
    right.appendChild(h('div', 'sw-desc', t(`attr.${ATTRS[this.cursor]}.d`)));
    const free = h('div', `sw-free${this.freeLeft() > 0 ? ' has' : ''}`, t('sheet.free', { n: this.freeLeft() }));
    right.appendChild(free);
    if (this.spent()) {
      const b = h('button', 'sw-apply', t('sheet.apply', { n: this.spent() }));
      b.id = 'sheet-apply';
      right.appendChild(b);
    }

    // wartości (z podglądem punktów, które jeszcze nie są zatwierdzone)
    const preview = { ...c, equip: c.equip, attrs: Object.fromEntries(ATTRS.map((a) => [a, c.attrs[a] + (this.pending[a] || 0)])) };
    const d = derived(preview);
    left.appendChild(h('div', 'sw-sec', t('sheet.derived')));
    const grid = h('div', 'sw-derived');
    const rows = [['sheet.hp', d.hp], ['sheet.mana', d.mana], ['sheet.stamina', d.stamina], ['sheet.atk', fmt1(d.atk)], ['sheet.def', fmt1(d.def)], ['sheet.carry', `${carried(this.flags)} / ${d.carry} kg`], ['sheet.crit', `${d.crit.toFixed(1)}%`]];
    for (const [k, v] of rows) grid.append(h('span', 'k', t(k)), h('b', 'v', String(v)));
    left.appendChild(grid);

    this.body.append(left, right);
    this.body.className = 'sw-two';
  }

  cur() { return this.pane === 'slots' ? this.slotCur : this.bagCur; }
  moveCur(i) { if (this.pane === 'slots') this.slotCur = i; else this.bagCur = i; play('tick'); this.draw(); }

  // Plecak: najpierw rzeczy do założenia, potem reszta
  bagRows() {
    const items = this.hooks.items || {};
    const inv = ensureInv(this.flags);
    const ids = Object.keys(inv.items).filter((id) => items[id]);
    ids.sort((a, b) => (items[b].slot ? 1 : 0) - (items[a].slot ? 1 : 0));
    return ids.map((id) => ({ id, n: inv.items[id], def: items[id] }));
  }

  equipAct() {
    if (this.tab !== 'equip') return;
    if (this.pane === 'slots') {
      if (!unequipSlot(this.flags, SLOTS[this.slotCur])) { play('error'); return; }
    } else {
      const r = this.bagRows()[this.bagCur];
      if (!r || !r.def.slot) { play('error'); return; }
      equipItem(this.flags, r.id);
    }
    play('stamp');
    const n = this.bagRows().length;
    this.bagCur = Math.min(this.bagCur, Math.max(0, n - 1));
    if (this.hooks.onEquip) this.hooks.onEquip();
    this.draw();
  }

  // Zmiana wartości po założeniu przedmiotu (porównanie z tym, co nosisz w tym slocie)
  compare(c, id) {
    const it = this.hooks.items[id];
    const after = { ...c, equip: { ...c.equip, [it.slot]: id } };
    const a = derived(c), b = derived(after);
    const rows = [];
    const add = (label, x, y, inv = false, unit = '') => {
      const dv = Math.round((y - x) * 10) / 10;
      if (dv) rows.push({ label, dv, good: inv ? dv < 0 : dv > 0, unit });
    };
    add(t('sheet.atk'), a.atk, b.atk); add(t('sheet.def'), a.def, b.def);
    for (const at of ATTRS) { const x = c.attrs[at] + (gear(c).bonus[at] || 0), y = c.attrs[at] + (gear(after).bonus[at] || 0); add(t(`attr.${at}`), x, y); }
    add(t('sheet.hp'), a.hp, b.hp); add(t('sheet.carry'), a.carry, b.carry, false, ' kg');
    return rows;
  }

  statLine(it, id) {
    const parts = [];
    if (it.atk) parts.push(`${t('sheet.atk')} ${it.atk}`);
    if (it.def) parts.push(`${t('sheet.def')} ${it.def}`);
    for (const [a, v] of Object.entries(it.bonus || {})) parts.push(`${t(`attr.${a}.s`)} ${v > 0 ? '+' : ''}${v}`);
    parts.push(`${itemWeight(id)} kg`);
    return parts.join(' · ');
  }

  drawEquip(c) {
    const items = this.hooks.items || {};
    const left = h('div', 'sw-col'), right = h('div', 'sw-col');
    left.appendChild(h('div', 'sw-sec first', t('sheet.tab.equip')));
    const doll = h('div', 'eq-doll');
    const slotBox = (sl) => {
      const id = c.equip[sl], i = SLOTS.indexOf(sl);
      const b = h('div', `eq-slot${id ? ' full' : ''}${this.pane === 'slots' && this.slotCur === i ? ' sel' : ''}`);
      b.dataset.slot = sl;
      if (id) { b.appendChild(icon(id, 3)); b.title = t(`item.${id}`); } else b.appendChild(h('span', 'ph', ''));
      b.appendChild(h('small', '', t(`slot.${sl}`)));
      return b;
    };
    const lc = h('div', 'eq-colm'), rc = h('div', 'eq-colm');
    LEFT_SLOTS.forEach((sl) => lc.appendChild(slotBox(sl)));
    RIGHT_SLOTS.forEach((sl) => rc.appendChild(slotBox(sl)));
    const pc = h('div', 'eq-portrait');
    const cv = document.createElement('canvas');
    const hero = this.hooks.hero && this.hooks.hero.anims && this.hooks.hero.anims.down && this.hooks.hero.anims.down.idle && this.hooks.hero.anims.down.idle[0];
    if (hero) {
      const S = 3;
      cv.width = hero.width * S; cv.height = hero.height * S;
      const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
      g.drawImage(hero, 0, 0, cv.width, cv.height);
    }
    pc.appendChild(cv);
    doll.append(lc, pc, rc);
    left.appendChild(doll);

    // udźwig, atak, obrona
    const d = derived(c), w = carried(this.flags), over = w > d.carry;
    const lr = h('div', 'sw-line');
    lr.append(h('span', 'k', t('equip.load')), h('b', `v${over ? ' over' : ''}`, `${w} / ${d.carry} kg`));
    left.appendChild(lr);
    left.appendChild(bar(w / d.carry, over ? 'warn' : ''));
    if (over) left.appendChild(h('div', 'sw-sub over', t('equip.over')));
    const ad = h('div', 'sw-derived');
    ad.append(h('span', 'k', t('sheet.atk')), h('b', 'v', String(d.atk)), h('span', 'k', t('sheet.def')), h('b', 'v', String(d.def)));
    left.appendChild(ad);

    // plecak
    right.appendChild(h('div', 'sw-sec first', t('equip.bag')));
    const list = h('div', 'eq-bag');
    const rows = this.bagRows();
    if (!rows.length) list.appendChild(h('div', 'sw-empty', t('equip.empty')));
    rows.forEach((r, i) => {
      const row = h('div', `eq-row${this.pane === 'bag' && this.bagCur === i ? ' sel' : ''}${r.def.slot ? '' : ' dim'}`);
      row.dataset.bag = i;
      row.append(icon(r.id, 2), h('span', 'nm', t(`item.${r.id}`)), h('small', '', r.n > 1 ? `×${r.n}` : ''), h('small', 'wt', `${Math.round(itemWeight(r.id) * r.n * 10) / 10} kg`));
      list.appendChild(row);
    });
    right.appendChild(list);

    // opis / porównanie
    const box = h('div', 'eq-detail');
    let id = null, action = null;
    if (this.pane === 'slots') { id = c.equip[SLOTS[this.slotCur]]; if (id) action = 'equip.take'; }
    else { const r = rows[this.bagCur]; if (r) { id = r.id; if (r.def.slot) action = 'equip.wear'; } }
    if (id) {
      const it = items[id];
      const head = h('div', 'eq-head');
      head.append(icon(id, 4));
      const tt = h('div');
      tt.append(h('b', '', t(`item.${id}`)), h('small', '', ` · ${t('cat.' + it.cat)}`), h('div', 'sw-sub', this.statLine(it, id)));
      head.appendChild(tt);
      box.appendChild(head);
      box.appendChild(h('div', 'sw-sub', t(`item.${id}.d`)));
      if (this.pane === 'bag' && it.slot) {
        const cmp = this.compare(c, id);
        box.appendChild(h('div', 'eq-cmp-t', `${t('equip.compare')} (${t(`slot.${it.slot}`)})`));
        if (!cmp.length) box.appendChild(h('div', 'sw-sub', t('equip.same')));
        const g = h('div', 'eq-cmp');
        for (const r of cmp) g.append(h('span', 'k', r.label), h('b', r.good ? 'up' : 'dn', `${r.dv > 0 ? '+' : ''}${r.dv}${r.unit} ${r.good ? '▲' : '▼'}`));
        box.appendChild(g);
      }
      if (action) { const b = h('button', 'sw-apply', t(action)); b.id = 'equip-act'; box.appendChild(b); }
    } else box.appendChild(h('div', 'sw-sub', t(this.pane === 'slots' ? 'equip.slotempty' : 'equip.pickslot')));
    right.appendChild(box);

    this.body.className = 'sw-two';
    this.body.append(left, right);
  }

  drawProf(c) {
    this.body.className = '';
    this.body.appendChild(h('div', 'sw-sub top', t('sheet.prof.none')));
    for (const p of PROFESSIONS) {
      const s = c.prof[p];
      const row = h('div', 'sw-prof');
      row.append(h('span', 'nm', t(`prof.${p}`)), h('b', 'v', String(s.lvl)), bar(s.xp / profXpToNext(s.lvl)), h('span', 'xp', `${s.xp}/${profXpToNext(s.lvl)}`));
      this.body.appendChild(row);
    }
  }

  drawFeats(c) {
    this.body.className = '';
    if (!c.feats.length) this.body.appendChild(h('div', 'sw-empty', t('sheet.feats.empty')));
    for (const f of c.feats) {
      const row = h('div', 'sw-feat');
      row.append(h('b', 'nm', `◆ ${t(`feat.${f.id}`)}`), h('span', 'xp', t('sheet.day', { day: f.day })));
      row.appendChild(h('div', 'sw-sub', t(`feat.${f.id}.d`)));
      this.body.appendChild(row);
    }
    this.body.appendChild(h('div', 'sw-sub top', t('sheet.feats.hint')));
  }
}
