// Ekran tytułowy: logo, iskry nad kominkiem, menu na ramce średniej (Kontynuuj / Nowa gra / Język).
// Sterowanie jak wszędzie: W/S, E/Enter, 1-9, myszka. Nowa gra przy istniejącym zapisie pyta o potwierdzenie.
import { t, language } from '../core/i18n.js';
import { play } from './sfx.js';
import { TitleBg, menuLineY } from './titlebg.js';
import { audioItems, adjustVol, activateAudio } from './audiorows.js';
import { el, icon, sceneCanvas, sceneKind, placeName, whenInGame } from './scene.js';

export class Title {
  constructor(actions) {
    this.actions = actions;       // { hasSave, saved, cont, fresh, language, chron, hero }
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
    this.bg = new TitleBg(document.getElementById('title-canvas'));
    const place = () => this.el.style.setProperty('--tb-menu-y', `${menuLineY()}px`);
    addEventListener('resize', place); place();
  }

  items() {
    if (this.view === 'audio') return audioItems();
    if (this.view === 'settings') {
      return [
        { id: 'language', label: t('pause.language', { lang: language() === 'pl' ? 'Polski' : 'English' }), key: 'L' },
        { id: 'sound', label: t('pause.audio') },
        { id: 'back', label: t('pause.back') },
      ];
    }
    const it = [];
    if (this.actions.hasSave()) it.push({ id: 'cont', label: t('title.continue') });
    it.push({ id: 'chron', label: t('menu.chron'), ic: 'book' });
    it.push({ id: 'fresh', label: this.confirm ? t('title.sure') : t('title.new'), ic: 'quill' });
    it.push({ id: 'settings', label: t('menu.settings'), ic: 'gear' });
    return it;
  }

  go(view, id) { this.view = view; this.cursor = Math.max(0, this.items().findIndex((x) => x.id === id)); this.draw(); }

  back() {
    if (this.view === 'audio') this.go('settings', 'sound');
    else if (this.view === 'settings') this.go('main', 'settings');
    else { this.confirm = false; this.draw(); }
  }

  show() {
    this.open = true;
    this.cursor = 0;
    this.confirm = false;
    this.view = 'main';
    document.body.classList.add('on-title');
    this.el.classList.remove('hidden');
    this.bg.start();
    this.draw();
  }

  hide() {
    this.open = false;
    document.body.classList.remove('on-title');
    this.el.classList.add('closing');
    play('open');
    setTimeout(() => { this.el.classList.add('hidden'); this.el.classList.remove('closing'); this.bg.stop(); }, 380);
  }

  activate(i) {
    const it = this.items()[i];
    if (!it) return;
    play('select');
    if (this.view === 'audio') { if (activateAudio(it)) this.back(); else this.draw(); return; }
    if (it.id === 'back') { this.back(); return; }
    if (it.id === 'settings') { this.go('settings'); return; }
    if (it.id === 'sound') { this.go('audio'); return; }
    if (it.id === 'chron') { this.actions.chron.show(false); return; }
    if (it.id === 'cont') { this.actions.cont(); this.hide(); return; }
    if (it.id === 'language') { this.actions.language(); this.draw(); return; }
    if (this.actions.hasSave() && !this.confirm) { this.confirm = true; this.draw(); return; }
    this.actions.fresh(); this.hide();
  }

  update(input) {
    if (!this.open) return false;
    if (this.actions.chron.open) return this.actions.chron.update(input);
    const n = this.items().length;
    if (this.view === 'audio') {
      const it = this.items()[this.cursor];
      if (it && it.id.startsWith('vol:')) {
        if (input.wasPressed('KeyA', 'ArrowLeft')) { adjustVol(it.id.slice(4), -1); this.draw(); }
        if (input.wasPressed('KeyD', 'ArrowRight')) { adjustVol(it.id.slice(4), 1); this.draw(); }
      }
    }
    if (input.wasPressed('Escape')) { this.back(); return true; }
    if (input.wasPressed('KeyW', 'ArrowUp')) { this.cursor = (this.cursor + n - 1) % n; this.dirty = this.confirm; this.confirm = false; this.step(); play('tick'); }
    if (input.wasPressed('KeyS', 'ArrowDown')) { this.cursor = (this.cursor + 1) % n; this.dirty = this.confirm; this.confirm = false; this.step(); play('tick'); }
    if (this.view !== 'audio' && input.wasPressed('KeyL')) { this.actions.language(); this.draw(); }
    if (this.view === 'main') for (let i = 0; i < Math.min(9, n); i++) if (input.wasPressed(`Digit${i + 1}`)) { this.cursor = i; this.activate(i); }
    if (input.wasPressed('KeyE', 'Enter', 'Space')) this.activate(this.cursor);
    return true;
  }

  refresh() { this.cardKey = null; if (this.open) this.draw(); }

  draw() {
    document.getElementById('title-sub').textContent = t('title.sub');
    document.getElementById('title-foot').textContent = t('title.foot');
    const save = this.view === 'main' ? this.actions.saved() : null;
    const card = document.getElementById('title-card');
    card.classList.toggle('hidden', !save);
    document.getElementById('title-menu').classList.toggle('wide', !!save);
    // winieta z progiem tawerny jest kosztowna i ładuje obrazy asynchronicznie: budujemy ją raz (miga przy każdym przerysowaniu menu)
    const ck = save ? `${sceneKind(save)}|${save.time?.minutes}` : '';
    if (ck !== this.cardKey || !this.cardEl) {
      this.cardKey = ck; card.replaceChildren();
      this.cardEl = save ? sceneCanvas(sceneKind(save), this.actions.hero, 64, 62, null, true) : null;
      if (this.cardEl) card.append(this.cardEl);
    } else if (this.cardEl && !card.contains(this.cardEl)) card.append(this.cardEl);
    this.list.replaceChildren();
    this.items().forEach((it, i) => {
      const li = el('li', it.id, it.label);
      if (it.ic) li.prepend(icon(it.ic));
      if (it.val || it.key) li.append(el('kbd', '', it.val || it.key));
      if (it.id === 'cont' && save) li.append(el('small', '', `${placeName(save)} · ${whenInGame(save)} · ${t('menu.lvl', { n: save.flags.char?.level || 1 })}`));
      if (it.id === 'fresh' && this.confirm) li.classList.add('danger');
      this.list.appendChild(li);
    });
    this.mark();
  }

  // zmiana wyboru: bez przebudowy listy (przebudowa odtwarzała animację pojawiania = biały błysk)
  step() { if (this.dirty) { this.dirty = false; this.draw(); } else this.mark(); }

  mark() { [...this.list.children].forEach((li, i) => li.classList.toggle('sel', i === this.cursor)); }
}
