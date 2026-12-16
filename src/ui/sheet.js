// Okno Systemu „Vaeldor Online”: karta postaci (klawisz C). Styl średniowieczny (ramka, pergamin, pieczęć), System zaznaczają tylko runy.
// Karty: Postać (poziom, PD, rasa, klasa, atrybuty, wartości), Zawody, Księga Czynów (zalążek).
// Klawisze: A/D karta, W/S atrybut, ←/→ (lub +/−) rozdaj punkt, E/Enter zatwierdź, Esc/C zamknij. Myszka: karty, +/−, pieczęć.
import { t } from '../core/i18n.js';
import { play } from './sfx.js';
import { ATTRS, PROFESSIONS, MAX_LEVEL, RACES, SLOTS, ELEMENTS, ensureChar, derived, prefActive, gear, carried, itemWeight, equipItem, unequipSlot, targetSlot, slotsOf, socketGem, unsocketGem, xpToNext, raceXpToNext, profXpToNext, stanceOpen } from '../world/character.js';
import { loadCreatorData } from './creator.js';
import { ensureInv } from '../world/economy.js';
import { icon } from './icons.js';
import { Bag } from './bag.js';
import { QuickEdit } from './quickedit.js';
import { GemPanel } from './gems.js';

// liczby pochodne bez brzydkich ułamków (2.9888 → 3, 6.4 zostaje)
import { num, signed } from '../core/format.js';
import { checkPull } from '../world/stones.js';
const fmt1 = (v) => num(v);

