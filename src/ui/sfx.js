// Dźwięki interfejsu syntezowane w WebAudio (bez plików): papier, stuknięcie wyboru, pieczęć, dzwonek Systemu.
// Włączanie/wyłączanie w menu pauzy, zapamiętane w localStorage.

import { getBank } from '../audio/theme.js';
import { UI_SOUNDS, loadUi } from './uisounds.js';

const KEY = 'vaeldor.sound';
const VKEY = 'vaeldor.vol';
let ctx = null;
let enabled = localStorage.getItem(KEY) !== 'off';
// Głośności 0..1: ogólna, muzyka, efekty, otoczenie (zapamiętane w localStorage)
const vols = { master: 0.8, music: 0.9, sfx: 0.9, amb: 0.8, wind: 0.5 };   // wind = wiatr i pogoda (mnożnik w ambience.js)
try { Object.assign(vols, JSON.parse(localStorage.getItem(VKEY) || '{}')); } catch { /* domyślne */ }
const buses = {};

function applyVols() {
  if (!ctx) return;
  const t = ctx.currentTime;
  buses.master.gain.setTargetAtTime(enabled ? vols.master : 0, t, 0.05);
  for (const k of ['music', 'sfx', 'amb']) buses[k].gain.setTargetAtTime(vols[k], t, 0.05);
}

// Gra otwarta w kilku kartach lub oknach grałaby naraz kilka muzyk: dźwięk ma tylko ta, w której ostatnio grano,
// a schowana karta milknie (inaczej ciągną się w niej tło i wybrzmienia).
let yielded = false;
const owner = typeof BroadcastChannel === 'function' ? new BroadcastChannel('vaeldor-audio') : null;
if (owner) owner.onmessage = () => { yielded = true; if (ctx && ctx.state === 'running') ctx.suspend(); };
document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.hidden) ctx.suspend(); else if (!yielded) ctx.resume();
});

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    buses.master = ctx.createGain();
    const comp = ctx.createDynamicsCompressor();      // łagodzi szczyty, gdy gra kilka warstw naraz
    comp.threshold.value = -14; comp.ratio.value = 3;
    buses.master.connect(comp).connect(ctx.destination);
    buses.tap = buses.master;
    for (const k of ['music', 'sfx', 'amb']) { buses[k] = ctx.createGain(); buses[k].connect(buses.master); }
    applyVols();
    loadUi(ctx).catch(() => {});
  }
  if (ctx.state === 'suspended' && !yielded && !document.hidden) ctx.resume();
  return ctx;
}

export function audioCtx() { return ac(); }
export function bus(name) { ac(); return buses[name]; }
export function getVol(k) { return vols[k]; }
export function setVol(k, v) {
  vols[k] = Math.max(0, Math.min(1, Math.round(v * 10) / 10));
  localStorage.setItem(VKEY, JSON.stringify(vols));
  applyVols();
}
// Przeglądarki startują dźwięk dopiero po geście gracza
for (const ev of ['keydown', 'pointerdown']) window.addEventListener(ev, () => { yielded = false; ac(); if (owner) owner.postMessage(1); }, { passive: true });

function env(g, t0, a, d, peak) {
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(peak, t0 + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d);
}

function tone(freq, dur, type = 'square', peak = 0.05, when = 0, slide = 0) {
  const c = ac(); if (!c) return;
  const t0 = c.currentTime + when;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t0 + dur);
  env(g, t0, 0.005, dur, peak);
  o.connect(g).connect(buses.sfx);
  o.start(t0); o.stop(t0 + dur + 0.05);
}

function noise(dur, freq, q, peak = 0.08, when = 0) {
  const c = ac(); if (!c) return;
  const t0 = c.currentTime + when;
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  src.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  env(g, t0, 0.01, dur, peak);
  src.connect(f).connect(g).connect(buses.sfx);
  src.start(t0);
}

