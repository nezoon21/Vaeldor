// Motyw „Pieśń Hollowmere” (koncepcja A): flet prosty i harfa w dzień, wiolonczela nocą.
// Nagrania CC0 (CREDITS.md) z assets/audio/. Utwór to lista zdarzeń {at, inst, m, dur, vol, pan, att, rel}, czas w sekundach.

const BASE = 'assets/audio/';

export async function loadSamples(c) {
  const man = await (await fetch(BASE + 'samples.json')).json();
  const bank = {};
  await Promise.all(Object.entries(man).map(async ([inst, list]) => {
    bank[inst] = await Promise.all(list.map(async ([m, file]) => {
      const data = await (await fetch(BASE + file)).arrayBuffer();
      return { m, buf: await c.decodeAudioData(data) };
    }));
  }));
  return bank;
}

export function playSample(c, bank, ev, t, out, pan) {
  const s = bank[ev.inst].reduce((a, b) => (Math.abs(b.m - ev.m) < Math.abs(a.m - ev.m) ? b : a));
  const src = c.createBufferSource(), g = c.createGain();
  src.buffer = s.buf;
  src.playbackRate.value = 2 ** ((ev.m - s.m) / 12);
  const att = ev.att ?? 0.01, rel = ev.rel ?? 0.4;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(ev.vol, t + att);
  g.gain.setValueAtTime(ev.vol, t + Math.max(att, ev.dur));
  g.gain.linearRampToValueAtTime(0, t + Math.max(att, ev.dur) + rel);
  src.connect(g);
  pan(g, ev.pan || 0);
  src.start(t);
  src.stop(t + Math.max(att, ev.dur) + rel + 0.05);
}

// melodia: [dźwięk MIDI, długość w ćwierćnutach], takty 3/4, D miksolidyjski
const THEME = [
  [[69, 1], [74, 1.5], [76, .5]], [[78, 2], [76, 1]], [[74, 1], [71, 1], [67, 1]], [[69, 3]],
  [[69, 1], [74, 1.5], [76, .5]], [[78, 1], [79, 1], [81, 1]], [[79, 1], [76, 1], [72, 1]], [[74, 3]],
];
const CHORDS = ['D', 'D', 'G', 'A', 'D', 'D', 'C', 'D'];
const CH = {
  D: [50, 57, 62, 66], G: [43, 55, 59, 62], A: [45, 57, 62, 64], C: [48, 55, 60, 64],
  Dm: [50, 57, 62, 65], Am: [45, 57, 60, 64],
};

function harpBar(ev, t, ch, beat, vol) {
  const c = CH[ch];
  [c[0], c[1], c[2], c[3], c[2], c[1]].forEach((m, i) => ev.push({
    at: t + i * beat / 2 + Math.random() * 0.012, inst: 'harp', m, dur: 1.6, rel: .8, vol: vol * (i ? 1 : 1.25), pan: .25,
  }));
}

// Dzień w trzech układach, żeby powroty motywu nie brzmiały identycznie:
// 'full' = temat dwa razy (za drugim z wiolonczelą), 'short' = raz, 'harp' = sama harfa.
function day(variant) {
  const ev = [], beat = 60 / 84, bar = 3 * beat;
  let t = 0;
  for (const ch of ['D', 'C']) { harpBar(ev, t, ch, beat, .2); t += bar; }
  const reps = variant === 'full' ? 2 : 1;
  for (let rep = 0; rep < reps; rep++) {
    THEME.forEach((mel, i) => {
      const ch = CHORDS[i];
      harpBar(ev, t, ch, beat, .19);
      if (rep === 1) ev.push({ at: t, inst: 'cello', m: CH[ch][0], dur: bar, att: .35, rel: .7, vol: .17, pan: -.3 });
      let u = t;
      for (const [m, l] of mel) {
        if (variant !== 'harp') ev.push({ at: u + Math.random() * 0.015, inst: 'recorder', m, dur: l * beat * .95, att: .04, rel: .18, vol: .2, pan: -.1 });
        else ev.push({ at: u, inst: 'harp', m, dur: l * beat + .6, rel: .9, vol: .22, pan: -.1 });
        u += l * beat;
      }
      t += bar;
    });
  }
  CH.D.forEach((m, i) => ev.push({ at: t + i * .05, inst: 'harp', m: m + 12, dur: 2.8, rel: 1.5, vol: .17, pan: .2 }));
  return { events: ev, length: t + 4 };
}

// Noc: ta sama melodia oktawę niżej, wolniej, w molu, na wiolonczeli z rzadką harfą
function night() {
  const ev = [], beat = 1, bar = 3 * beat;
  const bars = [...THEME.slice(0, 4), ...THEME.slice(6)], chords = ['Dm', 'Dm', 'G', 'Am', 'C', 'Dm'];
  let t = 0;
  bars.forEach((mel, i) => {
    const c = CH[chords[i]];
    ev.push({ at: t, inst: 'harp', m: c[0], dur: 2.4, rel: 1.2, vol: .2, pan: .3 });
    ev.push({ at: t + beat * 1.5, inst: 'harp', m: c[2], dur: 2, rel: 1.2, vol: .11, pan: .3 });
    ev.push({ at: t, inst: 'cello', m: c[0] > 47 ? c[0] - 12 : c[0], dur: bar, att: .8, rel: 1, vol: .09, pan: -.4 });
    let u = t;
    for (const [n, l] of mel) {
      ev.push({ at: u, inst: 'cello', m: (n === 78 ? 77 : n === 66 ? 65 : n) - 12, dur: l * beat, att: .12, rel: .35, vol: .26 });
      u += l * beat;
    }
    t += bar;
  });
  return { events: ev, length: t + 4 };
}

// kind: 'day' | 'night'; n: który to raz z rzędu
export function piece(kind, n) {
  const p = kind === 'night' ? night() : day(['full', 'harp', 'short'][n % 3]);
  p.events.sort((a, b) => a.at - b.at);
  return p;
}

// cisza między powrotami motywu (słychać wtedy tylko świat)
export const gapAfter = (kind) => (kind === 'night' ? 60 + Math.random() * 50 : 45 + Math.random() * 45);
