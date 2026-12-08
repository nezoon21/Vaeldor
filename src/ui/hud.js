import { t } from '../core/i18n.js';
import { money } from './icons.js';
import { attachFrame, crest, keycap } from './hudart.js';

// Sakiewka: ramka zależna od kwoty (w srebrnikach; 100 sr = 1 korona). ZAŁOŻENIE: progi robocze.
const tierOf = (n) => (n < 100 ? 'bronze' : n < 5000 ? 'silver' : 'gold');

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
      hintTxt: document.getElementById('hint-txt'),
      hintKey: document.getElementById('hint-key'),
      crest: document.getElementById('hud-crest'),
      message: document.getElementById('hud-message'),
      debug: document.getElementById('hud-debug'),
      help: document.getElementById('hud-help'),
    };
    this.frames = {
      top: attachFrame(document.getElementById('hud-top'), 'village', { seed: 11 }),
      purse: attachFrame(document.getElementById('purse'), 'bronze', { seed: 9 }),
    };
    this.el.hintKey.getContext('2d').drawImage(keycap('A'), 0, 0);
    this.setTown('village', 'ardenmark');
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
  // Panel miasta: size = village | town | city (ramka), cont = klucz godła kontynentu (CONT w hudart.js)
  setTown(size, cont) {
    this.frames.top.setRim(size);
    const g = this.el.crest.getContext('2d');
    g.clearRect(0, 0, 13, 15);
    g.drawImage(crest(cont, size), 0, 0);
    this.el.crest.parentElement.classList.toggle('crenel', size !== 'village');
  }

  setGold(n) {
    if (this.cache.goldN === n) return;
    this.cache.goldN = n;
    this.frames.purse.setRim(tierOf(n));
    this.el.gold.textContent = '';
    this.el.gold.appendChild(money(n, 2));
  }

  // Podpowiedź bez ramki: klawisz E (jeśli tekst go zawiera) i opis; anchor = pozycja nad głową gracza w pikselach ekranu
  setHint(text, anchor) {
    this.el.hint.classList.toggle('hidden', !text);
    if (!text) return;
    const m = /^\[?E\]?:?\s*(.*)$/.exec(text);
    if (this.cache.hint !== text) {
      this.cache.hint = text;
      this.el.hintTxt.textContent = m ? m[1] : text;
      this.el.hintKey.style.display = m ? '' : 'none';
    }
    if (anchor) { this.el.hint.style.left = `${Math.round(anchor.x)}px`; this.el.hint.style.top = `${Math.round(anchor.y)}px`; }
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