const SOUNDS = {
  tick: () => tone(880, 0.03, 'square', 0.025),                       // ruch kursora
  select: () => { tone(520, 0.05, 'square', 0.035); tone(780, 0.06, 'square', 0.03, 0.04); },
  open: () => { noise(0.22, 1800, 0.8, 0.07); noise(0.12, 3200, 1.2, 0.04, 0.12); },   // rozwijany pergamin
  close: () => noise(0.14, 1400, 0.8, 0.05),
  stamp: () => { tone(110, 0.12, 'sine', 0.12, 0, 0.6); noise(0.06, 600, 1, 0.06); },  // pieczęć
  text: () => tone(1200 + Math.random() * 200, 0.012, 'square', 0.008),             // pisanie
  system: () => { tone(1318, 0.18, 'sine', 0.04); tone(1760, 0.22, 'sine', 0.035, 0.07); tone(2637, 0.3, 'sine', 0.02, 0.14); },
  bell: () => { for (let i = 0; i < 3; i++) { tone(440, 1.4, 'sine', 0.06, i * 0.9, 0.99); tone(662, 1.0, 'sine', 0.03, i * 0.9); tone(1175, 0.5, 'sine', 0.012, i * 0.9); } },
  chain: () => { for (let i = 0; i < 14; i++) noise(0.05, 2600 + (i % 3) * 500, 6, 0.05, i * 0.13); noise(0.25, 180, 1, 0.09, 1.8); },
  torch: () => noise(0.3, 900, 0.8, 0.05),
  door: () => { noise(0.18, 320, 2, 0.08); tone(140, 0.14, 'sine', 0.08, 0.16, 0.6); },
  rune1: () => tone(523, 0.16, 'triangle', 0.06), rune2: () => tone(659, 0.16, 'triangle', 0.065),          // światło mija kolejne węzły
  rune3: () => tone(784, 0.16, 'triangle', 0.07), rune4: () => tone(1047, 0.22, 'triangle', 0.075),
  fanfare: () => { for (const [f, w] of [[523, 0], [659, 0.06], [784, 0.12], [1047, 0.2], [1319, 0.3]]) { tone(f, 1.3 - w, 'triangle', 0.05, w, 0.995); tone(f * 2, 0.6, 'sine', 0.012, w + 0.05); } tone(131, 1.1, 'sine', 0.1, 0, 0.98); },
  veil_charge: () => { tone(110, 0.7, 'sawtooth', 0.02, 0, 3); tone(220, 0.7, 'sine', 0.04, 0, 3); noise(0.6, 2400, 3, 0.02, 0.1); },   // Zasłona wciąga
  veil_burst: () => { tone(70, 0.5, 'sine', 0.16, 0, 0.5); noise(0.3, 1200, 0.7, 0.09); tone(1976, 0.4, 'sine', 0.03, 0.03); tone(2960, 0.5, 'sine', 0.02, 0.1); },
  anvil: () => { tone(1244, 0.45, 'triangle', 0.07, 0, 0.99); tone(1661, 0.3, 'square', 0.02); tone(96, 0.14, 'sine', 0.16, 0, 0.6); noise(0.05, 4200, 2, 0.08); },
  error: () => tone(220, 0.15, 'square', 0.04, 0, 0.7),
  lock_set: () => { tone(1500, 0.025, 'square', 0.03); tone(2300, 0.04, 'triangle', 0.035, 0.02); noise(0.03, 3500, 3, 0.03); },   // zapadka wskakuje
  lock_miss: () => { noise(0.08, 900, 2, 0.05); tone(300, 0.07, 'square', 0.02); },                  // zgrzyt
  lock_open: () => { tone(1100, 0.05, 'square', 0.03); tone(1650, 0.06, 'square', 0.03, 0.05); noise(0.16, 1400, 1, 0.05, 0.1); tone(180, 0.18, 'sine', 0.06, 0.12, 0.7); },
  lock_snap: () => { noise(0.05, 5000, 4, 0.08); tone(2600, 0.05, 'triangle', 0.05, 0, 0.5); },     // pęka wytrych
  lock_creak: () => tone(150 + Math.random() * 40, 0.05, 'sawtooth', 0.012),
  alarm: () => { tone(660, 0.12, 'square', 0.05); tone(880, 0.12, 'square', 0.05, 0.14); tone(660, 0.12, 'square', 0.05, 0.28); },
  cell: () => { noise(0.2, 700, 1, 0.09); tone(95, 0.3, 'sine', 0.12, 0.02, 0.6); tone(2100, 0.06, 'triangle', 0.03, 0.05); },
};

export function play(name) {
  const ui = UI_SOUNDS[name];                  // kursor, wybór, okna i monety: nagrania zamiast „pip”
  if (!enabled || (!ui && !SOUNDS[name])) return;
  try { const c = ui && ac(); if (c) ui(c, buses.sfx, c.currentTime); else SOUNDS[name](); } catch { /* brak dźwięku nie psuje gry */ }
}

