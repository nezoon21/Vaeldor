// Pasek umiejętności walki: trzy ikony (Doskok Q, Wir R, Rozbicie G) w kontenerze #hb-skills obok szybkich slotów (HUD v2).
// Sloty to ten sam medalion co szybkie sloty, z czerwonym pierścieniem (hudart.js slotMedal 'blood'), ikony rysowane pikselami z map
// znaków (12x12); odnowienie = ciemna zasłona od góry i liczba sekund, brak kondycji = przygaszona ikona, użycie = błysk.
import { t } from '../core/i18n.js';
import { attachFrame, slotMedal } from './hudart.js';
import { slotMedal2 } from './herocard.js';
import { LAYOUT } from './status.js';
import { ELEMS } from '../world/elements.js';

const PAL = { o: '#1a0e14', y: '#f4d878', Y: '#ffffff', g: '#c88a2a', s: '#c4cada', S: '#7a8094', d: '#3a3a4a', r: '#d85a4a', R: '#8a2030', b: '#58c8d8', B: '#1f7f8c', w: '#8a5a2c', W: '#c08a48' };
const ICONS = {
  dash: [
    '............', '.....oo.....', '....osso....', '.Y..osYso...', '..Y.osYsso..', 'ooYYosYssso.', 'bbYYosYsssso', 'ooYYosYssso.', '..Y.osYsso..', '.Y..osYso...', '....osso....', '.....oo.....'],
  whirl: [
    '...oooooo...', '..oYYYYYYo..', '.oYoooooYYo.', 'oYo......oYo', 'oYo.......oo', 'oYYo........', '.oYYYo......', '..ooYYYo..o.', '.....ooYYoYo', '........oYYo', '.o.....oYYo.', '..oooooooo..'],
  smash: [
    '.....oo.....', '....osso....', '...osYYso...', '..osYrrYso..', '..osYrRrYso.', '..osYrRrYso.', '..osYrrRYso.', '..osYrRrYso.', '...osYrYso..', '....osYso...', '.....osso...', '......oo....'],
  elem: [
    '.....oo.....', '....oaao....', '...oabbao...', '..oabbbbao..', '.oabbbbbbao.', 'oaabbbbbbcco', 'obbbbbbbbcco', '.obbbbbbcco.', '..obbbbcco..', '...obbcco...', '....occo....', '.....oo.....'],
  throw: [
    '............', '.........oo.', '........oYso', '.......osYso', '......osso..', '.....ow.o...', '....owo.....', '...owo......', '..owo.......', '.rwo........', 'rRro........', '.rr.........'],
};
const KEYS = { dash: 'Q', whirl: 'R', smash: 'G', throw: 'B', elem: 'H' };

function draw(id, dim, elem) {
  const c = document.createElement('canvas'); c.width = c.height = 12;
  const g = c.getContext('2d');
  ICONS[id].forEach((row, y) => [...row].forEach((ch, x) => { const E = id === 'elem' && ELEMS[elem || 'fire'], col = E ? ({ a: E.hi, b: E.color, c: E.lo }[ch]) : null, c2 = col || PAL[ch]; if (c2) { g.fillStyle = c2; g.fillRect(x, y, 1, 1); } }));
  if (dim) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(20,12,16,.55)'; g.fillRect(0, 0, 12, 12); }
  return c;
}

export class Skillbar {
  constructor(defs, skillFor, modeId) {
    this.defs = defs; this.skillFor = skillFor; this.modeId = modeId;
    this.root = document.getElementById('hb-skills');
    this.slots = {};
    this.last = {};
    for (const id of Object.keys(this.defs)) {
      const el = document.createElement('div');
      el.className = 'slot skill'; el.id = `skill-${id}`;
      el.title = t(`skill.${id}`);
      const ico = draw(id, false); ico.className = 'ico';
      const cd = document.createElement('div'); cd.className = 'cd';
      const num = document.createElement('b'); num.className = 'cdn';
      el.innerHTML = '<span class="sk"></span><span class="sc"></span>';
      el.querySelector('.sk').textContent = KEYS[id];
      attachFrame(el, 'slot', { fn: LAYOUT === 2 ? slotMedal2('blood') : (cv, w, h) => slotMedal(cv, w, h, 'blood') });
      el.append(ico, cd, num);
      this.root.appendChild(el);
      this.slots[id] = { el, cd, num, cost: el.querySelector('.sc') };
    }
    const m = document.createElement('div'); m.className = 'mode'; m.textContent = this.modeId();
    m.title = t('combat.mode.title');
    this.root.appendChild(m); this.modeEl = m;
  }

  refresh() { this.last = {}; }

  // cds: sekundy do odnowienia; sta: bieżąca kondycja; kind: rodzaj broni (modyfikatory kosztu i odnowienia)
  update(dt, cds, sta, kind) {
    this.modeEl.textContent = this.modeId();
    for (const id of Object.keys(this.defs)) {
      const S = this.skillFor(id, kind), sl = this.slots[id], cd = cds[id] || 0;
      if (id === 'throw') sl.el.style.display = kind === 'spear' ? '' : 'none';
      if (id === 'elem') {                                                   // żywioł broni: ikona w kolorze kamienia, ukryta bez kamienia
        sl.el.style.display = this.elemMain ? '' : 'none';
        if (this.elemMain && sl.elemShown !== this.elemMain) { sl.elemShown = this.elemMain; const n = draw('elem', false, this.elemMain); n.className = 'ico'; sl.el.replaceChild(n, sl.el.querySelector('.ico')); }
      }      // rzut tylko z włócznią
      const frac = cd > 0 ? Math.min(1, cd / S.cd) : 0, txt = cd > 0 ? (cd >= 10 ? Math.ceil(cd) : cd.toFixed(1)) : '';
      const poor = sta < S.cost && cd <= 0;
      const sig = `${frac.toFixed(2)}|${txt}|${poor}|${S.cost}`;
      if (this.last[id] === sig) continue;
      this.last[id] = sig;
      sl.cd.style.setProperty('--cd', `${Math.round(frac * 360)}deg`);
      sl.num.textContent = txt; sl.el.title = `${t(`skill.${id}`)} · ${t('combat.cost')} ${S.cost}`;
      if (sl.el.classList.contains('cool') && cd <= 0) { sl.el.classList.remove('ready'); void sl.el.offsetWidth; sl.el.classList.add('ready'); }   // odnowione: błysk pierścienia
      sl.el.classList.toggle('poor', poor); sl.el.classList.toggle('cool', cd > 0);
    }
  }
  used(id) { const el = this.slots[id].el; el.classList.remove('used'); void el.offsetWidth; el.classList.add('used'); }
  deny(id) { const el = this.slots[id].el; el.classList.remove('deny'); void el.offsetWidth; el.classList.add('deny'); }
}
