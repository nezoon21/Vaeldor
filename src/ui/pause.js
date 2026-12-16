// Menu pauzy (Esc): ramka średnia, te same klawisze co w rozmowie (W/S, E/Enter, Esc) i obsługa myszki.
// Gra stoi, gdy menu jest otwarte. Akcje przekazuje main.js.
import { t, language } from '../core/i18n.js';
import { play } from './sfx.js';
import { audioItems, adjustVol, activateAudio } from './audiorows.js';
import { ACTIONS, keyOf, keyName, setBind, resetBinds, isReserved } from '../core/keybinds.js';
import { el, icon, sceneCanvas, sceneKind, placeName, whenInGame, whoIs, keys } from './scene.js';

const kn = (id) => keyName(keyOf(id));
const controls = () => [
  ['WASD / ↑↓←→', 'ctl.move'], ['Shift', 'ctl.sprint'], [`${kn('crouch')} / ${kn('jump')}`, 'ctl.crouchjump'], [kn('emotes'), 'ctl.emotes'], [kn('use'), 'ctl.use'],
  [`${kn('attack')} / Spacja`, 'ctl.attack'], [`${kn('skill1')} / ${kn('skill2')} / ${kn('skill3')}`, 'ctl.skills'], [kn('sheathe'), 'kb.sheathe'], ['F8', 'ctl.combatmode'],
  [kn('inv'), 'ctl.inv'], [kn('sheet'), 'ctl.sheet'], [kn('cal'), 'ctl.cal'], [kn('map'), 'ctl.map'], ['Esc', 'ctl.menu'],
  ['F5 / F9', 'ctl.saveload'], ['F2', 'ctl.dyncam'], ['N', 'ctl.daynight'], ['T', 'ctl.time'], ['L', 'ctl.lang'], ['F3', 'ctl.debug'],
];