export function soundOn() { return enabled; }
export function toggleSound() {
  enabled = !enabled;
  localStorage.setItem(KEY, enabled ? 'on' : 'off');
  applyVols();
  if (enabled) play('select');
  return enabled;
}
SOUNDS.coin = () => { tone(1568, 0.05, 'square', 0.03); tone(2093, 0.12, 'square', 0.03, 0.05); };   // brzęk monet

// Walka: świst zamachu, uderzenia, krytyk (metaliczny brzęk), rana, warczenie wilka, zawołanie bandyty, upadek
SOUNDS.swing = () => { noise(0.13, 2800, 0.6, 0.05); tone(520, 0.1, 'sine', 0.02, 0, 0.45); };
SOUNDS.hit = () => { noise(0.09, 900, 1, 0.12); tone(150, 0.1, 'square', 0.08, 0, 0.5); };
SOUNDS.crit = () => { noise(0.12, 1200, 1, 0.14); tone(130, 0.14, 'square', 0.09, 0, 0.5); tone(1568, 0.16, 'triangle', 0.05, 0.02); tone(2349, 0.2, 'sine', 0.03, 0.04); };
SOUNDS.hurt = () => { noise(0.14, 700, 0.8, 0.12); tone(190, 0.2, 'sawtooth', 0.07, 0, 0.45); };
SOUNDS.howl = () => { tone(300, 1.1, 'sine', 0.05, 0, 1.0); tone(420, 0.9, 'triangle', 0.03, 0.15, 0.9); tone(360, 0.8, 'sine', 0.025, 0.4, 0.8); };
SOUNDS.growl = () => { tone(96, 0.32, 'sawtooth', 0.05, 0, 1.5); tone(104, 0.3, 'square', 0.025, 0.02, 1.4); noise(0.2, 500, 1.5, 0.03, 0.05); };
SOUNDS.alert = () => { tone(330, 0.12, 'square', 0.04, 0, 1.6); tone(247, 0.14, 'square', 0.03, 0.08, 0.8); };
SOUNDS.die = () => { tone(220, 0.45, 'sawtooth', 0.06, 0, 0.35); noise(0.3, 400, 0.7, 0.07); };
SOUNDS.finish = () => { noise(0.2, 1500, 0.6, 0.08); tone(70, 0.3, 'sine', 0.16, 0, 0.4); tone(180, 0.15, 'square', 0.08, 0.02, 0.5); noise(0.12, 800, 1, 0.14, 0.04); };
SOUNDS.parry = () => { tone(1900, 0.2, 'triangle', 0.07); tone(2850, 0.28, 'sine', 0.05, 0.01); noise(0.09, 3600, 2, 0.12); tone(240, 0.12, 'square', 0.05, 0, 0.6); };

SOUNDS.bell = () => { tone(2349, 0.5, 'sine', 0.05); tone(3136, 0.4, 'sine', 0.03, 0.02); tone(2349, 0.35, 'sine', 0.03, 0.22); tone(3136, 0.3, 'sine', 0.02, 0.24); };   // dzwonek nad drzwiami sklepu

// kuźnia: uderzenie młota o kowadło, syk hartowania, dmuchnięcie miecha, szlifowanie
SOUNDS.clang = () => { tone(1480, 0.35, 'triangle', 0.05); tone(2210, 0.25, 'sine', 0.03, 0.01); tone(310, 0.09, 'square', 0.04, 0, 0.6); };
SOUNDS.hiss = () => { for (let i = 0; i < 6; i++) tone(5200 + i * 300, 0.18, 'sawtooth', 0.012, i * 0.06); };
SOUNDS.whoosh = () => { tone(180, 0.35, 'sawtooth', 0.02, 0, 0.5); tone(260, 0.3, 'triangle', 0.015, 0.05, 0.6); };
SOUNDS.thock = () => { tone(150, 0.07, 'square', 0.05, 0, 0.5); noise(0.05, 900, 1, 0.04); };
SOUNDS.simmer = () => { noise(0.28, 2600, 0.6, 0.02); tone(420, 0.05, 'sine', 0.015, 0.05); tone(520, 0.04, 'sine', 0.012, 0.14); };
SOUNDS.thud = () => { tone(88, 0.14, 'square', 0.09, 0, 0.4); noise(0.1, 500, 0.8, 0.07); tone(190, 0.06, 'square', 0.04, 0, 0.5); };   // maul o słupek
SOUNDS.scrape = () => { for (let i = 0; i < 3; i++) tone(3000 + i * 260, 0.09, 'sawtooth', 0.009, i * 0.05); noise(0.14, 4200, 1.2, 0.015); };   // brusek po ostrzu
SOUNDS.rustle = () => { noise(0.22, 3200, 0.5, 0.022); noise(0.14, 2400, 0.6, 0.015, 0.1); };   // słoma
SOUNDS.grind = () => { for (let i = 0; i < 4; i++) tone(2600 + (i % 2) * 400, 0.08, 'sawtooth', 0.012, i * 0.07); };