const $ = (id) => document.getElementById(id);
const TABS = ['char', 'equip', 'prof', 'feats'];
const ARMOR2 = ['head', 'chest', 'hands', 'legs', 'boots', 'cloak'];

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
    this.bag = new Bag(this);       // plecak: siatka, kategorie, dymki, przeciąganie (src/ui/bag.js)
    this.gemPanel = new GemPanel(this);   // duża scena gniazd broni (src/ui/gems.js)
    $('sheet-seal').addEventListener('click', () => { if (this.open) this.hide(); });
    $('sheet-tabs').addEventListener('click', (e) => {
      if (this.open && e.target.closest('[data-tree]')) { this.onTree?.(); return; }
      const b = e.target.closest('[data-tab]');
      if (b && this.open) this.setTab(b.dataset.tab);
    });
    loadCreatorData().then((d) => { this.crData = d; }).catch(() => {});   // listy postaw z bronią (data/creator.json stances)
    this.body.addEventListener('click', (e) => {
      if (!this.open) return;
      if (e.target.closest('[data-stance]')) { this.cycleStance(+e.target.closest('[data-stance]').dataset.stance); return; }
      const btn = e.target.closest('[data-step]');
      if (btn) { this.cursor = Number(btn.dataset.row); this.step(Number(btn.dataset.step)); return; }
      if (e.target.closest('#sheet-apply')) { this.apply(); return; }
      if (e.target.closest('#equip-act')) { this.equipAct(); return; }
      if (e.target.closest('[data-gems]')) { this.gemPanel.show(); return; }
      if (e.target.closest('[data-quick]')) { this.quickEdit().show(); return; }
      const sk = e.target.closest('[data-sock]');
      if (sk) { const [sl, k] = sk.dataset.sock.split(':'); this.pullGem(sl, +k); return; }
      const sl = e.target.closest('[data-slot]');
      if (sl) { this.pane = 'slots'; this.slotCur = SLOTS.indexOf(sl.dataset.slot); play('tick'); this.draw(); return; }
      const bg = e.target.closest('[data-bag]');
      if (bg) {
        this.pane = 'bag'; this.bagCur = Number(bg.dataset.bag); play('tick'); this.draw();
        const r = this.bagRows()[this.bagCur];
        if (r && r.def.gem && this.gemPanel.has()) this.gemPanel.show(r.id);   // klik w kamień: wybór broni
        return;
      }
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
    this.gemPanel.hide();
    if (this.quick) this.quick.hide();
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
    this.body.classList.remove('swap'); void this.body.offsetWidth; this.body.classList.add('swap');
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
    if (this.gemPanel.open) { this.gemPanel.key(input); return true; }
    if (this.quick && this.quick.open) { this.quick.key(input); return true; }
    if (input.wasPressed('Escape', 'KeyC', 'KeyI', 'Tab')) { this.hide(); return true; }
    if (input.wasPressed('KeyA', 'KeyD')) {
      const dir = input.wasPressed('KeyD') ? 1 : -1;
      this.setTab(TABS[(TABS.indexOf(this.tab) + dir + TABS.length) % TABS.length]);
    }
    if (this.tab === 'equip') {
      if (this.pane === 'bag' && this.bag.key(input)) { /* obsłużone przez plecak */ }
      else {
        if (input.wasPressed('ArrowLeft', 'ArrowRight')) { this.pane = this.pane === 'slots' ? 'bag' : 'slots'; play('tick'); this.draw(); }
        const n = this.pane === 'slots' ? SLOTS.length : this.bagRows().length;
        if (n && input.wasPressed('KeyW', 'ArrowUp')) { this.moveCur((this.cur() + n - 1) % n); }
        if (n && input.wasPressed('KeyS', 'ArrowDown')) { this.moveCur((this.cur() + 1) % n); }
      }
      if (input.wasPressed('KeyE', 'Enter', 'Space')) this.equipAct();
      if (input.wasPressed('KeyK')) {
        const sl = SLOTS[this.slotCur], m = ensureChar(this.flags).mods[sl];
        if (this.pane === 'slots' && sl !== 'weapon' && m && m.gems.some(Boolean)) this.pullGem(sl);
        else this.gemPanel.show();
      }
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
  stanceList(c) { return (c.pref && this.crData && this.crData.stances && this.crData.stances[c.pref.wtype]) || []; }
  stanceCur(c) { return c.stance || (c.look && c.look.stance) || 'base'; }
  quickEdit() {
    const c = () => ensureChar(this.flags);
    return this.quick || (this.quick = new QuickEdit(this.hooks.items, {
      flags: () => this.flags, pose: () => ({ wtype: c().pref?.wtype, poses: this.crData?.poses }),
      stances: () => this.stanceList(c()), changed: () => { play('tick'); this.hooks.onQuick?.(); },
    }));
  }
  cycleStance(d) {
    const c = this.char, all = this.stanceList(c), open = all.filter((id) => stanceOpen(c, id));
    if (open.length < 2) { play('error'); return; }
    const i = Math.max(0, open.indexOf(this.stanceCur(c)));
    c.stance = open[(i + d + open.length) % open.length];
    play('tick'); this.draw();
  }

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
    const tr = h('span', 'tree-link', `ᛉ ${t('tree.title')}`);
    tr.dataset.tree = '1';
    tabs.appendChild(tr);
    this.body.innerHTML = '';
    if (this.tab === 'char') this.drawChar(c);
    else if (this.tab === 'equip') this.drawEquip(c);
    else if (this.tab === 'prof') this.drawProf(c);
    else this.drawFeats(c);
    $('sheet-help').textContent = t(this.tab === 'char' ? 'sheet.help' : this.tab === 'equip' ? 'bag.help' : 'sheet.help2');
  }

  drawChar(c) {
    const left = h('div', 'sw-col');
    const right = h('div', 'sw-col');

    // tożsamość i poziom
    left.appendChild(h('div', 'sw-name', c.name || t('sheet.name')));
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
    const sl = this.stanceList(c);
    if (sl.length > 1) {   // postawa z preferowaną bronią (kreator, zakładka Postawa); zablokowane odblokowują czyny
      const cur = this.stanceCur(c), poses = this.crData.poses || {};
      const nm = cur === 'base' ? t('stance.base.' + (poses[c.pref.wtype] || 'guard')) : t('stance.' + cur);
      const sr = h('div', 'sw-line sw-stance');
      const lb = h('button', 'step minus', '◀'); lb.dataset.stance = -1;
      const rb = h('button', 'step plus', '▶'); rb.dataset.stance = 1;
      sr.append(h('span', 'k', t('creator.tab.stance')), lb, h('b', 'v', nm), rb);
      left.appendChild(sr);
      const locked = sl.filter((id) => !stanceOpen(c, id));
      if (locked.length) left.appendChild(h('div', 'sw-sub', `${t('stance.locked')}: ${locked.map((id) => t('stance.' + id)).join(', ')}`));
    }

    // atrybuty
    right.appendChild(h('div', 'sw-sec first', t('sheet.attrs')));
    if (c.pref) { const on = prefActive(c); right.appendChild(h('div', on ? 'sw-pref on' : 'sw-pref', `${t('sheet.pref', { w: t('wtype.' + c.pref.wtype) })} — ${t(on ? 'sheet.prefon' : 'sheet.prefoff')}`)); }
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
    const rows = [['sheet.hp', num(d.hp)], ['sheet.mana', num(d.mana)], ['sheet.stamina', num(d.stamina)], ['sheet.atk', fmt1(d.atk)], ['sheet.def', fmt1(d.def)], ['sheet.carry', `${num(carried(this.flags))} / ${num(d.carry)} kg`], ['sheet.crit', `${num(d.crit)}%`]];
    for (const [k, v] of rows) grid.append(h('span', 'k', t(k)), h('b', 'v', String(v)));
    left.appendChild(grid);

    this.body.append(left, right);
    this.body.className = 'sw-two';
  }

  cur() { return this.pane === 'slots' ? this.slotCur : this.bagCur; }
  moveCur(i) { if (this.pane === 'slots') this.slotCur = i; else this.bagCur = i; play('tick'); this.draw(); }

  // Plecak: kolejność rzeczy na siatce (filtr i sortowanie w bag.js)
  bagRows() { return this.bag.rows(); }

  // Dokąd trafi kamień: wybrany slot (jeśli ma wolne gniazdo), potem broń, potem cokolwiek z wolnym gniazdem
  gemTarget(c) {
    const free = (sl) => c.mods[sl] && c.mods[sl].gems.findIndex((g) => !g);
    for (const sl of [SLOTS[this.slotCur], 'weapon', ...SLOTS]) if (c.equip[sl] && free(sl) >= 0) return { slot: sl, idx: free(sl) };
    return null;
  }

  equipAct() {
    if (this.tab !== 'equip') return;
    const c = ensureChar(this.flags);
    let id = null, from = null, to = null;
    if (this.pane === 'slots') {
      const sl = SLOTS[this.slotCur];
      id = c.equip[sl]; from = this.rectOf(`.eq-slot.s-${sl}`);
      if (!unequipSlot(this.flags, sl)) { play('error'); return; }
    } else {
      const r = this.bagRows()[this.bagCur];
      if (r && r.def.gem && this.gemPanel.has()) { this.gemPanel.show(r.id); return; }   // kamień do broni: wybór broni i karta
      from = this.rectOf(`.bg-cell[data-bag="${this.bagCur}"]`);
      if (r && r.def.gem) {
        const tg = this.gemTarget(c), old = tg && c.mods[tg.slot] && c.mods[tg.slot].gems[tg.idx], pull = checkPull(this.flags, old);
        if (!pull.ok) { this.stoneTell(pull.msg, pull.fee); return; }
        if (!tg || !socketGem(this.flags, tg.slot, tg.idx, r.id)) { play('error'); return; }
        this.stonePay(pull.fee);
        to = `.eq-slot.s-${tg.slot}`;
      } else {
        if (!r || !r.def.slot || !equipItem(this.flags, r.id, SLOTS[this.slotCur])) { play('error'); return; }
        to = `.eq-slot.s-${SLOTS.find((sl) => c.equip[sl] === r.id) || r.def.slot}`;
      }
      id = r.id;
    }
    play('stamp');
    this.afterEquip();
    if (!to) { const k = this.bagRows().findIndex((r) => r.id === id); if (k >= 0) to = `.bg-cell[data-bag="${k}"]`; }
    if (to) this.flyItem(id, from, this.rectOf(to), to);
  }
  rectOf(q) { const e = this.body.querySelector(q); return e ? e.getBoundingClientRect() : null; }
  // przedmiot przelatuje łukiem na miejsce, na końcu błysk i iskry
  flyItem(id, a, b, q) {
    if (!a || !b || !document.body.animate) return;
    const g = h('div', 'eq-fly'); g.appendChild(icon(id, 4)); document.body.appendChild(g);
    const at = (r, dy = 0, s = 1) => `translate(${r.left + r.width / 2 - 20}px, ${r.top + r.height / 2 - 20 + dy}px) scale(${s})`;
    const mid = { left: (a.left + b.left) / 2, top: Math.min(a.top, b.top) - 50, width: 40, height: 40 };
    g.animate([{ transform: at(a) }, { transform: at(mid, 0, 1.5), offset: 0.5 }, { transform: at(b, 0, 0.8) }], { duration: 420, easing: 'ease-in-out' }).onfinish = () => {
      g.remove();
      if (!this.open) return;
      const el = this.body.querySelector(q);
      if (el) { el.classList.remove('landed'); void el.offsetWidth; el.classList.add('landed'); }
      const x = b.left + b.width / 2, y = b.top + b.height / 2;
      for (let i = 0; i < 14; i++) {
        const p = h('i', 'eq-spark'), ang = i / 14 * 6.283, d = 26 + (i % 3) * 10;
        document.body.appendChild(p);
        p.animate([{ transform: `translate(${x}px, ${y}px)`, opacity: 1 }, { transform: `translate(${x + Math.cos(ang) * d}px, ${y + Math.sin(ang) * d}px)`, opacity: 0 }], { duration: 380, easing: 'ease-out' }).onfinish = () => p.remove();
      }
    };
  }
  afterEquip() {
    const n = this.bagRows().length;
    this.bagCur = Math.min(this.bagCur, Math.max(0, n - 1));
    if (this.hooks.onEquip) this.hooks.onEquip();
    this.draw();
  }
  // K: wyjmuje ostatni kamień z zaznaczonego slotu
  pullGem(slot, idx) {
    const c = ensureChar(this.flags), m = c.mods[slot];
    if (idx === undefined && m) idx = m.gems.map((g, k) => (g ? k : -1)).filter((k) => k >= 0).pop();
    const pull = checkPull(this.flags, idx !== undefined && m ? m.gems[idx] : null);
    if (!pull.ok) { this.stoneTell(pull.msg, pull.fee); return; }
    if (idx === undefined || !unsocketGem(this.flags, slot, idx)) { play('error'); return; }
    this.stonePay(pull.fee);
    play('tick'); this.afterEquip();
  }
  // wyjęcie kamienia wspomagającego: tylko w kuźni, za opłatą (src/world/stones.js)
  stoneTell(key, sum) { play('error'); if (this.hooks.stoneMsg) this.hooks.stoneMsg(key, 'bad', { sum }); }
  stonePay(sum) { if (!sum) return; ensureInv(this.flags).gold -= sum; play('coin'); if (this.hooks.stoneMsg) this.hooks.stoneMsg('stone.pulled', 'good', { sum }); }

  // Zmiana wartości po założeniu przedmiotu (porównanie z tym, co nosisz w tym slocie)
  compare(c, id) {
    const it = this.hooks.items[id];
    const sl = targetSlot(c, id, SLOTS[this.slotCur]), eq = { ...c.equip, [sl]: id }, mods = { ...c.mods };
    delete mods[sl];
    if (sl === 'weapon' && it.hands === 2) { delete eq.offhand; delete mods.offhand; }
    if (sl === 'offhand' && c.equip.weapon && this.hooks.items[c.equip.weapon].hands === 2) { delete eq.weapon; delete mods.weapon; }
    const after = { ...c, equip: eq, mods };
    const a = derived(c), b = derived(after);
    const rows = [];
    const add = (label, x, y, inv = false, unit = '') => {
      const dv = Math.round((y - x) * 10) / 10;
      if (dv) rows.push({ label, dv, good: inv ? dv < 0 : dv > 0, unit });
    };
    add(t('sheet.atk'), a.atk, b.atk); add(t('sheet.def'), a.def, b.def);
    for (const at of ATTRS) { const x = c.attrs[at] + (gear(c).bonus[at] || 0), y = c.attrs[at] + (gear(after).bonus[at] || 0); add(t(`attr.${at}`), x, y); }
    for (const e of ELEMENTS) { add(`${t('equip.elemAtk')}: ${t('elem.' + e)}`, a.elem[e] || 0, b.elem[e] || 0); add(`${t('equip.res')}: ${t('elem.' + e)}`, a.res[e] || 0, b.res[e] || 0); }
    add(t('sheet.hp'), a.hp, b.hp); add(t('sheet.carry'), a.carry, b.carry, false, ' kg');
    return rows;
  }

  statLine(it, id) {
    const parts = [];
    if (it.atk) parts.push(`${t('sheet.atk')} ${num(it.atk)}`);
    if (it.def) parts.push(`${t('sheet.def')} ${num(it.def)}`);
    for (const [a, v] of Object.entries(it.bonus || {})) parts.push(`${t(`attr.${a}.s`)} ${v > 0 ? '+' : ''}${v}`);
    if (it.wtype) parts.unshift(`${t('wtype.' + it.wtype)}, ${t(it.hands === 2 ? 'equip.hands2' : 'equip.hands1')}`);
    if (it.gem) parts.push(it.gem.support ? t('support.' + it.gem.support) : `${t('elem.' + it.gem.elem)} +${it.gem.power}`);
    parts.push(`${num(itemWeight(id))} kg`);
    return parts.join(' · ');
  }

  drawEquip(c) {
    const items = this.hooks.items || {};
    const left = h('div', 'sw-col'), right = h('div', 'sw-col');
    left.appendChild(h('div', 'sw-sec first', t('sheet.tab.equip')));
    const lay = 2;   // układ „Zbrojownia” (wybrany przez właściciela 9.12.2026)
    const doll = h('div', `eq-doll v${lay}`);
    const gemsOf = (sl) => (c.mods[sl] && c.mods[sl].gems) || [];
    const picked = this.pane === 'bag' ? this.bagRows()[this.bagCur] : null;
    const fits = (sl) => {
      if (!picked) return false;
      if (picked.def.gem) return !!(c.mods[sl] && c.mods[sl].gems.length);
      return !!picked.def.slot && slotsOf(picked.def).includes(sl);
    };
    const slotBox = (sl) => {
      const id = c.equip[sl], i = SLOTS.indexOf(sl);
      const b = h('div', `eq-slot s-${sl}${id ? ' full' : ''}${this.pane === 'slots' && this.slotCur === i ? ' sel' : ''}${fits(sl) ? ' fit' : ''}`);
      b.dataset.slot = sl;
      if (id) { b.appendChild(icon(id, lay === 2 && sl.length > 0 ? 3 : 3)); b.title = t(`item.${id}`); } else b.appendChild(h('span', 'ph', ''));
      const gs = gemsOf(sl);
      if (gs.length) { const gr = h('div', 'eq-gems'); gs.forEach((g) => gr.appendChild(h('i', `gm${g ? ` e-${items[g].gem.elem || items[g].gem.support}` : ''}`))); b.appendChild(gr); }
      if (lay === 2 && ARMOR2.includes(sl)) { b.appendChild(h('span', `nm${id ? '' : ' empty'}`, id ? t(`item.${id}`) : t(`slot.${sl}`))); } else b.appendChild(h('small', '', t(`slot.${sl}`)));
      return b;
    };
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
    const arm = h('div', 'eq-colm armor');
    ['head', 'chest', 'hands', 'legs', 'boots', 'cloak'].forEach((sl) => arm.appendChild(slotBox(sl)));
    const rack = h('div', 'eq-rack');
    rack.appendChild(h('div', 'eq-rack-t', t('equip.rack')));
    ['weapon', 'offhand'].forEach((sl) => rack.appendChild(slotBox(sl)));
    const jw = h('div', 'eq-jewels');
    ['belt', 'amulet', 'ring1', 'ring2'].forEach((sl) => jw.appendChild(slotBox(sl)));
    const mid = h('div', 'eq-mid'); mid.append(pc, jw, rack);   // pierścienie i amulet w rzędzie pod portretem (nie nachodzą na plecak)
    doll.append(arm, mid);
    left.appendChild(doll);
    const qb = h('button', 'eq-gembtn eq-quick'); qb.dataset.quick = '1';
    qb.append(h('b', '', 'Tab'), document.createTextNode(t('quick.title')));
    left.appendChild(qb);
    if (c.equip.weapon && gemsOf('weapon').length) {
      const gb = h('button', 'eq-gembtn'); gb.dataset.gems = '1';
      gb.append(h('b', '', 'K'), document.createTextNode(t('gems.title')));
      gemsOf('weapon').forEach((g) => { const s = h('span', `gs${g ? ' full' : ''}`); if (g) s.appendChild(icon(g, 2)); gb.appendChild(s); });
      left.appendChild(gb);
    }

    // udźwig, atak, obrona
    const d = derived(c), w = carried(this.flags), over = w > d.carry;
    const lr = h('div', 'sw-line');
    lr.append(h('span', 'k', t('equip.load')), h('b', `v${over ? ' over' : ''}`, `${num(w)} / ${num(d.carry)} kg`));
    left.appendChild(lr);
    left.appendChild(bar(w / d.carry, over ? 'warn' : ''));
    if (over) left.appendChild(h('div', 'sw-sub over', t('equip.over')));
    const ad = h('div', 'sw-derived');
    ad.append(h('span', 'k', t('sheet.atk')), h('b', 'v', num(d.atk)), h('span', 'k', t('sheet.def')), h('b', 'v', num(d.def)));
    left.appendChild(ad);
    const ev = ELEMENTS.filter((e) => d.elem[e] || d.res[e]);
    if (ev.length) { const el = h('div', 'sw-derived el'); for (const e of ev) el.append(h('span', `k e-${e}`, t('elem.' + e)), h('b', 'v', `${d.elem[e] ? '⚔' + d.elem[e] : ''}${d.elem[e] && d.res[e] ? ' ' : ''}${d.res[e] ? '🛡' + d.res[e] : ''}`)); left.appendChild(el); }

    // plecak
    right.appendChild(h('div', 'sw-sec first', t('equip.bag')));
    const rows = this.bagRows();

    // opis / porównanie
    const box = h('div', 'eq-detail');   // .cmp = porównanie (mniejsza ikona, kafelki)
    const where = h('div', 'eq-where');
    where.append(h('b', '', t(this.pane === 'slots' ? 'sel.gear' : 'sel.bag')), document.createTextNode(' › '));
    box.appendChild(where);
    let id = null, action = null;
    if (this.pane === 'slots') { id = c.equip[SLOTS[this.slotCur]]; if (id) action = 'equip.take'; }
    else { const r = rows[this.bagCur]; if (r) { id = r.id; if (r.def.slot) action = 'equip.wear'; else if (r.def.gem) action = 'equip.socket'; } }
    if (id) {
      const it = items[id];
      where.append(t(this.pane === 'slots' ? `slot.${SLOTS[this.slotCur]}` : `cat.${it.cat}`));
      const head = h('div', 'eq-head');
      const big = h('div', 'eq-big'); big.appendChild(icon(id, 6)); head.appendChild(big);
      const tt = h('div');
      tt.append(h('b', '', t(`item.${id}`)), h('small', '', ` · ${t('cat.' + it.cat)}`), h('div', 'sw-sub', this.statLine(it, id)));
      head.appendChild(tt);
      box.appendChild(head);
      if (!(this.pane === 'bag' && it.slot)) box.appendChild(h('div', 'sw-sub', t(`item.${id}.d`)));   // przy porównaniu opis jest w dymku
      if (it.hands === 2) box.appendChild(h('div', 'sw-sub', t('equip.twohand')));
      if (this.pane === 'slots' && it.sockets && SLOTS[this.slotCur] !== 'weapon') {
        const sk = h('div', 'eq-sockets'), sl = SLOTS[this.slotCur];
        sk.appendChild(h('span', 'k', t('equip.sockets')));
        gemsOf(sl).forEach((g, k) => {
          const x = h('span', `sock${g ? ' full' : ''}`);
          if (g) { x.appendChild(icon(g, 2)); x.title = t('equip.unsocket'); x.dataset.sock = `${sl}:${k}`; x.appendChild(h('small', '', t(`item.${g}`))); } else x.appendChild(h('small', '', t('equip.socketEmpty')));
          sk.appendChild(x);
        });
        box.appendChild(sk);
      }
      if (this.pane === 'bag' && it.slot) {
        box.classList.add('cmp');
        const cmp = this.compare(c, id);
        box.appendChild(h('div', 'eq-cmp-t', `${t('equip.compare')} (${t(`slot.${it.slot}`)})`));
        if (!cmp.length) box.appendChild(h('div', 'sw-sub', t('equip.same')));
        const g = h('div', 'eq-cmp');
        for (const r of cmp) {                                   // zwarte kafelki: wszystkie zmiany mieszczą się w karcie
          const chip = h('span', `chip ${r.good ? 'up' : 'dn'}`);
          chip.append(h('span', 'k', r.label), h('b', r.good ? 'up' : 'dn', `${signed(r.dv)}${r.unit} ${r.good ? '▲' : '▼'}`));
          g.appendChild(chip);
        }
        box.appendChild(g);
      }
      if (action) { const b = h('button', 'sw-apply', t(action)); b.id = 'equip-act'; box.appendChild(b); }
    } else {
      const sl = SLOTS[this.slotCur];
      if (this.pane === 'slots') {
        where.append(t(`slot.${sl}`));
        const n = rows.filter((r) => r.def.slot && slotsOf(r.def).includes(sl)).length;
        box.appendChild(h('div', 'sw-sub', `${t('equip.slotempty')} ${t('sel.fits', { n })}`));
      } else box.appendChild(h('div', 'sw-sub', t('equip.pickslot')));
    }
    right.appendChild(box);
    this.bag.render(right);

    this.body.className = `sw-two bag${this.bag.lay} pane-${this.pane}`;
    this.body.append(left, right);
    this.bag.post();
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
