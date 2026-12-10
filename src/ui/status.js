// Ogólny interfejs: paski zdrowia/many/kondycji, kompas, pora dnia, szybkie sloty (1-5), sakiewka.
// Wszystko na tych samych ramkach co reszta UI (frame_sm, pergamin, złoto). Szybkie sloty to przedmioty
// użytkowe (pole "use" w data/items.json) z ekwipunku, w kolejności pliku; klawisze 1-5 lub klik.
import { t } from '../core/i18n.js';
import { icon } from './icons.js';
import { maxima } from '../world/vitals.js';
import { xpToNext } from '../world/character.js';
import { Orb } from './orb.js';
import { calmFrame, HeroFace, PixBar, slotMedal2, slotBelt2, keyBadgeURL } from './herocard.js';
import { LiveCompass } from './compasslive.js';
import { attachFrame, medal, compass, RIM, slotNiche, slotMedal, slotBelt } from './hudart.js';

export const SLOT_COUNT = 5;
// Wygląd slotów (obie ciemne): ?sloty=2 (domyślne) medaliony z pergaminem na pasie, ?sloty=1 stara ciemna wnęka
const SV = new URLSearchParams(location.search).get('sloty') === '1' ? 1 : 2;
const SLOT_DARK = SV === 2;
document.body.classList.add(`sv${SV}`);
// Układ HUD: domyślnie 2 (karta gracza w lewym górnym rogu, kompas w prawym górnym), ?uklad=1 to stary układ.
// Wybór zapamiętuje się w localStorage (vaeldor.layout); ?uklad=1 wraca do starego.
const LQ = new URLSearchParams(location.search).get('uklad');
if (LQ === '1' || LQ === '2') localStorage.setItem('vaeldor.layout', LQ);
export const LAYOUT = (LQ || localStorage.getItem('vaeldor.layout')) === '1' ? 1 : 2;   // domyślnie nowy układ (10.12.2026), stary: ?uklad=1
document.body.classList.add(`lay${LAYOUT}`);
const DIR_VEC = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

// Kompas (hudart.js): jasna tarcza, igła wskazuje kierunek patrzenia. Rysunki 4 kierunków robimy raz.
const compassCache = {};
function drawCompass(cv, facing) {
  const img = compassCache[facing] || (compassCache[facing] = compass(facing));
  if (cv.width !== img.width || cv.height !== img.height) {
    cv.width = img.width; cv.height = img.height;
    const st = document.documentElement.style;
    st.setProperty('--cw', img.width); st.setProperty('--ch', img.height); st.setProperty('--cy', img.cy);
  }
  const g = cv.getContext('2d');
  g.clearRect(0, 0, cv.width, cv.height);
  g.drawImage(img, 0, 0);
}