// Walka 2: rytm i potknięcie, zapowiedź ciosu, blok na tarczy, pęknięcie gardy, cięciwa łuku
SOUNDS.cue = () => { tone(1568, 0.07, 'triangle', 0.045); tone(2349, 0.1, 'sine', 0.03, 0.03); };
SOUNDS.tell = () => { tone(300, 0.09, 'square', 0.03, 0, 1.4); tone(380, 0.08, 'square', 0.025, 0.06, 1.2); };
SOUNDS.block = () => { noise(0.07, 2400, 2, 0.1); tone(420, 0.1, 'square', 0.06, 0, 0.7); tone(1100, 0.12, 'triangle', 0.035, 0.01); };
SOUNDS.shatter = () => { noise(0.22, 2000, 0.7, 0.13); tone(95, 0.3, 'sawtooth', 0.09, 0, 0.4); tone(1850, 0.22, 'triangle', 0.06, 0.02, 0.6); tone(1240, 0.2, 'triangle', 0.05, 0.05, 0.6); };
SOUNDS.twang = () => { tone(190, 0.18, 'triangle', 0.06, 0, 0.55); noise(0.08, 3200, 1.5, 0.05); };

// ---------- walka 3: warstwowe odgłosy (miecze, unik, żywioły) ----------
let bank = null;
// bęben z nagrań daje uderzeniom „ciało”; zanim się wczyta, po prostu go nie ma
function drum(name, peak, rate = 1, when = 0) {
  const c = ac(); if (!c) return;
  if (!bank) { getBank(c).then((b) => { bank = b; }).catch(() => {}); return; }
  const s = bank.drum.find((x) => x.m === name); if (!s) return;
  const src = c.createBufferSource(), g = c.createGain();
  src.buffer = s.buf; src.playbackRate.value = rate; g.gain.value = peak;
  src.connect(g).connect(buses.sfx); src.start(c.currentTime + when);
}
let white = null;
// świst: szum przez filtr, którego częstotliwość przejeżdża from -> to; gładka obwiednia ze szczytem w `at`
function sweep(dur, from, to, q, peak, { when = 0, at = 0.45, type = 'bandpass' } = {}) {
  const c = ac(); if (!c) return;
  if (!white) { white = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = white.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t0 = c.currentTime + when, src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  src.buffer = white; f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(from, t0); f.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(peak, t0 + dur * at);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(buses.sfx);
  src.start(t0, Math.random(), dur + 0.02);
}
const vary = () => 0.92 + Math.random() * 0.16;          // żadne dwa ciosy nie brzmią identycznie
const ring = (f, dur, peak, when = 0) => { tone(f, dur, 'sine', peak, when); tone(f * 2.76, dur * 0.6, 'sine', peak * 0.45, when); };   // stal

SOUNDS.swing_sword = () => { const k = vary(); sweep(0.17, 900 * k, 3800 * k, 1.4, 0.4); ring(2350 * k, 0.16, 0.008, 0.05); };
SOUNDS.swing_great = () => { const k = vary(); sweep(0.34, 260 * k, 1500 * k, 1.1, 0.5, { at: 0.55 }); sweep(0.3, 120, 420, 0.8, 0.22, { at: 0.55, type: 'lowpass' }); };
SOUNDS.swing_spear = () => { const k = vary(); sweep(0.12, 1800 * k, 5200 * k, 2.4, 0.38, { at: 0.6 }); tone(330 * k, 0.07, 'triangle', 0.02, 0.02, 0.6); };
SOUNDS.swing_knife = () => { const k = vary(); sweep(0.09, 2200 * k, 6000 * k, 2, 0.26); };
SOUNDS.swing_club = () => { const k = vary(); sweep(0.26, 200 * k, 800 * k, 0.9, 0.5, { at: 0.6 }); };
SOUNDS.swing_fist = () => { const k = vary(); sweep(0.11, 400 * k, 1100 * k, 0.9, 0.3); };
SOUNDS.swing = SOUNDS.swing_sword;
SOUNDS.hit = () => { const k = vary(); drum('mute', 0.55, 1.15 * k); sweep(0.08, 2600 * k, 500, 0.8, 0.2, { at: 0.08 }); tone(140 * k, 0.09, 'triangle', 0.09, 0, 0.5); };
SOUNDS.crit = () => { const k = vary(); drum('boom', 0.7, 1.1); sweep(0.1, 4200, 600, 0.8, 0.24, { at: 0.06 }); ring(1500 * k, 0.45, 0.035, 0.01); tone(95, 0.18, 'sine', 0.14, 0, 0.45); };
SOUNDS.finish = () => { drum('boom', 0.65, 0.85); sweep(0.3, 3000, 180, 0.7, 0.18, { at: 0.05 }); tone(70, 0.34, 'sine', 0.18, 0, 0.4); };
SOUNDS.roll = () => { const k = vary(); sweep(0.24, 300 * k, 900 * k, 0.7, 0.12); sweep(0.1, 1600, 700, 0.6, 0.07, { when: 0.2, at: 0.2 }); drum('tapm', 0.3, 0.7, 0.21); };
SOUNDS.slide = () => { sweep(0.42, 2400, 700, 0.6, 0.28, { at: 0.2 }); sweep(0.3, 500, 250, 0.7, 0.18, { when: 0.04, at: 0.3 }); };
// ogień: huk płomienia i trzaski
const crackles = (n, span, peak, when = 0) => { for (let i = 0; i < n; i++) { const f = 1500 + Math.random() * 3500; sweep(0.02, f, f * 0.7, 2, peak, { when: when + Math.random() * span, at: 0.2 }); } };
SOUNDS.charge_fire = () => { sweep(0.45, 180, 900, 0.8, 0.26, { at: 0.9, type: 'lowpass' }); crackles(6, 0.4, 0.15); };
SOUNDS.nova_fire = () => { drum('boom', 0.6, 0.8); sweep(0.7, 2400, 160, 0.6, 0.34, { at: 0.08, type: 'lowpass' }); crackles(16, 0.6, 0.1, 0.05); };
SOUNDS.touch_fire = () => { sweep(0.16, 900, 300, 0.7, 0.16, { at: 0.15, type: 'lowpass' }); crackles(3, 0.12, 0.12); };
// mróz: szklane dzwonienie i trzask lodu
const glass = (base, n, peak, when = 0) => { for (let i = 0; i < n; i++) tone(base * (1 + i * 0.19) * vary(), 0.28, 'sine', peak, when + i * 0.035); };
SOUNDS.charge_frost = () => { glass(1700, 6, 0.035); sweep(0.45, 3000, 7000, 3, 0.16, { at: 0.9 }); };
SOUNDS.nova_frost = () => { drum('mute', 0.45, 0.9); sweep(0.12, 7000, 2500, 1, 0.22, { at: 0.05 }); glass(2100, 8, 0.03, 0.02); sweep(0.6, 5000, 2000, 2, 0.07, { when: 0.08, at: 0.1 }); };
SOUNDS.touch_frost = () => { sweep(0.06, 6000, 3000, 1.5, 0.16, { at: 0.1 }); glass(2600, 3, 0.025); };
// burza: trzask wyładowania i grzmot w tle
const zaps = (n, span, peak, when = 0) => { for (let i = 0; i < n; i++) { const t = when + Math.random() * span; sweep(0.03, 6000, 1200, 1, peak, { when: t, at: 0.1 }); tone(90 + Math.random() * 700, 0.025, 'square', peak * 0.25, t); } };
SOUNDS.charge_storm = () => { zaps(7, 0.45, 0.14); tone(110, 0.45, 'sawtooth', 0.018, 0, 2.4); };
SOUNDS.nova_storm = () => { sweep(0.1, 9000, 1500, 0.5, 0.36, { at: 0.04 }); zaps(8, 0.22, 0.12, 0.03); drum('boom', 0.75, 0.6, 0.04); sweep(0.9, 400, 70, 0.6, 0.3, { when: 0.05, at: 0.12, type: 'lowpass' }); };
SOUNDS.touch_storm = () => { zaps(3, 0.08, 0.08); };
