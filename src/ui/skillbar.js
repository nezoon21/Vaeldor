// Pasek umiejętności walki: trzy ikony (Doskok Q, Wir R, Rozbicie G) w kontenerze #hb-skills obok szybkich slotów (HUD v2).
// Sloty to ten sam medalion co szybkie sloty, z czerwonym pierścieniem (hudart.js slotMedal 'blood'), ikony 24x24 z quickicons.js; odnowienie = ciemna zasłona od góry i liczba sekund, brak kondycji = przygaszona ikona, użycie = błysk.
import { t } from '../core/i18n.js';
import { attachFrame, slotMedal } from './hudart.js';
import { slotMedal2 } from './herocard.js';
import { LAYOUT } from './status.js';
import { richIcon } from './quickicons.js';

const KEYS = { dash: 'Q', whirl: 'R', smash: 'G', throw: 'B', elem: 'H' };

function draw(id, elem) {                                   // te same ikony co w kole szybkiego plecaka
  const c = document.createElement('canvas'); c.width = c.height = 24;
  c.getContext('2d').drawImage(richIcon(id === 'elem' ? `elem_${elem || 'fire'}` : id), 0, 0);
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
      const ico = draw(id); ico.className = 'ico';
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
        if (this.elemMain && sl.elemShown !== this.elemMain) { sl.elemShown = this.elemMain; const n = draw('elem', this.elemMain); n.className = 'ico'; sl.el.replaceChild(n, sl.el.querySelector('.ico')); }
      }      // rzut tylko z włócznią
      const key = this.defs[id].key, ov = this.override && this.override(key);      // Q/R/G przypisane z szybkiego plecaka
      const ovSig = ov ? `${ov.k}:${ov.id}:${ov.id === 'elem' ? this.elemMain : ''}` : '';
      if ((sl.ov || '') !== ovSig) {
        sl.ov = ovSig; this.last[id] = null;
        const n = ov ? this.overrideIcon(ov) : draw(id); n.classList.add('ico'); sl.el.replaceChild(n, sl.el.querySelector('.ico'));
      }
      if (ov) { if (this.last[id] !== ovSig) { this.last[id] = ovSig; sl.cd.style.setProperty('--cd', '0deg'); sl.num.textContent = ''; sl.el.classList.remove('poor', 'cool'); sl.el.title = ''; } continue; }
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