export class Status {
  constructor(items, onUse) {
    this.items = items;
    this.onUse = onUse;
    const $ = (id) => document.getElementById(id);
    this.el = { root: $('status'), name: $('st-name'), lvl: $('st-lvl'), xp: $('st-xp'), compass: $('hud-compass'), phase: $('hud-phase'), slots: $('hb-items') };
    this.rimKey = 'neutral';
    this.frame = LAYOUT === 2 ? attachFrame($('vplaque'), 'neutral', { fn: calmFrame(() => this.rimKey) }) : attachFrame($('vplaque'), 'neutral', { seed: 3 });
    if (LAYOUT === 2) {    // portret na żywo zamiast emblematu i pasek kondycji pod kartą
      const fc = document.createElement('canvas'); fc.id = 'st-face'; $('vplaque').appendChild(fc);
      this.face = new HeroFace(fc);
      // pod kartą: szuflada z HP i maną (wysuwa się tylko w akcji) i stały pasek kondycji
      const bar = (k) => `<div class="sbar ${k}" id="sb-${k}"></div>`;
      const dr = document.createElement('div'); dr.id = 'st-drawer'; dr.innerHTML = bar('hp') + bar('mana'); $('vitals').appendChild(dr);
      const sb = document.createElement('div'); sb.innerHTML = bar('sta'); $('vitals').appendChild(sb.firstChild);
      this.drawer = dr; this.sb = {};
      for (const k of ['hp', 'mana', 'sta']) { const el = $(`sb-${k}`); this.sb[k] = { el, bar: new PixBar(el, k) }; }
      this.act = { hp: 0, mana: 0 }; this.prevF = null;
    }
    this.medalEl = $('st-medal');
    this.clsEl = $('st-cls');
    this.orb = new Orb(document.getElementById('orb'));
    this.arcs = null;   // łuki pod bohaterem (vitarcs.js) zastąpione paskami pod kartą (10.12.2026)
    this.feet = null; this.feetScale = 3;
    // Dolna krawędź: pasek szybkich slotów stoi na środku, ale nigdy nie nachodzi na panel gracza ani sakiewkę (każda rozdzielczość)
    const layoutBottom = () => {
      const vit = document.getElementById('vitals'), hb = document.getElementById('hotbar'), pu = document.getElementById('purse');
      const hbW = hb.offsetWidth, vitR = LAYOUT === 2 ? 16 : vit.getBoundingClientRect().right + 14, puL = pu.getBoundingClientRect().left - 14, W = window.innerWidth;
      const lo = vitR + hbW / 2, hi = puL - hbW / 2;
      hb.style.left = `${Math.round(hi < lo ? lo : Math.min(Math.max(W / 2, lo), hi))}px`;
    };
    const ro = new ResizeObserver(layoutBottom);
    for (const id of ['vitals', 'purse', 'hotbar']) ro.observe(document.getElementById(id));
    window.addEventListener('resize', layoutBottom);
    this.layoutBottom = layoutBottom;
    if (LAYOUT === 2) {
      attachFrame(this.el.slots, 'slot', { fn: slotBelt2 });
      document.documentElement.style.setProperty('--badge', `url(${keyBadgeURL('gold')})`);
      document.documentElement.style.setProperty('--badge-r', `url(${keyBadgeURL('blood')})`);
    } else if (SV === 2) attachFrame(this.el.slots, 'slot', { fn: slotBelt });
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
      s.frame = attachFrame(s, 'slot', { fn: LAYOUT === 2 ? slotMedal2('gold', () => s.classList.contains('empty')) : SV === 2 ? slotMedal : slotNiche });
      this.el.slots.appendChild(s);
      this.slotEls.push(s);
    }
  }

  // Przedmioty użytkowe z ekwipunku w stałej kolejności (kolejność pliku items.json)
  usable(inv) {
    return Object.entries(this.items).filter(([id, d]) => d && d.use && inv.items[id] > 0).map(([id]) => id).slice(0, SLOT_COUNT);
  }

  refresh() { this.cache = {}; }
  // Stopy bohatera na ekranie (px CSS) i skala piksela świata: łuki życia rysują się pod nimi
  anchor(at, scale) { this.feet = at; this.feetScale = scale; }
  setVisible(on) { this.el.root.classList.toggle('dim', !on); }

  update(flags, dt, facing, time) {
    const c = flags.char, v = flags.vit, m = maxima(flags);
    const cls = c.cls || 'neutral';
    if (this.cache.cls !== cls) {   // kolor ramki i emblemat zależą od klasy (przed wyborem: neutralny pierścień Zasłony)
      this.cache.cls = cls;
      this.rimKey = RIM[cls] ? cls : 'neutral';
      if (LAYOUT === 2) this.frame.draw(); else this.frame.setRim(cls);
      const g = this.medalEl.getContext('2d'); g.clearRect(0, 0, 19, 19); g.drawImage(medal(cls, RIM[cls] ? cls : 'neutral'), 0, 0);
      document.getElementById('vplaque').dataset.cls = cls;
    }
    this.text('name', this.el.name, c.name || t('ui.name'));
    this.text('lvl', this.el.lvl, t('ui.lvl', { n: c.level }));
    this.text('cls', this.clsEl, c.cls ? t(`cls.${c.cls}`) : LAYOUT === 2 ? '' : t('sheet.noclass'));
    const xpPct = c.level >= 10 ? 100 : Math.floor((c.xp / xpToNext(c.level)) * 100);
    if (LAYOUT === 2) {    // pasek XP w pixel arcie (PixBar 'xp'), przy awansie błysk całej karty
      if (!this.xpBar) { this.el.xp.parentElement.classList.add('pix'); this.xpBar = new PixBar(this.el.xp.parentElement, 'xp'); this.lvlSeen = c.level; }
      if (c.level > this.lvlSeen) {
        this.lvlSeen = c.level; this.xpBar.levelUp();
        const vp = document.getElementById('vplaque'); vp.classList.remove('lvlup'); void vp.offsetWidth; vp.classList.add('lvlup');
      }
      this.xpBar.update(dt, xpPct / 100);
    } else if (this.cache.xp !== xpPct) { this.cache.xp = xpPct; this.el.xp.style.width = `${xpPct}%`; }
    let anyLow = false;
    for (const k of ['hp', 'mana', 'sta']) {
      const n = this.nums[k], txt = `${Math.round(v[k])}/${Math.round(m[k])}`;
      if (n.v !== txt) { n.v = txt; n.txt.textContent = txt; }
      const low = v[k] / m[k] < 0.25;
      n.box.classList.toggle('low', low); anyLow = anyLow || low;
    }
    this.alert.classList.toggle('alert', anyLow);
    if (this.face) {
      const pl = window.vaeldor && window.vaeldor.player;
      const hurt = this.cache.hp !== undefined && v.hp < this.cache.hp - 0.5;
      this.cache.hp = v.hp;
      this.face.draw(dt, pl, this.rimKey, hurt);
      const f = { hp: v.hp / m.hp, mana: v.mana / m.mana, sta: v.sta / m.sta };
      const p = this.prevF || f;
      for (const k of ['hp', 'mana']) { if (f[k] < p[k] - 1e-3 || f[k] > p[k] + 0.02) this.act[k] = 3; this.act[k] = Math.max(0, this.act[k] - dt); }   // rana/czar albo leczenie, nie powolna regeneracja
      this.prevF = f;
      for (const k of ['hp', 'mana', 'sta']) this.sb[k].bar.update(dt, Math.max(0, Math.min(1, f[k])), { tired: k === 'sta' && !!v.tired, low: f[k] < 0.25 });
      const open = this.act.hp > 0 || this.act.mana > 0 || f.hp < 0.25 || f.mana < 0.25;
      this.drawer.classList.toggle('open', open);
    }
    if (this.arcs) this.arcs.update(dt, { hp: v.hp / m.hp, sta: v.sta / m.sta, mana: v.mana / m.mana }, !!v.tired, this.feet, this.feetScale);
    else this.orb.draw(dt, v.hp / m.hp, v.mana / m.mana, v.sta / m.sta, !!v.tired);
    this.el.root.classList.toggle('tired', !!v.tired);
    if (LAYOUT === 2) {    // igła na sprężynie, słońce i księżyc na obręczy
      if (!this.live) { drawCompass(this.el.compass, facing); this.live = new LiveCompass(this.el.compass); }
      const pl = window.vaeldor && window.vaeldor.player;
      this.live.update(dt, facing, time.hour, !!(pl && pl.moving));
    } else if (this.cache.facing !== facing) { this.cache.facing = facing; drawCompass(this.el.compass, facing); }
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
        s.querySelector('canvas:not(.pbg)')?.remove();
        const was = s.classList.contains('empty');
        s.classList.toggle('empty', !id);
        if (LAYOUT === 2 && was !== !id) s.frame.draw();
        s.title = id ? t(`item.${id}`) : '';
        s.querySelector('.sc').textContent = id && flags.inv.items[id] > 1 ? `×${flags.inv.items[id]}` : '';
        if (id) s.insertBefore(icon(id, 3), s.querySelector('.sk'));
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
