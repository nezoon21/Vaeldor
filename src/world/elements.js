// Żywioły broni: kamienie w gniazdach (character.js: mods.weapon.gems) nadają trafieniom statusy i odblokowują umiejętność żywiołu.
// Dwa gniazda = żywioł główny (najsilniejszy) i wsparcie; oba działają, a spotkanie przeciwnych statusów daje reakcję (Para).
// Moduł nie zna silnika: dostaje env { fx, dmg(e, n, color), enemies } z main.js. Dodanie żywiołu = wpis w ELEMS + gałąź w apply()/nova().
import { ensureChar, derived, weaponSupport } from './character.js';

export const ELEMS = {
  fire:  { color: '#ff8a2a', hi: '#ffe8a0', lo: '#c8402a', glow: '#ff6a1a' },
  frost: { color: '#7ad0ff', hi: '#f2fdff', lo: '#3a7ad8', glow: '#58b8ff' },
  storm: { color: '#f0d040', hi: '#fffbd8', lo: '#8a6aff', glow: '#c8b0ff' },
};
export const ORDER = ['fire', 'frost', 'storm'];
export const CAST = { cd: 7, mana: 10, sta: 8, radius: 66, charge: 0.28 };

// Żywioły założonej broni: main (najsilniejszy), sub (drugi inny), pw (moc na żywioł)
export function loadout(flags) {
  const pw = derived(ensureChar(flags)).elem || {};
  const list = Object.keys(pw).filter((k) => ELEMS[k] && pw[k] > 0).sort((a, b) => pw[b] - pw[a]);
  return { main: list[0] || null, sub: list[1] || null, list, pw, support: weaponSupport(flags) };
}

const st = (e) => e.st || (e.st = {});
const near = (e, enemies, R, skip) => enemies.filter((o) => o !== e && o.alive && o.present && !(skip && skip.includes(o)) && Math.hypot(o.x - e.x, o.centerY() - e.centerY()) < R)
  .sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y));

function steam(e, p, env) {                                            // reakcja ogień + mróz: Para (tylko na statusie z poprzednich trafień)
  const s = st(e), bonus = 4 + p * 2;
  s.burn = null; s.chill = null;
  env.dmg(e, bonus, '#e8f4ff');
  env.fx.eSpark(e.x, e.centerY(), 'steam', 14);
  env.fx.number(e.x, e.y - e.gfx.h - 12, env.t('elem.steam'), '#dff3ff', true);
  return bonus;
}

function apply(elem, p, e, o, env, pre) {
  const s = st(e), y = e.centerY();
  let bonus = 0;
  if (elem === 'fire') {
    if (pre.chill && !pre.done) { pre.done = true; bonus = steam(e, p, env); }
    s.burn = { t: 3 + 0.4 * p, dps: 1.2 + 0.9 * p, acc: 0 };
    env.fx.eSpark(e.x, y, 'fire', 8);
  } else if (elem === 'frost') {
    if (pre.burn && !pre.done) { pre.done = true; bonus = steam(e, p, env); }
    const c = s.chill || (s.chill = { n: 0, t: 0 });
    c.n += p >= 4 ? 2 : 1; c.t = 3.5;
    env.fx.eSpark(e.x, y, 'frost', 8);
    if (c.n >= 3) {                                                    // trzecie trafienie: zamrożenie
      s.chill = null; s.frozen = 1.1;
      e.heavyStun(1.3);
      env.fx.eSpark(e.x, y, 'frost', 18);
      env.fx.number(e.x, e.y - e.gfx.h - 12, env.t('elem.frozen'), ELEMS.frost.hi, true);
    }
  } else if (elem === 'storm') {
    const hops = p >= 4 ? 2 : 1, hit = [];
    let from = e;
    for (let i = 0; i < hops; i++) {
      const tg = near(from, env.enemies, 58, hit.concat([e]))[0];
      if (!tg) break;
      hit.push(tg);
      env.fx.eArc(from.x, from.centerY(), tg.x, tg.centerY(), 'storm');
      env.dmg(tg, Math.max(2, Math.round(o.dmg * (0.35 + 0.05 * p))), ELEMS.storm.hi);
      if (tg.alive && !tg.def.shield) { tg.stun = Math.max(tg.stun || 0, 0.3); tg.enter('stagger'); }
      st(tg).shock = 0.25;
      from = tg;
    }
    s.shock = 0.25;
    env.fx.eSpark(e.x, y, 'storm', 8);
  }
  return bonus;
}

