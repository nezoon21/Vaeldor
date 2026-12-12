// Menu pauzy (Esc): ramka średnia, te same klawisze co w rozmowie (W/S, E/Enter, Esc) i obsługa myszki.
// Gra stoi, gdy menu jest otwarte. Akcje przekazuje main.js.
import { t, language } from '../core/i18n.js';
import { play } from './sfx.js';
import { audioItems, adjustVol, activateAudio } from './audiorows.js';

const CONTROLS = [
  ['WASD / ↑↓←→', 'ctl.move'], ['Shift', 'ctl.sprint'], ['Z / X', 'ctl.crouchjump'], ['V', 'ctl.emotes'], ['E', 'ctl.use'], ['J / Spacja', 'ctl.attack'], ['Q / R / G', 'ctl.skills'], ['F8', 'ctl.combatmode'], ['I', 'ctl.inv'], ['C', 'ctl.sheet'], ['O', 'ctl.cal'], ['M', 'ctl.map'], ['Esc', 'ctl.menu'],
  ['F5 / F9', 'ctl.saveload'], ['F6 / F7', 'ctl.file'], ['F2', 'ctl.dyncam'], ['N', 'ctl.daynight'], ['T', 'ctl.time'], ['L', 'ctl.lang'], ['F3', 'ctl.debug'],
];

export class PauseMenu {
  constructor(actions) {
    this.actions = actions;      // { resume, save, load, exportFile, importFile, language, sound }
    this.el = document.getElementById('pause');
    this.list = document.getElementById('pause-list');
    this.open = false;
    this.view = 'main';          // 'main' | 'controls'
    this.cursor = 0;
    this.list.addEventListener('mousemove', (e) => {
      const li = e.target.closest('li');
      if (!li || !this.open) return;
      const i = [...this.list.children].indexOf(li);
      if (i >= 0 && i !== this.cursor) { this.cursor = i; this.mark(); play('tick'); }
    });
    this.list.addEventListener('click', (e) => {
      const li = e.target.closest('li');
      if (li && this.open) this.activate([...this.list.children].indexOf(li));
    });
    document.getElementById('pause-seal').addEventListener('click', () => { if (this.open) this.hide(); });
    document.getElementById('pause-back').addEventListener('click', () => this.back());
  }

  items() {
    if (this.view === 'controls') return [];
    if (this.view === 'audio') return audioItems();
    return [
      { id: 'resume', label: t('pause.resume') },
      { id: 'save', label: t('pause.save'), key: 'F5' },
      { id: 'load', label: t('pause.load'), key: 'F9' },
      { id: 'exportFile', label: t('pause.export'), key: 'F6' },
      { id: 'importFile', label: t('pause.import'), key: 'F7' },
      { id: 'language', label: t('pause.language', { lang: language() === 'pl' ? 'Polski' : 'English' }), key: 'L' },
      { id: 'sound', label: t('pause.audio') },
      { id: 'controls', label: t('pause.controls') },
    ];
  }

  show() {
    this.open = true;
    this.view = 'main';
    this.cursor = 0;
    this.fresh = true;
    this.el.classList.remove('hidden', 'closing');
    void this.el.offsetWidth;
    this.el.classList.add('opening');
    play('open');
    this.draw();
  }

  hide() {
    this.open = false;
    this.el.classList.remove('opening');
    this.el.classList.add('closing');
    play('close');
    setTimeout(() => { if (!this.open) this.el.classList.add('hidden'); }, 180);
  }

  back() {
    if (this.view !== 'main') { this.cursor = this.view === 'audio' ? 6 : 7; this.view = 'main'; this.fresh = true; play('select'); this.draw(); } else this.hide();
  }

