// Sala sklepu Maeve: koszyk w ręce, stoiska z listami, kasa przy ladzie, kradzież i jej skutki, dzwonek, tabliczki z cenami.
// Logika liczb: src/world/shopkeep.js. Okno rozrzucone na ramce handlu (ui/shop.js, showCtx). Decyzje: decisions.md.
import { t } from '../core/i18n.js';
import { icon } from './icons.js';
import { play } from './sfx.js';
import { ensureInv, addItem } from '../world/economy.js';
import { npcState, changeRelation, levelOf } from '../world/relations.js';
import { ensureChar, effAttr } from '../world/character.js';
import { dateOf } from '../world/calendar.js';
import * as K from '../world/shopkeep.js';

const SHOP_MAP = 'shop_interior';
const DIGITS = { 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001001010010', 8: '111101111101111', 9: '111101111001111' };

export class ShopFloor {
  constructor(o) {
    Object.assign(this, o);      // assets, items, shop, flags(), time, player, npcs, say, sys, feat, giveProf, giveXp, leave(), worldId()
    this.maeve = this.npcs.find((n) => n.id === K.NPC_ID);
    this.bell = 0;               // sekundy wahania dzwonka
    this.sig = '';
    this.greeted = false;
  }

  get def() { return this.maeve.def.shop; }
  get day() { return this.time.day; }
  state() { return npcState(this.flags(), K.NPC_ID, this.maeve.def.startRelation ?? 5); }
  rel() { return this.state().rel; }
  shopState() { return K.ensureShop(this.flags()); }
  inShop() { return this.worldId() === SHOP_MAP; }
  tr(key, vars) { return t(key, vars); }

  // ---- wejście i wyjście
  canEnter() {
    if (!K.isOpen(this.time.hour)) return { ok: false, msg: 'shop.door_closed' };
    if (K.isBanned(this.flags(), this.day)) return { ok: false, msg: 'shop.banned' };
    return { ok: true };
  }

  onEnterWorld(worldId) {
    if (worldId !== SHOP_MAP) { this.greeted = false; return; }
    this.ring();
    const v = K.visit(this.flags(), this.day);
    if (v && v.suspect) this.say('shop.suspect', 9);
    else {
      const s = this.shopState();
      const lv = levelOf(this.rel()).key.replace('rel.', '');
      this.say(s.owed > 0 ? 'shop.greet_owed' : `shop.greet_${['enemy', 'dislike'].includes(lv) ? 'dislike' : lv}`, 6);
    }
    this.greeted = true;
  }

  ring() { this.bell = 1.6; play('bell'); }

  // Wyjście z sali: niezapłacony towar (kosz + kieszenie) = kradzież; Maeve widzi albo nie
  beforeExit() {
    const flags = this.flags(), s = this.shopState(), inv = ensureInv(flags);
    this.ring();
    const loot = { ...s.pocket };
    for (const [id, n] of Object.entries(s.items)) loot[id] = (loot[id] || 0) + n;
    for (const [id, n] of Object.entries(loot)) addItem(inv, id, n);        // towar z kosza i z kieszeni wynosisz ze sobą
    for (const [id, n] of Object.entries(loot)) K.markSold(s, id, n, this.day);
    if (s.basket) { s.basket = false; }
    K.clearBasket(flags); s.pocket = {}; this.refresh();
    if (!Object.keys(loot).length) return;
    const seen = Math.random() < Math.min(0.97, this.chance() + 0.25);       // dzwonek nad drzwiami zwraca uwagę
    const r = K.commitTheft(this.items, flags, loot, seen, this.day);
    if (!r) return;
    if (r.kind === 'seen') {
      this.maeve.react = { anim: 'angry', t: 3 };
      this.say(r.banned ? 'shop.thief_banned' : 'shop.thief_seen', 9, { n: r.thefts });
      this.sys('shop.sys_theft', 'bad', { delta: Math.abs(r.delta) });
      if (r.banned) this.sys('shop.sys_ban', 'bad', { days: 7 });
      play('alert');
    }
    // niezauważona kradzież: cisza; skutki dopiero przy następnej wizycie (K.visit)
  }

  // szansa, że Maeve widzi gracza teraz
  chance() {
    const m = this.maeve, p = this.player;
    const dist = Math.hypot(p.x - m.x, p.y - m.y);
    return K.noticeChance({ anim: m.react && m.react.t > 0 ? m.react.anim : m.anim, dist, rel: this.rel(), dex: effAttr(ensureChar(this.flags()), 'dex') });
  }

  // ---- aktualizacja co klatkę
  update(dt) {
    if (this.bell > 0) this.bell -= dt;
    this.refresh();
    if (!this.inShop()) { this.maeve.hold = false; return; }
    const s = this.shopState();
    const m = this.maeve, p = this.player;
    // Maeve wraca za ladę, gdy gracz niesie koszyk z towarem albo czeka przy ladzie
    const nearCounter = p.x > 170 && p.y > 100 && p.y < 128;
    const wasHold = m.hold;
    m.hold = m.present && (K.basketCount(this.flags()) > 0 || nearCounter);
    if (m.hold && !wasHold && m.away() && m.cy && !m.cyCalled) { m.cyCalled = true; this.say('shop.coming', 4); }
    if (!m.hold) m.cyCalled = false;
    if (m.react && m.react.t > 0) m.react.t -= dt;
    if (!K.isOpen(this.time.hour) && !this.closing) {
      this.closing = true;
      this.say('shop.closing', 6);
      K.clearBasket(this.flags()); s.basket = false; s.pocket = {};
      this.leave();
    }
    if (K.isOpen(this.time.hour)) this.closing = false;
  }

  // ---- koszyk w ręce
  refresh() {
    const s = this.shopState();
    const ids = Object.keys(s.items).slice(-3);
    const sig = (s.basket ? 'b' : '') + ids.join(',');
    if (sig === this.sig) return;
    this.sig = sig;
    this.player.carry = s.basket ? this.basketImage(ids) : null;
  }

  basketImage(ids) {
    const back = this.assets.sprites.basket_back.frames[0], front = this.assets.sprites.basket_front.frames[0];
    const c = document.createElement('canvas'); c.width = 13; c.height = 16;
    const g = c.getContext('2d');
    g.drawImage(back, 0, 0);
    ids.forEach((id, k) => { g.drawImage(icon(id, 1), [0, 3, 1][k], k === 1 ? 0 : 2); });
    g.drawImage(front, 0, 8);
    return { img: c, ax: 6.5, ay: 1 };
  }

  toggleBasket() {
    const s = this.shopState();
    if (!s.basket) { s.basket = true; this.say('shop.basket_take', 5); play('select'); }
    else {
      const n = K.basketCount(this.flags());
      K.clearBasket(this.flags()); s.basket = false;
      this.say(n ? 'shop.basket_back_items' : 'shop.basket_back', 5); play('select');
    }
    this.refresh();
  }

  // ---- stoisko
  tagText(of) {
    const parts = [];
    for (const g of of.tags) parts.push(t(`shop.tag.${g}`));
    return parts.join(' · ');
  }

  openStation(obj) {
    const flags = this.flags(), s = this.shopState(), inv = ensureInv(flags), def = this.def;
    const rows = () => K.stationOffers(this.items, def, obj.station, this.rel(), this.day, flags).map((of) => {
      const inB = K.inBasket(flags, of.id);
      return { id: of.id, price: of.out ? null : of.price, out: of.out, poor: !of.out && of.price > inv.gold, _of: of,
        note: of.out ? t('shop.tag.out') : `${of.left - inB > 0 ? `(${of.left - inB})` : t('shop.tag.none')}${inB ? ` ✓×${inB}` : ''}`,
        desc: of.out ? t('shop.out_desc') : this.tagText(of) };
    });
    const ctx = {
      title: () => t(`obj.st_${obj.station === 'larder' ? 'bread' : obj.station === 'fruit' ? 'fruit' : obj.station === 'goods' ? 'goods' : obj.station === 'clothes' ? 'clothes' : 'arms'}`),
      sub: () => (s.basket ? t('shop.basket_sub', { n: K.basketCount(flags) }) : t('shop.no_basket')),
      mod: () => { const d = dateOf(this.day); return d.market ? t('shop.market_day') : ''; },
      rows,
      empty: () => t('shop.out_desc'),
      help: () => t('shop.help_station'),
      act: (row, qty) => {
        if (row.out) return { msg: t('shop.out_msg'), err: true };
        if (!s.basket) return { msg: t('shop.need_basket'), err: true };
        const k = K.addToBasket(flags, row._of, qty);
        if (!k) return { msg: t('shop.none_left'), err: true };
        this.refresh();
        return { msg: t('shop.added', { n: k, name: t(`item.${row.id}`) }), sound: 'select' };
      },
      steal: (row, qty) => {
        if (row.out) return { msg: t('shop.out_msg'), err: true };
        const left = row._of.left - K.inBasket(flags, row.id) - (s.pocket[row.id] || 0);
        if (left < 1) return { msg: t('shop.none_left'), err: true };
        const n = Math.min(qty, left);
        if (Math.random() < this.chance()) {          // zauważyła: każe odłożyć
          this.maeve.react = { anim: 'angry', t: 2.6 };
          s.warns = (s.warns || 0) + 1;
          const r = changeRelation(this.state(), -3);
          let msg = 'shop.caught';
          if (s.warns % 3 === 0) { s.banUntil = this.day + 3; msg = 'shop.caught_ban'; this.sys('shop.sys_ban', 'bad', { days: 3 }); }
          this.say(msg, 7);
          this.sys('shop.sys_caught', 'bad', { delta: Math.abs(r.delta) });
          play('alert');
          return { close: true };
        }
        s.pocket[row.id] = (s.pocket[row.id] || 0) + n;
        return { msg: t('shop.pocketed', { n, name: t(`item.${row.id}`) }), sound: 'select' };
      },
      onClose: () => { this.refresh(); },
    };
    this.shop.showCtx(flags, this.time, ctx);
  }

  // ---- kasa przy ladzie
  openCheckout() {
    const flags = this.flags(), s = this.shopState(), inv = ensureInv(flags), def = this.def;
    const total = () => K.total(this.items, def, flags, this.rel(), this.day);
    const rows = () => {
      const out = [
        { label: t('shop.pay', { sum: total() }), price: null, special: 'pay', poor: total() > inv.gold, desc: t('shop.pay_desc') },
        { label: t('shop.haggle'), special: 'haggle', note: s.haggleDay === this.day ? t('shop.haggle_done') : '', poor: s.haggleDay === this.day, desc: t('shop.haggle_desc') },
      ];
      for (const [id, n] of Object.entries(s.items)) {
        const of = K.offer(this.items, id, def, this.rel(), this.day, flags);
        out.push({ id, price: of.price * n, note: n > 1 ? `×${n}` : '', desc: this.tagText(of) });
      }
      return out;
    };
    this.maeve.react = { anim: 'weigh', t: 3 };
    const ctx = {
      title: () => t('shop.checkout'),
      sub: () => `${t(this.maeve.def.name)} · ${t(levelOf(this.rel()).key)}`,
      mod: () => (s.discount && s.discountDay === this.day ? t('shop.discount', { p: Math.round(s.discount * 100) }) : ''),
      rows,
      empty: () => t('shop.empty_basket'),
      help: () => t('shop.help_checkout'),
      act: (row) => {
        if (row.special === 'pay') {
          const r = K.pay(this.items, def, flags, this.rel(), this.day);
          if (r.empty) return { msg: t('shop.empty_basket'), err: true };
          if (r.poor) return { msg: t('shop.poor'), err: true };
          this.paid(r.sum);
          return { msg: t('shop.paid', { sum: r.sum }), sound: 'coin', close: true };
        }
        if (row.special === 'haggle') {
          const r = K.haggle(flags, this.rel(), effAttr(ensureChar(flags), 'cha'), this.day);
          if (r.tried) return { msg: t('shop.haggle_done'), err: true };
          if (r.ok) return { msg: t('shop.haggle_ok', { p: r.pct }), sound: 'coin' };
          changeRelation(this.state(), -1);
          return { msg: t('shop.haggle_fail'), err: true };
        }
        K.takeOut(flags, row.id, 1);
        this.refresh();
        return { msg: t('shop.put_back', { name: t(`item.${row.id}`) }), sound: 'select' };
      },
      onClose: () => { this.refresh(); },
    };
    this.shop.showCtx(flags, this.time, ctx);
  }

  paid(sum) {
    const st = this.state();
    this.refresh();
    this.feat('first_trade'); this.giveProf('trade', 5); this.giveXp(5);
    if (st.lastTradeDay !== this.day) {
      st.lastTradeDay = this.day;
      const r = changeRelation(st, 1);
      if (r.levelUp) { this.sys('sys.relation', 'good', { name: t(this.maeve.def.name), level: t(r.levelUp.key) }); this.giveXp(20); }
    }
    this.say('shop.thanks', 5);
  }

  // ---- dialogue hooks
  visible(key) {
    const s = this.shopState();
    if (key === 'basket') return K.basketCount(this.flags()) > 0;
    if (key === 'owed') return s.owed > 0 || s.banUntil > this.day;
    return true;
  }

  onAction(npc, tp) {
    const flags = this.flags();
    if (npc.id !== K.NPC_ID) return null;
    if (tp.action === 'checkout') {
      if (!npc.atCounter()) return { lines: ['shop.to_counter'] };
      return { open: () => this.openCheckout() };
    }
    if (tp.action === 'apology_pay') {
      const fine = K.fineAmount(flags);
      const r = K.apologizePay(flags);
      if (!r.ok) return { lines: ['shop.apology_poor'] };
      this.sys('shop.sys_forgiven', 'good', { fine });
      return { lines: ['shop.apology_paid1', 'shop.apology_paid2'] };
    }
    if (tp.action === 'apology_return') {
      const r = K.apologizeReturn(flags);
      if (!r.ok) return { lines: ['shop.apology_noitems'] };
      this.sys('shop.sys_forgiven_goods', 'good');
      return { lines: ['shop.apology_returned1', 'shop.apology_returned2'] };
    }
    return null;
  }

  // ---- rysowanie w świecie: tabliczki cen, tablica okazji, dzwonek
  drawWorld(ctx, world) {
    if (!this.inShop()) return;
    const flags = this.flags(), def = this.def, rel = this.rel();
    for (const o of world.objects) {
      if (!o.station) continue;
      const price = K.cheapest(this.items, def, o.station, rel, this.day, flags);
      const deal = K.stationOffers(this.items, def, o.station, rel, this.day, flags).some((of) => of.tags.includes('deal'));
      const p = o.drawPos();
      let tx, ty;
      if (o.def.tag) { tx = p.x + o.def.tag[0]; ty = p.y + o.def.tag[1]; this.chalk(ctx, tx, ty, o.def.tag[2], o.def.tag[3], price, deal); }
      else { tx = o.x - 9; ty = o.y - 8; this.plate(ctx, tx, ty); this.chalk(ctx, tx + 1, ty + 1, 16, 7, price, deal); }
    }
    // tablica okazji dnia
    if (world.board) {
      const [bx, by, bw, bh] = world.board;
      const ids = Object.values(def.stations).flat().filter((id) => { const it = this.items[id]; return !it.season || it.season[dateOf(this.day).season] !== 'out'; });
      const id = K.dealOf(this.day, ids);
      const of = K.offer(this.items, id, def, rel, this.day, flags);
      // [ikona]  stara cena (przekreślona ukośnie)  ›  nowa cena (złota), iskierka przy ikonie
      const old = Math.max(of.price + 1, Math.round(of.price / 0.75));
      const ow = 4 * String(old).length - 1;
      const ty = by + Math.floor((bh - 5) / 2) + 1;
      ctx.drawImage(icon(id, 1), bx + 4, by + Math.floor((bh - 10) / 2) + 1);
      let cx = bx + 18;
      this.num(ctx, cx, ty, old, '#7e8a84');
      ctx.fillStyle = '#c8c0a4';
      for (let i = 0; i <= ow; i++) ctx.fillRect(cx - 1 + i, ty + 4 - Math.round(i * 4 / ow), 1, 1);   // ukośna kreska
      cx += ow + 3;
      ctx.fillStyle = '#c8803c'; ctx.fillRect(cx, ty + 1, 1, 1); ctx.fillRect(cx + 1, ty + 2, 1, 1); ctx.fillRect(cx, ty + 3, 1, 1);        // strzałka ›
      cx += 4;
      this.num(ctx, cx, ty, of.price, '#f6d466');
      ctx.fillStyle = '#e8c860'; const sx = bx + 14, sy = by + 3;                                         // iskierka przy ikonie
      ctx.fillRect(sx, sy, 1, 3); ctx.fillRect(sx - 1, sy + 1, 3, 1);
    }
    // dzwonek nad drzwiami
    const bf = this.assets.sprites.door_bell.frames;
    const k = this.bell > 0 ? [0, 1, 2, 1][Math.floor(this.bell * 9) % 4] : 1;
    ctx.drawImage(bf[k], 131, 192);
  }

  plate(ctx, x, y) {
    ctx.fillStyle = '#3a2418'; ctx.fillRect(x, y, 18, 9);
    ctx.fillStyle = '#c8803c'; ctx.fillRect(x, y, 18, 1); ctx.fillStyle = '#1c2830'; ctx.fillRect(x + 1, y + 1, 16, 7);
  }

  // cena na kredowej tafli: moneta + cyfry (3x5), całość wyśrodkowana; deal = złote cyfry. Bez monety, gdy 3 cyfry się nie mieszczą
  chalk(ctx, x, y, w, h, price, deal) {
    const coin = (cx, cy) => {
      ctx.fillStyle = '#7a5418'; ctx.fillRect(cx, cy + 1, 3, 3); ctx.fillRect(cx + 1, cy, 1, 5);
      ctx.fillStyle = '#d89a30'; ctx.fillRect(cx, cy + 1, 3, 3); ctx.fillRect(cx + 1, cy, 1, 1); ctx.fillRect(cx + 1, cy + 4, 1, 1);
      ctx.fillStyle = '#f6d466'; ctx.fillRect(cx, cy + 1, 1, 1);
    };
    const ty = y + Math.floor((h - 5) / 2);
    if (price == null) {   // wyprzedane: kreska zamiast ceny
      const x0 = x + Math.floor((w - 9) / 2); coin(x0, ty); ctx.fillStyle = '#8a9a98'; ctx.fillRect(x0 + 5, ty + 2, 4, 1); return;
    }
    const nw = 4 * String(price).length - 1, withCoin = nw + 4 <= w;
    const x0 = x + Math.floor((w - nw - (withCoin ? 4 : 0)) / 2);
    if (withCoin) coin(x0, ty);
    this.num(ctx, x0 + (withCoin ? 4 : 0), ty, price, deal ? '#f6d466' : '#e6dcc0');
  }

  num(ctx, x, y, n, color) {
    ctx.fillStyle = color;
    let cx = x;
    for (const ch of String(n)) {
      const d = DIGITS[ch];
      for (let i = 0; i < 15; i++) if (d[i] === '1') ctx.fillRect(cx + (i % 3), y + Math.floor(i / 3), 1, 1);
      cx += 4;
    }
  }
}
