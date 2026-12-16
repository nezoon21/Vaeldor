// Koło szybkiego plecaka, wariant „Astrolabium”: otwarte, póki Tab jest przytrzymany (krótkie kliknięcie Tab to
// ekwipunek, main.js). Wybór myszą (kierunek od środka) albo WASD/strzałkami; puszczenie Tab używa podświetlonego,
// środek tarczy albo Esc anuluje. 1-6 i Q/R/G (albo przeciągnięcie na pole) przypisują; po przypisaniu puszczenie
// Tab niczego nie zużywa. Rysunek w astrolabe.js, ikony w quickicons.js.
import { t } from '../core/i18n.js';
import { ensureQuick, barEntries, capacity, assign, amount, spent, weaponHas, same, SKILL_KEYS } from '../world/quickbag.js';
import { entryName, entryDesc, entryArt, entryIcon } from './quickentry.js';
import { drawAstrolabe, posAngle, W, H, CX, CY, POS, CAT_COL } from './astrolabe.js';

const DEAD = 40;                                   // martwa strefa w pikselach rysunku
const DIRS = [['KeyW', 'ArrowUp', 0, -1], ['KeyS', 'ArrowDown', 0, 1], ['KeyA', 'ArrowLeft', -1, 0], ['KeyD', 'ArrowRight', 1, 0]];
const CAT = { item: 0, skill: 1, gem: 2, stance: 2 };
const TAU = Math.PI * 2;
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
const near = (a, b) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a));      // najkrótsza droga kątowa
const out = (k) => 1 - (1 - k) ** 3;

export class QuickWheel {
  constructor(items, hooks) {                      // hooks: flags(), use(wpis), pose(), tick(), assigned(gdzie)
    this.items = items; this.hooks = hooks; this.open = false; this.sel = -1;
    const el = this.el = document.createElement('div');
    el.id = 'quick-wheel';
    el.innerHTML = '<div class="qw-stage"><canvas class="qw-disc"></canvas><div class="qw-plate"><div class="qw-name"></div><div class="qw-desc"></div><div class="qw-binds"></div><div class="qw-hint"></div></div></div>';
    document.body.appendChild(el);
    this.cv = el.querySelector('canvas'); this.cv.width = W; this.cv.height = H;
    this.g = this.cv.getContext('2d');
    this.cv.addEventListener('mousemove', (e) => this.point(e));
    this.cv.addEventListener('mousedown', (e) => {
      e.preventDefault();
      if (!this.open) return;
      const p = this.point(e);
      if (p >= 0 && this.order[p] >= 0 && this.entry(this.sel)) this.drag = { x: e.clientX, y: e.clientY, i: this.sel, ghost: null };
    });
    window.addEventListener('mousemove', (e) => { this.ptr = [e.clientX, e.clientY]; this.dragMove(e); });
    window.addEventListener('mouseup', (e) => this.dragEnd(e));
    this.anim = { grow: Array(POS).fill(0), needle: -Math.PI / 2, gear: 0, gearTo: 0, pop: 1, pulse: 0 };
    this.frame = this.frame.bind(this);
  }

  // układ: otwarte miejsca ułożone kategoriami (zużywalne, umiejętności, dodatki), potem puste, na końcu zamknięte
  layout() {
    const f = this.hooks.flags(), q = ensureQuick(f, this.items), n = capacity(f);
    const slots = Array.from({ length: n }, (_, i) => i);
    const full = slots.filter((i) => q.slots[i]).sort((a, b) => CAT[q.slots[a].k] - CAT[q.slots[b].k] || a - b);
    this.order = [...full, ...slots.filter((i) => !q.slots[i]), ...Array(POS - n).fill(-1)];
    this.arcs = [];
    full.forEach((i, p) => {
      const cat = CAT[q.slots[i].k], last = this.arcs[this.arcs.length - 1];
      if (last && last.cat === cat) last.to = p; else this.arcs.push({ cat, from: p, to: p });
    });
  }

  show() {
    const s = Math.min(2, (innerHeight - 150) / H, (innerWidth - 20) / W);
    this.cv.style.width = `${Math.round(W * s)}px`; this.cv.style.height = `${Math.round(H * s)}px`;
    this.open = true; this.sel = -1; this.hover = -1; this.dropDrag(); this.assignedNow = false; this.lm = null; this.t0 = performance.now();
    this.layout();
    this.anim.grow.fill(0); this.anim.pulse = 0;
    this.el.classList.add('on');
    this.select(-1);
    this.last = performance.now();
    if (!this.raf) this.raf = requestAnimationFrame(this.frame);
  }
  hide() { this.dropDrag(); this.open = false; this.el.classList.remove('on'); this.closed = performance.now(); }   // wygaszanie robi CSS

