// Dźwięki interfejsu syntezowane w WebAudio (bez plików): papier, stuknięcie wyboru, pieczęć, dzwonek Systemu.
// Włączanie/wyłączanie w menu pauzy, zapamiętane w localStorage.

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
  }
  if (ctx.state === 'suspended') ctx.resume();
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
for (const ev of ['keydown', 'pointerdown']) window.addEventListener(ev, () => { ac(); }, { passive: true });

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
  if (!enabled || !SOUNDS[name]) return;
  try { SOUNDS[name](); } catch { /* brak dźwięku nie psuje gry */ }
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
