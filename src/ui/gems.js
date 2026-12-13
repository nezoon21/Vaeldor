// Kamienie broni (wg szkicu Anthony'ego, 12.12.2026): klik w kamień w plecaku -> wybór broni -> „karta broni”
// z dużą bronią, slotami pod nią i podglądem na żywo (aura, motyle, płatki, pióra). K otwiera kartę założonej broni.
// Sterowanie: A/D kamień (lub broń), W/S slot, E wpraw, Q wyjmij, Esc wstecz; mysz: klik w kamień, slot, przycisk.
import { t } from '../core/i18n.js';
import { play } from './sfx.js';
import { ensureChar, equipItem, socketGem, unsocketGem } from '../world/character.js';
import { ensureInv } from '../world/economy.js';
import { icon } from './icons.js';
import { stoneArt, stoneCanvas, hasStoneArt } from './stoneart.js';
import { drawBigSword, drawSupport, SUPPORT_COL } from '../gfx/big_swords.js';
import { isStoneKind, stoneBit } from '../gfx/stone_fx.js';
import { stoneProgress, levelOfStone, checkPull } from '../world/stones.js';
import { ELEMS } from '../world/elements.js';

const W = 240, H = 124, CX = 120, CY = 58;          // scena (wygląd B „Krąg”) w pikselach logicznych, środek broni
const SOCK = [[40, 56], [200, 56]];                 // gniazda po bokach kręgu
const BIG = { split_blade: 'A', fang_blade: 'B' };
const ANG = -Math.PI / 2;                           // broń pionowo w kręgu
const RUNES = [['x.x', '.x.', 'x.x', '.x.'], ['xx.', 'x.x', 'xx.', 'x..'], ['.x.', 'xxx', '.x.', '.x.'], ['x..', 'xx.', 'x.x', 'x..']];
const FLY_T = 0.55, ARRIVE_T = 1.6;

function h(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
const hash = (n) => { const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s); };
export const gemKind = (def) => def.gem.support || def.gem.elem;
export function gemColors(kind) {
  if (ELEMS[kind]) return ELEMS[kind];
  const c = SUPPORT_COL[kind] || '#c8c0d8';
  return { color: c, hi: '#ffffff', lo: kind === 'sakura' ? '#c0487c' : '#4c3a80' };
}
function glow(ctx, x, y, r, col, a) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}

export class GemPanel {
  constructor(sheet) {
    this.s = sheet;
    this.open = false;
    this.off = document.createElement('canvas'); this.off.width = this.off.height = 104;   // broń rysowana osobno, powiększana 2x
    this.parts = [];
  }
  items() { return this.s.hooks.items || {}; }
  // bronie z gniazdami: najpierw w dłoni, potem z plecaka
  weapons() {
    const items = this.items(), c = ensureChar(this.s.flags), eq = c.equip.weapon;
    const list = eq && items[eq] && items[eq].sockets ? [{ id: eq, worn: true }] : [];
    for (const [id, n] of Object.entries(ensureInv(this.s.flags).items)) if (n && id !== eq && items[id] && items[id].slot === 'weapon' && items[id].sockets) list.push({ id, worn: false });
    return list;
  }
  has() { return this.weapons().length > 0; }
  worn(wid = this.wid) { return ensureChar(this.s.flags).equip.weapon === wid; }
  socks() {
    const m = ensureChar(this.s.flags).mods.weapon;
    return this.worn() && m ? m.gems : new Array(this.items()[this.wid].sockets).fill(null);
  }
  gems() {
    const items = this.items(), inv = ensureInv(this.s.flags);
    return Object.keys(inv.items).filter((id) => items[id] && items[id].gem).map((id) => ({ id, n: inv.items[id], def: items[id], kind: gemKind(items[id]) }));
  }
  gemEffect(def) { return def.gem.support ? t('support.' + def.gem.support) : `${t('elem.' + def.gem.elem)} +${def.gem.power}`; }

