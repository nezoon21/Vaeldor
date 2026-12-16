// Wnętrze kuźni Brogana: animacje warsztatu zsynchronizowane z pracą kowala (palenisko, kowadło, miech, kamień, kadź),
// iskry, para, błyski światła, tablica zamówień, wejście, usługi (naprawa, ostrzenie, zamówienia, odbiór). Decyzje: decisions.md.
import { t } from '../core/i18n.js';
import { play } from './sfx.js';
import { ensureInv, count, addItem, removeItem } from '../world/economy.js';
import { npcState, levelOf } from '../world/relations.js';
import { ensureChar } from '../world/character.js';
import { dateOf } from '../world/calendar.js';
import * as F from '../world/forge.js';

const FT = { hammer: 0.17, bellows: 0.3, quench: 0.45, grind: 0.2, inspect: 0.5 };   // musi zgadzać się z FRAME_TIME w npc.js
const HEARTH = [232, 68];          // środek złoża żaru (świat)
const TUB = [136, 113];            // lustro wody w kadzi
const BOARD = [166, 8, 44, 19];    // tablica zamówień (x, y, w, h)

export class ForgeFloor {
  constructor(o) {
    Object.assign(this, o);        // assets, items, shop, cfg, npcs, time, player, say, sys, feat, giveProf, giveXp, flags(), worldId(), world()
    this.smith = this.npcs.find((n) => n.id === F.NPC_ID);
    this.el = 0;                   // czas własny
    this.sparks = []; this.steam = [];
    this.flash = 0; this.last = { anim: null, fi: -1 };
    this.fr = { hearth: 0, anvil: 0, bellows: 1, grind: 0 };
    this.bright = 0;               // 0..1 rozdmuchanie paleniska
    this.ember = 0;
  }
  inForge() { return this.worldId() === F.MAP_ID; }
  state() { return npcState(this.flags(), F.NPC_ID, this.smith.def.startRelation ?? 5); }
  rel() { return this.state().rel; }

  canEnter() { return F.isOpen(this.cfg, this.time.hour) ? { ok: true } : { ok: false, msg: 'forge.door_closed' }; }

  onEnterWorld(worldId) {
    if (worldId !== F.MAP_ID) return;
    const w = this.world();
    const bind = (name, fn) => { for (const o of w.objects) if (o.def.name === name) o.frameIndex = fn; };
    bind('hearth', () => this.fr.hearth);
    bind('anvil', () => this.fr.anvil);
    bind('bellows', () => this.fr.bellows);
    bind('grindstone', () => this.fr.grind);
    this.sparks = []; this.steam = [];
    const lv = levelOf(this.rel()).key.replace('rel.', '');
    if (F.readyOrders(this.flags(), this.time).length) this.say('forge.greet_ready', 7);
    else this.say(`forge.greet_${['enemy', 'dislike'].includes(lv) ? 'dislike' : 'plain'}`, 6);
  }

  // punkt efektu z manifestu dłoni (npcs.smith.hands) w świecie
  point(n) {
    const hs = n.gfx.hands && n.gfx.hands[n.facing] && n.gfx.hands[n.facing][n.anim];
    if (!hs) return [n.x, n.y - 14];
    const i = Math.floor(n.animTime / FT[n.anim]) % hs.length;
    return [n.x - n.gfx.foot.x + hs[i][0], n.y - n.gfx.foot.y + hs[i][1]];
  }

