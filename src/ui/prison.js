// Okno celi (strażnica Sery): wyrok i cztery wyjścia: odsiedzieć, kaucja, łapówka, ucieczka wytrychem.
// Logika w world/crime.js, a efekty (czas, teleport) w main.js przez ctx.act(id) -> { msg, close }.
import { t } from '../core/i18n.js';
import { play } from './sfx.js';

export class Prison {
  constructor() {
    this.open = false; this.cur = 0; this.rows = []; this.msg = '';
    const el = this.el = document.createElement('div');
    el.id = 'prison'; el.className = 'frame-md hidden';
    el.innerHTML = '<div id="pr-head"><span id="pr-sys">ᛉ</span></div><div id="pr-title"></div><div class="cal-rule"></div>' +
      '<div id="pr-info"></div><div id="pr-list"></div><div id="pr-msg"></div><div id="pr-help">W/S · E</div>';
    document.body.appendChild(el);
    this.q = (s) => el.querySelector(s);
    this.q('#pr-list').addEventListener('click', (e) => { const r = e.target.closest('[data-i]'); if (r) { this.cur = Number(r.dataset.i); this.choose(); } });
  }

  // ctx: { info(): tekst, rows(): [{id, label, desc, off}], act(id): {msg, close} }
  show(ctx) {
    this.ctx = ctx; this.open = true; this.cur = 0; this.msg = ctx.intro || '';
    this.q('#pr-title').textContent = t('jail.title');
    this.el.classList.remove('hidden', 'closing'); void this.el.offsetWidth; this.el.classList.add('opening');
    play('cell'); this.draw();
  }

  hide() {
    this.open = false;
    this.el.classList.remove('opening'); this.el.classList.add('closing');
    setTimeout(() => { if (!this.open) this.el.classList.add('hidden'); }, 260);
  }

  draw() {
    this.rows = this.ctx.rows();
    this.q('#pr-info').textContent = this.ctx.info();
    this.q('#pr-list').innerHTML = this.rows.map((r, i) =>
      `<div class="pr-row${i === this.cur ? ' cur' : ''}${r.off ? ' off' : ''}" data-i="${i}"><b>${i + 1}. ${r.label}</b><i>${r.desc}</i></div>`).join('');
    this.q('#pr-msg').textContent = this.msg;
  }

  choose() {
    const r = this.rows[this.cur]; if (!r) return;
    if (r.off) { this.msg = r.off; play('error'); this.draw(); return; }
    const res = this.ctx.act(r.id) || {};
    this.msg = res.msg || '';
    if (res.close) { this.hide(); return; }
    this.draw();
  }

  update(input) {
    if (!this.open) return;
    if (input.wasPressed('KeyW', 'ArrowUp')) { this.cur = (this.cur + this.rows.length - 1) % this.rows.length; play('tick'); this.draw(); }
    if (input.wasPressed('KeyS', 'ArrowDown')) { this.cur = (this.cur + 1) % this.rows.length; play('tick'); this.draw(); }
    for (let i = 0; i < this.rows.length; i++) if (input.wasPressed(`Digit${i + 1}`)) { this.cur = i; this.choose(); return; }
    if (input.wasPressed('KeyE', 'Enter', 'Space')) this.choose();
  }
}

const css = document.createElement('style');
css.textContent = `
#prison { position: absolute; left: 50%; top: 50%; width: min(520px, calc(100vw - 24px)); transform: translate(-50%, -50%); z-index: 30; padding: 4px 14px 8px; }
#prison.hidden { display: none; }
#prison.opening { animation: pause-open 280ms steps(6) both; }
#prison.closing { animation: pause-close 200ms steps(4) both; }
#pr-head { font-weight: 800; font-size: 11px; letter-spacing: 3px; color: #6a1622; border-bottom: var(--px) solid #c88a2a; }
#pr-sys { color: #1f7f8c; text-shadow: 0 0 5px rgba(60,200,215,.9); }
#pr-title { font-family: var(--font-head); font-size: 34px; text-align: center; color: #4a1a16; line-height: 1.05; }
#pr-info { text-align: center; font-size: 15px; margin: 2px 0 8px; color: var(--ink-soft, #5a4a38); }
.pr-row { padding: 5px 10px; margin: 3px 0; border: 1px solid transparent; cursor: pointer; }
.pr-row b { display: block; font-size: 17px; color: #3a2218; }
.pr-row i { display: block; font-size: 13px; color: var(--ink-soft, #5a4a38); font-style: normal; }
.pr-row.cur { border-color: #a07c52; background: rgba(120,70,30,.14); }
.pr-row.off b { color: #8a7a68; }
#pr-msg { min-height: 20px; margin-top: 6px; text-align: center; font-size: 15px; color: #6a1622; font-style: italic; }
#pr-help { margin-top: 4px; padding-top: 3px; border-top: 1px dotted #a07c52; font-size: 12px; text-align: center; color: var(--ink-soft, #5a4a38); }
`;
document.head.appendChild(css);