  // gemId: kliknięty w plecaku -> najpierw wybór broni; bez kamienia (klawisz K) -> od razu karta broni w dłoni
  show(gemId) {
    const list = this.weapons();
    if (!list.length) { play('error'); return false; }
    this.sel = gemId || null;
    this.fromBag = !!gemId;
    this.open = true;
    this.s.bag.tip.classList.add('hidden');     // dymek plecaka nie zostaje nad kartą
    this.parts = []; this.fly = null; this.arrive = null; this.pickCur = 0;
    this.t0 = this.last = performance.now();
    if (!gemId && list[0].worn) this.openCard(list[0].id); else { this.view = 'pick'; this.build(); }
    play('select');
    const loop = (now) => { if (!this.open) return; this.frame(now); this.raf = requestAnimationFrame(loop); };
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(loop);
    return true;
  }
  openCard(wid) {
    this.wid = wid; this.view = 'card'; this.fly = null; this.arrive = null; this.parts = [];
    const free = this.socks().findIndex((g) => !g);
    this.sock = free >= 0 ? free : 0;
    this.build();
  }
  hide() {
    if (!this.open) return;
    this.open = false;
    cancelAnimationFrame(this.raf);
    if (this.el) this.el.remove();
    this.el = null;
  }
  close() { this.hide(); play('close'); this.s.draw(); }
  back() {
    if (this.view === 'card' && (this.fromBag || !this.worn())) { this.view = 'pick'; play('tick'); this.build(); } else this.close();
  }

