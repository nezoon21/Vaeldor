// Dom farmera Pella: animacje wnętrza zsynchronizowane z rutyną (piec, warsztat, lada, sen), para i wiórki, światło pieca,
// okna handlu sezonowego (plony, nasiona, skup, zlecenia dnia). Decyzje: decisions.md. Logika: world/farm.js.
import { t } from '../core/i18n.js';
import { play } from './sfx.js';
import { ensureInv, count } from '../world/economy.js';
import { npcState, levelOf, changeRelation } from '../world/relations.js';
import { dateOf } from '../world/calendar.js';
import * as F from '../world/farm.js';

const FT = { cook: 0.3, repair: 0.17, count: 0.35 };   // musi zgadzać się z FRAME_TIME w npc.js
const POT = [100, 62];            // nad garnkiem (świat)
const HEAD = [226, 66];           // nad głową śpiącego
const ZZ = ['110', '011', '110'];

export class FarmFloor {
  constructor(o) {
    Object.assign(this, o);        // assets, items, shop, cfg, npcs, time, player, say, sys, feat, giveProf, giveXp, flags(), worldId(), world()
    this.farmer = this.npcs.find((n) => n.id === F.NPC_ID);
    this.el = 0;
    this.steam = []; this.chips = []; this.zz = [];
    this.last = { anim: null, fi: -1 };
    this.fr = { stove: 0, bed: 0, dog: 0, crate: 2 };
    this.zacc = 0; this.sacc = 0; this.glow = 0;
  }
  inFarm() { return this.worldId() === F.MAP_ID; }
  state() { return npcState(this.flags(), F.NPC_ID, this.farmer.def.startRelation ?? 5); }
  rel() { return this.state().rel; }
  sleeping() { const s = this.farmer.slot; return !!(s && s.hidden && s.map === F.MAP_ID); }
  canEnter() { return F.canEnter(this.cfg, this.time.hour, this.rel()); }

  onEnterWorld(worldId) {
    if (worldId !== F.MAP_ID) return;
    const w = this.world();
    const bind = (name, fn) => { for (const o of w.objects) if (o.def.name === name) o.frameIndex = fn; };
    bind('farm_stove', () => this.fr.stove);
    bind('farm_bed', () => this.fr.bed);
    bind('dog_sleep', () => this.fr.dog);
    bind('harvest_crate', () => this.fr.crate);
    this.steam = []; this.chips = []; this.zz = [];
    this.fr.crate = F.SEASON_INDEX[F.seasonOf(this.time.day)];
    if (this.sleeping()) this.say('farm.greet_night', 7);
    else {
      const lv = levelOf(this.rel()).key;
      this.say(['rel.enemy', 'rel.dislike'].includes(lv) ? 'farm.greet_dislike' : 'farm.greet_plain', 6);
    }
  }

  point(n) {
    const hs = n.gfx.hands && n.gfx.hands[n.facing] && n.gfx.hands[n.facing][n.anim];
    if (!hs) return [n.x, n.y - 14];
    const i = Math.floor(n.animTime / FT[n.anim]) % hs.length;
    return [n.x - n.gfx.foot.x + hs[i][0], n.y - n.gfx.foot.y + hs[i][1]];
  }