export class PauseMenu {
  constructor(actions, ctx) {
    this.actions = actions;      // { language, sound, toTitle }
    this.ctx = ctx;              // { chron, hero, info, maxima }
    this.el = document.getElementById('pause');
    this.list = document.getElementById('pause-list');
    this.open = false;
    this.view = 'main';          // 'main' | 'settings' | 'audio' | 'controls' | 'keys'
    this.waitFor = null;         // id akcji, której klawisza czekamy
    this.note = '';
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
    if (this.view === 'keys') {
      return [
        ...ACTIONS.map((a) => ({ id: 'bind:' + a.id, label: t(a.label), val: this.waitFor === a.id ? t('kb.press') : keyName(keyOf(a.id)) })),
        { id: 'resetkeys', label: t('kb.reset') },
        { id: 'back', label: t('pause.back') },
      ];
    }
    if (this.view === 'settings') {
      return [
        { id: 'language', label: t('pause.language', { lang: language() === 'pl' ? 'Polski' : 'English' }), key: 'L' },
        { id: 'sound', label: t('pause.audio') },
        { id: 'controls', label: t('pause.controls') },
        { id: 'keys', label: t('kb.title') },
        { id: 'back', label: t('pause.back') },
      ];
    }
    return [
      { id: 'resume', label: t('pause.resume'), ic: 'sword', key: 'Esc' },
      { id: 'chron', label: t('menu.chron'), ic: 'book' },
      { id: 'settings', label: t('menu.settings'), ic: 'gear' },
      { id: 'toTitle', label: t('menu.to_title'), ic: 'door' },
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
    if (this.input) this.input.capture = null; this.waitFor = null;
    this.ctx.chron.close();
    this.open = false;
    this.el.classList.remove('opening');
    this.el.classList.add('closing');
    play('close');
    setTimeout(() => { if (!this.open) this.el.classList.add('hidden'); }, 180);
  }

  go(view, cursor = 0) { this.view = view; this.cursor = cursor; this.fresh = true; this.draw(); }

  back() {
    if (this.view === 'main') { this.hide(); return; }
    play('select');
    if (this.view === 'settings') this.go('main', 2);
    else this.go('settings', this.view === 'audio' ? 1 : this.view === 'keys' ? 3 : 2);
  }

  activate(i) {
    const it = this.items()[i];
    if (!it) return;
    play('select');
    if (this.view === 'audio') {
      if (activateAudio(it)) this.back(); else this.draw();
      return;
    }
    if (it.id === 'back') { this.back(); return; }
    if (it.id === 'resume') { this.hide(); return; }
    if (it.id === 'chron') { this.ctx.chron.show(true); return; }
    if (it.id === 'settings') { this.go('settings'); return; }
    if (it.id === 'sound') { this.go('audio'); return; }
    if (it.id === 'controls') { this.go('controls'); return; }
    if (it.id === 'keys') { this.go('keys'); return; }
    if (it.id === 'resetkeys') { resetBinds(); this.note = t('kb.resetdone'); this.draw(); return; }
    if (it.id.startsWith('bind:') && this.input) { this.startBind(it.id.slice(5)); return; }
    this.actions[it.id]();
    this.draw();
  }

  // Czekanie na klawisz dla akcji: Esc anuluje, systemowe klawisze są zarezerwowane
  startBind(id) {
    this.waitFor = id; this.note = ''; this.draw();
    this.input.capture = (code) => {
      this.input.capture = null; this.waitFor = null;
      if (code === 'Escape') { this.draw(); return; }
      if (isReserved(code)) { this.note = t('kb.reserved'); play('error'); this.draw(); return; }
      const sw = setBind(id, code);
      this.note = sw ? t('kb.swapped', { name: t(ACTIONS.find((a) => a.id === sw).label) }) : '';
      play('select'); this.draw();
    };
  }

  update(input) {
    this.input = input;
    if (!this.open) return false;
    if (this.waitFor) return true;
    if (this.ctx.chron.open) return this.ctx.chron.update(input);
    if (this.view === 'settings' && input.wasPressed('KeyL')) { this.actions.language(); this.draw(); }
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
    const main = this.view === 'main';
    const titles = { main: 'pause.title', settings: 'menu.settings', audio: 'pause.audio', controls: 'pause.controls', keys: 'kb.title' };
    document.getElementById('pause-title').textContent = t(titles[this.view]);
    const sub = document.getElementById('pause-sub');
    this.list.classList.toggle('bindlist', this.view === 'keys');
    const card = document.getElementById('pause-card'), bars = document.getElementById('pause-bars');
    this.el.classList.toggle('wide', main);
    card.classList.toggle('hidden', !main);
    bars.classList.toggle('hidden', !main);
    card.replaceChildren(); bars.replaceChildren();
    if (main) {
      const { flags, state } = this.ctx.info();
      sub.textContent = `${placeName(state)} · ${whenInGame(state)}`;
      card.append(sceneCanvas(sceneKind(state), this.ctx.hero), el('div', 'card-name', whoIs(flags)));
      const max = this.ctx.maxima(), v = flags.vit || max;
      for (const [k, cls] of [['hp', 'hp'], ['mana', 'mana'], ['sta', 'sta']]) {
        const row = el('div', 'mbar ' + cls), track = el('i'), fill = el('b');
        fill.style.width = `${Math.max(0, Math.min(100, (v[k] / max[k]) * 100))}%`;
        track.append(fill);
        row.append(el('span', '', t('menu.' + k)), track, el('em', '', `${Math.round(v[k])}/${Math.round(max[k])}`));
        bars.append(row);
      }
    } else if (this.view === 'settings' && window.__bootMs) {        // ile trwał start (diagnostyka)
      const r = window.vaeldor?.renderer, gl = r?.three?.getContext(), dbg = gl?.getExtension('WEBGL_debug_renderer_info');
      const gpu = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL).replace(/^ANGLE \((.*)\)$/, '$1') : '';
      sub.textContent = `wczytano w ${(window.__bootMs / 1000).toFixed(1)} s${r?.lastFps ? ` · ${Math.round(r.lastFps)} kl/s` : ''}${gpu ? ` · karta: ${gpu}` : ''}`;
    } else if (this.view === 'keys') sub.textContent = this.note || t('kb.hint');
    else sub.textContent = this.view === 'audio' && window.vaeldor?.amb ? window.vaeldor.amb.playing() : '';
    document.getElementById('pause-keys').replaceChildren(keys(main
      ? [['W S', t('chron.k_sel')], ['E', t('chron.k_ok')], ['F5 / F9', t('ctl.saveload')]]
      : [['W S', t('chron.k_sel')], ['E', t('chron.k_ok')], ['Esc', t('chron.k_back')]]));

    const ctl = document.getElementById('pause-controls');
    const back = document.getElementById('pause-back');
    back.textContent = t('pause.back');
    const body = document.getElementById('pause-body');
    body.classList.toggle('hidden', this.view === 'controls');
    ctl.classList.toggle('hidden', this.view !== 'controls');
    back.classList.toggle('hidden', this.view !== 'controls');
    if (this.view === 'controls') {
      ctl.replaceChildren(...controls().map(([k, label]) => { const row = el('div'); row.append(el('kbd', '', k), el('span', '', t(label))); return row; }));
      return;
    }
    this.list.classList.toggle('still', !this.fresh);
    this.fresh = false;
    const top = this.list.scrollTop;           // przerysowanie po przypisaniu nie przewija listy na górę
    this.list.replaceChildren();
    this.items().forEach((it, i) => {
      const li = el('li', '', it.label);
      if (it.ic) li.prepend(icon(it.ic));
      if (it.val) li.append(el('kbd', '', it.val));
      if (it.key) li.append(el('kbd', '', it.key));
      li.style.animationDelay = `${i * 30}ms`;
      this.list.appendChild(li);
    });
    this.list.scrollTop = top;
    this.mark();
  }

  mark() {
    [...this.list.children].forEach((li, i) => li.classList.toggle('sel', i === this.cursor));
    if (this.view === 'keys') this.list.children[this.cursor]?.scrollIntoView({ block: 'nearest' });      // długa lista: kursor zawsze widoczny
  }
}
