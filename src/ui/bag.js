// Plecak w oknie ekwipunku: układ „Regały” (wybrany przez Anthony'ego 9.12.2026): sekcje kategorii, w środku od najlepszej klasy do najgorszej.
// Liczniki stosów, dymek po najechaniu, przeciąganie na sloty (i ze slotu do plecaka), dwuklik zakłada, klawisze: strzałki/W/S, 1–5 skok do sekcji, T sortowanie.
import { t } from '../core/i18n.js';
import { play } from './sfx.js';
import { icon } from './icons.js';
import { SLOTS, ensureChar, itemWeight, slotsOf } from '../world/character.js';
import { ensureInv } from '../world/economy.js';
import { stolenOf } from '../world/crime.js';

const GROUPS = ['weapon', 'armor', 'food', 'mat', 'gem'];
const GROUP_OF = { weapon: 'weapon', armor: 'armor', jewel: 'armor', food: 'food', gem: 'gem' };
const SORTS = ['class', 'name', 'weight', 'value', 'count'];
// Klasa przedmiotu z ceny jednej sztuki (w danych nie ma pola klasy): od legendarnej do lichej
export const TIERS = [{ min: 400, key: 'legend', col: '#e0a31c' }, { min: 150, key: 'epic', col: '#9a56d0' }, { min: 80, key: 'good', col: '#3f7fc4' }, { min: 30, key: 'fine', col: '#4f9a3a' }, { min: 0, key: 'poor', col: '#8a6a46' }];
export const tierOf = (it) => { const i = TIERS.findIndex((x) => (it.value || 0) >= x.min); return i < 0 ? TIERS.length - 1 : i; };
const groupOf = (it) => GROUP_OF[it.cat] || 'mat';
import { num } from '../core/format.js';
const r1 = (v) => num(v);