  entry(i) { return i >= 0 ? this.hooks.flags().quick.slots[i] : null; }
  select(i) {
    const pos = i >= 0 ? this.order.indexOf(i) : -1;
    if (i !== this.sel) this.assignedNow = false;
    if (i !== this.sel && i >= 0) {
      this.hooks.tick();
      const from = this.sel >= 0 ? this.order.indexOf(this.sel) : 0;
      this.anim.gearTo += (near(posAngle(from), posAngle(pos)) - posAngle(from)) || TAU / POS;
      this.anim.pop = 0.72; this.anim.pulse = 1;
    }
    this.sel = i; this.hover = pos;
    this.label();
  }
  label() {
    const $ = (k) => this.el.querySelector(`.qw-${k}`), e = this.entry(this.sel), f = this.hooks.flags(), p = this.hooks.pose();
    const locked = this.sel < 0 && this.hover >= 0 && this.order[this.hover] < 0;
    $('name').textContent = e ? entryName(e, p.wtype, p.poses) : t(locked ? 'quick.locked' : this.sel < 0 ? 'quick.title' : 'quick.empty');
    const n = e ? amount(f, e) : null;
    const extra = !e ? '' : e.k === 'gem' && weaponHas(f, e.id) ? ` · ${t('quick.worn')}` : n !== null ? ` · ×${n}` : '';
    $('desc').textContent = (e ? entryDesc(this.items, e) : t(locked ? 'quick.lockedhint' : this.sel < 0 ? 'quick.pick' : 'quick.emptyhint')) + extra;
    this.binds();
    $('hint').textContent = t('quick.hint.held');
    this.el.querySelector('.qw-plate').style.borderColor = e ? CAT_COL[CAT[e.k]] : '';
  }
  // pola 1-6 i Q R G pod tarczą: co tam teraz siedzi, podświetlone = wybrana rzecz
  binds() {
    const f = this.hooks.flags(), box = this.el.querySelector('.qw-binds'), sel = this.entry(this.sel), q = ensureQuick(f, this.items);
    const list = [
      ...barEntries(f, this.items).map((e, i) => ({ where: 'bar', at: i, label: String(i + 1), e })),
      ...Object.entries(SKILL_KEYS).map(([k, id]) => ({ where: 'keys', at: k, label: k.slice(3), e: q.keys[k] || { k: 'skill', id } })),
    ];
    box.textContent = '';
    for (const c of list) {
      const b = document.createElement('div');
      const fresh = this.fresh && this.fresh.where === c.where && String(this.fresh.at) === String(c.at) && performance.now() - this.fresh.t < 600;
      b.className = `qw-bind ${c.where}${c.e && same(c.e, sel) ? ' has' : ''}${fresh ? ' new' : ''}`;
      b.dataset.where = c.where; b.dataset.at = c.at;
      if (c.e) b.appendChild(entryIcon(this.items, c.e));
      const s = document.createElement('span'); s.textContent = c.label; b.appendChild(s);
      box.appendChild(b);
    }
  }
  put(where, at, e, key) {
    assign(this.hooks.flags(), this.items, where, at, e);
    this.fresh = { where, at, t: performance.now() };
    this.assignedNow = true;                              // puszczenie Tab po przypisaniu nie używa rzeczy
    this.hooks.assigned(key, where, at);
    this.layout(); this.label();
  }
  dragMove(ev) {
    const d = this.drag;
    if (!d) return;
    if (!d.ghost) {
      if (Math.hypot(ev.clientX - d.x, ev.clientY - d.y) < 8) return;
      d.ghost = entryIcon(this.items, this.entry(d.i)); d.ghost.classList.add('qw-ghost'); document.body.appendChild(d.ghost);
    }
    d.ghost.style.left = `${ev.clientX - 18}px`; d.ghost.style.top = `${ev.clientY - 18}px`;
  }
  dragEnd(ev) {                                                // puszczenie na polu = przypisz, klik w miejscu = użyj
    const d = this.drag;
    if (!d) return;
    this.dropDrag();
    if (!this.open) return;
    const under = document.elementFromPoint(ev.clientX, ev.clientY), cell = under && under.closest('.qw-bind');
    if (cell) { const { where, at } = cell.dataset; this.put(where, where === 'bar' ? +at : at, this.entry(d.i), cell.textContent); }
    else if (!d.ghost) this.confirm();
  }
  dropDrag() { if (this.drag && this.drag.ghost) this.drag.ghost.remove(); this.drag = null; }

  confirm() { const e = this.entry(this.sel); this.hide(); if (e) this.hooks.use(e); }

  // pozycja (0..11) pod kursorem; wybiera ją
  point(ev) {
    if (!this.open || this.drag) return -1;
    const r = this.cv.getBoundingClientRect();
    const x = ((ev.clientX - r.left) / r.width) * W - CX, y = ((ev.clientY - r.top) / r.height) * H - CY;
    if (Math.hypot(x, y) < DEAD) { if (this.sel >= 0 || this.hover >= 0) { this.sel = -1; this.hover = -1; this.label(); } return -1; }
    const p = this.at(x, y);
    this.pickPos(p);
    return p;
  }
  at(x, y) { return Math.round(((Math.atan2(y, x) + Math.PI / 2 + TAU) % TAU) / (TAU / POS)) % POS; }
  pickPos(p) {
    const i = this.order[p];
    if (i < 0) { if (this.sel >= 0 || this.hover !== p) { this.sel = -1; this.hover = p; this.label(); } return; }
    if (i !== this.sel) this.select(i);
  }

