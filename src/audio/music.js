// Muzyka generowana w WebAudio (oryginalna, bez próbek): spokojny średniowieczny motyw Hollowmere w modzie dorycki (D).
// Dzień i noc: motyw „Pieśń Hollowmere” z nagrań (theme.js); poniższa synteza to tawerna oraz zapas, gdy nagrania się nie wczytają.
// Melodia składa się z krótkich motywów budowanych względem akordu, więc zawsze pasuje do harmonii, a każdy przebieg brzmi trochę inaczej.
import { audioCtx, bus } from '../ui/sfx.js';
import { getBank, playSample, piece, gapAfter } from './theme.js';

const SCALE = [0, 2, 3, 5, 7, 9, 10];                   // D dorycki od D
const midi = (deg) => 62 + 12 * Math.floor(deg / 7) + SCALE[((deg % 7) + 7) % 7];
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const rnd = (a, b) => a + Math.random() * (b - a);
const pickOf = (a) => a[Math.floor(Math.random() * a.length)];

// progresje: korzenie akordów (stopnie skali): Dm, C, G, Dm itd. Akord = korzeń, +2, +4
const PROGS = [
  [0, -1, 3, 0], [0, 2, -1, 0], [0, 4, -1, 3], [0, -1, 0, 4], [0, 3, -1, 0], [0, 5, 3, 0],
];
const RHYTHMS = {
  day: [[4, 2, 2], [2, 2, 4], [3, 1, 2, 2], [2, 2, 2, 2], [6, 2], [4, 4], [2, 1, 1, 4], [3, 1, 4], [2, 2, 3, 1]],
  night: [[8], [4, 4], [6, 2], [4, 2, 2], [2, 6], [4, 3, 1]],
  tavern: [[2, 1, 1, 2, 1, 1], [1, 1, 2, 2, 2], [2, 2, 1, 1, 2], [3, 1, 2, 2], [1, 1, 1, 1, 2, 2], [2, 1, 1, 4]],
};
const MODE = {
  day: { bpm: 86, level: 0.8, rest: [2, 3], melodyP: 0.9, pad: 0.018 },
  night: { bpm: 56, level: 0.85, rest: [4, 6], melodyP: 0.6, pad: 0.05 },
  tavern: { bpm: 118, level: 0.75, rest: [0, 0], melodyP: 1, pad: 0 },
  combat: { bpm: 132, level: 0.85, rest: [0, 0], melodyP: 1, pad: 0 },
};

function impulse(c, secs, decay) {
  const len = Math.floor(c.sampleRate * secs), b = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
  }
  return b;
}

export class Music {
  constructor() {
    this.ready = false;
    this.mode = null; this.want = 'day';
    this.fade = 0; this.fadeAt = 0;
    this.level = 0; this.muffle = 0;
    this.nextT = 0; this.stepN = 0; this.bar = 0;
    this.section = null; this.restLeft = 0;
    this.notes = 0;                // licznik zagranych nut (do testów)
    this.lastLevel = 0;
    this.bank = null; this.bankFailed = false;   // nagrania motywu (theme.js)
    this.queue = null; this.qi = 0; this.pieceT = 0; this.pieces = 0;
  }

  init() {
    const c = audioCtx();
    if (!c) return false;
    this.c = c;
    this.out = c.createGain();            // wspólny wejściowy dla głosów
    this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 18000; this.lp.Q.value = 0.5;
    this.master = c.createGain(); this.master.gain.value = 0;
    this.rev = c.createConvolver(); this.rev.buffer = impulse(c, 2.8, 2.4);
    this.revSend = c.createGain(); this.revSend.gain.value = 0.35;
    const wet = c.createGain(); wet.gain.value = 0.9;
    this.out.connect(this.lp);
    this.out.connect(this.revSend).connect(this.rev).connect(wet).connect(this.lp);
    this.lp.connect(this.master).connect(bus('music'));
    // pad: spokojny bourdon D i A
    this.padGain = c.createGain(); this.padGain.gain.value = 0;
    const padLp = c.createBiquadFilter(); padLp.type = 'lowpass'; padLp.frequency.value = 520;
    [[38, 0], [38, 6], [45, -5], [50, 4]].forEach(([m, det]) => {
      const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = hz(m); o.detune.value = det;
      o.connect(padLp); o.start();
    });
    padLp.connect(this.padGain);
    this.padGain.connect(this.out);
    getBank(c).then((b) => { this.bank = b; }).catch((e) => { this.bankFailed = true; console.warn('muzyka: brak nagrań, gra syntezator', e); });
    this.ready = true;
    return true;
  }