  spark(x, y, n, speed = 60, up = 1, cool = false) {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2, v = (0.35 + Math.random() * 0.65) * speed;
      this.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6 - up * speed * 0.55, life: 0.35 + Math.random() * 0.5, age: 0, big: Math.random() < 0.25, cool });
    }
  }
  puff(x, y, n) {
    for (let k = 0; k < n; k++) this.steam.push({ x: x + (Math.random() - 0.5) * 8, y, vx: (Math.random() - 0.5) * 6, vy: -(10 + Math.random() * 12), life: 1.2 + Math.random() * 0.9, age: 0, r: 2 + Math.random() * 2 });
  }

  update(dt) {
    this.el += dt;
    const forge = this.inForge();
    for (const s of this.sparks) { s.age += dt; s.vy += 150 * dt; s.x += s.vx * dt; s.y += s.vy * dt; }
    this.sparks = this.sparks.filter((s) => s.age < s.life);
    for (const s of this.steam) { s.age += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.r += dt * 2.2; }
    this.steam = this.steam.filter((s) => s.age < s.life);
    this.flash = Math.max(0, this.flash - dt * 4);
    if (!forge) return;
    const n = this.smith;
    let anim = null, idx = 0;
    if (n.present) {
      anim = n.anim;
      const list = n.gfx.anims[n.facing] && n.gfx.anims[n.facing][anim];
      if (list && FT[anim]) idx = Math.floor(n.animTime / FT[anim]) % list.length; else anim = null;
    }
    // ramki obiektów
    const bel = anim === 'bellows';
    this.bright += ((bel ? 1 : 0) - this.bright) * Math.min(1, dt * (bel ? 5 : 1.2));
    this.fr.hearth = this.bright > 0.5 ? 4 + (Math.floor(this.el * 7) % 2) : Math.floor(this.el * 5) % 4;
    this.fr.anvil = anim === 'hammer' ? 1 : 0;
    this.fr.bellows = bel ? [0, 1, 2, 1][idx] : 1;
    this.fr.grind = anim === 'grind' ? Math.floor(this.el * 8) % 2 : 0;
    // zdarzenia na zmianie klatki
    const fi = n.present && anim ? Math.floor(n.animTime / FT[anim]) : -1;
    if (anim !== this.last.anim || fi !== this.last.fi) {
      this.last = { anim, fi };
      const [px, py] = this.point(n);
      if (anim === 'hammer' && idx === 2) { this.spark(px, py, 9, 70); this.flash = 1; play('clang'); }
      else if (anim === 'quench' && idx === 2) { this.puff(TUB[0], TUB[1], 9); play('hiss'); }
      else if (anim === 'quench' && idx === 3) this.puff(TUB[0], TUB[1], 3);
      else if (anim === 'grind') { this.spark(px, py, 3, 42, 0.5); if (idx === 0) play('grind'); }
      else if (anim === 'bellows' && idx === 2) { this.spark(HEARTH[0] - 6, HEARTH[1], 10, 55, 1.6); play('whoosh'); }
    }
    // żar unoszący się z paleniska (mocniej przy dmuchaniu)
    this.ember += dt * (2.5 + this.bright * 9);
    while (this.ember >= 1) { this.ember -= 1; this.sparks.push({ x: HEARTH[0] - 18 + Math.random() * 36, y: HEARTH[1] - 4, vx: (Math.random() - 0.4) * 9, vy: -(14 + Math.random() * 22), life: 0.9 + Math.random() * 1.1, age: 0, big: false, drift: true }); }
    // para nad kadzią chwilę po hartowaniu i delikatna zawsze po zanurzeniu
    if (n.present && n.anim === 'quench' && idx >= 2 && Math.random() < dt * 8) this.puff(TUB[0], TUB[1], 1);
  }

  lights() {
    if (!this.inForge()) return [];
    const p = 0.55 + 0.1 * Math.sin(this.el * 9) + this.bright * 0.5;
    const out = [{ x: HEARTH[0], y: HEARTH[1] + 6, r: 96 + this.bright * 30, strength: p }];
    if (this.flash > 0.02) out.push({ x: 200, y: 118, r: 54, strength: this.flash * 1.1 });
    return out;
  }

  // ---- rysowanie w świecie: iskry, para, metki zamówień na tablicy
  drawWorld(ctx) {
    if (!this.inForge()) return;
    const f = F.ensureForge(this.flags());
    f.orders.slice(0, 8).forEach((o, i) => {
      const x = BOARD[0] + 5 + (i % 4) * 9, y = BOARD[1] + 7 + Math.floor(i / 4) * 8, ready = F.isReady(o, this.time);
      ctx.fillStyle = ready ? '#f0c858' : '#d8c8a0'; ctx.fillRect(x - 1, y, 5, 6);
      ctx.fillStyle = ready ? '#88521a' : '#7a6248'; ctx.fillRect(x - 1, y + 5, 5, 1); ctx.fillRect(x, y + 2, 3, 1);
      if (ready) { ctx.fillStyle = '#c04a44'; ctx.fillRect(x + 3, y - 1, 2, 2); }
    });
    ctx.globalAlpha = 0.22;
    for (const s of this.steam) {
      const a = 1 - s.age / s.life;
      ctx.globalAlpha = 0.26 * a;
      ctx.fillStyle = '#cfd8e0';
      ctx.fillRect(Math.round(s.x - s.r), Math.round(s.y - s.r * 0.6), Math.round(s.r * 2), Math.round(s.r * 1.2));
    }
    ctx.globalAlpha = 1;
    for (const s of this.sparks) {
      const a = 1 - s.age / s.life;
      ctx.fillStyle = a > 0.6 ? '#fff4b4' : a > 0.3 ? '#f0c858' : '#d8541c';
      const sz = s.big && a > 0.4 ? 2 : 1;
      ctx.fillRect(Math.round(s.x), Math.round(s.y), sz, sz);
    }
  }

  // ---- dialogue hooks
  visible(key) {
    const f = F.ensureForge(this.flags());
    if (key === 'orderReady') return F.readyOrders(this.flags(), this.time).length > 0;
    if (key === 'hasOrders') return f.orders.length > 0;
    return true;
  }

  onAction(npc, tp) {
    if (npc.id !== F.NPC_ID) return null;
    if (this.state().rel < -49) return { lines: ['npc.smith.refuse'] };
    if (tp.action === 'forge_repair') {
      if (!F.worn(this.flags(), this.items, this.rel(), this.cfg).length) return { lines: ['forge.repair_none'] };
      return { open: () => this.openRepair() };
    }
    if (tp.action === 'forge_order') return { open: () => this.openOrder() };
    if (tp.action === 'forge_collect') return { open: () => this.openCollect() };
    if (tp.action === 'forge_sharpen') return this.sharpen();
    return null;
  }

  sharpen() {
    const c = ensureChar(this.flags()), inv = ensureInv(this.flags()), id = c.equip && c.equip.weapon;
    if (!id) return { lines: ['forge.sharpen_none'] };
    if (c.sharp && c.sharp.id === id && c.sharp.hits > this.cfg.sharpenHits / 2) return { lines: ['forge.sharpen_sharp'] };
    const price = Math.max(1, Math.round(this.cfg.sharpenPrice * F.relMult(this.rel())));
    if (inv.gold < price) return { lines: ['forge.sharpen_poor'] };
    inv.gold -= price;
    c.sharp = { id, hits: this.cfg.sharpenHits, bonus: this.cfg.sharpenBonus };
    c.wear = c.wear || {}; c.wear[id] = Math.max(0, (c.wear[id] || 0) - 8);
    this.smith.react = { anim: 'grind', t: 3.2 };
    play('coin');
    this.sys('forge.sys_sharp', 'good', { name: t(`item.${id}`), hits: this.cfg.sharpenHits });
    this.giveProf('smithing', 2);
    return { lines: ['forge.sharpen_ok1', 'forge.sharpen_ok2'] };
  }

  // wspólne okno (ramka handlu w trybie ctx)
  open(ctx) { this.shop.showCtx(this.flags(), this.time, ctx); }
  rows(list) { return () => list(); }

  openRepair() {
    const flags = this.flags();
    this.open({
      title: () => t('forge.repair_title'),
      sub: () => `${t(this.smith.def.name)} · ${t(levelOf(this.rel()).key)}`,
      mod: () => t('forge.repair_mod', { p: Math.round((F.relMult(this.rel()) - 1) * 100) }),
      rows: () => F.worn(flags, this.items, this.rel(), this.cfg).map((w) => ({ id: w.id, note: t('forge.wear', { p: w.wear }) + (w.eq ? ` · ${t('forge.equipped')}` : ''), price: w.cost, poor: ensureInv(flags).gold < w.cost, w, desc: t('forge.repair_desc', { p: Math.round(this.cfg.wear.maxLoss * w.wear) }) })),
      act: (row) => {
        const inv = ensureInv(flags);
        if (inv.gold < row.w.cost) return { err: true, msg: t('shop.poor') };
        inv.gold -= row.w.cost;
        delete ensureChar(flags).wear[row.id];
        this.smith.react = { anim: 'inspect', t: 2.4 };
        this.giveProf('smithing', 3); this.feat('first_repair');
        return { msg: t('forge.repaired', { name: t(`item.${row.id}`), sum: row.w.cost }), sound: 'coin' };
      },
      empty: () => t('forge.repair_none_win'),
      help: () => t('forge.help'),
    });
  }

  recipeRows(flags) {
    const inv = ensureInv(flags);
    return this.cfg.recipes.filter((r) => !r.scheme || count(inv, r.scheme)).map((r) => {
      const price = Math.max(1, Math.round(r.fee * F.relMult(this.rel())));
      const lacks = Object.entries(r.mats).filter(([id, n]) => count(inv, id) < n);
      const mats = Object.entries(r.mats).map(([id, n]) => `${count(inv, id)}/${n} ${t(`item.${id}`)}`).join(', ');
      return { id: r.id, r, price, note: t('forge.days', { n: r.days }), poor: inv.gold < price || lacks.length > 0, desc: t('forge.order_desc', { mats, days: r.days }) };
    });
  }

  openOrder() {
    const flags = this.flags();
    this.open({
      title: () => t('forge.order_title'),
      sub: () => `${t(this.smith.def.name)} · ${t(levelOf(this.rel()).key)}`,
      mod: () => t('forge.order_mod', { n: F.ensureForge(flags).orders.length }),
      rows: () => this.recipeRows(flags),
      act: (row) => {
        const inv = ensureInv(flags);
        if (F.ensureForge(flags).orders.length >= 8) return { err: true, msg: t('forge.order_full') };
        for (const [id, n] of Object.entries(row.r.mats)) if (count(inv, id) < n) return { err: true, msg: t('forge.order_mats') };
        if (inv.gold < row.price) return { err: true, msg: t('shop.poor') };
        inv.gold -= row.price;
        for (const [id, n] of Object.entries(row.r.mats)) removeItem(inv, id, n);
        F.addOrder(flags, this.time, row.r);
        const d = dateOf(this.time.day + row.r.days);
        this.smith.react = { anim: 'inspect', t: 2.4 };
        this.giveProf('trade', 3);
        return { msg: t('forge.order_ok', { name: t(`item.${row.id}`), when: `${t('cal.wd.' + d.weekday)}, ${d.dom}. ${t('cal.monthg.' + d.month)}` }), sound: 'coin' };
      },
      empty: () => '',
      help: () => t('forge.order_help'),
    });
  }

  openCollect() {
    const flags = this.flags();
    this.open({
      title: () => t('forge.collect_title'),
      sub: () => `${t(this.smith.def.name)} · ${t(levelOf(this.rel()).key)}`,
      rows: () => F.ensureForge(flags).orders.map((o) => {
        const ready = F.isReady(o, this.time), left = F.remainingDays(o, this.time);
        return { id: o.item, o, note: ready ? t('forge.ready') : t('forge.left', { n: left }), poor: !ready, desc: ready ? t('forge.collect_ready') : t('forge.collect_wait', { n: left }) };
      }),
      act: (row) => {
        if (!F.isReady(row.o, this.time)) return { err: true, msg: t('forge.not_ready') };
        const inv = ensureInv(flags), f = F.ensureForge(flags);
        f.orders = f.orders.filter((o) => o.id !== row.o.id);
        addItem(inv, row.o.item, 1);
        this.giveXp(12); this.giveProf('smithing', 4); this.feat('first_order');
        return { msg: t('forge.collected', { name: t(`item.${row.o.item}`) }), sound: 'coin' };
      },
      empty: () => t('forge.collect_none'),
      help: () => t('forge.collect_help'),
    });
  }

  // wejście do świata: powiadomienie o gotowym zamówieniu (raz na wejście, przy kowalu)
  tick() {}
}