  activate(i) {
    const it = this.items()[i];
    if (!it) return;
    play('select');
    if (it.id === 'controls') { this.view = 'controls'; this.fresh = true; this.draw(); return; }
    if (it.id === 'sound') { this.view = 'audio'; this.cursor = 0; this.fresh = true; this.draw(); return; }
    if (this.view === 'audio') {
      if (activateAudio(it)) this.back(); else this.draw();
      return;
    }
    if (it.id === 'resume') { this.hide(); return; }
    const closeAfter = this.actions[it.id]();
    if (closeAfter) this.hide(); else this.draw();
  }

  update(input) {
    if (!this.open) return false;
    if (input.wasPressed('Escape')) { this.back(); return true; }
    if (this.view === 'audio') {
      const it = this.items()[this.cursor];
      if (it && it.id.startsWith('vol:')) {
        if (input.wasPressed('KeyA', 'ArrowLeft')) { adjustVol(it.id.slice(4), -1); this.draw(); }
        if (input.wasPressed('KeyD', 'ArrowRight')) { adjustVol(it.id.slice(4), 1); this.draw(); }
      }
    }
    if (this.view === 'controls') {
      if (input.wasPressed('KeyE', 'Enter', 'Space')) this.back();
      return true;
    }
    const n = this.items().length;
    if (input.wasPressed('KeyW', 'ArrowUp')) { this.cursor = (this.cursor + n - 1) % n; this.mark(); play('tick'); }
    if (input.wasPressed('KeyS', 'ArrowDown')) { this.cursor = (this.cursor + 1) % n; this.mark(); play('tick'); }
    if (input.wasPressed('KeyE', 'Enter', 'Space')) this.activate(this.cursor);
    return true;
  }

  refresh() { if (this.open) this.draw(); }

  draw() {
    document.getElementById('pause-title').textContent = t(this.view === 'controls' ? 'pause.controls' : this.view === 'audio' ? 'pause.audio' : 'pause.title');
    if (this.view === 'main' && window.__bootMs) {                   // ile trwał start (diagnostyka)
      const small = document.createElement('div');
      small.style.cssText = 'font-size:.5em;opacity:.75';
      small.textContent = `wczytano w ${(window.__bootMs / 1000).toFixed(1)} s`;
      document.getElementById('pause-title').appendChild(small);
    }
    if (this.view === 'audio' && window.vaeldor?.amb) {             // co teraz gra w tle (diagnostyka)
      const small = document.createElement('div');
      small.style.cssText = 'font-size:.5em;opacity:.75';
      small.textContent = window.vaeldor.amb.playing();
      document.getElementById('pause-title').appendChild(small);
    }
    const ctl = document.getElementById('pause-controls');
    const back = document.getElementById('pause-back');
    back.textContent = t('pause.back');
    if (this.view === 'controls') {
      this.list.classList.add('hidden');
      ctl.classList.remove('hidden');
      back.classList.remove('hidden');
      ctl.innerHTML = '';
      for (const [k, label] of CONTROLS) {
        const row = document.createElement('div');
        const kk = document.createElement('kbd');
        kk.textContent = k;
        const sp = document.createElement('span');
        sp.textContent = t(label);
        row.append(kk, sp);
        ctl.appendChild(row);
      }
      return;
    }
    ctl.classList.add('hidden');
    back.classList.add('hidden');
    this.list.classList.remove('hidden');
    this.list.classList.toggle('still', !this.fresh);
    this.fresh = false;
    this.list.innerHTML = '';
    this.items().forEach((it, i) => {
      const li = document.createElement('li');
      li.textContent = it.label;
      if (it.val) {
        const k = document.createElement('kbd');
        k.textContent = it.val;
        li.appendChild(k);
      }
      if (it.key) {
        const k = document.createElement('kbd');
        k.textContent = it.key;
        li.appendChild(k);
      }
      li.style.animationDelay = `${i * 30}ms`;
      this.list.appendChild(li);
    });
    this.mark();
  }

  mark() {
    [...this.list.children].forEach((li, i) => li.classList.toggle('sel', i === this.cursor));
  }
}
