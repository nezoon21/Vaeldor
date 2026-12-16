// Okno kalendarza (klawisz O): widok miesiąca, dziś, pora roku, święta, dni targowe, pogoda dnia.
// Styl jak karta postaci (frame_md, pergamin, złota listwa, pieczęć zamyka). Pogoda z weather.js jest deterministyczna,
// więc pokazuje się ją dla dni minionych i najbliższych (FORECAST dni w przód); dalsze są „spowite mgłą”.
import { t } from '../core/i18n.js';
import { play } from './sfx.js';
import { icon } from './icons.js';
import { dateOf, monthIdxOf, dayFrom, nextDay, WEEK, MONTH } from '../world/calendar.js';
import { weatherFor, dayType } from '../world/weather.js';
import { HORIZON, WARN } from '../world/forecast.js';

const $ = (id) => document.getElementById(id);
const MAX_AHEAD_MONTHS = 36;

function h(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

export class CalendarWin {
  constructor() {
    this.el = $('cal');
    this.body = $('cal-body');
    this.open = false;
    this.today = 1; this.sel = 1; this.month = 0; this.nowType = 'clear';
    this.skill = 0;          // stopień prognozy (world/forecast.js), ustawia main.js przed otwarciem
    $('cal-seal').addEventListener('click', () => { if (this.open) this.hide(); });
    this.el.addEventListener('click', (e) => {
      if (!this.open) return;
      const nav = e.target.closest('[data-nav]');
      if (nav) { this.shiftMonth(Number(nav.dataset.nav)); return; }
      const c = e.target.closest('[data-day]');
      if (c) { this.select(Number(c.dataset.day)); return; }
      if (e.target.closest('#cal-today')) this.select(this.today);
    });
  }

  show(day, weatherNow, minutes = 0) {
    this.setClock(minutes);
    this.today = day; this.sel = day; this.nowType = weatherNow || 'clear';
    this.month = monthIdxOf(day);
    this.open = true;
    this.el.classList.remove('hidden', 'closing');
    void this.el.offsetWidth;
    this.el.classList.add('opening');
    play('system');
    this.draw();
  }

  hide() {
    this.open = false;
    this.el.classList.remove('opening');
    this.el.classList.add('closing');
    play('close');
    setTimeout(() => { if (!this.open) this.el.classList.add('hidden'); }, 300);
  }

  minMonth() { return monthIdxOf(1); }
  maxMonth() { return monthIdxOf(this.today) + MAX_AHEAD_MONTHS; }

  shiftMonth(d) {
    const m = this.month + d;
    if (m < this.minMonth() || m > this.maxMonth()) { play('error'); return; }
    this.month = m;
    this.sel = Math.max(1, dayFrom(m, dateOf(this.sel).dom));
    play('tick');
    this.draw();
  }

  select(day) {
    day = Math.max(1, day);
    const m = monthIdxOf(day);
    if (m < this.minMonth() || m > this.maxMonth()) { play('error'); return; }
    this.sel = day; this.month = m;
    play('tick');
    this.draw();
  }

  update(input) {
    if (!this.open) return false;
    if (input.wasPressed('Escape', 'KeyO')) { this.hide(); return true; }
    if (input.wasPressed('KeyA', 'PageUp')) this.shiftMonth(-1);
    if (input.wasPressed('KeyD', 'PageDown')) this.shiftMonth(1);
    if (input.wasPressed('ArrowLeft')) this.select(this.sel - 1);
    if (input.wasPressed('ArrowRight')) this.select(this.sel + 1);
    if (input.wasPressed('ArrowUp', 'KeyW')) this.select(this.sel - WEEK);
    if (input.wasPressed('ArrowDown', 'KeyS')) this.select(this.sel + WEEK);
    if (input.wasPressed('KeyE', 'Enter', 'Home')) this.select(this.today);
    return true;
  }

  refresh() { if (this.open) this.draw(); }

  // Pogoda dnia: dla bieżącego dnia tylko to, co już widać (typ teraz), dla reszty wartość z kalendarza o południu
  known(day) { return day <= this.today + HORIZON[this.skill]; }
  wxOf(day) { return day === this.today ? this.nowType : dayType(day); }

  draw() {
    $('cal-sys').textContent = t('sheet.sys');
    $('cal-title').textContent = t('cal.title');
    $('cal-help').textContent = t('cal.help');
    const first = dayFrom(this.month, 1);
    const ref = dateOf(Math.max(1, first + 13));          // dowolny dzień z tego miesiąca (rok, pora roku)
    this.body.innerHTML = '';

    // nagłówek miesiąca ze strzałkami
    const head = h('div', 'cal-head');
    const prev = h('span', 'cal-nav' + (this.month <= this.minMonth() ? ' off' : ''), '◀'); prev.dataset.nav = '-1';
    const next = h('span', 'cal-nav' + (this.month >= this.maxMonth() ? ' off' : ''), '▶'); next.dataset.nav = '1';
    const mid = h('div', 'cal-mname');
    mid.append(h('b', '', t(`cal.month.${ref.month}`)), h('i', '', `${t(`cal.season.${ref.season}`)} · ${t('cal.year', { year: ref.year })}`));
    head.append(prev, mid, next);
    this.body.appendChild(head);

    // siatka 7 kolumn; miesiąc zaczyna się w swoim dniu tygodnia (puste pola przed 1.)
    const grid = h('div', 'cal-grid');
    for (let w = 0; w < WEEK; w++) grid.appendChild(h('span', 'cal-wd', t(`cal.wd.${w}`).slice(0, 3)));
    for (let i = 0; i < ((first - dayFrom(0, 1)) % WEEK + WEEK) % WEEK; i++) grid.appendChild(h('div', 'cal-cell void'));
    for (let dom = 1; dom <= MONTH; dom++) {
      const day = dayFrom(this.month, dom);
      const real = day >= 1;
      const d = dateOf(Math.max(1, day));
      const cell = h('div', 'cal-cell');
      if (!real) cell.classList.add('void');
      else {
        cell.dataset.day = String(day);
        if (day < this.today) cell.classList.add('past');
        if (day === this.today) cell.classList.add('today');
        if (day === this.sel) cell.classList.add('sel');
        if (d.holiday) cell.classList.add('holiday');
        else if (d.market) cell.classList.add('market');
      }
      cell.appendChild(h('span', 'cal-n', String(dom)));
      if (real) {
        const mark = h('span', 'cal-mark');
        if (d.holiday) mark.appendChild(icon('star', 2));
        else if (d.market) mark.appendChild(icon('coin_silver', 2));
        cell.appendChild(mark);
        const wx = h('span', 'cal-wx');
        wx.appendChild(icon(this.known(day) ? `wx_${this.wxOf(day)}` : 'wx_unknown', 2));
        if (!this.known(day)) wx.classList.add('dim');
        cell.appendChild(wx);
      }
      grid.appendChild(cell);
    }
    this.body.appendChild(grid);

    // legenda
    const leg = h('div', 'cal-legend');
    const l1 = h('span'); l1.append(icon('star', 2), ' ' + t('cal.leg.holiday'));
    const l2 = h('span'); l2.append(icon('coin_silver', 2), ' ' + t('cal.market'));
    const l3 = h('span'); l3.append(h('i', 'cal-dot'), ' ' + t('cal.leg.today'));
    leg.append(l1, l2, l3);
    this.body.appendChild(leg);

    this.body.appendChild(this.detail());
  }

  detail() {
    const day = this.sel, d = dateOf(day);
    const box = h('div', 'cal-detail');
    const top = h('div', 'cal-dtop');
    const title = h('div', 'cal-dtitle', `${t(`cal.wd.${d.weekday}`)}, ${d.dom} ${t(`cal.monthg.${d.month}`)}`);
    top.appendChild(title);
    const rel = day === this.today ? t('cal.today') : day < this.today ? t('cal.ago', { n: this.today - day }) : t('cal.in', { n: day - this.today });
    top.appendChild(h('span', 'cal-rel' + (day === this.today ? ' now' : ''), rel));
    if (day !== this.today) { const b = h('button', '', t('cal.backtoday')); b.id = 'cal-today'; top.appendChild(b); }
    box.appendChild(top);

    const tags = h('div', 'cal-tags');
    tags.appendChild(h('span', 'tag', `${t(`cal.season.${d.season}`)}, ${t('cal.year', { year: d.year })}`));
    if (d.market) tags.appendChild(h('span', 'tag mk', t('cal.market')));
    if (d.holiday) tags.appendChild(h('span', 'tag hl', t(`cal.holiday.${d.holiday}`)));
    box.appendChild(tags);
    if (d.holiday) box.appendChild(h('p', 'cal-note', t(`cal.holiday.${d.holiday}.d`)));
    else if (d.market) box.appendChild(h('p', 'cal-note', t('cal.market.d')));

    // pogoda dnia: 4 pory doby
    const wx = h('div', 'cal-wxrow');
    if (this.known(day)) {
      for (let b = 0; b < 4; b++) {
        const hr = b * 6 + 3;
        const type = day === this.today && this.currentBlock() === b ? this.nowType : weatherFor(day, hr).type;
        const hidden = day === this.today && b > this.currentBlock() && !this.skill;   // bez znawstwa: dalsza część dnia to zagadka
        const c = h('div', 'cal-blk' + (day === this.today && this.currentBlock() === b ? ' now' : ''));
        c.append(h('span', 'bk', t(`cal.block.${b}`)), icon(hidden ? 'wx_unknown' : `wx_${type}`, 3), h('span', 'bw', hidden ? '?' : t(`wx.${type}`)));
        wx.appendChild(c);
      }
    } else {
      const c = h('div', 'cal-fog');
      c.append(icon('wx_unknown', 3), h('span', '', t('cal.unknown')));
      wx.appendChild(c);
    }
    box.appendChild(wx);
    const skill = h('p', 'cal-note', t(`cal.skill.${this.skill}`));
    box.appendChild(skill);
    if (this.skill >= 3) {
      for (let d2 = this.today + 1; d2 <= this.today + HORIZON[3]; d2++) {
        const ty = dayType(d2);
        if (WARN.includes(ty)) { box.appendChild(h('p', 'cal-note', t('wx.warn', { n: d2 - this.today, name: t(`wx.${ty}`).toLowerCase() }))); break; }
      }
    }

    // najbliższe święto i targ względem dziś
    if (day === this.today) {
      const nh = nextDay(this.today + 1, (x) => !!x.holiday), nm = nextDay(this.today + 1, (x) => x.market);
      const info = h('div', 'cal-next');
      if (nh) { const dh = dateOf(nh); info.appendChild(h('span', '', t('cal.nexthol', { name: t(`cal.holiday.${dh.holiday}`), n: nh - this.today }))); }
      if (nm) info.appendChild(h('span', '', t('cal.nextmkt', { n: nm - this.today })));
      box.appendChild(info);
    }
    return box;
  }

  currentBlock() { return this._blk ?? 0; }
  setClock(minutes) { this._blk = Math.floor(minutes / 360) % 4; }
}
