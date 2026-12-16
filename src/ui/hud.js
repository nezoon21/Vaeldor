import { t } from '../core/i18n.js';
import { money, icon } from './icons.js';
import { attachFrame, crest, keycap } from './hudart.js';
import { calmFrame } from './herocard.js';
import { LAYOUT } from './status.js';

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
      top: LAYOUT === 2 ? attachFrame(document.getElementById('hud-top'), 'village', { fn: calmFrame(() => this.townRim || 'village') }) : attachFrame(document.getElementById('hud-top'), 'village', { seed: 11 }),
      purse: LAYOUT === 2 ? attachFrame(document.getElementById('purse'), 'bronze', { fn: calmFrame(() => tierOf(this.cache && this.cache.goldN || 0)) }) : attachFrame(document.getElementById('purse'), 'bronze', { seed: 9 }),
    };
    this.el.hintKey.getContext('2d').drawImage(keycap('A'), 0, 0);
    this.setTown('village', 'ardenmark');
    this.cache = {};
    this.messageTimer = 0;
    this.debugOn = false;
    this.initLocPanel();
  }

  // Panel lokacji: nie zasłania świata na stałe. Pełny pokazuje się przy zmianie lokacji (i na starcie), po kilku sekundach
  // zwija się, a rozwija po najechaniu myszką. Tryb: ?lok=A (tytuł lokacji na środku + mały pasek z czasem) albo ?lok=B (sam medalion kompasu).
  initLocPanel() {
    const mode = (new URLSearchParams(location.search).get('lok') || localStorage.getItem('vaeldor.locMode') || 'B').toUpperCase();
    this.locMode = mode === 'A' ? 'A' : 'B';
    document.body.classList.add(`loc-${this.locMode}`);
    this.top = document.getElementById('hud-top');
    this.mini = document.createElement('div'); this.mini.id = 'hud-mini'; this.top.appendChild(this.mini);
    this.miniWx = document.createElement('i'); this.mini.appendChild(this.miniWx);
    this.wxSlot = document.createElement('i'); this.wxSlot.id = 'hud-wx';
    document.getElementById('hud-clock').insertBefore(this.wxSlot, document.getElementById('hud-date'));
    this.topTimer = 6; this.hover = false;
    this.top.addEventListener('mouseenter', () => { this.hover = true; this.syncTop(); });
    this.top.addEventListener('mouseleave', () => { this.hover = false; this.syncTop(); });
    this.banner = document.createElement('div');
    this.banner.id = 'hud-banner';
    this.banner.innerHTML = '<div class="bn-rule"></div><div class="bn-title"></div><div class="bn-rule"></div>';
    document.getElementById('hud').appendChild(this.banner);
    this.syncTop();
  }

  syncTop() { this.top.classList.toggle('open', this.hover || this.topTimer > 0); }

  announce(name, banner) {
    this.topTimer = this.locMode === 'B' ? 6 : 5;
    this.syncTop();
    if (banner) {      // duży napis tylko przy wejściu do nazwanego obszaru na zewnątrz (miasto, las, droga), nigdy do budynku
      this.banner.querySelector('.bn-title').textContent = name;
      this.banner.classList.remove('show'); void this.banner.offsetWidth; this.banner.classList.add('show');
    }
  }

  set(key, text) {
    if (this.cache[key] === text) return;
    this.cache[key] = text;
    this.el[key].textContent = text;
    if (key === 'time' && this.mini) this.mini.dataset.time = text;
  }

  // Teksty stałe (po zmianie języka)
  setStatic() { this.set('help', t('ui.help')); }

  // outdoor = lokacja na zewnątrz; napis pokazuje się tylko gdy to INNY nazwany obszar niż ostatnio odwiedzony na zewnątrz (powrót z budynku do tego samego miasta go nie wywołuje)
  setLocation(name, outdoor = false) {
    if (this.cache.location !== name) this.announce(name, outdoor && this.cache.location !== undefined && name !== this.lastOutdoor);
    if (outdoor) this.lastOutdoor = name;
    this.set('location', name);
  }
  setTime(label) { this.set('time', label); }
  // Data i opis dnia: święto (złoto), targ (czerwień) albo pora roku i pogoda
  // short = data z porą roku pod godziną przy zwiniętym kompasie
  setDate(date, sub, kind, short = '', wx = '') {
    if (this.mini && this.mini.dataset.date !== short) this.mini.dataset.date = short;
    if (wx && this.cache.wx !== wx) {                       // ikona pogody przy dacie (kompas i rozwinięty panel)
      this.cache.wx = wx;
      this.miniWx.replaceChildren(icon(wx, 2));
      this.wxSlot.replaceChildren(icon(wx, 1.5));
    }
    this.set('date', date);
    this.set('sub', sub);
    this.el.sub.dataset.kind = kind || '';
  }
  // Panel miasta: size = village | town | city (ramka), cont = klucz godła kontynentu (CONT w hudart.js)
  setTown(size, cont) {
    this.townRim = size;
    if (LAYOUT === 2) this.frames.top.draw(); else this.frames.top.setRim(size);
    const g = this.el.crest.getContext('2d');
    g.clearRect(0, 0, 13, 15);
    g.drawImage(crest(cont, size), 0, 0);
    this.el.crest.parentElement.classList.toggle('crenel', size !== 'village');
  }

  setGold(n) {
    if (this.cache.goldN === n) return;
    const before = this.cache.goldN;
    this.cache.goldN = n;
    if (LAYOUT === 2) {
      this.frames.purse.draw();
      // licznik dobiega do nowej kwoty, moneta podskakuje, nad sakiewką unosi się +N / −N
      if (before !== undefined) {
        this.goldAnim = { from: this.goldShown ?? before, to: n, t: 0 };
        const p = document.getElementById('purse');
        p.classList.remove('gain', 'loss'); void p.offsetWidth; p.classList.add(n > before ? 'gain' : 'loss');
        const f = document.createElement('div'); f.className = `purse-float ${n > before ? 'gain' : 'loss'}`;
        f.textContent = `${n > before ? '+' : '−'}${Math.abs(n - before)}`;
        p.appendChild(f); setTimeout(() => f.remove(), 1300);
        return;
      }
      this.goldShown = n;
    }
    this.el.gold.textContent = '';
    this.el.gold.appendChild(money(n, 2));
  }

  tickGold(dt) {
    const a = this.goldAnim; if (!a) return;
    a.t = Math.min(1, a.t + dt / 0.6);
    const v = Math.round(a.from + (a.to - a.from) * (1 - (1 - a.t) ** 3));
    if (v !== this.goldShown) { this.goldShown = v; this.el.gold.textContent = ''; this.el.gold.appendChild(money(v, 2)); }
    if (a.t >= 1) this.goldAnim = null;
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
    const m = this.el.message;
    if (LAYOUT === 2 && (m.classList.contains('hidden') || m.classList.contains('leaving'))) { m.classList.remove('leaving'); m.style.animation = 'none'; void m.offsetWidth; m.style.animation = ''; }
    m.classList.remove('hidden');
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
    this.tickGold(dt);
    if (this.topTimer > 0) { this.topTimer -= dt; if (this.topTimer <= 0) this.syncTop(); }
    if (this.messageTimer > 0) {
      this.messageTimer -= dt;
      if (this.messageTimer <= 0) {
        if (LAYOUT === 2) { const m = this.el.message; m.classList.add('leaving'); setTimeout(() => { if (this.messageTimer <= 0) m.classList.add('hidden'); m.classList.remove('leaving'); }, 260); }
        else this.el.message.classList.add('hidden');
      }
    }
  }
}
