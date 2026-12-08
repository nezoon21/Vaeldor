// Ogólny interfejs: paski zdrowia/many/kondycji, kompas, pora dnia, szybkie sloty (1-5), sakiewka.
// Wszystko na tych samych ramkach co reszta UI (frame_sm, pergamin, złoto). Szybkie sloty to przedmioty
// użytkowe (pole "use" w data/items.json) z ekwipunku, w kolejności pliku; klawisze 1-5 lub klik.
import { t } from '../core/i18n.js';
import { icon } from './icons.js';
import { maxima } from '../world/vitals.js';
import { xpToNext } from '../world/character.js';
import { Orb } from './orb.js';

export const SLOT_COUNT = 5;
const DIR_VEC = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

// Tarcza kompasu 18x18 rysowana pikselami: ciemna tarcza ze złotym rantem, znaczniki stron świata (N czerwone),
// igła wskazuje kierunek patrzenia (złoty grot, ciemnoczerwony ogon).
function drawCompass(cv, facing) {
  const g = cv.getContext('2d');
  g.clearRect(0, 0, 18, 18);
  const px = (x, y, c) => { g.fillStyle = c; g.fillRect(x, y, 1, 1); };
  for (let y = 0; y < 18; y++) for (let x = 0; x < 18; x++) {
    const d = Math.hypot(x - 8.5, y - 8.5);
    if (d <= 9) px(x, y, d > 8.2 ? '#1a0e08' : d > 7 ? (x + y < 17 ? '#f4d878' : '#c88a2a') : d > 6.3 ? '#7a4f10' : '#241610');
  }
  px(8, 2, '#d8342a'); px(9, 2, '#d8342a'); px(8, 3, '#d8342a'); px(9, 3, '#d8342a');       // N
  for (const [x, y] of [[8, 14], [9, 14], [8, 15], [9, 15], [2, 8], [2, 9], [3, 8], [3, 9], [14, 8], [14, 9], [15, 8], [15, 9]]) px(x, y, '#d8c48e');
  const [dx, dy] = DIR_VEC[facing];
  // igła: wzdłuż osi kierunku, szerokość zmniejsza się ku końcom
  for (let k = -4; k <= 5; k++) {
    const half = k >= 0 ? (k < 2 ? 1 : 0) : (k > -3 ? 1 : 0);
    const col = k >= 0 ? (k < 3 ? '#ffe27a' : '#ffd04a') : '#8a1a1a';
    for (let w = -half; w <= half + 1; w++) {
      const along = dx ? (dx > 0 ? 9 + k : 8 - k) : (dy > 0 ? 9 + k : 8 - k);
      const cross = 8 + w;
      if (half === 0 && w === 1) continue;
      if (dx) px(along, cross, col); else px(cross, along, col);
    }
  }
  px(8, 8, '#2a1a10'); px(9, 9, '#2a1a10'); px(9, 8, '#fff0b0'); px(8, 9, '#fff0b0');
}

export class Status {
  constructor(items, onUse) {
    this.items = items;
    this.onUse = onUse;
    const $ = (id) => document.getElementById(id);
    this.el = { root: $('status'), name: $('st-name'), lvl: $('st-lvl'), xp: $('st-xp'), compass: $('hud-compass'), phase: $('hud-phase'), slots: $('hotbar') };
    this.orb = new Orb(document.getElementById('orb'));
    this.nums = {};
    for (const k of ['hp', 'mana', 'sta']) this.nums[k] = { txt: $(`txt-${k}`), box: $(`vn-${k}`) };
    this.alert = $('vnums');
    this.cache = {};
    this.slotEls = [];
    for (let i = 0; i < SLOT_COUNT; i++) {
      const s = document.createElement('div');
      s.className = 'slot empty';
      s.innerHTML = '<span class="sk"></span><span class="sc"></span>';
      s.querySelector('.sk').textContent = String(i + 1);
      s.addEventListener('click', () => this.onUse(i));
      this.el.slots.appendChild(s);
      this.slotEls.push(s);
    }
  }

  // Przedmioty użytkowe z ekwipunku w stałej kolejności (kolejność pliku items.json)
  usable(inv) {
    return Object.entries(this.items).filter(([id, d]) => d && d.use && inv.items[id] > 0).map(([id]) => id).slice(0, SLOT_COUNT);
  }

  refresh() { this.cache = {}; }
  setVisible(on) { this.el.root.classList.toggle('dim', !on); }

  update(flags, dt, facing, time) {
    const c = flags.char, v = flags.vit, m = maxima(flags);
    this.text('name', this.el.name, t('ui.name'));
    this.text('lvl', this.el.lvl, t('ui.lvl', { n: c.level }));
    const xpPct = c.level >= 10 ? 100 : Math.floor((c.xp / xpToNext(c.level)) * 100);
    if (this.cache.xp !== xpPct) { this.cache.xp = xpPct; this.el.xp.style.width = `${xpPct}%`; }
    let anyLow = false;
    for (const k of ['hp', 'mana', 'sta']) {
      const n = this.nums[k], txt = `${Math.round(v[k])}/${Math.round(m[k])}`;
      if (n.v !== txt) { n.v = txt; n.txt.textContent = txt; }
      const low = v[k] / m[k] < 0.25;
      n.box.classList.toggle('low', low); anyLow = anyLow || low;
    }
    this.alert.classList.toggle('alert', anyLow);
    this.orb.draw(dt, v.hp / m.hp, v.mana / m.mana, v.sta / m.sta, !!v.tired);
    this.el.root.classList.toggle('tired', !!v.tired);
    if (this.cache.facing !== facing) { this.cache.facing = facing; drawCompass(this.el.compass, facing); }
    const night = time.darkness() > 0.5;
    if (this.cache.night !== night) {
      this.cache.night = night;
      this.el.phase.textContent = '';
      this.el.phase.appendChild(icon(night ? 'moon' : 'sun', 2));
    }
    // sloty
    const ids = this.usable(flags.inv);
    const sig = ids.map((id) => id + flags.inv.items[id]).join(',') ;
    if (this.cache.slots !== sig) {
      this.cache.slots = sig;
      this.slotEls.forEach((s, i) => {
        const id = ids[i];
        s.querySelector('canvas')?.remove();
        s.classList.toggle('empty', !id);
        s.title = id ? t(`item.${id}`) : '';
        s.querySelector('.sc').textContent = id ? String(flags.inv.items[id]) : '';
        if (id) s.insertBefore(icon(id, 3), s.firstChild);
        s.dataset.id = id || '';
      });
    }
  }

  text(key, el, v) { if (this.cache[key] !== v) { this.cache[key] = v; el.textContent = v; } }
  flash(i) {
    const s = this.slotEls[i];
    if (!s) return;
    s.classList.remove('used'); void s.offsetWidth; s.classList.add('used');
  }
}