  update(dt) {
    this.el += dt;
    for (const s of this.steam) { s.age += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.r += dt * 1.6; }
    this.steam = this.steam.filter((s) => s.age < s.life);
    for (const c of this.chips) { c.age += dt; c.vy += 140 * dt; c.x += c.vx * dt; c.y += c.vy * dt; }
    this.chips = this.chips.filter((c) => c.age < c.life);
    for (const z of this.zz) { z.age += dt; z.x += 5 * dt; z.y -= 9 * dt; }
    this.zz = this.zz.filter((z) => z.age < z.life);
    if (!this.inFarm()) return;
    const n = this.farmer, sleep = this.sleeping();
    let anim = null, idx = 0;
    if (n.present) {
      anim = n.anim;
      const list = n.gfx.anims[n.facing] && n.gfx.anims[n.facing][anim];
      if (list && FT[anim]) idx = Math.floor(n.animTime / FT[anim]) % list.length; else anim = null;
    }
    this.fr.stove = Math.floor(this.el * 6) % 4;
    this.fr.dog = Math.floor(this.el / 1.4) % 2;
    this.fr.bed = sleep ? 1 + (Math.floor(this.el / 1.3) % 2) : 0;
    this.glow = sleep ? 0.7 : anim === 'cook' ? 1.15 : 1;
    const fi = n.present && anim ? Math.floor(n.animTime / FT[anim]) : -1;
    if (anim !== this.last.anim || fi !== this.last.fi) {
      this.last = { anim, fi };
      if (anim === 'repair' && idx === 2) {
        const [px, py] = this.point(n);
        for (let k = 0; k < 6; k++) this.chips.push({ x: px, y: py, vx: (Math.random() - 0.5) * 50, vy: -(20 + Math.random() * 30), life: 0.4 + Math.random() * 0.3, age: 0 });
        play('thock');
      } else if (anim === 'cook' && idx === 1) play('simmer');
    }
    // para nad garnkiem: zawsze delikatna, gęstsza przy mieszaniu
    this.sacc += dt * (anim === 'cook' ? 7 : 2.2);
    while (this.sacc >= 1) { this.sacc -= 1; this.steam.push({ x: POT[0] + (Math.random() - 0.5) * 12, y: POT[1], vx: (Math.random() - 0.5) * 5, vy: -(8 + Math.random() * 10), life: 1.4 + Math.random(), age: 0, r: 1.6 + Math.random() * 1.4 }); }
    // „Z z z” nad śpiącym farmerem
    if (sleep) {
      this.zacc += dt;
      if (this.zacc >= 1.9) { this.zacc = 0; this.zz.push({ x: HEAD[0], y: HEAD[1], life: 2.6, age: 0, big: this.zz.length % 2 }); }
    }
  }

  lights() {
    if (!this.inFarm()) return [];
    const p = 0.5 * this.glow + 0.08 * Math.sin(this.el * 8);
    return [{ x: 104, y: 92, r: 84, strength: p }];
  }

  drawWorld(ctx) {
    if (!this.inFarm()) return;
    for (const s of this.steam) {
      const a = 1 - s.age / s.life;
      ctx.globalAlpha = 0.28 * a;
      ctx.fillStyle = '#e4e0d8';
      ctx.fillRect(Math.round(s.x - s.r), Math.round(s.y - s.r * 0.6), Math.round(s.r * 2), Math.round(s.r * 1.2));
    }
    ctx.globalAlpha = 1;
    for (const c of this.chips) { ctx.fillStyle = c.age < 0.25 ? '#e6cd86' : '#a27c42'; ctx.fillRect(Math.round(c.x), Math.round(c.y), 1, 1); }
    for (const z of this.zz) {
      const a = Math.max(0, 1 - z.age / z.life);
      ctx.globalAlpha = a;
      ctx.fillStyle = '#dfe6f4';
      const sc = z.big ? 1 : 1;
      ZZ.forEach((row, ry) => [...row].forEach((v, rx) => { if (v === '1') ctx.fillRect(Math.round(z.x) + rx * sc, Math.round(z.y) + ry * sc, sc, sc); }));
    }
    ctx.globalAlpha = 1;
  }

  // ---- hooki rozmowy
  onAction(npc, tp) {
    if (npc.id !== F.NPC_ID) return null;
    if (this.state().rel < -49) return { lines: ['npc.farmer.refuse'] };
    const season = F.seasonOf(this.time.day);
    if (tp.action === 'farm_season') return { lines: [`npc.farmer.season.${season}`] };
    if (tp.action === 'farm_cook') return { lines: [`npc.farmer.cook.${season}`] };
    if (tp.action === 'farm_buy') return { open: () => this.openBuy(false) };
    if (tp.action === 'farm_seeds') return { open: () => this.openBuy(true) };
    if (tp.action === 'farm_sell') return { open: () => this.openSell() };
    if (tp.action === 'farm_orders') return { open: () => this.openOrders() };
    return null;
  }

  open(ctx) { this.shop.showCtx(this.flags(), this.time, ctx); }

  // pierwsza transakcja dnia: +1 relacji, zawód Rolnictwo
  tradeBonus() {
    const st = this.state();
    if (st.daily.trade !== this.time.day) {
      st.daily.trade = this.time.day;
      const r = changeRelation(st, 1);
      this.giveProf('trade', 3); this.giveXp(5);
      if (r.levelUp) { this.sys('sys.relation', 'good', { name: t(this.farmer.def.name), level: t(r.levelUp.key) }); this.giveXp(25); }
    }
    this.giveProf('farming', 1);
    this.feat('first_harvest_trade');
  }

