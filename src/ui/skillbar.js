// Pasek umiejętności walki: trzy ikony (Doskok Q, Wir R, Rozbicie G) obok szybkich slotów.
// Ikony rysowane pikselami z map znaków (12x12), tak jak ikony przedmiotów; odnowienie jako ciemna zasłona od góry
// i liczba sekund, brak kondycji = przygaszona ikona, użycie = błysk. Pasek ma własny element i własny blok CSS
// (style.css, sekcja „pasek umiejętności”), żeby nie kolidować z przebudową reszty interfejsu.
import { t } from '../core/i18n.js';

const PAL = { o: '#1a0e14', y: '#f4d878', Y: '#ffffff', g: '#c88a2a', s: '#c4cada', S: '#7a8094', d: '#3a3a4a', r: '#d85a4a', R: '#8a2030', b: '#58c8d8', B: '#1f7f8c', w: '#8a5a2c', W: '#c08a48' };
const ICONS = {
  dash: [
    '............', '.....oo.....', '....osso....', '.Y..osYso...', '..Y.osYsso..', 'ooYYosYssso.', 'bbYYosYsssso', 'ooYYosYssso.', '..Y.osYsso..', '.Y..osYso...', '....osso....', '.....oo.....'],
  whirl: [
    '...oooooo...', '..oYYYYYYo..', '.oYoooooYYo.', 'oYo......oYo', 'oYo.......oo', 'oYYo........', '.oYYYo......', '..ooYYYo..o.', '.....ooYYoYo', '........oYYo', '.o.....oYYo.', '..oooooooo..'],
  smash: [
    '.....oo.....', '....osso....', '...osYYso...', '..osYrrYso..', '..osYrRrYso.', '..osYrRrYso.', '..osYrrRYso.', '..osYrRrYso.', '...osYrYso..', '....osYso...', '.....osso...', '......oo....'],
};
const KEYS = { dash: 'Q', whirl: 'R', smash: 'G' };

function draw(id, dim) {
  const c = document.createElement('canvas'); c.width = c.height = 12;
  const g = c.getContext('2d');
  ICONS[id].forEach((row, y) => [...row].forEach((ch, x) => { if (PAL[ch]) { g.fillStyle = PAL[ch]; g.fillRect(x, y, 1, 1); } }));
  if (dim) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(20,12,16,.55)'; g.fillRect(0, 0, 12, 12); }
  return c;
}

export class Skillbar {
  constructor(defs, skillFor, modeId) {
    this.defs = defs; this.skillFor = skillFor; this.modeId = modeId;
    this.root = document.getElementById('skillbar');
    this.slots = {};
    this.last = {};
    this.refresh();
  }

  refresh() {
    this.root.innerHTML = '';
    for (const id of Object.keys(this.defs)) {
      const el = document.createElement('div');
      el.className = 'skill'; el.id = `skill-${id}`;
      el.title = t(`skill.${id}`);
      const ico = draw(id, false); ico.className = 'ico';
      const cd = document.createElement('div'); cd.className = 'cd';
      const num = document.createElement('b'); num.className = 'cdn';
      const key = document.createElement('i'); key.className = 'sk'; key.textContent = KEYS[id];
      const cost = document.createElement('u'); cost.className = 'sc';
      el.append(ico, cd, num, key, cost);
      this.root.appendChild(el);
      this.slots[id] = { el, cd, num, cost, ico, dimmed: false };
    }
    const m = document.createElement('div'); m.className = 'mode'; m.textContent = this.modeId();
    m.title = t('combat.mode.title');
    this.root.appendChild(m); this.modeEl = m;
    this.last = {};
  }

  // cds: sekundy do odnowienia; sta: bieżąca kondycja; kind: rodzaj broni (modyfikatory kosztu i odnowienia)
  update(dt, cds, sta, kind) {
    this.modeEl.textContent = this.modeId();
    for (const id of Object.keys(this.defs)) {
      const S = this.skillFor(id, kind), sl = this.slots[id], cd = cds[id] || 0;
      const frac = cd > 0 ? Math.min(1, cd / S.cd) : 0, txt = cd > 0 ? (cd >= 10 ? Math.ceil(cd) : cd.toFixed(1)) : '';
      const poor = sta < S.cost && cd <= 0;
      const sig = `${frac.toFixed(2)}|${txt}|${poor}|${S.cost}`;
      if (this.last[id] === sig) continue;
      this.last[id] = sig;
      sl.cd.style.height = `${Math.round(frac * 100)}%`;
      sl.num.textContent = txt; sl.cost.textContent = S.cost;
      sl.el.classList.toggle('poor', poor); sl.el.classList.toggle('cool', cd > 0);
    }
  }
  used(id) { const el = this.slots[id].el; el.classList.remove('used'); void el.offsetWidth; el.classList.add('used'); }
  deny(id) { const el = this.slots[id].el; el.classList.remove('deny'); void el.offsetWidth; el.classList.add('deny'); }
}