  // ───── budowa okna ─────
  build() {
    if (this.el) this.el.remove();
    const el = h('div', `gp view-${this.view}`);
    el.addEventListener('mousedown', (e) => e.preventDefault());   // bez fokusu: Spacja nie klika drugi raz
    const card = h('div', 'gp-card');
    el.appendChild(card);
    document.getElementById('sheet').appendChild(el);
    this.el = el;
    if (this.view === 'pick') this.buildPick(card); else this.buildCard(card);
  }
  head(card, title, sub) {
    const head = h('div', 'gp-head');
    const back = h('button', 'gp-x', '‹'); back.title = 'Esc'; back.addEventListener('click', () => this.back());
    const tt = h('div', 'gp-title'); tt.append(h('small', '', sub), h('b', '', title));
    const x = h('button', 'gp-x', '✕'); x.addEventListener('click', () => this.close());
    head.append(back, tt, x);
    card.appendChild(head);
  }
  dots(parent, gems, n) {
    const row = h('span', 'gp-dots');
    for (let i = 0; i < n; i++) { const d = h('i'); if (gems && gems[i]) d.appendChild(hasStoneArt(gems[i]) ? stoneCanvas(gems[i], 20) : icon(gems[i], 2)); row.appendChild(d); }
    parent.appendChild(row);
  }
  buildPick(card) {
    const list = this.weapons();
    this.pickCur = Math.min(this.pickCur, list.length - 1);
    this.head(card, t('gems.pick'), this.sel ? t(`item.${this.sel}`) : t('gems.title'));
    if (this.sel) { const big = h('div', 'gp-picked'); big.appendChild(stoneCanvas(this.sel, 60)); big.appendChild(h('span', '', t(`item.${this.sel}.d`))); card.appendChild(big); }
    const grid = h('div', 'gp-weapons');
    list.forEach((w, i) => {
      const b = h('button', `gp-weap${i === this.pickCur ? ' sel' : ''}`);
      const art = document.createElement('canvas'); art.width = art.height = 52; art.className = 'gp-wart';
      this.weaponArt(art.getContext('2d'), w.id, 26, 26, -0.72, null, 0);
      const worn = ensureChar(this.s.flags).mods.weapon;
      b.append(art, h('b', '', t(`item.${w.id}`)), h('small', '', t(w.worn ? 'gems.inHand' : 'gems.inBag')));
      this.dots(b, w.worn && worn ? worn.gems : null, this.items()[w.id].sockets);
      b.addEventListener('click', () => { play('select'); this.pickCur = i; this.openCard(w.id); });
      grid.appendChild(b);
    });
    card.append(grid, h('div', 'gp-help', t('gems.helpPick')));
  }
  buildCard(card) {
    const socks = this.socks(), list = this.gems(), cur = list.find((g) => g.id === this.sel);
    if (!cur) this.sel = null;
    this.head(card, t(`item.${this.wid}`), t('gems.card'));
    const stage = h('div', 'gp-stage');
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; this.g = cv.getContext('2d');
    this.badge = h('span', 'gp-badge', t('gems.preview'));
    stage.append(cv, this.badge);
    card.appendChild(stage);
    card.appendChild(this.summary());

    socks.forEach((g, i) => {
      const [px, py] = SOCK[i] || SOCK[0];
      const box = h('button', `gp-slot${i === this.sock ? ' sel' : ''}${g ? ' full' : ''}`); box.dataset.sk = i;
      box.style.left = `${px / W * 100}%`; box.style.top = `${py / H * 100}%`;
      box.append(h('span', 'gp-ring'));
      const cap = h('span', `gp-cap${g ? ' full' : ''}`);
      cap.append(h('b', '', `${t('gems.socket')} ${['I', 'II'][i] || i + 1}`), h('small', '', g ? t(`item.${g}`) : t('equip.socketEmpty')));
      cap.style.left = `${px / W * 100}%`; cap.style.top = `${(py + 19) / H * 100}%`;
      box.addEventListener('click', () => this.clickSock(i));
      stage.append(box, cap);
    });

    const tray = h('div', 'gp-tray');
    list.forEach((gm) => {
      const b = h('button', `gp-stone${gm.id === this.sel ? ' sel' : ''}`); b.title = `${t(`item.${gm.id}`)} · ${this.gemEffect(gm.def)}`;
      b.appendChild(stoneCanvas(gm.id, 40));
      if (gm.n > 1) b.appendChild(h('i', '', `×${gm.n}`));
      b.addEventListener('click', () => this.pickGem(gm.id));
      tray.appendChild(b);
    });
    if (!list.length) tray.appendChild(h('span', 'gp-none', t('gems.none')));
    card.appendChild(tray);

    const info = h('div', 'gp-info');
    const shown = this.sel || socks[this.sock];
    if (shown) info.append(h('b', '', t(`item.${shown}`)), h('em', '', ` ${this.gemEffect(this.items()[shown])}`), h('small', '', t(`item.${shown}.d`)));
    else info.appendChild(h('small', '', t('gems.choose')));
    const sk = shown && this.items()[shown].gem.support;                   // mistrzostwo i bonus kamienia wspomagającego
    if (sk) {
      const p = stoneProgress(this.s.flags, sk), b = t('stone.bonus.' + sk), has = !b.startsWith('stone.bonus.');
      info.append(h('small', 'mast', `${t('stone.mastery', { l: p.lvl })}${p.next ? ` · ${t('stone.next', { x: p.xp, n: p.next, l: p.lvl + 1 })}` : ''}`),
        has ? h('small', 'mast', t(p.next ? 'stone.bonus' : 'stone.bonus_on', { b })) : h('small', 'mast', t('stone.trial_note')));
    }
    const notes = [];
    if (!this.worn()) {
      notes.push(t('gems.willEquip'));
      const c = ensureChar(this.s.flags), m = c.mods.weapon;
      if (c.equip.weapon && m && m.gems.some(Boolean)) notes.push(t('gems.willReturn', { w: t(`item.${c.equip.weapon}`) }));
    }
    if (this.items()[this.wid].wtype !== 'sword') notes.push(t('gems.noAura'));
    if (notes.length) info.appendChild(h('small', 'warn', notes.join(' ')));
    if (this.note) { info.appendChild(h('small', 'warn', this.note)); this.note = null; }
    const acts = h('div', 'gp-acts');
    const put = h('button', 'gp-btn', `E · ${t('equip.socket')}`); put.disabled = !this.sel; put.addEventListener('click', () => this.insert());
    const out = h('button', 'gp-btn alt', `Q · ${t('equip.unsocket')}`); out.disabled = !socks[this.sock]; out.addEventListener('click', () => this.remove());
    acts.append(put, out);
    card.append(info, acts, h('div', 'gp-help', t('gems.help')));
  }
  // co widać na broni: obecne gniazda, a przy podglądzie z wybranym kamieniem w zaznaczonym slocie
  shownGems() {
    const list = [...this.socks()];
    if (this.sel && !this.fly) list[this.sock] = this.sel;
    return list.filter(Boolean).map((id) => this.items()[id].gem);
  }
  look(gems) {
    const main = gems.filter((q) => !q.support && ELEMS[q.elem]).sort((a, b) => b.power - a.power)[0];
    const sup = gems.find((q) => q.support);
    return { elem: main ? main.elem : null, support: sup ? sup.support : null };
  }
  summary() {
    const gems = this.shownGems(), pw = {}, sup = [];
    for (const g of gems) if (g.support) sup.push(g.support); else pw[g.elem] = (pw[g.elem] || 0) + g.power;
    const row = h('div', 'gp-sum');
    row.appendChild(h('span', 'k', t('gems.blade')));
    if (!Object.keys(pw).length) row.appendChild(h('span', 'none', t('gems.plain')));
    for (const e of Object.keys(pw)) { const b = h('b', '', `${t('elem.' + e)} +${pw[e]}`); b.style.color = gemColors(e).color; row.appendChild(b); }
    row.appendChild(h('span', 'k', t('gems.around')));
    if (!sup.length) row.appendChild(h('span', 'none', '—'));
    for (const s of sup) { const b = h('b', '', t('support.' + s)); b.style.color = gemColors(s).color; row.appendChild(b); }
    return row;
  }