  tagText(tags) { return tags.map((k) => t(`farm.tag.${k}`)).join(', '); }
  head() { return `${t(this.farmer.def.name)} · ${t(levelOf(this.rel()).key)}`; }
  seasonMod() {
    const d = dateOf(this.time.day);
    return t('farm.mod_season', { season: t(`cal.season.${d.season}`) }) + (d.holiday === 'harvest' ? ` ${t('farm.mod_holiday')}` : '');
  }

  openBuy(seeds) {
    const flags = this.flags();
    this.open({
      title: () => t(seeds ? 'farm.seeds_title' : 'farm.buy_title'),
      sub: () => this.head(),
      mod: () => (seeds && F.seedOffers(this.items, this.cfg, this.rel(), this.time.day, flags).every((o) => o.out) ? t('farm.no_seeds') : this.seasonMod()),
      rows: () => (seeds ? F.seedOffers : F.produceOffers)(this.items, this.cfg, this.rel(), this.time.day, flags).map((o) => ({
        id: o.id, price: o.out ? null : o.price, out: o.out || o.left < 1,
        note: o.out ? t('farm.out_note') : `${o.tags.length ? this.tagText(o.tags) + ' · ' : ''}${o.left ? t('farm.left', { n: o.left }) : t('farm.none_left')}`,
        poor: ensureInv(flags).gold < o.price,
      })),
      act: (row, qty) => {
        const r = F.buy(this.items, this.cfg, flags, row.id, qty, this.rel(), this.time.day);
        if (!r.ok) return { err: true, msg: t(r.why === 'poor' ? 'farm.poor' : r.why === 'out' ? 'farm.out' : 'farm.sold_out') };
        this.farmer.react = { anim: 'count', t: 1.6 };
        this.tradeBonus();
        return { msg: t('farm.bought', { n: r.n, name: t(`item.${row.id}`), sum: r.sum }), sound: 'coin' };
      },
      empty: () => '',
      help: () => t('farm.help_buy'),
    });
  }

  openSell() {
    const flags = this.flags();
    this.open({
      title: () => t('farm.sell_title'),
      sub: () => this.head(),
      mod: () => t('farm.mod_sell', { cap: this.cfg.buyCap }),
      rows: () => F.sellRows(this.items, this.cfg, flags, this.rel(), this.time.day).map((o) => ({
        id: o.id, price: o.price, poor: o.room < 1,
        note: `${o.tags.length ? this.tagText(o.tags) + ' · ' : ''}×${o.own}`,
      })),
      act: (row, qty) => {
        const r = F.sell(this.items, this.cfg, flags, row.id, qty, this.rel(), this.time.day);
        if (!r.ok) return { err: true, msg: t('farm.full') };
        this.farmer.react = { anim: 'count', t: 1.6 };
        this.tradeBonus();
        return { msg: t('farm.sold', { n: r.n, name: t(`item.${row.id}`), sum: r.sum }), sound: 'coin' };
      },
      empty: () => t('farm.nothing_sell'),
      help: () => t('farm.help_buy'),
    });
  }

  openOrders() {
    const flags = this.flags();
    this.open({
      title: () => t('farm.orders_title'),
      sub: () => this.head(),
      mod: () => t('farm.mod_orders'),
      rows: () => F.ordersOf(this.cfg, this.time.day, flags).map((o) => ({
        id: o.id, label: t('farm.order_line', { n: o.n, name: t(`item.${o.id}`) }), price: o.pay,
        note: o.done ? t('farm.order_done') : `${count(ensureInv(flags), o.id)}/${o.n}`,
        poor: o.done || count(ensureInv(flags), o.id) < o.n,
      })),
      act: (row) => {
        const o = F.ordersOf(this.cfg, this.time.day, flags).find((x) => x.id === row.id);
        const r = F.deliver(this.cfg, flags, o.key, this.time.day);
        if (!r.ok) return { err: true, msg: t(r.why === 'done' ? 'farm.order_none' : 'farm.order_lack') };
        const st = this.state(), lv = changeRelation(st, 2);
        if (lv.levelUp) { this.sys('sys.relation', 'good', { name: t(this.farmer.def.name), level: t(lv.levelUp.key) }); this.giveXp(25); }
        this.farmer.react = { anim: 'count', t: 2.4 };
        this.giveXp(15); this.giveProf('farming', 3); this.feat('first_farm_order');
        this.sys('sys.farm_order', 'good', { pay: r.o.pay });
        return { msg: t('farm.order_ok', { n: r.o.n, name: t(`item.${r.o.id}`), pay: r.o.pay }), sound: 'coin' };
      },
      empty: () => t('farm.order_none'),
      help: () => t('farm.help_orders'),
    });
  }
}
