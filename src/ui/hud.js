import { t } from '../core/i18n.js';
import { money } from './icons.js';

// Interfejs w HTML nad canvasem: lokacja, czas, podpowiedź interakcji, wiadomości, debug.
export class Hud {
  constructor() {
    this.el = {
      location: document.getElementById('hud-location'),
      time: document.getElementById('hud-time'),
      date: document.getElementById('hud-date'),
      sub: document.getElementById('hud-sub'),
      gold: document.getElementById('hud-gold'),
      hint: document.getElementById('hud-hint'),
      message: document.getElementById('hud-message'),
      debug: document.getElementById('hud-debug'),
      help: document.getElementById('hud-help'),
    };
    this.cache = {};
    this.messageTimer = 0;
    this.debugOn = false;
  }

  set(key, text) {
    if (this.cache[key] === text) return;
    this.cache[key] = text;
    this.el[key].textContent = text;
  }

  // Teksty stałe (po zmianie języka)
  setStatic() { this.set('help', t('ui.help')); }

  setLocation(name) { this.set('location', name); }
  setTime(label) { this.set('time', label); }
  // Data i opis dnia: święto (złoto), targ (czerwień) albo pora roku i pogoda
  setDate(date, sub, kind) {
    this.set('date', date);
    this.set('sub', sub);
    this.el.sub.dataset.kind = kind || '';
  }
  setGold(n) {
    if (this.cache.goldN === n) return;
    this.cache.goldN = n;
    this.el.gold.textContent = '';
    this.el.gold.appendChild(money(n, 2));
  }

  setHint(text) {
    this.el.hint.classList.toggle('hidden', !text);
    if (text) this.set('hint', text);
  }

  showMessage(text, seconds = 5) {
    this.set('message', text);
    this.el.message.classList.remove('hidden');
    this.messageTimer = seconds;
  }

  hideMessage() {
    this.messageTimer = 0;
    this.el.message.classList.add('hidden');
  }

  toggleDebug() {
    this.debugOn = !this.debugOn;
    this.el.debug.classList.toggle('hidden', !this.debugOn);
  }

  setDebug(text) { if (this.debugOn) this.set('debug', text); }

  update(dt) {
    if (this.messageTimer > 0) {
      this.messageTimer -= dt;
      if (this.messageTimer <= 0) this.el.message.classList.add('hidden');
    }
  }
}
