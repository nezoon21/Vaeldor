// Motyw „Pieśń Hollowmere” (koncepcja A): flet prosty i harfa w dzień, wiolonczela nocą.
// Nagrania CC0 (CREDITS.md) z assets/audio/. Utwór to lista zdarzeń {at, inst, m, dur, vol, pan, att, rel}, czas w sekundach.

const BASE = 'assets/audio/';

let bankP = null;
export function getBank(c) {                       // jeden wspólny bank dla muzyki i efektów
  if (!bankP) bankP = loadSamples(c);
  return bankP;
}

async function loadSamples(c) {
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
  const named = typeof ev.m === 'string';          // bęben: po nazwie, bez transpozycji
  const s = named ? bank[ev.inst].find((x) => x.m === ev.m) : bank[ev.inst].reduce((a, b) => (Math.abs(b.m - ev.m) < Math.abs(a.m - ev.m) ? b : a));
  const src = c.createBufferSource(), g = c.createGain();
  src.buffer = s.buf;
  src.playbackRate.value = named ? 1 : 2 ** ((ev.m - s.m) / 12);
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

// ---------- tawerna: trzy skoczne melodie 6/8 (ósemki), własne; grajek robi między nimi przerwy ----------
const CHT = { D: [50, 57, 62, 66], G: [43, 55, 59, 62], A: [45, 57, 61, 64], C: [48, 55, 60, 64], Em: [40, 52, 55, 59] };
const TUNES = [
  { chords: ['D', 'D', 'G', 'D', 'D', 'C', 'G', 'D'], bars: [
    [74, 0, 78, 81, 0, 78], [74, 0, 78, 81, 83, 81], [79, 0, 78, 79, 0, 83], [81, 0, 78, 74, 0, 0],
    [74, 0, 78, 81, 0, 83], [79, 0, 76, 72, 74, 76], [79, 78, 76, 74, 0, 71], [74, 0, 0, 74, 0, 0]] },
  { chords: ['G', 'C', 'G', 'D', 'G', 'C', 'D', 'G'], bars: [
    [79, 0, 74, 71, 0, 74], [72, 76, 79, 76, 0, 72], [71, 74, 79, 83, 0, 79], [81, 0, 78, 74, 0, 0],
    [79, 81, 83, 79, 0, 74], [76, 0, 79, 84, 0, 79], [81, 78, 74, 76, 78, 81], [79, 0, 0, 79, 0, 0]] },
  { chords: ['Em', 'D', 'Em', 'D', 'G', 'D', 'C', 'D'], bars: [
    [76, 0, 79, 83, 0, 79], [78, 0, 74, 78, 81, 78], [76, 79, 83, 88, 0, 83], [81, 0, 78, 74, 0, 0],
    [83, 0, 79, 74, 0, 79], [81, 0, 78, 74, 76, 78], [79, 0, 76, 72, 0, 76], [78, 0, 74, 74, 0, 0]] },
];

function tavern(n) {
  const ev = [], tune = TUNES[n % TUNES.length], e = 0.19;
  let t = 0;
  const drum = (at, m, vol) => ev.push({ at, inst: 'drum', m, dur: 1, rel: .1, vol, pan: -.2 });
  for (let rep = -1; rep < 2; rep++) {                 // -1: dwa takty wstępu, potem dwa razy całość
    const bars = rep < 0 ? 2 : tune.bars.length;
    const lead = (rep + n) % 2 ? 'recorder' : 'psaltery';
    for (let i = 0; i < bars; i++) {
      const c = CHT[tune.chords[i]];
      drum(t, 'boom', .16); drum(t + 3 * e, 'mute', .11); drum(t + 2 * e, 'tapm', .07); drum(t + 5 * e, 'tapm', .08);
      ev.push({ at: t, inst: 'harp', m: c[0], dur: 2 * e, rel: .4, vol: .16, pan: .25 });
      [3, 5].forEach((k) => c.slice(1).forEach((m, j) => ev.push({ at: t + k * e + j * .012, inst: 'harp', m, dur: e, rel: .25, vol: .065, pan: .25 })));
      if (rep >= 0) tune.bars[i].forEach((m, k, a) => {
        if (!m) return;
        let len = 1; while (k + len < a.length && !a[k + len]) len++;
        ev.push({ at: t + k * e + Math.random() * .01, inst: lead, m, dur: len * e * (lead === 'recorder' ? .85 : 1.4), att: lead === 'recorder' ? .025 : .004, rel: lead === 'recorder' ? .1 : .5, vol: lead === 'recorder' ? .13 : .17, pan: -.1 });
      });
      t += 6 * e;
    }
  }
  drum(t, 'boom', .18);
  CHT[tune.chords[tune.chords.length - 1]].forEach((m, j) => ev.push({ at: t + j * .03, inst: 'harp', m: m + 12, dur: 1.5, rel: .8, vol: .13, pan: .2 }));
  return { events: ev, length: t + 2 };
}

// ---------- walka: pętla 8 taktów 4/4 (bęben, ostinato wiolonczeli), co druga pętla z melodią ----------
function combat(n) {
  const ev = [], e = 60 / 132 / 2, roots = [38, 38, 34, 36, 38, 38, 41, 36];
  let t = 0;
  roots.forEach((r, i) => {
    [0, 3, 6].forEach((k) => ev.push({ at: t + k * e, inst: 'drum', m: 'boom', dur: 1, rel: .1, vol: k ? .17 : .25, pan: -.15 }));
    [2, 4, 5, 7].forEach((k) => ev.push({ at: t + k * e, inst: 'drum', m: k === 4 ? 'tap' : 'tapm', dur: 1, rel: .1, vol: k === 4 ? .12 : .08, pan: .2 }));
    [0, 0, 12, 0, 7, 0, 12, 10].forEach((iv, k) => ev.push({ at: t + k * e, inst: 'cello', m: r + 12 + iv, dur: e * .7, att: .02, rel: .08, vol: k % 4 ? .13 : .2, pan: -.3 }));
    if (i === 0 || i === 4) ev.push({ at: t, inst: 'cello', m: r, dur: 4 * 8 * e, att: .3, rel: .6, vol: .1, pan: .3 });
    t += 8 * e;
  });
  if (n % 2) {
    const mel = [[74, 3], [77, 1], [76, 4], [74, 3], [72, 1], [70, 2], [72, 2], [74, 6], [69, 2], [77, 3], [76, 1], [72, 4]];
    let u = 0;
    for (const [m, l] of mel) { ev.push({ at: u * 2 * e, inst: 'recorder', m, dur: l * 2 * e * .9, att: .03, rel: .2, vol: .12, pan: .1 }); u += l; }
  }
  return { events: ev, length: t };
}

// kind: 'day' | 'night' | 'tavern' | 'combat'; n: który to raz z rzędu
export function piece(kind, n) {
  const p = kind === 'night' ? night() : kind === 'tavern' ? tavern(n) : kind === 'combat' ? combat(n) : day(['full', 'harp', 'short'][n % 3]);
  p.events.sort((a, b) => a.at - b.at);
  return p;
}

// cisza między powrotami motywu (słychać wtedy tylko świat)
export const gapAfter = (kind) => (kind === 'combat' ? 0 : kind === 'tavern' ? 7 + Math.random() * 9 : kind === 'night' ? 24 + Math.random() * 16 : 14 + Math.random() * 12);