  // ───── akcje ─────
  pickGem(id) { this.sel = this.sel === id ? null : id; this.arrive = null; play('tick'); this.build(); }
  clickSock(i) {
    if (this.sock === i && this.sel) { this.insert(); return; }
    this.sock = i; play('tick'); this.build();
  }
  insert() {
    if (this.fly || !this.sel) { if (!this.sel) play('error'); return; }
    const id = this.sel, i = this.sock, n = this.socks().length;
    const slot = this.el.querySelector(`.gp-slot[data-sk="${i}"] .gp-ring`), from = this.el.querySelector('.gp-stone.sel') || slot;
    const a = from.getBoundingClientRect(), b = slot.getBoundingClientRect();
    const done = () => {
      this.fly = null;
      if (!this.open) return;
      if (!this.worn() && !equipItem(this.s.flags, this.wid, 'weapon')) { play('error'); this.build(); return; }
      const old = this.socks()[i], pull = checkPull(this.s.flags, old);        // podmiana = wyjęcie starego kamienia
      if (!pull.ok) { this.tell(pull.msg, pull.fee); this.build(); return; }
      if (!socketGem(this.s.flags, 'weapon', i, id)) { if (this.items()[id].gem.support) this.tell('stone.one_only'); else play('error'); this.build(); return; }
      this.pay(pull.fee);
      this.sel = null; play('stamp');
      const kind = gemKind(this.items()[id]);
      this.arrive = { kind, t: 0, support: !!this.items()[id].gem.support };
      this.burst(CX, CY, kind, 46);
      const free = this.socks().findIndex((g) => !g); if (free >= 0 && n > 1) this.sock = free;
      if (this.s.hooks.onEquip) this.s.hooks.onEquip();
      this.build();
      this.el.querySelector(`.gp-slot[data-sk="${i}"]`).classList.add('landed');
      const [sx, sy] = SOCK[i] || SOCK[0]; this.burst(sx, sy, kind, 26);
    };
    this.fly = true;
    play('tick');
    if (!document.body.animate) { done(); return; }
    const g = h('div', 'eq-fly'); g.appendChild(stoneCanvas(id, 40)); document.body.appendChild(g);
    const at = (r, s, dy = 0) => `translate(${r.left + r.width / 2 - 24}px, ${r.top + r.height / 2 - 24 + dy}px) scale(${s})`;
    const mid = { left: (a.left + b.left) / 2, top: Math.min(a.top, b.top) - 90, width: a.width, height: a.height };
    g.animate([{ transform: at(a, 1) }, { transform: at(mid, 1.9), offset: 0.55 }, { transform: at(b, 1) }], { duration: FLY_T * 1000, easing: 'ease-in-out' }).onfinish = () => { g.remove(); done(); };
  }
  remove() {
    if (this.fly) return;
    if (!this.worn() || !this.socks()[this.sock]) { play('error'); return; }
    const old = this.socks()[this.sock], pull = checkPull(this.s.flags, old);
    if (!pull.ok) { this.tell(pull.msg, pull.fee); this.build(); return; }
    const kind = gemKind(this.items()[old]);
    if (unsocketGem(this.s.flags, 'weapon', this.sock)) this.pay(pull.fee);
    this.sel = null; this.arrive = null; this.burst(CX, CY, kind, 14); play('tick');
    if (this.s.hooks.onEquip) this.s.hooks.onEquip();
    this.build();
  }
  tell(key, sum) { this.note = t(key, { sum }); play('error'); if (this.s.hooks.stoneMsg) this.s.hooks.stoneMsg(key, 'bad', { sum }); }
  pay(sum) { if (!sum) return; ensureInv(this.s.flags).gold -= sum; play('coin'); if (this.s.hooks.stoneMsg) this.s.hooks.stoneMsg('stone.pulled', 'good', { sum }); }
  key(input) {
    if (input.wasPressed('Escape')) { this.back(); return; }
    if (input.wasPressed('KeyK')) { this.close(); return; }
    const left = input.wasPressed('KeyA', 'ArrowLeft'), right = input.wasPressed('KeyD', 'ArrowRight');
    const ok = input.wasPressed('KeyE', 'Enter', 'Space');
    if (this.view === 'pick') {
      const list = this.weapons();
      const up = input.wasPressed('KeyW', 'ArrowUp'), dn = input.wasPressed('KeyS', 'ArrowDown');
      if (left || right || up || dn) { this.pickCur = (this.pickCur + (right ? 1 : left ? -1 : dn ? 4 : -4) + list.length * 4) % list.length; play('tick'); this.build(); this.el.querySelector('.gp-weap.sel').scrollIntoView({ block: 'nearest' }); }
      if (ok) { play('select'); this.openCard(list[this.pickCur].id); }
      return;
    }
    const list = this.gems();
    if (list.length && (left || right)) {
      const k = list.findIndex((g) => g.id === this.sel);
      this.sel = list[k < 0 ? (right ? 0 : list.length - 1) : (k + (right ? 1 : list.length - 1)) % list.length].id;
      this.arrive = null; play('tick'); this.build();
    }
    if (input.wasPressed('KeyW', 'ArrowUp', 'KeyS', 'ArrowDown')) { this.sock = (this.sock + 1) % this.socks().length; play('tick'); this.build(); }
    if (ok) this.insert();
    if (input.wasPressed('KeyQ', 'Backspace')) this.remove();
  }

