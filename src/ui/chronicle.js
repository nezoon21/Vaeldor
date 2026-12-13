// Kronika: otwarta księga z autozapisem i trzema zapisami, podgląd po prawej, eksport/import pliku.
// W/S wybór strony, A/D akcja, E zatwierdza, Esc wraca. Nadpisanie pyta o potwierdzenie (domyślnie „Nie”).
import { t } from '../core/i18n.js';
import { play } from './sfx.js';
import { el, sceneCanvas, sceneKind, placeName, whenInGame, whoIs, ago, keys } from './scene.js';

const SEALS = ['A', 'I', 'II', 'III'];

export class Chronicle {
  constructor(api) {
    this.api = api;                 // { hero, list, load, save, exportFile, importFile }
    this.el = document.getElementById('chron');
    this.open = false;
  }

  show(canSave) {
    this.open = true; this.canSave = canSave;
    this.row = 0; this.act = 0; this.confirm = null;
    this.rows = this.api.list();
    this.el.classList.remove('hidden');
    play('open');
    this.draw();
  }

  close() {
    if (!this.open) return;
    this.open = false;
    this.el.classList.add('hidden');
    play('close');
  }

  refresh() { if (this.open) this.draw(); }

  slotName(i) { return i === 0 ? t('chron.auto') : t('chron.slot', { n: SEALS[i] }); }

  // akcje dostępne dla wiersza; wiersz 4 to pliki
  actions(i = this.row) {
    if (i === 4) return this.canSave ? ['export', 'import'] : ['import'];
    const s = this.rows[i].state, a = [];
    if (s) a.push('load');
    if (this.canSave && i > 0) a.push(s ? 'overwrite' : 'save');
    return a;
  }

  run(id) {
    if (this.confirm) {
      const i = this.confirm.row;
      this.confirm = null;
      if (id === 'yes') this.write(i); else this.draw();
      return;
    }
    if (!id) { play('error'); return; }
    play('select');
    if (id === 'export') { this.api.exportFile(); return; }
    if (id === 'import') { this.api.importFile(); return; }
    if (id === 'load') { if (this.api.load(this.rows[this.row].key)) this.close(); else play('error'); return; }
    if (id === 'save') { this.write(this.row); return; }
    this.confirm = { row: this.row, pick: 0 };
    this.draw();
  }

  write(i) {
    if (!this.api.save(this.rows[i].key)) play('error');
    this.rows = this.api.list();
    this.act = 0;
    this.draw();
  }

  update(input) {
    if (input.wasPressed('Escape')) {
      if (this.confirm) { this.confirm = null; play('select'); this.draw(); } else this.close();
      return true;
    }
    const left = input.wasPressed('KeyA', 'ArrowLeft'), right = input.wasPressed('KeyD', 'ArrowRight');
    const ok = input.wasPressed('KeyE', 'Enter', 'Space');
    if (this.confirm) {
      if (left || right) { this.confirm.pick = 1 - this.confirm.pick; play('tick'); this.draw(); }
      if (ok) this.run(this.confirm.pick ? 'yes' : 'no');
      return true;
    }
    const step = input.wasPressed('KeyS', 'ArrowDown') ? 1 : input.wasPressed('KeyW', 'ArrowUp') ? -1 : 0;
    if (step) { this.row = (this.row + step + 5) % 5; this.act = 0; play('tick'); this.draw(); }
    const n = this.actions().length;
    if ((left || right) && n > 1) { this.act = (this.act + (right ? 1 : n - 1)) % n; play('tick'); this.draw(); }
    if (ok) this.run(this.actions()[this.act]);
    return true;
  }

  button(id, cls, on, pick) {
    const b = el('button', `mbtn ${cls}${on ? ' on' : ''}`, t(`chron.${id}`));
    b.addEventListener('click', (e) => { e.stopPropagation(); pick(); });
    return b;
  }

  draw() {
    const sel = Math.min(this.row, 3), s = this.rows[sel].state;
    const book = el('div', 'ch-book');
    const left = el('div', 'ch-page ch-left'), right = el('div', 'ch-page ch-right');
    left.append(el('div', 'ch-head', t('menu.chron')), el('div', 'rule'));
    this.rows.forEach(({ state }, i) => {
      const row = el('div', `ch-row${i === this.row ? ' sel' : ''}${state ? '' : ' empty'}`);
      const txt = el('div');
      txt.append(el('b', '', state ? placeName(state) : t('chron.empty')),
        el('small', '', [this.slotName(i), i === 1 ? t('chron.quick') : null, state ? ago(state.savedAt) : null].filter(Boolean).join(' · ')));
      row.append(el('span', 'ch-seal', SEALS[i]), txt);
      row.addEventListener('click', () => { if (this.confirm) return; this.row = i; this.act = 0; play('tick'); this.draw(); });
      left.append(row);
    });
    if (s) {
      right.append(sceneCanvas(sceneKind(s), this.api.hero, 80, 56, s.portrait), el('div', 'ch-place', placeName(s)),
        el('div', 'ch-who', whoIs(s.flags)), el('div', 'ch-when', whenInGame(s)));
    } else right.append(el('div', 'ch-blank', t('chron.nothing')));
    if (sel === 0) right.append(el('div', 'ch-note', t('chron.auto_note')));
    const acts = el('div', 'ch-acts');
    if (this.row < 4) this.actions().forEach((id, k) => acts.append(this.button(id, id === 'overwrite' ? 'minor' : '', k === this.act, () => { this.act = k; this.run(id); })));
    right.append(acts);
    book.append(left, right);

    const files = el('div', 'ch-files');
    (this.canSave ? ['export', 'import'] : ['import']).forEach((id, k) => files.append(this.button(id, 'file', this.row === 4 && k === this.act, () => { this.row = 4; this.act = k; this.run(id); })));
    const hint = keys([['W S', t('chron.k_row')], ['A D', t('chron.k_act')], ['E', t('chron.k_ok')], ['Esc', t('chron.k_back')]]);
    const close = el('div', 'seal-x ch-close'); close.addEventListener('click', () => this.close());
    book.append(close);
    this.el.replaceChildren(book, files, hint);

    if (this.confirm) {
      const old = this.rows[this.confirm.row].state;
      const veil = el('div', 'ch-veil'), box = el('div', 'frame-md ch-ask'), row = el('div', 'ch-acts');
      ['no', 'yes'].forEach((id, k) => row.append(this.button(id, k ? 'minor' : '', this.confirm.pick === k, () => this.run(id))));
      box.append(el('div', 'ch-head', t('chron.ask', { slot: this.slotName(this.confirm.row) })),
        el('div', 'ch-who', t('chron.lose', { place: placeName(old) })), el('div', 'ch-when', `${whenInGame(old)} · ${whoIs(old.flags)}`), row);
      veil.append(box);
      this.el.append(veil);
    }
  }
}
