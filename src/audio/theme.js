// Muzyka z nagrań: „Pieśń Hollowmere” (koncepcja A) i pozostałe własne utwory; dzień, noc, tawerna, walka.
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
  Em: [40, 52, 55, 59], Bm: [47, 54, 59, 62], F: [41, 53, 57, 60], 'A#': [46, 53, 58, 62], E: [40, 52, 56, 59],
};

// ---------- utwory dzienne i nocne: własne melodie 3/4, forma A A B A (ok. minuty), różne tempo, prowadzący i akompaniament ----------
const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
// „D5:1.5 E5:.5 | F#5:2 E5” -> takty z parami [MIDI, długość w ćwierćnutach] (bez długości = 1)
const sec = (chords, str) => ({
  chords: chords.split(' '),
  bars: str.split('|').map((bar) => bar.trim().split(/\s+/).map((n) => {
    const [, l, sharp, oct, len] = n.match(/^([A-G])([#b]?)(\d)(?::([\d.]+))?$/);
    return [12 * (+oct + 1) + STEP[l] + (sharp === '#' ? 1 : sharp === 'b' ? -1 : 0), len ? +len : 1];
  })),
});
const THEME_A = { chords: CHORDS, bars: THEME };

export const DAY = [
  { name: 'Pieśń Hollowmere', bpm: 84, lead: 'recorder', comp: 'arp', a: THEME_A,
    b: sec('G D C D G Em A A', 'B4 D5 G5 | F#5:2 D5 | E5 C5 G4 | A4:2 D5 | G5:1.5 F#5:.5 D5 | E5 G5 B5 | A5:2 E5 | C#5:2 A4') },
  { name: 'Droga na targ', bpm: 104, lead: 'psaltery', comp: 'walc', a: sec('G G C D G Em C G', 'D5 G5 A5 | B5:2 G5 | E5 G5 C6 | A5:2 F#5 | G5:.5 A5:.5 B5 D5 | E5:2 B4 | C5 E5 A4 | G4:3'),
    b: sec('Em C G D Em C D D', 'B4 E5 G5 | E5:2 C5 | D5 B4 G4 | A4:2 D5 | G5 F#5 E5 | G5:2 E5 | F#5 A5 F#5 | D5:3') },
  { name: 'Mgła nad rzeką', bpm: 70, lead: 'recorder', comp: 'rolka', a: sec('Am Am F G Am Dm Em Am', 'E5:2 A5 | G5:1.5 E5:.5 C5 | F5:2 C5 | D5:3 | E5 A5 B5 | A5:2 F5 | G5 E5 B4 | A4:3'),
    b: sec('C G Am Em F C Dm E', 'G5:2 E5 | D5:2 B4 | C5 E5 A5 | G5:3 | A5:1.5 G5:.5 F5 | E5:2 C5 | D5 F5 A5 | G#5:3') },
  { name: 'Żniwa w Westerdale', bpm: 92, lead: 'psaltery', comp: 'arp', a: sec('C F C G C Am F G', 'G5 E5 C5 | A5:2 F5 | G5:.5 A5:.5 G5 E5 | D5:3 | E5 G5 C6 | A5:2 E5 | F5 A5 C6 | B5:3'),
    b: sec('Am F C G Am F G C', 'C6 B5 A5 | A5:2 F5 | G5 E5 G5 | D5:2 G5 | A5:1.5 B5:.5 C6 | A5 F5 C5 | D5 G5 B5 | C6:3') },
  { name: 'Stara studnia', bpm: 76, lead: 'harp', comp: 'arp', a: sec('Dm C Dm Am F C G Dm', 'A4 D5 F5 | E5:2 C5 | D5 F5 A5 | E5:3 | F5 A5 C6 | G5:2 E5 | D5 G5 B5 | A5:3'),
    b: sec('F C Dm Am F G A A', 'C6:2 A5 | G5:2 E5 | F5 D5 A4 | C5:3 | A4 C5 F5 | D5 G5 B5 | A5:2 E5 | C#5:3') },
  { name: 'Wędrowny kupiec', bpm: 108, beats: 4, lead: 'recorder', comp: 'walc', drum: true,
    a: sec('D G D A D G A D', 'D5 F#5 A5:2 | B5 A5 G5:2 | F#5 E5 D5 F#5 | E5:2 C#5:2 | D5 F#5 A5 D6 | B5:2 G5 B5 | A5 E5 C#5 E5 | D5:4'),
    b: sec('Bm G D A Bm G A A', 'B4 D5 F#5:2 | G5 F#5 D5:2 | A4 D5 F#5 A5 | E5:4 | F#5:2 D5 B4 | B4 D5 G5:2 | A5 G5 E5 C#5 | A4:4') },
  { name: 'Brzozowy zagajnik', bpm: 80, lead: 'harp', comp: 'ballada',
    a: sec('G Em C D G Bm C G', 'B5:2 D6 | G5:2 B5 | C6 G5 E5 | A5:3 | D6:2 B5 | F#5:2 D5 | E5 G5 C6 | B5:3'),
    b: sec('Em Bm C G Am Em D D', 'E5 G5 B5 | D6:2 B5 | C6:2 G5 | B5:3 | A5 C6 E5 | G5:2 E5 | F#5 A5 D6 | A5:3') },
  { name: 'Ognisko przy trakcie', bpm: 88, beats: 4, lead: 'psaltery', comp: 'arp',
    a: sec('Am G F G Am C G Am', 'A4 C5 E5:2 | D5 B4 G4:2 | A4 C5 F5 E5 | D5:4 | E5 A5 G5 E5 | G5:2 C5 E5 | D5 G5 B4 D5 | A4:4'),
    b: sec('C G Am Em F C G E', 'E5:2 G5 E5 | D5:2 B4:2 | C5 E5 A5:2 | B4:4 | A5 G5 F5 C5 | E5:2 G5:2 | B4 D5 G5 D5 | E5:4') },
  { name: 'Wieża na wzgórzu', bpm: 66, beats: 4, lead: 'recorder', comp: 'rolka',
    a: sec('Em C Am Bm Em G D Em', 'E5:3 B4 | G5:2 E5:2 | A5:3 E5 | F#5:4 | G5:2 B5:2 | D5:3 B4 | A4 D5 F#5:2 | E5:4'),
    b: sec('C D Em Em C Am Bm Bm', 'C5 E5 G5:2 | F#5:2 D5:2 | B5:3 G5 | E5:4 | E5 G5 C6:2 | A5:2 C5:2 | D5:2 F#5:2 | B4:4') },
  { name: 'Jarmark', bpm: 116, lead: 'psaltery', comp: 'walc', drum: true,
    a: sec('F A# F C F Dm C F', 'C5 F5 A5 | A#5:2 F5 | A5 F5 C5 | G5:2 E5 | A5 C6 A5 | F5:2 D5 | E5 G5 C6 | A5:3'),
    b: sec('Dm Am Dm C F Am C C', 'D5 F5 A5 | E5:2 C5 | F5 A5 D5 | E5:3 | F5 G5 A5 | C6:2 A5 | G5 E5 C5 | G5:3') },
  { name: 'Droga do domu', bpm: 74, beats: 4, lead: 'harp', comp: 'ballada',
    a: sec('D Bm G A D Em A D', 'F#5:2 A5:2 | D6:2 B5:2 | B5 A5 G5:2 | E5:4 | A5:2 F#5 D5 | G5:2 B5:2 | A5:2 C#5 E5 | D5:4'),
    b: sec('G D Em Bm G D A A', 'B4 D5 G5:2 | F#5:2 A5:2 | G5 F#5 E5:2 | D5:4 | D5 G5 B5:2 | A5:2 F#5:2 | E5:2 A5:2 | C#5:4') },
];
export const NIGHT = [
  { name: 'Pieśń Hollowmere (noc)', bpm: 60, a: sec('Dm Dm G Am C Dm C Dm', 'A4 D5:1.5 E5:.5 | F5:2 E5 | D5 B4 G4 | A4:3 | G5 E5 C5 | D5:3 | E5 C5 G4 | D5:3'),
    b: sec('F C Dm Am F G Am Am', 'C5:2 A4 | G4:3 | A4 D5 F5 | E5:3 | F5:2 C5 | D5:2 B4 | C5 B4 G4 | A4:3') },
  { name: 'Czarny bór', bpm: 52, a: sec('Am F Dm Em Am C Em Am', 'E4:2 A4 | C5:2 A4 | F4 A4 D5 | B4:3 | C5:2 E5 | G4:3 | B4 G4 E4 | A4:3'),
    b: sec('F G Am Am Dm Am E E', 'A4 C5 F5 | D5:3 | E5:2 C5 | A4:3 | D5:2 F4 | E4 A4 C5 | B4:3 | G#4:3') },
  { name: 'Dwa księżyce', bpm: 66, a: sec('Em C G D Em C D Em', 'B4:2 E5 | G5:2 E5 | D5:2 B4 | A4:3 | G4 B4 E5 | E5:2 C5 | D5 F#5 A4 | B4:3'),
    b: sec('C G Am Em C D Em Em', 'E5 G5 E5 | D5:3 | C5:2 A4 | B4:3 | G4 C5 E5 | F#5:2 D5 | E5 B4 G4 | E4:3') },
  { name: 'Cicha karczma', bpm: 56, a: sec('C Am F G C Em F C', 'E4:2 G4 | A4:3 | C5:2 A4 | B4:3 | C5 E5 G4 | B4:2 G4 | A4 F4 A4 | C5:3'),
    b: sec('Am Em F C Dm Am G G', 'E5:2 C5 | B4:3 | A4 C5 F5 | E5:3 | D5:2 A4 | C5:2 E4 | D5 B4 G4 | G4:3') },
  { name: 'Zasłona', bpm: 46, a: sec('Bm G Em A Bm D A Bm', 'F#4:3 | G4:2 B4 | E5:3 | C#5:3 | D5:2 F#4 | A4:3 | E4 A4 C#5 | B4:3'),
    b: sec('G D Em Bm G A Bm Bm', 'D5:3 | A4:2 F#4 | G4 B4 E5 | D5:3 | B4:2 G4 | A4 C#5 E5 | D5:2 B4 | B4:3') },
  { name: 'Nocna straż', bpm: 58, a: sec('Dm F C Dm A# F A Dm', 'D4 F4 A4 | C5:3 | G4 C5 E5 | D5:3 | D5:2 A#4 | A4:2 C5 | C#5:2 E5 | D5:3'),
    b: sec('F C Dm Am A# C A A', 'A4:2 F4 | G4:3 | A4 D5 F5 | E5:3 | F5:2 D5 | E5:2 C5 | C#5 B4 A4 | A4:3') },
];

// akompaniament harfy w jednym takcie (3 albo 4 ćwierćnuty)
function harpBar(ev, t, ch, beat, vol, comp, beats = 3) {
  const c = CH[ch];
  const put = (at, m, dur, v) => ev.push({ at: at + Math.random() * 0.012, inst: 'harp', m, dur, rel: .8, vol: v, pan: .25 });
  if (comp === 'walc') {                    // bas i przytupy
    for (let k = 0; k < beats; k++) {
      if (k === 0 || (beats === 4 && k === 2)) put(t + k * beat, c[k ? 1 : 0], 1.2, vol * 1.2);
      else c.slice(1).forEach((m, j) => put(t + k * beat + j * .012, m, .5, vol * .45));
    }
  } else if (comp === 'rolka') { c.forEach((m, i) => put(t + i * .07, m, beats * beat, vol * (i ? .8 : 1.1))); put(t + (beats - 1) * beat, c[2], beat, vol * .6); }
  else if (comp === 'ballada') { put(t, c[0], beats * beat, vol * 1.15); [c[2], c[3], c[1]].forEach((m, i) => put(t + (i + .5) * beat * (beats === 4 ? 1.1 : .8), m, 1.4, vol * .7)); }
  else (beats === 4 ? [0, 1, 2, 3, 2, 1, 2, 1] : [0, 1, 2, 3, 2, 1]).forEach((k, i) => put(t + i * beat / 2, c[k], 1.6, vol * (i ? 1 : 1.25)));
}

function day(song) {
  const ev = [], beat = 60 / song.bpm, beats = song.beats || 3, bar = beats * beat;
  let t = 0;
  for (const ch of [song.a.chords[0], song.a.chords[song.a.chords.length - 1]]) { harpBar(ev, t, ch, beat, .18, song.comp, beats); t += bar; }
  [song.a, song.a, song.b, song.a].forEach((part, rep) => {
    // powtórka i finał z wiolonczelą; w środku prowadzenie przejmuje drugi instrument
    const lead = rep === 2 ? (song.lead === 'recorder' ? 'harp' : 'recorder') : song.lead;
    part.bars.forEach((mel, i) => {
      const ch = part.chords[i];
      harpBar(ev, t, ch, beat, .19, song.comp, beats);
      if (rep === 1 || rep === 3) ev.push({ at: t, inst: 'cello', m: CH[ch][0], dur: bar, att: .35, rel: .7, vol: .15, pan: -.3 });
      if (song.drum && rep > 0) for (let k = 0; k < beats; k++) ev.push({ at: t + k * beat, inst: 'drum', m: k ? 'tapm' : 'mute', dur: 1, rel: .1, vol: k ? .045 : .08, pan: -.2 });
      let u = t;
      for (const [m, l] of mel) {
        if (lead === 'recorder') ev.push({ at: u + Math.random() * 0.015, inst: lead, m, dur: l * beat * .95, att: .04, rel: .18, vol: .19, pan: -.1 });
        else ev.push({ at: u, inst: lead, m, dur: l * beat + .6, rel: .9, vol: lead === 'harp' ? .22 : .19, pan: -.1 });
        u += l * beat;
      }
      t += bar;
    });
  });
  const last = song.a.chords[song.a.chords.length - 1];
  CH[last].forEach((m, i) => ev.push({ at: t + i * .05, inst: 'harp', m: m + 12, dur: 2.8, rel: 1.5, vol: .16, pan: .2 }));
  return { events: ev, length: t + 4 };
}

// Noc: wiolonczela oktawę niżej i rzadka harfa
function night(song) {
  const ev = [], beat = 60 / song.bpm, bar = 3 * beat;
  let t = 0;
  [song.a, song.b, song.a].forEach((part) => part.bars.forEach((mel, i) => {
    const c = CH[part.chords[i]];
    ev.push({ at: t, inst: 'harp', m: c[0], dur: 2.4, rel: 1.2, vol: .2, pan: .3 });
    ev.push({ at: t + beat * 1.5, inst: 'harp', m: c[2], dur: 2, rel: 1.2, vol: .11, pan: .3 });
    ev.push({ at: t, inst: 'cello', m: c[0] > 47 ? c[0] - 12 : c[0], dur: bar, att: .8, rel: 1, vol: .09, pan: -.4 });
    let u = t;
    for (const [m, l] of mel) { ev.push({ at: u, inst: 'cello', m: m - 12, dur: l * beat, att: .12, rel: .35, vol: .26 }); u += l * beat; }
    t += bar;
  }));
  return { events: ev, length: t + 4 };
}

// ---------- tawerna: trzy skoczne melodie 6/8 (ósemki), własne; grajek robi między nimi przerwy ----------
const CHT = { D: [50, 57, 62, 66], G: [43, 55, 59, 62], A: [45, 57, 61, 64], C: [48, 55, 60, 64], Em: [40, 52, 55, 59] };
export const TUNES = [
  { chords: ['D', 'D', 'G', 'D', 'D', 'C', 'G', 'D'], bars: [
    [74, 0, 78, 81, 0, 78], [74, 0, 78, 81, 83, 81], [79, 0, 78, 79, 0, 83], [81, 0, 78, 74, 0, 0],
    [74, 0, 78, 81, 0, 83], [79, 0, 76, 72, 74, 76], [79, 78, 76, 74, 0, 71], [74, 0, 0, 74, 0, 0]] },
  { chords: ['G', 'C', 'G', 'D', 'G', 'C', 'D', 'G'], bars: [
    [79, 0, 74, 71, 0, 74], [72, 76, 79, 76, 0, 72], [71, 74, 79, 83, 0, 79], [81, 0, 78, 74, 0, 0],
    [79, 81, 83, 79, 0, 74], [76, 0, 79, 84, 0, 79], [81, 78, 74, 76, 78, 81], [79, 0, 0, 79, 0, 0]] },
  { chords: ['Em', 'D', 'Em', 'D', 'G', 'D', 'C', 'D'], bars: [
    [76, 0, 79, 83, 0, 79], [78, 0, 74, 78, 81, 78], [76, 79, 83, 88, 0, 83], [81, 0, 78, 74, 0, 0],
    [83, 0, 79, 74, 0, 79], [81, 0, 78, 74, 76, 78], [79, 0, 76, 72, 0, 76], [78, 0, 74, 74, 0, 0]] },
  { chords: ['C', 'G', 'C', 'G', 'C', 'G', 'G', 'C'], bars: [
    [76, 0, 72, 76, 79, 76], [74, 0, 71, 74, 79, 74], [76, 77, 79, 84, 0, 79], [79, 0, 74, 71, 0, 0],
    [84, 0, 79, 76, 0, 79], [83, 0, 79, 74, 76, 74], [71, 74, 79, 83, 81, 79], [84, 0, 0, 72, 0, 0]] },
  { chords: ['D', 'G', 'D', 'A', 'D', 'G', 'A', 'D'], bars: [
    [69, 74, 78, 81, 0, 78], [79, 83, 79, 74, 0, 79], [78, 81, 78, 74, 78, 81], [76, 0, 73, 69, 0, 73],
    [74, 0, 74, 78, 0, 81], [83, 0, 79, 86, 0, 83], [81, 0, 76, 73, 76, 79], [78, 0, 74, 74, 0, 0]] },
  { chords: ['Em', 'G', 'D', 'Em', 'Em', 'G', 'D', 'Em'], bars: [
    [71, 0, 76, 76, 79, 76], [79, 0, 83, 79, 0, 74], [78, 81, 78, 74, 0, 69], [71, 76, 79, 76, 0, 0],
    [83, 0, 79, 76, 0, 79], [86, 0, 83, 79, 81, 83], [81, 0, 78, 74, 78, 81], [76, 0, 0, 76, 0, 0]] },
];

function tavern(n) {
  const ev = [], tune = TUNES[n % TUNES.length], e = 0.19;
  let t = 0;
  const drum = (at, m, vol) => ev.push({ at, inst: 'drum', m, dur: 1, rel: .1, vol, pan: -.2 });
  for (let rep = -1; rep < 3; rep++) {                 // -1: dwa takty wstępu, potem trzy razy całość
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

// Losowa kolejność bez powtórek: „worek” z numerami zapamiętany między uruchomieniami gry,
// więc każdy start to inny utwór, a żaden nie wraca, póki nie zabrzmią pozostałe.
const mem = {};
export function draw(kind, count) {
  const key = 'vaeldor.mus.' + kind;
  let st = mem[kind];
  if (!st) { try { st = JSON.parse(localStorage.getItem(key)); } catch { /* od nowa */ } }
  if (!st || !Array.isArray(st.bag)) st = { bag: [], last: -1 };
  if (st.n !== count) { st.bag = []; st.n = count; }      // doszły nowe utwory: od razu wchodzą do puli
  st.bag = st.bag.filter((i) => i < count);
  if (!st.bag.length) {
    st.bag = [...Array(count).keys()].sort(() => Math.random() - .5);
    if (count > 1 && st.bag[0] === st.last) st.bag.push(st.bag.shift());
  }
  st.last = st.bag.shift();
  mem[kind] = st;
  try { localStorage.setItem(key, JSON.stringify(st)); } catch { /* bez pamięci też gra */ }
  return st.last;
}

// kind: 'day' | 'night' | 'tavern' | 'combat'; n: który to raz z rzędu (potrzebny tylko pętli walki)
export function piece(kind, n) {
  const p = kind === 'night' ? night(NIGHT[draw(kind, NIGHT.length)]) : kind === 'tavern' ? tavern(draw(kind, TUNES.length))
    : kind === 'combat' ? combat(n) : day(DAY[draw('day', DAY.length)]);
  p.events.sort((a, b) => a.at - b.at);
  return p;
}

// cisza między powrotami motywu (słychać wtedy tylko świat)
export const gapAfter = (kind) => (kind === 'combat' ? 0 : kind === 'tavern' ? 7 + Math.random() * 9 : kind === 'night' ? 24 + Math.random() * 16 : 14 + Math.random() * 12);
