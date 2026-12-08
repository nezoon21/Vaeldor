// Ekran tytułowy: logo, iskry nad kominkiem, menu na ramce średniej (Kontynuuj / Nowa gra / Język).
// Sterowanie jak wszędzie: W/S, E/Enter, 1-9, myszka. Nowa gra przy istniejącym zapisie pyta o potwierdzenie.
import { t, language } from '../core/i18n.js';
import { play } from './sfx.js';
import { audioItems, adjustVol, activateAudio } from './audiorows.js';

export class Title {
  constructor(actions) {
    this.actions = actions;       // { hasSave, cont, fresh, language }
    this.el = document.getElementById('title');
    this.list = document.getElementById('title-list');
    this.open = false;
    this.cursor = 0;
    this.confirm = false;
    this.view = 'main';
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
    const embers = document.getElementById('title-embers');
    for (let i = 0; i < 18; i++) {
      const s = document.createElement('i');
      s.style.left = `${(i * 53 + 7) % 100}%`;
      s.style.animationDelay = `${-((i * 37) % 90) / 10}s`;
      s.style.animationDuration = `${7 + (i * 13) % 6}s`;
      embers.appendChild(s);
    }
  }

  items() {
    if (this.view === 'audio') return audioItems();
    const it = [];
    if (this.actions.hasSave()) it.push({ id: 'cont', label: t('title.continue') });
    it.push({ id: 'fresh', label: this.confirm ? t('title.sure') : t('title.new') });
    it.push({ id: 'sound', label: t('pause.audio') });
    it.push({ id: 'language', label: t('pause.language', { lang: language() === 'pl' ? 'Polski' : 'English' }), key: 'L' });
    return it;
  }

  show() {
    this.open = true;
    this.cursor = 0;
    this.confirm = false;
    this.view = 'main';
    document.body.classList.add('on-title');
    this.el.classList.remove('hidden');
    this.draw();
  }

  hide() {
    this.open = false;
    document.body.classList.remove('on-title');
    this.el.classList.add('closing');
    play('open');
    setTimeout(() => { this.el.classList.add('hidden'); this.el.classList.remove('closing'); }, 380);
  }

  activate(i) {
    const it = this.items()[i];
    if (!it) return;
    play('select');
    if (this.view === 'audio') { if (activateAudio(it)) { this.view = 'main'; this.cursor = this.items().findIndex((x) => x.id === 'sound'); } this.draw(); return; }
    if (it.id === 'sound') { this.view = 'audio'; this.cursor = 0; this.draw(); return; }
    if (it.id === 'cont') { this.actions.cont(); this.hide(); return; }
    if (it.id === 'language') { this.actions.language(); this.draw(); return; }
    if (this.actions.hasSave() && !this.confirm) { this.confirm = true; this.draw(); return; }
    this.actions.fresh(); this.hide();
  }

  update(input) {
    if (!this.open) return false;
    const n = this.items().length;
    if (this.view === 'audio') {
      const it = this.items()[this.cursor];
      if (it && it.id.startsWith('vol:')) {
        if (input.wasPressed('KeyA', 'ArrowLeft')) { adjustVol(it.id.slice(4), -1); this.draw(); }
        if (input.wasPressed('KeyD', 'ArrowRight')) { adjustVol(it.id.slice(4), 1); this.draw(); }
      }
      if (input.wasPressed('Escape')) { this.view = 'main'; this.cursor = this.items().findIndex((x) => x.id === 'sound'); this.draw(); return true; }
    }
    if (input.wasPressed('KeyW', 'ArrowUp')) { this.cursor = (this.cursor + n - 1) % n; this.confirm = false; this.draw(); play('tick'); }
    if (input.wasPressed('KeyS', 'ArrowDown')) { this.cursor = (this.cursor + 1) % n; this.confirm = false; this.draw(); play('tick'); }
    if (this.view === 'main' && input.wasPressed('KeyL')) { this.actions.language(); this.draw(); }
    if (this.view === 'main') for (let i = 0; i < Math.min(9, n); i++) if (input.wasPressed(`Digit${i + 1}`)) { this.cursor = i; this.activate(i); }
    if (input.wasPressed('KeyE', 'Enter', 'Space')) this.activate(this.cursor);
    if (input.wasPressed('Escape')) { this.confirm = false; this.draw(); }
    return true;
  }

  refresh() { if (this.open) this.draw(); }

  draw() {
    document.getElementById('title-sub').textContent = t('title.sub');
    document.getElementById('title-foot').textContent = t('title.foot');
    this.list.innerHTML = '';
    this.items().forEach((it, i) => {
      const li = document.createElement('li');
      li.textContent = it.label;
      if (it.val || it.key) { const k = document.createElement('kbd'); k.textContent = it.val || it.key; li.appendChild(k); }
      if (it.id === 'fresh' && this.confirm) li.classList.add('danger');
      this.list.appendChild(li);
    });
    this.mark();
  }

  mark() { [...this.list.children].forEach((li, i) => li.classList.toggle('sel', i === this.cursor)); }
}
