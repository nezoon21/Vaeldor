// Okno handlu i ekwipunku (ramka średnia, STYLE.md). Kupno/sprzedaż u NPC z `shop` w data/npcs.json.
// Klawisze: A/D lub ←/→ karta, W/S wybór, E/Enter 1 szt. (Shift = 5), Esc zamyka, myszka: najechanie i klik.
import { t } from '../core/i18n.js';
import { icon, money } from './icons.js';
import { play } from './sfx.js';
import { ensureInv, count, addItem, removeItem, buyPrice, sellPrice, drift, CURRENCY } from '../world/economy.js';
import { npcState, changeRelation, levelOf } from '../world/relations.js';
import { soldNow, markSold } from '../world/shopkeep.js';
import { Npc } from '../entities/npc.js';

const $ = (id) => document.getElementById(id);

export class Shop {
  constructor(items) {
    this.items = items;
    this.el = $('shop');
    this.list = $('shop-list');
    this.open = false;
    this.mode = 'buy';           // 'buy' | 'sell' | 'inv'
    this.cursor = 0;
    this.msg = '';
    $('shop-seal').addEventListener('click', () => { if (this.open) this.hide(); });
    this.list.addEventListener('mousemove', (e) => {
      const li = e.target.closest('li');
      if (!li || !this.open) return;
      const i = [...this.list.children].indexOf(li);
      if (i >= 0 && i !== this.cursor) { this.cursor = i; this.mark(); play('tick'); }
    });
    this.list.addEventListener('click', (e) => {
      const li = e.target.closest('li');
      if (li && this.open) { this.cursor = [...this.list.children].indexOf(li); this.act(1); }
    });
    $('shop-tabs').addEventListener('click', (e) => {
      const b = e.target.closest('[data-mode]');
      if (b && this.open && !this.inventoryOnly && !this.sellOnly && !this.ctx) this.setMode(b.dataset.mode);
    });
  }

  // Handel z NPC albo (bez npc) sam ekwipunek
  show(flags, time, npc = null, onTrade = null) {
    this.flags = flags; this.time = time; this.npc = npc; this.onTrade = onTrade;
    this.inv = ensureInv(flags);
    this.inventoryOnly = !npc;
    this.sellOnly = !!(npc && npc.def.shop && npc.def.shop.sellOnly);   // Maeve: kupuje się z koszy, przy ladzie tylko sprzedaż
    this.ctx = null;
    this.mode = npc ? (this.sellOnly ? 'sell' : 'buy') : 'inv';
    this.cursor = 0;
    this.msg = '';
    this._fresh = true;
    this.open = true;
    this.el.classList.remove('hidden', 'closing');
    void this.el.offsetWidth;
    this.el.classList.add('opening');
    play('open');
    this.draw();
  }

  // Tryb koszy i kasy (src/ui/shopfloor.js): wiersze, akcje i teksty daje ctx
  showCtx(flags, time, ctx) {
    this.flags = flags; this.time = time; this.npc = null; this.onTrade = null; this.ctx = ctx;
    this.inv = ensureInv(flags);
    this.inventoryOnly = false; this.sellOnly = false;
    this.mode = 'ctx'; this.cursor = 0; this.msg = ''; this._fresh = true;
    this.open = true;
    this.el.classList.remove('hidden', 'closing');
    void this.el.offsetWidth;
    this.el.classList.add('opening');
    play('open');
    this.draw();
  }

  hide() {
    if (this.ctx && this.ctx.onClose) this.ctx.onClose();
    this.ctx = null;
    this.open = false;
    this.el.classList.remove('opening');
    this.el.classList.add('closing');
    play('close');
    setTimeout(() => { if (!this.open) this.el.classList.add('hidden'); }, 180);
  }

  get rel() { return this.state ? this.state.rel : 0; }

  rows() {
    if (this.ctx) return this.ctx.rows();
    const def = this.npc && this.npc.def.shop;
    if (this.mode === 'buy') {
      return def.stock.concat(def.festivalStock?.[Npc.festival] || []).map((id) => ({ id, price: buyPrice(this.items[id], id, this.rel, this.time.day), own: count(this.inv, id), left: this.leftOf(id) }));
    }
    const ids = Object.keys(this.inv.items).filter((id) => this.items[id]);
    if (def && def.fence && this.mode !== 'inv') {          // paser: skupuje WYŁĄCZNIE kradzione, za mniej
      return ids.filter((id) => this.stolenOf && this.stolenOf(id) > 0)
        .map((id) => ({ id, price: Math.max(1, Math.round(sellPrice(this.items[id], id, this.rel, this.time.day) * (def.sellMul ?? 0.8))), own: this.stolenOf(id) }));
    }
    if (this.mode === 'inv') return ids.map((id) => ({ id, own: count(this.inv, id) }));
    // kradzione przedmioty (world/crime.js) uczciwi kupcy odrzucają: pokazujemy tylko własne sztuki
    return ids.filter((id) => this.sellable(id) && count(this.inv, id) - (this.stolenOf ? this.stolenOf(id) : 0) > 0)
      .map((id) => ({ id, price: sellPrice(this.items[id], id, this.rel, this.time.day), own: count(this.inv, id) - (this.stolenOf ? this.stolenOf(id) : 0) }));
  }