  // ---------- głosy ----------
  pluck(m, t, dur, vol, pan = 0) {                // lutnia: krótki, ciepły szarpnięty dźwięk
    const c = this.c, f = hz(m);
    const o = c.createOscillator(), o2 = c.createOscillator(), flt = c.createBiquadFilter(), g = c.createGain();
    o.type = 'triangle'; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 2;
    const g2 = c.createGain(); g2.gain.value = 0.25;
    flt.type = 'lowpass'; flt.frequency.setValueAtTime(Math.min(5200, f * 6), t); flt.frequency.exponentialRampToValueAtTime(Math.max(400, f * 1.4), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(flt); o2.connect(g2).connect(flt);
    flt.connect(g);
    this._send(g, pan);
    o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
    this.notes++;
  }
  flute(m, t, dur, vol, pan = 0) {                // flet: sinus z lekkim wibrato i oddechem
    const c = this.c, f = hz(m);
    const o = c.createOscillator(), g = c.createGain(), v = c.createOscillator(), vg = c.createGain();
    o.type = 'sine'; o.frequency.value = f;
    v.frequency.value = 5.2; vg.gain.value = f * 0.004; v.connect(vg).connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.07);
    g.gain.setTargetAtTime(vol * 0.7, t + 0.1, 0.2);
    g.gain.setTargetAtTime(0.0001, t + dur * 0.85, 0.07);
    const o2 = c.createOscillator(), g2 = c.createGain();             // alikwot
    o2.type = 'sine'; o2.frequency.value = f * 2; g2.gain.value = 0.12;
    o.connect(g); o2.connect(g2).connect(g);
    this._send(g, pan);
    o.start(t); o2.start(t); v.start(t); o.stop(t + dur + 0.4); o2.stop(t + dur + 0.4); v.stop(t + dur + 0.4);
    this.notes++;
  }
  fiddle(m, t, dur, vol, pan = 0) {               // skrzypce tawerniane: piła przez filtr, szybki atak
    const c = this.c, f = hz(m);
    const o = c.createOscillator(), flt = c.createBiquadFilter(), g = c.createGain(), v = c.createOscillator(), vg = c.createGain();
    o.type = 'sawtooth'; o.frequency.value = f;
    v.frequency.value = 5.8; vg.gain.value = f * 0.006; v.connect(vg).connect(o.frequency);
    flt.type = 'lowpass'; flt.frequency.value = Math.min(3200, f * 4); flt.Q.value = 1.2;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.03);
    g.gain.setTargetAtTime(vol * 0.6, t + 0.05, 0.1);
    g.gain.setTargetAtTime(0.0001, t + dur * 0.9, 0.05);
    o.connect(flt).connect(g);
    this._send(g, pan);
    o.start(t); v.start(t); o.stop(t + dur + 0.3); v.stop(t + dur + 0.3);
    this.notes++;
  }
  _send(node, pan) {
    const c = this.c;
    const to = this.voice || this.out;
    if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; node.connect(p).connect(to); } else node.connect(to);
  }

  // każdy utwór gra przez własny regulator: przy zmianie nastroju stary gaśnie do końca (także długie nuty),
  // więc dwa utwory nigdy nie brzmią naraz
  _newVoice(now) {
    const old = this.voice;
    if (old) { old.gain.setTargetAtTime(0, now, 0.15); setTimeout(() => old.disconnect(), 1500); }
    this.voice = this.c.createGain(); this.voice.connect(this.out);
  }

  // ---------- kompozycja ----------
  _makeSection() {
    const m = this.mode, cfg = MODE[m];
    const prog = pickOf(PROGS), prog2 = Math.random() < 0.5 ? prog : pickOf(PROGS);
    const roots = [...prog, ...prog2];
    // motyw: 2 takty zapisane względem korzenia akordu
    const mkBar = (first) => {
      const rh = pickOf(RHYTHMS[m]); const ev = []; let at = 0, off = pickOf([0, 2, 4, 7]);
      rh.forEach((len, i) => {
        if (i > 0) off = Math.max(0, Math.min(9, off + pickOf([-2, -1, -1, 0, 1, 1, 2])));
        const rest = m === 'night' && Math.random() < 0.22 && i > 0;
        if (!rest && (first || i > 0 || true)) ev.push({ at, len, off });
        at += len;
      });
      return ev;
    };
    const motifA = [mkBar(true), mkBar(false)], motifB = [mkBar(true), mkBar(false)];
    const bars = [motifA[0], motifA[1], motifA[0], motifA[1], motifB[0], motifB[1], motifA[0], motifA[1]].map((b) => b.map((e) => ({ ...e })));
    // zakończenie sekcji: ostatnia nuta na tonice
    const last = bars[7][bars[7].length - 1]; if (last) last.off = 0;
    const lastS = bars[3][bars[3].length - 1]; if (lastS) lastS.off = pickOf([2, 4]);
    return { roots, bars, color: Math.random() };
  }

  _step(t, stepDur) {
    const m = this.mode, cfg = MODE[m];
    if (!this.section) { this.section = this._makeSection(); this.bar = 0; this.restLeft = 0; }
    const stepInBar = this.stepN % 8;
    const bi = this.bar % 8;
    const resting = this.restLeft > 0;
    const root = this.section.roots[bi];
    const sw = m === 'tavern' && stepInBar % 2 === 1 ? stepDur * 0.2 : 0;          // swing tawerny
    const tt = t + sw;
    const chord = [root, root + 2, root + 4];
    const vol = m === 'night' ? 0.8 : 1;

    // bas na początku taktu (w tawernie także na 3 dobie)
    if (stepInBar === 0) this.pluck(midi(root - 7), tt, m === 'night' ? stepDur * 7 : stepDur * 4, 0.1 * vol, -0.15);
    if (m === 'tavern' && stepInBar === 4) this.pluck(midi(root - 7 + 4), tt, stepDur * 2.5, 0.075, -0.15);

    // akompaniament
    if (!resting || m === 'night') {
      if (m === 'day') {
        const pat = [0, 1, 2, 1, 0, 1, 2, 1][stepInBar];
        if (stepInBar > 0) this.pluck(midi(chord[pat] - 7), tt, stepDur * 3, 0.052, 0.12);
      } else if (m === 'night') {
        if (stepInBar === 4) chord.forEach((d, i) => this.pluck(midi(d - 7), tt + i * 0.09, stepDur * 5, 0.045, 0.1));
      } else if (stepInBar === 2 || stepInBar === 6) {                              // uderzenie akordu
        chord.forEach((d, i) => this.pluck(midi(d - 7) + 0, tt + i * 0.018, stepDur * 1.6, 0.04, 0.1));
      }
    }

    // melodia
    if (!resting) {
      const bar = this.section.bars[bi];
      for (const e of bar) {
        if (e.at !== stepInBar) continue;
        if (Math.random() > cfg.melodyP && !(e.at === 0 && bi % 4 === 0)) continue;   // czasem pauza zamiast nuty
        const deg = root + e.off, dur = stepDur * e.len * (m === 'tavern' ? 0.9 : 0.95);
        const n = midi(deg);
        if (m === 'day') this.flute(n, tt, dur, 0.06, -0.1);
        else if (m === 'night') this.pluck(n, tt, Math.max(stepDur * e.len, 2.2), 0.075, -0.1);
        else this.fiddle(n, tt, dur, 0.04, -0.1);
      }
    }

    this.stepN++;
    if (this.stepN % 8 === 0) {
      this.bar++;
      if (resting) this.restLeft--;
      else if (this.bar % 8 === 0) {                                 // koniec sekcji: oddech i nowa sekcja
        this.section = this._makeSection();
        this.restLeft = Math.floor(rnd(cfg.rest[0], cfg.rest[1] + 1));
      }
    }
  }

  // motyw od czasu do czasu: cały utwór, potem długa cisza, w której słychać świat
  _theme(now) {
    if (!this.queue) {
      this.queue = piece(this.mode, this.pieces++); this.qi = 0;
      this.pieceT = Math.max(this.nextT, now + 0.3);
    }
    const ev = this.queue.events;
    while (this.qi < ev.length && this.pieceT + ev[this.qi].at < now + 0.6) {
      const e = ev[this.qi++], t = this.pieceT + e.at;
      if (t < now - 0.2) continue;              // po uśpieniu karty nie nadrabiamy
      playSample(this.c, this.bank, e, Math.max(t, now), this.out, (g, p) => this._send(g, p));
      this.notes++;
    }
    if (this.qi >= ev.length && now > this.pieceT + this.queue.length) {
      const gap = gapAfter(this.mode);
      this.nextT = gap ? now + gap : this.pieceT + this.queue.length;   // walka: pętla bez szwu
      this.queue = null;
    }
  }

  // s: { mode: 'day'|'night'|'tavern', gain: 0..1, muffle: 0..1 }
  update(dt, s) {
    if (!this.ready) { if (!this.init()) return; }
    const c = this.c;
    if (c.state !== 'running') return;
    const now = c.currentTime;

    // zmiana nastroju: wyciszenie, potem start nowego
    if (this.mode === null) { this.mode = s.mode; this.nextT = now + 0.3; this.fade = 1; }
    // wejście i szybkie wyjście: nastrój wrócił, zanim się zmienił, więc gra dalej ten sam utwór
    if (this.switching && s.mode === this.mode) { this.switching = false; this.fade = 1; }
    if (s.mode !== this.mode && !this.switching) { this.switching = true; this.switchAt = now + (s.mode === 'combat' ? 0.4 : 2.4); this.fade = 0; }
    if (this.switching && now >= this.switchAt) {
      this.mode = s.mode; this.switching = false; this._newVoice(now); this.section = null; this.queue = null; this.stepN = 0; this.bar = 0; this.nextT = now + (s.mode === 'combat' ? 0.05 : 0.6); this.fade = 1;
    }

    // zaczyna padać: nie czekamy do końca ciszy między utworami
    const raining = s.rain > 0.15;
    if (raining && !this.raining && !this.queue) this.nextT = Math.min(this.nextT, now + 4);
    this.raining = raining;

    const cfg = MODE[this.mode];
    const target = cfg.level * s.gain * this.fade;
    this.master.gain.setTargetAtTime(target, now, this.fade ? 0.9 : 0.7);
    this.lastLevel = target;
    // tłumienie (muzyka przez ścianę): obniżenie górnego pasma
    this.lp.frequency.setTargetAtTime(18000 - s.muffle * 16800, now, 0.4);
    const themed = !this.bankFailed;
    this.padGain.gain.setTargetAtTime((themed ? 0 : cfg.pad) * (this.fade ? 1 : 0), now, 1.5);

    if (this.switching && this.fade === 0) return;                 // w trakcie wyciszania nie planujemy nowych nut
    if (themed) { if (this.bank) this._theme(now); return; }
    if (!RHYTHMS[this.mode]) return;                           // walka istnieje tylko z nagrań
    const stepDur = 60 / cfg.bpm / 2;
    if (this.nextT < now - 0.5) this.nextT = now + 0.1;            // po uśpieniu karty nie nadrabiamy zaległych nut
    while (this.nextT < now + 0.6) {
      this._step(this.nextT, stepDur);
      this.nextT += stepDur;
    }
  }
}
