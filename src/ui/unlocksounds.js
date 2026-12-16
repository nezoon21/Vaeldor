// Trzy zestawy dźwięków animacji tytułu: 1 Runy (dzwonki i fanfara), 2 Głębia (niski pomruk, serce, gong), 3 Kryształ (8-bit).
// Każda faza to funkcja (kontekst, wyjście, czas startu) — ta sama gra w grze i przy zapisie próbek.
function env(g, t, a, dur, peak) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
function tone(c, out, t, f, dur, type, peak, o = {}) {
  const s = c.createOscillator(), g = c.createGain();
  s.type = type; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + (o.glide || dur));
  if (o.detune) s.detune.value = o.detune;
  env(g, t, o.a || .01, dur, peak);
  let n = s.connect(g);
  if (o.lp) { const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(o.lp, t); if (o.lpTo) lp.frequency.exponentialRampToValueAtTime(o.lpTo, t + dur); n = n.connect(lp); }
  n.connect(out); s.start(t); s.stop(t + dur + .05);
}
function noise(c, out, t, dur, freq, q, peak, o = {}) {
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0, v = 0; i < d.length; i++) { if (!o.crush || i % o.crush === 0) v = Math.random() * 2 - 1; d[i] = v; }
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = buf; f.type = o.type || 'bandpass'; f.frequency.setValueAtTime(freq, t); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + dur); f.Q.value = q;
  env(g, t, o.a || .01, dur, peak);
  s.connect(f).connect(g).connect(out); s.start(t);
}

const runy = {
  run: (c, o, t) => [523, 659, 784, 1047].forEach((f, i) => tone(c, o, t + i * .18, f, .2, 'triangle', .06 + i * .006)),
  charge: (c, o, t) => { for (const s of [0, .5]) { tone(c, o, t + s, 110, .7, 'sawtooth', .02, { to: 330 }); tone(c, o, t + s, 220, .7, 'sine', .04, { to: 660 }); noise(c, o, t + s + .1, .6, 2400, 3, .02); } },
  hold: (c, o, t) => tone(c, o, t, 880, .05, 'square', .03),
  boom: (c, o, t) => {
    tone(c, o, t, 70, .5, 'sine', .16, { to: 35 }); noise(c, o, t, .3, 1200, .7, .09); tone(c, o, t + .03, 1976, .4, 'sine', .03);
    [523, 659, 784, 1047, 1319].forEach((f, i) => { const w = [0, .06, .12, .2, .3][i]; tone(c, o, t + w, f, 1.3 - w, 'triangle', .05); tone(c, o, t + w + .05, f * 2, .6, 'sine', .012); });
    tone(c, o, t, 131, 1.1, 'sine', .1);
  },
  letters: (c, o, t) => [0, .15, .3, .45].forEach((s) => tone(c, o, t + s, 1200 + s * 400, .03, 'square', .012)),
  land: (c, o, t) => { tone(c, o, t, 1244, .45, 'triangle', .07); tone(c, o, t, 96, .14, 'sine', .16, { to: 58 }); noise(c, o, t, .05, 4200, 2, .08); },
};

const glebia = {
  run: (c, o, t) => { tone(c, o, t, 55, 1.1, 'sawtooth', .07, { a: .3, lp: 220, lpTo: 700 }); noise(c, o, t, .7, 300, 1, .06, { a: .5, to: 1600 }); },
  charge: (c, o, t) => {
    for (const d of [-9, 9]) tone(c, o, t, 73, 1.1, 'sawtooth', .06, { a: .8, to: 146, detune: d, lp: 200, lpTo: 1800 });
    [0, .36, .66, .9].forEach((s, i) => { for (const k of [0, .11]) tone(c, o, t + s + k, 62, .16, 'sine', .16 + i * .025, { to: 38 }); });   // bicie serca
  },
  hold: (c, o, t) => noise(c, o, t, .14, 6000, .8, .03, { a: .12, to: 300 }),                                                               // wciągnięty oddech
  boom: (c, o, t) => {
    tone(c, o, t, 110, 1.6, 'sine', .3, { to: 28, glide: .5 }); noise(c, o, t, 1.2, 900, .6, .14, { type: 'lowpass', to: 60 });
    for (const [f, p, d] of [[98, .1, 2.4], [147.3, .06, 2], [233, .045, 1.6], [311.6, .025, 1.2], [415, .015, .9]]) tone(c, o, t, f, d, 'triangle', p);   // gong
    for (const f of [196, 233, 294]) for (const d of [-7, 7]) tone(c, o, t + .25, f, 2.2, 'sawtooth', .014, { a: .5, detune: d, lp: 900 });     // chór
  },
  letters: (c, o, t) => [0, .22, .44].forEach((s) => { noise(c, o, t + s, .12, 500, 2, .05); tone(c, o, t + s, 82, .2, 'sine', .08, { to: 50 }); }),
  land: (c, o, t) => { tone(c, o, t, 80, .6, 'sine', .25, { to: 34 }); noise(c, o, t, .25, 400, 1, .1, { type: 'lowpass' }); },
};

const krysztal = {
  run: (c, o, t) => [392, 494, 587, 784, 988, 1175].forEach((f, i) => tone(c, o, t + i * .11, f, .1, 'square', .035)),
  charge: (c, o, t) => {
    tone(c, o, t, 196, 1.05, 'square', .025, { a: .7, to: 1568 });
    for (let i = 0, s = 0; i < 16; i++) { tone(c, o, t + s, [523, 659, 784, 1047][i % 4] * (i > 7 ? 2 : 1), .06, 'square', .022 + i * .0012); s += .11 - i * .004; }
  },
  hold: (c, o, t) => tone(c, o, t, 2093, .1, 'square', .03),
  boom: (c, o, t) => {
    noise(c, o, t, .6, 2000, .5, .11, { crush: 9, to: 200 }); tone(c, o, t, 220, .35, 'square', .07, { to: 40 });
    [[784, 0, .11], [784, .12, .11], [784, .24, .11], [1047, .36, .34], [932, .72, .16], [1047, .9, .9]].forEach(([f, s, d]) => { tone(c, o, t + .1 + s, f, d, 'square', .045); tone(c, o, t + .1 + s, f / 4, d, 'triangle', .08); });   // dżingiel zwycięstwa
    [2637, 3136, 3951, 4186, 3136, 3951].forEach((f, i) => tone(c, o, t + .5 + i * .09, f, .25, 'sine', .02));
  },
  letters: (c, o, t) => [0, .1, .2, .3, .4, .5].forEach((s, i) => tone(c, o, t + s, 1319 + i * 131, .04, 'square', .016)),
  land: (c, o, t) => { tone(c, o, t, 988, .08, 'square', .05); tone(c, o, t + .08, 1319, .5, 'square', .045); tone(c, o, t, 131, .2, 'triangle', .14, { to: 65 }); },
};

export const PACKS = [runy, glebia, krysztal];
export const PACK_NAMES = ['Runy', 'Głębia', 'Kryształ'];