  // ───── rysowanie ─────
  burst(x, y, kind, n) {
    const C = gemColors(kind);
    for (let i = 0; i < n; i++) { const a = hash(i + n) * 6.283, v = 20 + hash(i * 7) * 60; this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 30, life: 0.4 + hash(i * 3) * 0.7, age: 0, col: i % 3 ? C.color : C.hi }); }
  }
  ambient(kind, dt) {
    if (Math.random() > dt * 14) return;
    const C = gemColors(kind), r = Math.random, k = (r() - 0.3) * 44;
    const p = { x: CX + Math.cos(ANG) * k + (r() - 0.5) * 16, y: CY + Math.sin(ANG) * k + (r() - 0.5) * 12, vx: (r() - 0.5) * 4, vy: 0, g: 0, life: 0.7 + r() * 0.8, age: 0, col: r() < 0.3 ? C.hi : C.color };
    if (kind === 'fire') p.vy = -10 - r() * 14;
    else if (kind === 'frost') p.vy = 6 + r() * 8;
    else { p.vx = (r() - 0.5) * 60; p.vy = (r() - 0.5) * 60; p.life = 0.14 + r() * 0.14; p.arc = true; }
    this.parts.push(p);
  }
  // broń obrócona o th, środek w (x, y); elem = aura albo null
  weaponArt(g, wid, x, y, th, elem, time) {
    if (BIG[wid]) {
      drawBigSword(g, BIG[wid], x - Math.cos(th) * 17, y - Math.sin(th) * 17, th, elem ? ELEMS[elem] : null, time);
      return;
    }
    const src = icon(wid, 4);                          // zwykła broń: powiększona ikona (ostrze w ikonie idzie pod -45°)
    g.save(); g.imageSmoothingEnabled = false; g.translate(x, y); g.rotate(th + Math.PI / 4);
    if (elem) {                                        // aura: kolorowa sylwetka rozsunięta wokół ostrza
      const sil = document.createElement('canvas'); sil.width = src.width; sil.height = src.height;
      const s = sil.getContext('2d'); s.drawImage(src, 0, 0); s.globalCompositeOperation = 'source-in'; s.fillStyle = ELEMS[elem].color; s.fillRect(0, 0, sil.width, sil.height);
      for (let r = 4; r >= 1; r--) { g.globalAlpha = 0.16 + (4 - r) * 0.14 + Math.sin(time * 7 + r) * 0.05; for (let a = 0; a < 8; a++) g.drawImage(sil, Math.round(-src.width / 2 + Math.cos(a * 0.785) * r), Math.round(-src.height / 2 + Math.sin(a * 0.785) * r)); }
      g.globalAlpha = 1;
    }
    g.drawImage(src, -src.width / 2, -src.height / 2); g.restore();
  }
  // tło B: gwiazdy w ciemności, podwójny krąg z runami, żyły światła od gniazd do broni
  ring(g, look, time) {
    g.fillStyle = '#08060e'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) { g.fillStyle = hash(i + 4) > 0.8 ? '#8a7ab8' : '#372c54'; if (Math.sin(time * 1.5 + i * 2) > -0.7) g.fillRect(Math.floor(hash(i) * W), Math.floor(hash(i + 99) * H), 1, 1); }
    glow(g, CX, CY, 74, look.elem ? gemColors(look.elem).lo : '#3a2a6a', 0.7);
    const ring = (R, col, dash, rot) => { g.fillStyle = col; for (let a = 0; a < 6.283; a += 0.9 / R) if (!dash || Math.floor((a + rot) * dash) % 2 === 0) g.fillRect(Math.round(CX + Math.cos(a) * R), Math.round(CY + Math.sin(a) * R), 1, 1); };
    ring(55, '#a8843c', 0, 0); ring(52, '#5a4a2c', 0, 0); ring(42, '#8a7ac8', 9, time * 0.25); ring(36, '#4a3c7a', 0, 0);
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * 6.283 - time * 0.12, x = Math.round(CX + Math.cos(a) * 47) - 1, y = Math.round(CY + Math.sin(a) * 47) - 2;
      g.fillStyle = Math.floor(time * 3) % 12 === i ? '#fff2b8' : '#b89cf0';
      RUNES[i % 4].forEach((row, j) => [...row].forEach((ch, k) => { if (ch === 'x') g.fillRect(x + k, y + j, 1, 1); }));
    }
    const socks = this.socks();
    socks.forEach((id, i) => {
      const [x, y] = SOCK[i] || SOCK[0], dir = i === 0 ? 1 : -1;
      const ghost = !!this.sel && !this.fly && i === this.sock;          // podgląd: kamień jeszcze nie włożony
      const shown = ghost ? this.sel : id, C = shown ? gemColors(gemKind(this.items()[shown])) : null;
      for (const off of [-1, 1]) {
        const x0 = x + dir * 15, x1 = CX - dir * 6, n = Math.abs(x1 - x0);
        for (let k = 0; k <= n; k++) {
          const px = x0 + dir * k, py = Math.round(y + off * 14 * k / n + Math.sin(k * 0.22 + i) * 3 * off * (1 - k / n));
          g.globalAlpha = ghost ? 0.45 : 1;
          g.fillStyle = C ? C.lo : '#2c2244'; g.fillRect(px, py, 1, 2);
          if (C && (k - Math.floor(time * 34) % 17 + 17) % 17 === 0) { g.fillStyle = C.hi; g.fillRect(px, py, 2, 2); }
          g.globalAlpha = 1;
        }
      }
    });
    socks.forEach((id, i) => {
      const [x, y] = SOCK[i] || SOCK[0], ghost = !!this.sel && !this.fly && i === this.sock;
      const shown = ghost ? this.sel : id, C = shown ? gemColors(gemKind(this.items()[shown])) : null;
      const disc = (dy, r, col) => { g.fillStyle = col; for (let j = -r; j <= r; j++) { const w = Math.floor(Math.sqrt(r * r - j * j + r * 0.6)); g.fillRect(x - w, y + dy + j, w * 2 + 1, 1); } };
      if (C) glow(g, x, y, 30, C.color, (ghost ? 0.25 : 0.5) + Math.sin(time * 3 + i) * 0.12);
      disc(0, 16, '#0b0810'); disc(0, 15, '#8a6a34'); disc(-1, 14, '#d8b466'); disc(0, 13, '#5a4220'); disc(0, 12, '#0e0a14'); disc(2, 9, '#1a1424');
      if (shown) {
        g.globalAlpha = ghost ? 0.5 + Math.sin(time * 4) * 0.15 : 1;
        g.drawImage(stoneArt(shown), x - 12, y - 12 + Math.round(Math.sin(time * 2.2 + i * 2)));
        g.globalAlpha = 1;
        if (!ghost) this.spark(x, y, gemKind(this.items()[shown]));
      } else { g.fillStyle = `rgba(216, 190, 140, ${0.25 + Math.sin(time * 4) * 0.12})`; g.fillRect(x - 3, y, 7, 1); g.fillRect(x, y - 3, 1, 7); }
      if (i === this.sock) {                                             // kursor: cztery pulsujące narożniki
        const r = 18 + Math.round(Math.sin(time * 6) + 1);
        g.fillStyle = '#fff2b8';
        for (const sx of [-1, 1]) for (const sy of [-1, 1]) { g.fillRect(sx < 0 ? x - r : x + r - 5, y + sy * r, 6, 2); g.fillRect(x + sx * r, sy < 0 ? y - r : y + r - 4, 2, 6); }
      }
    });
  }
  spark(x, y, kind) {                                                    // drobne iskry nad włożonym kamieniem
    if (Math.random() > 0.08) return;
    const C = gemColors(kind);
    this.parts.push({ x: x + (Math.random() - 0.5) * 16, y: y + (Math.random() - 0.5) * 10, vx: (Math.random() - 0.5) * 6, vy: -6 - Math.random() * 8, g: 0, life: 0.6 + Math.random() * 0.6, age: 0, col: Math.random() < 0.3 ? C.hi : C.color });
  }
  frame(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000), time = (now - this.t0) / 1000;
    this.last = now;
    if (!this.s.open || !this.el || this.view !== 'card') return;
    const g = this.g, look = this.look(this.shownGems()), A = this.arrive;
    this.badge.classList.toggle('on', !!this.sel && !this.fly);
    if (A) { A.t += dt / ARRIVE_T; if (A.t >= 1) this.arrive = null; }
    const k = this.arrive ? this.arrive.t : 1, ease = 1 - (1 - k) ** 3;
    this.ring(g, look, time);
    const o = this.off.getContext('2d');
    o.clearRect(0, 0, 104, 104);
    const igniting = A && !A.support && look.elem === A.kind;
    this.weaponArt(o, this.wid, 52, 52, ANG, igniting ? null : look.elem, time);
    if (igniting) {                                    // aura rozpala się od jelca do czubka
      const lit = document.createElement('canvas'); lit.width = lit.height = 104;
      this.weaponArt(lit.getContext('2d'), this.wid, 52, 52, ANG, look.elem, time);
      const reach = Math.min(1, k * 1.6) * 104;
      o.drawImage(lit, 0, 104 - reach, reach, reach, 0, 104 - reach, reach, reach);
    }
    g.imageSmoothingEnabled = false;
    g.drawImage(this.off, CX - 104, CY - 104 + Math.round(Math.sin(time * 1.6) * 2), 208, 208);
    if (look.elem) this.ambient(look.elem, dt);
    if (look.support) {                                // efekt wokół broni; po wprawieniu przylatuje / spada z góry
      o.clearRect(0, 0, 104, 104);
      const arriving = A && A.support && look.support === A.kind;
      let dx = 0, dy = 0;
      if (arriving && look.support === 'motyle') { dx = -(1 - ease) * 80; dy = Math.sin(k * 9) * (1 - ease) * 14; }
      else if (arriving) dy = -(1 - ease) * 60;
      const lvl = levelOfStone(this.s.flags, look.support);
      drawSupport(o, look.support, 52, 52, time, lvl, { dx: 0, dy: -40 });
      g.drawImage(this.off, CX - 104 + dx * 2, CY - 104 + dy * 2, 208, 208);
      if (arriving) {                                  // dodatkowa chmara na powitanie
        const extra = look.support === 'motyle' ? 5 : look.support === 'sakura' ? 40 : look.support === 'korona' ? 16 : 10;
        for (let i = 0; i < extra; i++) {
          const d = Math.min(1, Math.max(0, k * 1.5 - hash(i) * 0.5));
          if (d <= 0 || d >= 1) continue;
          const fromX = look.support === 'motyle' ? (i % 2 ? -10 : W + 10) : hash(i * 5) * W;
          const fromY = look.support === 'motyle' ? hash(i * 3) * H : -8;
          const toX = look.support === 'motyle' ? CX + (hash(i * 9) - 0.5) * 70 : fromX + Math.sin(d * 8 + i) * 8, toY = look.support === 'motyle' ? CY + (hash(i * 11) - 0.5) * 60 : H + 8;
          const x = fromX + (toX - fromX) * d, y = fromY + (toY - fromY) * d + Math.sin(d * 14 + i) * 4;
          if (isStoneKind(look.support)) stoneBit(g, look.support, x, y, i, time);
          else if (look.support === 'motyle') { const fl = Math.floor(time * 10 + i) % 2 ? 3 : 2; g.fillStyle = '#be82ff'; g.fillRect(x - fl, y - 2, fl, 3); g.fillRect(x + 1, y - 2, fl, 3); g.fillStyle = '#ffecff'; g.fillRect(x, y - 1, 1, 3); }
          else if (look.support === 'sakura') { g.fillStyle = i % 2 ? '#ffc4d8' : '#e46ea0'; g.fillRect(x, y, 2, 1); g.fillRect(x + (i % 3) - 1, y + 1, 2, 1); }
          else { g.fillStyle = '#35285a'; g.fillRect(x, y, 2, 6); g.fillStyle = '#a89ae6'; g.fillRect(x + 1, y, 1, 4); g.fillStyle = '#d9d0ea'; g.fillRect(x, y + 6, 1, 2); }
        }
      }
    }
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i];
      p.age += dt; if (p.age > p.life) { this.parts.splice(i, 1); continue; }
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      g.globalAlpha = 1 - p.age / p.life; g.fillStyle = p.col; g.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
      if (p.arc) g.fillRect(Math.round(p.x - p.vx * 0.02), Math.round(p.y - p.vy * 0.02), 1, 1);
      g.globalAlpha = 1;
    }
    if (A && A.t < 0.3) glow(g, CX, CY, 90, gemColors(A.kind).color, 1 - A.t / 0.3);
  }
}