  update(input) {
    const r = this.cv.getBoundingClientRect(), k = r.width / W;                   // mysz poza tarczą też wskazuje kierunkiem
    const [x0, y0] = this.ptr || [input.mouse.x, input.mouse.y];       // nad tarczą płótno gry nie dostaje ruchu myszy
    const dx = x0 - (r.left + CX * k), dy = y0 - (r.top + CY * k);
    const moved = this.lm && (this.lm[0] !== x0 || this.lm[1] !== y0);
    this.lm = [x0, y0];
    const plate = this.el.querySelector('.qw-plate').getBoundingClientRect();        // nad polami przypisania mysz nie zmienia wyboru
    const [mx, my] = this.ptr || [0, 0], onPlate = my >= plate.top && mx >= plate.left && mx <= plate.right;
    if (moved && !this.drag && !onPlate) {
      if (Math.hypot(dx, dy) > DEAD * k) this.pickPos(this.at(dx, dy));
      else if (this.sel >= 0 || this.hover >= 0) { this.sel = -1; this.hover = -1; this.label(); }   // powrót na środek = nic
    }
    if (DIRS.some(([a, b]) => input.wasPressed(a, b))) {                 // kierunek z trzymanych klawiszy; ten sam drugi raz = o jedno dalej
      let x = 0, y = 0;
      for (const [a, b, ux, uy] of DIRS) if (input.isDown(a, b)) { x += ux; y += uy; }
      if (x || y) {
        const open = this.order.filter((i) => i >= 0).length;
        let p = this.at(x, y);
        if (p >= open) p = p - open < POS - p ? open - 1 : 0;            // zamknięte pole: najbliższe otwarte
        if (this.order[p] === this.sel) p = (p + 1) % open;
        this.pickPos(p);
      }
    }
    if (this.sel >= 0) {                                                  // przypisanie z koła
      const e = this.entry(this.sel), f = this.hooks.flags();
      for (let i = 0; e && i < 6; i++) if (input.wasPressed(`Digit${i + 1}`)) this.put('bar', i, e, String(i + 1));
      for (const key of ['KeyQ', 'KeyR', 'KeyG']) if (e && input.wasPressed(key)) this.put('keys', key, e, key.slice(3));
    }
    if (input.wasPressed('Escape')) { this.hide(); return; }
    if (input.wasPressed('Enter', 'KeyE', 'Space')) { if (this.sel >= 0) this.confirm(); return; }
    if (!input.isDown('Tab')) {
      if (this.sel >= 0 && !this.drag && !this.assignedNow) this.confirm(); else this.hide();
    }
  }

  frame(now) {
    if (!this.open && now - this.closed > 180) { this.raf = 0; return; }
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000)); this.last = now;
    this.draw(now, dt);
    this.raf = requestAnimationFrame(this.frame);
  }

  draw(now, dt) {
    const A = this.anim, still = calm.matches, age = (now - this.t0) / 1000;
    const ease = (tau) => (still ? 1 : 1 - Math.exp(-dt / tau));
    const f = this.hooks.flags(), pos = this.sel >= 0 ? this.order.indexOf(this.sel) : this.hover;
    if (pos >= 0) A.needle += (near(A.needle, posAngle(pos)) - A.needle) * ease(0.055);
    A.gear += (A.gearTo - A.gear) * ease(0.09);
    A.pop += (1 - A.pop) * ease(0.06);
    A.pulse = still ? 0 : Math.max(0, A.pulse - dt / 0.3);
    const bloom = [];
    const cells = this.order.map((i, p) => {
      A.grow[p] += ((this.sel >= 0 && i === this.sel ? 1 : 0) - A.grow[p]) * ease(0.05);
      bloom[p] = still ? 1 : 0.45 + 0.55 * out(Math.min(1, Math.max(0, (age - p * 0.008) / 0.18)));
      const e = i >= 0 ? this.entry(i) : null;
      return {
        locked: i < 0, empty: i >= 0 && !e, grow: A.grow[p], icon: e ? entryArt(this.items, e) : null,
        spent: !!e && spent(f, e), worn: !!e && e.k === 'gem' && weaponHas(f, e.id), count: e && e.k === 'item' ? amount(f, e) : null,
      };
    });
    const e = this.entry(this.sel), drift = still ? 0 : age;
    drawAstrolabe(this.g, {
      cells, arcs: this.arcs, sel: this.sel >= 0 ? this.order.indexOf(this.sel) : -1, bloom, pulse: A.pulse,
      needle: pos >= 0 ? A.needle : null, gear: A.gear + drift * 0.12, sky: drift * 0.25,
      rete: drift * 0.1 - (still ? 0 : 0.6 * (1 - out(Math.min(1, age / 0.3)))), lensIcon: e ? entryArt(this.items, e) : null, pop: A.pop,
    });
  }
}
