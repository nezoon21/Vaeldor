// Trzy zestawy dźwięków animacji tytułu: 1 Głębia (pomruk, serce, gong), 2 Katedra (chór, organy, dzwon), 3 Burza (róg, bębny, grom).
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

// pogłos wielkiej sali (szum gasnący wykładniczo) — to on odróżnia dźwięk „z kina” od dźwięku „z automatu”
const halls = new WeakMap();
function hall(c, out) {
  let h = halls.get(c);
  if (!h) {
    const len = Math.floor(c.sampleRate * 3.2), ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0, v = 0; i < len; i++) { v = v * .55 + (Math.random() * 2 - 1) * .45; d[i] = v * (1 - i / len) ** 2.6; } }
    const send = c.createGain(), conv = c.createConvolver(), wet = c.createGain();
    conv.buffer = ir; wet.gain.value = .9; send.connect(out); send.connect(conv).connect(wet).connect(out);
    halls.set(c, (h = send));
  }
  return h;
}
// głos chóru: dwie rozstrojone piły z wibrato przez filtry formantowe samogłoski „a”
function voice(c, out, t, f, dur, peak, a = .5) {
  const g = c.createGain(); env(g, t, a, dur, peak); g.connect(out);
  const bands = [[700, 6, 1], [1150, 7, .55], [2700, 9, .2]].map(([freq, q, v]) => { const bp = c.createBiquadFilter(), w = c.createGain(); bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = q; w.gain.value = v * 3; bp.connect(w).connect(g); return bp; });
  for (const d of [-9, 8]) {
    const s = c.createOscillator(), lfo = c.createOscillator(), depth = c.createGain();
    s.type = 'sawtooth'; s.frequency.value = f; s.detune.value = d; lfo.frequency.value = 4.6 + d * .03; depth.gain.value = f * .007; lfo.connect(depth).connect(s.frequency);
    bands.forEach((b) => s.connect(b)); s.start(t); lfo.start(t); s.stop(t + dur + .05); lfo.stop(t + dur + .05);
  }
}
// dzwon: nieharmoniczne alikwoty z lekkim dudnieniem, wyższe gasną szybciej
function bell(c, out, t, f, peak, dur) {
  for (const [m, v, d] of [[.5, .5, 1], [1, 1, .85], [1.183, .6, .7], [1.506, .4, .55], [2, .45, .5], [2.514, .22, .35], [3.01, .14, .25], [4.17, .08, .18]]) for (const dt of [0, 4]) tone(c, out, t, f * m, dur * d, 'sine', peak * v * .5, { detune: dt, a: .004 });
  noise(c, out, t, .05, 2500, 1, peak * .5);
}
// róg: piły z otwierającym się filtrem i lekkim podjazdem stroju
function horn(c, out, t, f, dur, peak) {
  for (const d of [-6, 0, 7]) tone(c, out, t, f * .97, dur, 'sawtooth', peak, { to: f, glide: .18, detune: d, a: .14, lp: 320, lpTo: 1500 });
}
function drum(c, out, t, peak) {                            // wielki bęben: membrana i uderzenie pałki
  tone(c, out, t, 115, .55, 'sine', peak, { to: 44, glide: .12, a: .003 }); tone(c, out, t, 172, .22, 'triangle', peak * .3, { to: 80, a: .003 });
  noise(c, out, t, .09, 700, .7, peak * .55, { type: 'lowpass', a: .002 });
}

const katedra = {
  run: (c, o, t) => { const h = hall(c, o); voice(c, h, t, 146.8, 1.3, .03, .6); voice(c, h, t + .15, 220, 1.1, .022, .6); tone(c, h, t, 36.7, 1.3, 'sine', .09, { a: .6 }); },
  charge: (c, o, t) => {
    const h = hall(c, o);
    [[73.4, 0], [110, .15], [146.8, .3], [185, .45], [220, .6], [293.7, .75]].forEach(([f, s], i) => { for (const m of [1, 2.001, 3]) tone(c, h, t + s, f * m, 1.25 - s, 'sine', .035 / m, { a: (1.1 - s) * .8 }); if (i > 1) voice(c, h, t + s, f, 1.25 - s, .02, (1.1 - s) * .7); });   // organy i chór narastają
    noise(c, h, t, 1.05, 500, 1.4, .025, { a: .9, to: 3000 });
  },
  hold: () => {},                                           // cisza przed uderzeniem dzwonu
  boom: (c, o, t) => {
    const h = hall(c, o);
    bell(c, h, t, 110, .17, 3.4); tone(c, h, t, 73, 1.8, 'sine', .2, { to: 36, glide: .6 });
    for (const [f, v] of [[146.8, .03], [220, .026], [293.7, .022], [370, .018], [440, .012]]) voice(c, h, t + .12, f, 2.7, v, .7);
  },
  letters: (c, o, t) => { const h = hall(c, o); [587, 740, 880].forEach((f, i) => tone(c, h, t + i * .24, f, .9, 'sine', .016, { a: .12 })); },
  land: (c, o, t) => { const h = hall(c, o); bell(c, h, t, 220, .07, 1.4); tone(c, h, t, 73, .6, 'sine', .14, { to: 40 }); },
};

const burza = {
  run: (c, o, t) => { const h = hall(c, o); noise(c, h, t, 1.3, 250, .8, .09, { a: .8, to: 900 }); noise(c, h, t + .1, 1.0, 900, 5, .035, { a: .6, to: 1700 }); horn(c, h, t + .05, 73.4, 1.0, .02); },   // wiatr i daleki róg
  charge: (c, o, t) => {
    const h = hall(c, o);
    [0, .3, .52, .7, .84, .95].forEach((s, i) => drum(c, h, t + s, .1 + i * .022));            // werbel wojenny coraz gęściej
    horn(c, h, t + .1, 98, 1.05, .022); horn(c, h, t + .35, 146.8, .8, .016);
    noise(c, h, t, 1.05, 90, .7, .09, { type: 'lowpass', a: .9, to: 420 });                   // kamień trze o kamień
  },
  hold: (c, o, t) => noise(c, hall(c, o), t, .14, 3500, .7, .025, { a: .12, to: 200 }),
  boom: (c, o, t) => {
    const h = hall(c, o);
    noise(c, h, t, .12, 1800, .4, .2, { type: 'highpass', a: .002 });                          // trzask pioruna
    for (const [s, d, v] of [[.03, .5, .14], [.18, .7, .11], [.45, 1.0, .09], [.9, 1.4, .06]]) noise(c, h, t + s, d, 260, .5, v, { type: 'lowpass', to: 55, a: .05 });   // przetaczający się grom
    drum(c, h, t, .3); tone(c, h, t, 60, 1.6, 'sine', .22, { to: 27, glide: .5 });
    for (const f of [73.4, 110, 146.8]) horn(c, h, t + .22, f, 2.1, .022);
  },
  letters: (c, o, t) => { const h = hall(c, o); [0, .26, .52].forEach((s, i) => drum(c, h, t + s, .07 + i * .02)); },
  land: (c, o, t) => { const h = hall(c, o); drum(c, h, t, .24); noise(c, h, t, .5, 180, .6, .12, { type: 'lowpass', to: 60 }); },
};

export const PACKS = [glebia, katedra, burza];
export const PACK_NAMES = ['Głębia', 'Katedra', 'Burza'];