// Trafienie bronią: dodatkowe obrażenia i statusy. o = { dmg, crit, big }. Zwraca sumę obrażeń reakcji.
export function onHit(e, o, L, env) {
  let extra = 0;
  const s0 = e.st || {}, pre = { burn: !!s0.burn, chill: !!s0.chill, done: false };
  for (const k of L.list.slice(0, 2)) extra += apply(k, L.pw[k], e, o, env, pre);
  return extra;
}

// Czas statusów, podpalenie, odcień wroga (wywoływane co klatkę dla żywych wrogów)
export function tick(e, dt, env) {
  const s = e.st;
  if (!s) return;
  if (!e.alive) { e.st = null; return; }
  let tint = null;
  const y = e.centerY();
  if (s.burn) {
    const b = s.burn; b.t -= dt; b.acc += dt;
    if (Math.random() < dt * 14) env.fx.eSpark(e.x + (Math.random() - 0.5) * 6, y + (Math.random() - 0.5) * 8, 'fire', 1);
    if (b.acc >= 0.5) { b.acc -= 0.5; env.dmg(e, Math.max(1, Math.round(b.dps * 0.5)), ELEMS.fire.color); if (!e.alive) return; }
    if (b.t <= 0) s.burn = null; else if (Math.floor(b.t * 9) % 2 === 0) tint = { c: '#ff8a2a', mix: 0.3 };
  }
  if (s.chill) {
    s.chill.t -= dt;
    if (Math.random() < dt * 5) env.fx.eSpark(e.x + (Math.random() - 0.5) * 8, y - 6, 'frost', 1);
    if (s.chill.t <= 0) s.chill = null; else tint = { c: '#7ad0ff', mix: 0.18 + 0.1 * s.chill.n };
  }
  if (s.frozen > 0) { s.frozen -= dt; tint = { c: '#c8f0ff', mix: 0.6 }; }
  if (s.shock > 0) { s.shock -= dt; tint = { c: '#fffbd8', mix: 0.7 }; }
  s.tint = tint;
  if (!s.burn && !s.chill && !(s.frozen > 0) && !(s.shock > 0)) e.st = null;
}

// Mnożnik czasu wroga: mróz spowalnia (do -45%), zamrożony stoi
export function timeMul(e) {
  const s = e.st;
  if (!s) return 1;
  if (s.frozen > 0) return 0.04;
  return s.chill ? 1 - 0.15 * Math.min(3, s.chill.n) : 1;
}

// Umiejętność żywiołu: ogień = fala ognia do przodu, mróz = lodowe kolce do przodu (stożek przed bohaterem), burza = pioruny z nieba w do 5 wrogów
export function nova(elem, p, px, py, env, face = [1, 0]) {
  const C = ELEMS[elem], len = Math.hypot(face[0], face[1]) || 1, fx_ = face[0] / len, fy_ = face[1] / len;
  let n = 0;
  if (elem === 'storm') {
    const pool = env.enemies.filter((e) => e.alive && e.present && Math.hypot(e.x - px, e.y - py) < 125).sort((a, b) => Math.hypot(a.x - px, a.y - py) - Math.hypot(b.x - px, b.y - py)).slice(0, 5);
    pool.forEach((tg, i) => setTimeout(() => {
      if (!tg.alive) return;
      env.fx.eBolt(tg.x, tg.centerY());
      env.dmg(tg, 9 + p * 4, C.hi);
      if (tg.alive) { tg.stun = Math.max(tg.stun || 0, 0.7); if (!tg.def.shield) tg.enter('stagger'); st(tg).shock = 0.35; }
    }, i * 90));
    return pool.length;
  }
  env.fx.eSweep(px + fx_ * 8, py + fy_ * 4, fx_, fy_, elem);
  for (const e of env.enemies) {
    if (!e.alive || !e.present) continue;
    const vx = e.x - px, vy = (e.y - py) * 1.2, d = Math.hypot(vx, vy);
    if (d > 100 || d < 1 || (vx * fx_ + vy * fy_) / d < 0.25) continue;
    n++;
    const delay = d / 165 * 1000;
    setTimeout(() => {
      if (!e.alive) return;
      env.dmg(e, (elem === 'fire' ? 9 : 6) + p * (elem === 'fire' ? 4 : 3), C.hi);
      if (!e.alive) return;
      const s = st(e), ux = vx / d, uy = vy / d;
      e.kx = (e.kx || 0) + ux * 70; e.ky = (e.ky || 0) + uy * 40;
      if (elem === 'fire') s.burn = { t: 3.5, dps: 1.2 + 0.9 * p, acc: 0 };
      else { s.chill = null; s.frozen = 1.0; e.heavyStun(1.1); }
      env.fx.eBlast(e.x, e.centerY(), elem);
    }, delay);
  }
  return n;
}
