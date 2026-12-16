// Układanie szybkiego plecaka w oknie ekwipunku: przeciągnij (albo kliknij i kliknij) rzecz na miejsce w kole,
// na pasek 1-6 lub na Q/R/G. Prawy klik czyści miejsce.
import { t } from '../core/i18n.js';
import { ensureChar, stanceOpen } from '../world/character.js';
import { ensureInv } from '../world/economy.js';
import { ensureQuick, capacity, assign, same, spent, amount, allowed, SKILL_IDS, SKILL_KEYS, MAX_SLOTS } from '../world/quickbag.js';
import { entryIcon, entryName } from './quickentry.js';

const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

export class QuickEdit {
  constructor(items, hooks) {                                   // hooks: flags(), pose(), stances(), changed()
    this.items = items; this.hooks = hooks; this.open = false; this.pick = null;
    this.el = h('div', 'hidden'); this.el.id = 'quick-edit';
    document.body.appendChild(this.el);
    this.el.addEventListener('contextmenu', (ev) => ev.preventDefault());
  }
  show() { this.open = true; this.pick = null; this.el.classList.remove('hidden'); this.draw(); }
  hide() { this.open = false; this.el.classList.add('hidden'); }

  palette() {
    const f = this.hooks.flags(), inv = ensureInv(f), c = ensureChar(f), q = ensureQuick(f, this.items);
    const have = (id) => inv.items[id] > 0;
    const socketed = (c.mods.weapon && c.mods.weapon.gems) || [];
    const ids = Object.keys(this.items).filter((id) => this.items[id] && !id.startsWith('_'));
    const out = [
      ['use', ids.filter((id) => have(id) && (this.items[id].use || this.items[id].throw)).map((id) => ({ k: 'item', id }))],
      ['skills', SKILL_IDS.map((id) => ({ k: 'skill', id }))],
      ['addons', [...ids.filter((id) => this.items[id].gem && (have(id) || socketed.includes(id))).map((id) => ({ k: 'gem', id })),
        ...this.hooks.stances().filter((id) => stanceOpen(c, id)).map((id) => ({ k: 'stance', id }))]],
    ];
    return { q, groups: out };
  }

  cell(entry, label, where, at) {
    const f = this.hooks.flags(), p = this.hooks.pose();
    const c = h('div', `qe-cell${entry ? '' : ' empty'}${entry && spent(f, entry) ? ' spent' : ''}${entry && this.pick && same(entry, this.pick) ? ' picked' : ''}`);
    if (entry && allowed(this.items, entry)) {
      c.appendChild(entryIcon(this.items, entry));
      c.title = entryName(entry, p.wtype, p.poses) + (amount(f, entry) !== null ? ` ×${amount(f, entry)}` : '');
    }
    if (label) c.appendChild(h('span', 'qe-k', label));
    c.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      if (ev.button === 2) { if (where) this.put(where, at, null); return; }
      if (where && this.pick) this.put(where, at, this.pick);
      else if (entry) { this.pick = entry; this.from = where ? [where, at] : null; this.draw(); }
    });
    if (where) c.dataset.drop = `${where}:${at}`;
    return c;
  }
  put(where, at, entry) {
    assign(this.hooks.flags(), this.items, where, at, entry);
    this.pick = null; this.hooks.changed(); this.draw();
  }

  draw() {
    const { q, groups } = this.palette(), n = capacity(this.hooks.flags()), el = this.el;
    el.textContent = '';
    const box = h('div', 'qe-box');
    const head = h('div', 'qe-head');
    const x = h('button', 'qe-x', '✕'); x.addEventListener('click', () => this.hide());
    head.append(h('b', '', t('quick.title')), h('span', '', t('quick.slots', { n, max: MAX_SLOTS })), x);
    const left = h('div', 'qe-left');
    for (const [name, list] of groups) {
      left.appendChild(h('div', 'qe-sec', t(`quick.g.${name}`)));
      const g = h('div', 'qe-grid');
      for (const e of list) g.appendChild(this.cell(e));
      if (!list.length) g.appendChild(h('i', 'qe-none', t('quick.nothing')));
      left.appendChild(g);
    }
    const right = h('div', 'qe-right');
    const wheel = h('div', 'qe-wheel');
    for (let i = 0; i < n; i++) {
      const c = this.cell(q.slots[i], '', 'slots', i), a = (i / n) * Math.PI * 2 - Math.PI / 2;
      c.style.left = `${Math.round(128 + Math.cos(a) * 112)}px`; c.style.top = `${Math.round(128 + Math.sin(a) * 112)}px`;
      wheel.appendChild(c);
    }
    const row = (title, cells) => { const r = h('div', 'qe-row'); r.append(h('span', 'qe-sec', title), ...cells); return r; };
    right.append(wheel,
      row(t('quick.bar'), q.bar.map((e, i) => this.cell(e, String(i + 1), 'bar', i))),
      row(t('quick.keys'), Object.entries(SKILL_KEYS).map(([k, id]) => this.cell(q.keys[k] || { k: 'skill', id }, k.slice(3), 'keys', k))));
    const cols = h('div', 'qe-cols'); cols.append(left, right);
    box.append(head, cols, h('div', 'qe-hint', t('quick.edit.hint')));
    el.appendChild(box);
    // przeciąganie: puszczenie nad miejscem przypisuje wybraną rzecz
    el.onpointerup = (ev) => {
      const d = document.elementFromPoint(ev.clientX, ev.clientY), c = d && d.closest('[data-drop]');
      if (!c || !this.pick) return;
      const [where, at] = c.dataset.drop.split(':');
      if (this.from && this.from[0] === where && String(this.from[1]) === at) return;
      this.put(where, where === 'keys' ? at : +at, this.pick);
    };
  }
  key(input) { if (input.wasPressed('Escape', 'KeyI', 'Tab')) this.hide(); }
}