  // zapasy kupca: dostawa dzienna minus wykupione, wracają po 1 szt./dzień (wspólne z world/shopkeep.js)
  vendor() { const v = this.flags.vendors = this.flags.vendors || {}; const s = v[this.npc.id] = v[this.npc.id] || {}; s.sold = s.sold && s.sold.day ? s.sold : { day: 0, items: {} }; return s; }
  leftOf(id) {
    const it = this.items[id], day = this.time.day;
    let h = 0; for (const ch of id + day) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const qty = (it.stock ?? (it.cat === 'food' ? 7 : 4)) + h % 3;
    return Math.max(0, qty - soldNow(this.vendor(), id, day));
  }

  sellable(id) {
    const it = this.items[id];
    return !it.noSell && this.npc.def.shop.buys.includes(it.cat);
  }

  setMode(m) {
    if (m === this.mode) return;
    this.mode = m; this.cursor = 0; this.msg = '';
    play('select');
    this.draw();
  }

  act(qty, steal = false) {
    if (this.inventoryOnly) return;
    const row = this.rows()[this.cursor];
    if (!row) return;
    if (this.ctx) {
      const r = (steal ? this.ctx.steal : this.ctx.act)(row, qty) || {};
      this.msg = r.msg || '';
      play(r.sound || (r.err ? 'error' : 'select'));
      if (r.close) { this.hide(); return; }
      if (this.cursor >= this.rows().length) this.cursor = Math.max(0, this.rows().length - 1);
      this.draw();
      return;
    }
    const name = t(`item.${row.id}`);
    if (this.mode === 'buy') {
      if (row.left < 1) { this.msg = t('shop.soldout'); play('error'); this.draw(); return; }
      const n = Math.min(qty, row.left, Math.floor(this.inv.gold / row.price));
      if (n < 1) { this.msg = t('shop.poor'); play('error'); this.draw(); return; }
      this.inv.gold -= n * row.price;
      addItem(this.inv, row.id, n);
      markSold(this.vendor(), row.id, n, this.time.day);
      this.msg = t('shop.bought', { n, name, sum: n * row.price });
    } else {
      const n = Math.min(qty, row.own);
      this.inv.gold += n * row.price;
      removeItem(this.inv, row.id, n);
      if (this.npc.def.shop.fence && this.onFenceSale) this.onFenceSale(row.id, n);
      this.msg = t('shop.sold', { n, name, sum: n * row.price });
    }
    play('coin');
    this.tradeBonus();
    if (this.cursor >= this.rows().length) this.cursor = Math.max(0, this.rows().length - 1);
    this.draw();
  }

  // Pierwsza transakcja danego dnia poprawia relację o 1
  tradeBonus() {
    const s = this.state;
    if (s.lastTradeDay === this.time.day) return;
    s.lastTradeDay = this.time.day;
    const r = changeRelation(s, 1);
    if (this.onTrade) this.onTrade(this.npc, r);
  }

  update(input) {
    if (!this.open) return false;
    if (input.wasPressed('Escape') || (this.inventoryOnly && input.wasPressed('KeyI'))) { this.hide(); return true; }
    if (this.ctx && input.wasPressed('KeyQ') && this.ctx.steal) this.act(input.isDown('ShiftLeft') || input.isDown('ShiftRight') ? 5 : 1, true);
    if (!this.inventoryOnly && !this.sellOnly && !this.ctx) {
      if (input.wasPressed('KeyA', 'ArrowLeft', 'KeyD', 'ArrowRight', 'Tab')) this.setMode(this.mode === 'buy' ? 'sell' : 'buy');
    }
    const n = this.rows().length;
    if (n) {
      if (input.wasPressed('KeyW', 'ArrowUp')) { this.cursor = (this.cursor + n - 1) % n; this.mark(); play('tick'); }
      if (input.wasPressed('KeyS', 'ArrowDown')) { this.cursor = (this.cursor + 1) % n; this.mark(); play('tick'); }
    }
    if (input.wasPressed('KeyE', 'Enter', 'Space')) this.act(input.isDown('ShiftLeft') || input.isDown('ShiftRight') ? 5 : 1);
    return true;
  }

  refresh() { if (this.open) this.draw(); }