function h(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

export class Bag {
  constructor(sheet) {
    this.s = sheet;
    this.sort = 'class';
    this.fold = {};
    this.scroll = 0;
    this.grid = null;
    this.tip = h('div', 'bg-tip hidden');
    document.body.appendChild(this.tip);   // w body: #sheet ma transform, który zmieniłby znaczenie position:fixed
    this.bind(sheet.body);
  }

  // ───── dane ─────
  all() {
    const items = this.s.hooks.items || {};
    const inv = ensureInv(this.s.flags);
    return Object.keys(inv.items).filter((id) => items[id]).map((id) => {
      const def = items[id], n = inv.items[id];
      return { id, n, def, g: groupOf(def), tier: tierOf(def), stolen: stolenOf(this.s.flags, id) };
    });
  }
  cmp(a, b) {
    const nm = (r) => t(`item.${r.id}`);
    const byName = () => nm(a).localeCompare(nm(b), 'pl');
    switch (this.sort) {
      case 'name': return byName();
      case 'weight': return itemWeight(b.id) * b.n - itemWeight(a.id) * a.n || byName();
      case 'value': return (b.def.value || 0) * b.n - (a.def.value || 0) * a.n || byName();
      case 'count': return b.n - a.n || byName();
      default: return a.tier - b.tier || (b.def.value || 0) - (a.def.value || 0) || byName();
    }
  }
  // Kolejność rzeczy na siatce = kolejność kursora
  rows() {
    return this.all().filter((r) => !this.fold[r.g]).sort((a, b) => GROUPS.indexOf(a.g) - GROUPS.indexOf(b.g) || this.cmp(a, b));
  }
  // czy przedmiot jest lepszy od założonego w jego slocie (atak + obrona)
  better(r) {
    if (!r.def.slot) return false;
    const c = ensureChar(this.s.flags), opts = slotsOf(r.def);
    const sl = opts.find((x) => !c.equip[x]) || opts[0];
    const eq = c.equip[sl] && (this.s.hooks.items || {})[c.equip[sl]];
    const v = (it) => (it ? (it.atk || 0) + (it.def || 0) : 0);
    return !c.equip[sl] ? v(r.def) > 0 : v(r.def) > v(eq);
  }

  // ───── rysowanie ─────
  cell(r, i, small) {
    const sel = this.s.pane === 'bag' && this.s.bagCur === i;
    const fit = this.s.pane === 'slots' && r.def.slot && slotsOf(r.def).includes(SLOTS[this.s.slotCur]);
    const b = h('div', `bg-cell t-${TIERS[r.tier].key} g-${r.g}${sel ? ' sel' : ''}${fit ? ' fit' : ''}${r.def.slot || r.def.gem ? '' : ' dim'}${small ? ' sm' : ''}`);
    b.dataset.bag = i;
    b.appendChild(icon(r.id, small ? 2 : 3));
    if (r.n > 1) b.appendChild(h('i', 'ct', String(r.n)));
    if (r.stolen) b.appendChild(h('i', 'st', ''));
    else if (this.better(r)) b.appendChild(h('i', 'up', '▲'));
    return b;
  }
  render(parent) {
    const all = this.all();
    const wrap = h('div', 'bg bg-v2');
    const bar = h('div', 'bg-bar');
    const sb = h('button', 'bg-sort', `${t('bag.sort')}: ${t('bag.s.' + this.sort)} ⇅`);
    sb.dataset.sort = '1';
    const wt = r1(all.reduce((a, r) => a + itemWeight(r.id) * r.n, 0)), pcs = all.reduce((a, r) => a + r.n, 0);
    bar.append(sb, h('span', 'bg-sum', t('bag.total', { n: pcs, w: wt })));
    wrap.appendChild(bar);
    const leg = h('div', 'bg-legend');
    TIERS.forEach((x) => { const e = h('span', `lg t-${x.key}`); e.append(h('i', ''), document.createTextNode(t('bag.t.' + x.key))); leg.appendChild(e); });
    wrap.appendChild(leg);

    const grid = h('div', 'bg-grid');
    this.grid = grid;
    grid.addEventListener('scroll', () => { this.scroll = grid.scrollTop; });
    if (!all.length) grid.appendChild(h('div', 'sw-empty', t('equip.empty')));
    else {
      let i = 0;
      for (const g of GROUPS) {
        const inG = all.filter((r) => r.g === g);
        if (!inG.length) continue;
        const folded = !!this.fold[g];
        const hd = h('div', `bg-sec g-${g}${folded ? ' folded' : ''}`);
        hd.dataset.fold = g;
        hd.append(h('b', '', `${folded ? '▸' : '▾'} ${t('bag.f.' + g)}`), h('small', '', `${inG.reduce((a, r) => a + r.n, 0)} · ${r1(inG.reduce((a, r) => a + itemWeight(r.id) * r.n, 0))} kg`));
        grid.appendChild(hd);
        if (folded) continue;
        const gr = h('div', 'bg-row');
        inG.sort((a, b) => this.cmp(a, b)).forEach((r) => { gr.appendChild(this.cell(r, i, true)); i++; });
        grid.appendChild(gr);
      }
    }
    wrap.appendChild(grid);
    parent.appendChild(wrap);
  }
  // po wstawieniu do dokumentu: przywróć przewinięcie i dopilnuj widoczności zaznaczenia
  post() {
    if (!this.grid) return;
    this.grid.scrollTop = this.scroll;
    if (this.s.pane === 'bag') { const el = this.grid.querySelector('.bg-cell.sel'); if (el) el.scrollIntoView({ block: 'nearest' }); }
  }

  // ───── klawisze ─────
  key(input) {
    const rows = this.rows(), n = rows.length, s = this.s;
    if (input.wasPressed('KeyT')) { this.cycleSort(); return true; }
    for (let d = 1; d <= 5; d++) {
      if (!input.wasPressed(`Digit${d}`, `Numpad${d}`)) continue;
      const g = GROUPS[d - 1];
      if (g) { this.fold[g] = false; const i = this.rows().findIndex((r) => r.g === g); if (i >= 0) s.bagCur = i; play('tick'); s.draw(); return true; }
    }
    if (input.wasPressed('ArrowLeft')) { if (s.bagCur > 0) { s.bagCur--; } else { s.pane = 'slots'; } play('tick'); s.draw(); return true; }
    if (input.wasPressed('ArrowRight')) { if (s.bagCur < n - 1) s.bagCur++; play('tick'); s.draw(); return true; }
    const up = input.wasPressed('KeyW', 'ArrowUp'), dn = input.wasPressed('KeyS', 'ArrowDown');
    if (n && (up || dn)) { this.moveVert(dn ? 1 : -1, n); return true; }
    return false;
  }
  // w górę/w dół po układzie na ekranie (działa też między sekcjami)
  moveVert(dir, n) {
    const s = this.s, cells = [...this.grid.querySelectorAll('.bg-cell')];
    const cur = cells[s.bagCur];
    if (!cur) { s.bagCur = 0; s.draw(); return; }
    const a = cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    let best = -1, bd = 1e9;
    cells.forEach((c, i) => {
      const b = c.getBoundingClientRect(), dy = (b.top + b.height / 2 - ay) * dir;
      if (dy < 4) return;
      const d = dy * 4 + Math.abs(b.left + b.width / 2 - ax);
      if (d < bd) { bd = d; best = i; }
    });
    if (best < 0) best = s.bagCur;
    s.bagCur = best; play('tick'); s.draw();
  }
  cycleSort() { this.sort = SORTS[(SORTS.indexOf(this.sort) + 1) % SORTS.length]; play('select'); this.s.bagCur = 0; this.scroll = 0; this.s.draw(); }

  // ───── mysz: kategorie, sortowanie, dymek, przeciąganie ─────
  bind(body) {
    const s = this.s;
    body.addEventListener('click', (e) => {
      if (!s.open) return;
      if (e.target.closest('[data-sort]')) { this.cycleSort(); return; }
      const fd = e.target.closest('[data-fold]');
      if (fd) { this.fold[fd.dataset.fold] = !this.fold[fd.dataset.fold]; s.bagCur = 0; play('tick'); s.draw(); }
    });
    body.addEventListener('click', (e) => { if (this.justDragged) { e.stopPropagation(); e.preventDefault(); } }, true);
    body.addEventListener('dblclick', (e) => {
      const c = e.target.closest('[data-bag]');
      if (!c || !s.open) return;
      s.pane = 'bag'; s.bagCur = Number(c.dataset.bag); s.equipAct();
    });
    // dymek
    body.addEventListener('mouseover', (e) => {
      const c = e.target.closest('[data-bag]');
      if (c) this.showTip(this.rows()[Number(c.dataset.bag)], e);
      else this.tip.classList.add('hidden');
    });
    body.addEventListener('mousemove', (e) => { if (!this.tip.classList.contains('hidden')) this.placeTip(e); });
    body.addEventListener('mouseleave', () => this.tip.classList.add('hidden'));
    // przeciąganie
    body.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || !s.open) return;
      const c = e.target.closest('[data-bag]'), sl = e.target.closest('.eq-slot.full');
      let src = null;
      if (c) { const r = this.rows()[Number(c.dataset.bag)]; if (r) src = { from: 'bag', id: r.id, idx: Number(c.dataset.bag), row: r }; }
      else if (sl) { const id = ensureChar(s.flags).equip[sl.dataset.slot]; if (id) src = { from: 'slot', id, slot: sl.dataset.slot }; }
      if (!src) return;
      this.drag = { src, x: e.clientX, y: e.clientY, on: false };
    });
    window.addEventListener('pointermove', (e) => {
      const d = this.drag;
      if (!d) return;
      if (!d.on) {
        if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return;
        d.on = true;
        d.ghost = h('div', 'bg-ghost');
        d.ghost.appendChild(icon(d.src.id, 3));
        document.body.appendChild(d.ghost);
        this.tip.classList.add('hidden');
        s.body.classList.add('bg-dragging');
      }
      d.ghost.style.left = `${e.clientX - 18}px`; d.ghost.style.top = `${e.clientY - 18}px`;
      this.markDrop(e);
    });
    const end = (e) => {
      const d = this.drag;
      if (!d) return;
      this.drag = null;
      if (!d.on) return;
      d.ghost.remove();
      s.body.classList.remove('bg-dragging');
      s.body.querySelectorAll('.drop, .nodrop').forEach((x) => x.classList.remove('drop', 'nodrop'));
      this.justDragged = true; setTimeout(() => { this.justDragged = false; }, 60);
      if (e.type === 'pointercancel') return;
      const el = document.elementFromPoint(e.clientX, e.clientY);
      if (d.src.from === 'bag') {
        const sl = el && el.closest('.eq-slot');
        if (!sl) return;
        if (!this.canDrop(d.src.row, sl.dataset.slot)) { play('error'); return; }
        s.pane = 'bag'; s.bagCur = d.src.idx; s.slotCur = SLOTS.indexOf(sl.dataset.slot); s.equipAct();
      } else if (el && el.closest('.bg')) {
        s.pane = 'slots'; s.slotCur = SLOTS.indexOf(d.src.slot); s.equipAct();
      }
    };
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  }
  canDrop(r, slot) {
    if (r.def.gem) { const m = ensureChar(this.s.flags).mods[slot]; return !!(m && m.gems.includes(null)); }
    return !!r.def.slot && slotsOf(r.def).includes(slot);
  }
  markDrop(e) {
    const d = this.drag, body = this.s.body;
    body.querySelectorAll('.drop, .nodrop').forEach((x) => x.classList.remove('drop', 'nodrop'));
    const el = document.elementFromPoint(e.clientX, e.clientY);
    if (d.src.from === 'bag') {
      const sl = el && el.closest('.eq-slot');
      if (sl) sl.classList.add(this.canDrop(d.src.row, sl.dataset.slot) ? 'drop' : 'nodrop');
    } else { const bg = el && el.closest('.bg'); if (bg) bg.classList.add('drop'); }
  }

  // ───── dymek ─────
  showTip(r, e) {
    if (!r || (this.drag && this.drag.on)) { this.tip.classList.add('hidden'); return; }
    const it = r.def, tp = this.tip, s = this.s;
    tp.innerHTML = '';
    const head = h('div', 'tp-h');
    head.append(icon(r.id, 3), h('b', '', t(`item.${r.id}`)));
    tp.appendChild(head);
    const tr = TIERS[r.tier], tc = h('div', 'tp-c', `${t('cat.' + it.cat)}${it.slot ? ' · ' + t('slot.' + it.slot) : ''} · `);
    const tn = h('b', '', t('bag.t.' + tr.key)); tn.style.color = tr.col; tc.appendChild(tn);
    tp.appendChild(tc);
    tp.appendChild(h('div', 'tp-s', s.statLine(it, r.id)));
    tp.appendChild(h('div', 'tp-d', t(`item.${r.id}.d`)));
    if (r.n > 1) tp.appendChild(h('div', 'tp-s', `${t('bag.stack')}: ×${r.n} · ${r1(itemWeight(r.id) * r.n)} kg`));
    if (it.value) tp.appendChild(h('div', 'tp-s', `${t('bag.value')}: ${it.value} sr`));
    if (r.stolen) tp.appendChild(h('div', 'tp-bad', t('bag.stolenN', { n: r.stolen })));
    if (it.slot) {
      const rowsC = s.compare(ensureChar(s.flags), r.id).slice(0, 4);
      for (const c of rowsC) tp.appendChild(h('div', c.good ? 'tp-up' : 'tp-dn', `${c.label} ${c.dv > 0 ? '+' : ''}${c.dv}${c.unit} ${c.good ? '▲' : '▼'}`));
    }
    tp.appendChild(h('div', 'tp-k', t(it.slot || it.gem ? 'bag.hint' : 'bag.hint0')));
    tp.classList.remove('hidden');
    this.placeTip(e);
  }
  placeTip(e) {
    const tp = this.tip, w = tp.offsetWidth, hh = tp.offsetHeight;
    let x = e.clientX + 16, y = e.clientY + 14;
    if (x + w > innerWidth - 6) x = e.clientX - w - 12;
    if (y + hh > innerHeight - 6) y = innerHeight - hh - 6;
    tp.style.left = `${Math.max(4, x)}px`; tp.style.top = `${Math.max(4, y)}px`;
  }
}