  draw() {
    if (this.ctx) return this.drawCtx();
    this.state = this.npc ? npcState(this.flags, this.npc.id, this.npc.def.startRelation ?? 0) : null;
    $('shop-title').textContent = t(this.inventoryOnly ? 'inv.title' : 'shop.title');
    $('shop-sub').textContent = this.npc ? `${t(this.npc.def.name)} · ${t(levelOf(this.rel).key)}` : '';
    const tabs = $('shop-tabs');
    tabs.classList.toggle('hidden', this.inventoryOnly || this.sellOnly);
    tabs.innerHTML = '';
    for (const m of (this.sellOnly ? [] : ['buy', 'sell'])) {
      const b = document.createElement('span');
      b.dataset.mode = m;
      b.textContent = t(`shop.tab_${m}`);
      b.classList.toggle('on', m === this.mode);
      tabs.appendChild(b);
    }
    const gold = $('shop-gold');
    gold.textContent = '';
    gold.append(t('shop.gold'), money(this.inv.gold, 3));
    const mod = $('shop-mod');
    if (this.npc && this.mode !== 'inv') {
      mod.textContent = this.mode === 'buy' ? t('shop.mod_buy', { p: this.relPercent() }) : t('shop.mod_sell', { p: this.sellPercent() });
    } else mod.textContent = '';
    this.list.classList.toggle('still', !this._fresh);
    this._fresh = false;
    this.list.innerHTML = '';
    const rows = this.rows();
    rows.forEach((r, i) => {
      const li = document.createElement('li');
      const nm = document.createElement('span');
      nm.textContent = t(`item.${r.id}`);
      const own = document.createElement('small');
      own.textContent = this.mode === 'buy' ? (r.left === 0 ? ` ${t('shop.soldout_tag')}` : (r.own ? ` ×${r.own}` : '')) : ` ×${r.own}`;
      li.append(icon(r.id, 2), nm, own);
      if (r.price != null) {
        const pr = document.createElement('kbd');
        pr.appendChild(money(r.price));
        if (this.mode === 'buy' && r.price > this.inv.gold) li.classList.add('poor');
        li.appendChild(pr);
      }
      li.style.animationDelay = `${i * 25}ms`;
      this.list.appendChild(li);
    });
    $('shop-empty').textContent = rows.length ? '' : t(this.mode === 'sell' ? 'shop.nothing_sell' : 'inv.empty');
    this.mark();
    $('shop-msg').textContent = this.msg;
    $('shop-help').textContent = t(this.inventoryOnly ? 'inv.help' : 'shop.help');
  }

  drawCtx() {
    const c = this.ctx;
    $('shop-title').textContent = c.title();
    $('shop-sub').textContent = c.sub ? c.sub() : '';
    $('shop-tabs').classList.add('hidden');
    const gold = $('shop-gold');
    gold.textContent = '';
    gold.append(t('shop.gold'), money(this.inv.gold, 3));
    $('shop-mod').textContent = c.mod ? c.mod() : '';
    this.list.classList.toggle('still', !this._fresh);
    this._fresh = false;
    this.list.innerHTML = '';
    const rows = this.rows();
    rows.forEach((r, i) => {
      const li = document.createElement('li');
      const nm = document.createElement('span');
      nm.textContent = r.label || t(`item.${r.id}`);
      li.append(r.id ? icon(r.id, 2) : document.createElement('span'), nm);
      if (r.note) { const sm = document.createElement('small'); sm.textContent = ` ${r.note}`; li.appendChild(sm); }
      if (r.price != null) { const pr = document.createElement('kbd'); pr.appendChild(money(r.price)); li.appendChild(pr); }
      if (r.poor || r.out) li.classList.add('poor');
      li.style.animationDelay = `${i * 25}ms`;
      this.list.appendChild(li);
    });
    $('shop-empty').textContent = rows.length ? '' : (c.empty ? c.empty() : '');
    this.mark();
    $('shop-msg').textContent = this.msg;
    $('shop-help').textContent = c.help();
  }

  relPercent() { const p = Math.round((buyPrice({ value: 1000 }, 'x', this.rel, 0) / (1000 * drift('x', 0)) - 1) * 100); return (p > 0 ? '+' : '') + p; }
  sellPercent() { return Math.round(sellPrice({ value: 1000 }, 'x', this.rel, 0) / (1000 * drift('x', 0)) * 100); }

  mark() {
    [...this.list.children].forEach((li, i) => {
      li.classList.toggle('sel', i === this.cursor);
      if (i === this.cursor) li.scrollIntoView({ block: 'nearest' });
    });
    const r = this.rows()[this.cursor];
    const d = $('shop-desc');
    d.textContent = '';
    if (r && this.ctx && !r.id) { d.append(r.desc || ''); return; }
    if (r) {
      const it = this.items[r.id];
      const txt = document.createElement('div');
      const head = document.createElement('b');
      head.textContent = t(`item.${r.id}`);
      const cat = document.createElement('small');
      cat.textContent = ` · ${t('cat.' + it.cat)}`;
      txt.append(head, cat, document.createElement('br'), t(`item.${r.id}.d`));
      if (r.desc) txt.append(document.createElement('br'), r.desc);
      d.append(icon(r.id, 5), txt);
    }
  }
}
