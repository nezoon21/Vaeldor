// Odgłosy otoczenia syntezowane w WebAudio (bez plików, bez licencji do podawania).
// Warstwy ciągłe (wiatr, deszcz, szmer tawerny, ogień) i zdarzenia losowe (świerszcze, ptaki, trzask drewna, kufle, miech, sowa).
// Wszystko idzie na szynę „amb” z sfx.js, więc słucha suwaka „Otoczenie” w menu.
import { audioCtx, bus, getVol } from '../ui/sfx.js';

// Ciągłe tło na dworze (nagranie bryzy) wyłączone na prośbę właściciela: szeleściło i zagłuszało resztę. 0.2 = włączone.
const BREEZE = 0;

const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

let noiseBufs = null;
function buffers(c) {
  if (noiseBufs) return noiseBufs;
  const len = c.sampleRate * 4;
  const mk = (fn) => { const b = c.createBuffer(1, len, c.sampleRate); const d = b.getChannelData(0); fn(d); return b; };
  noiseBufs = {
    white: mk((d) => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }),
    brown: mk((d) => { let l = 0; for (let i = 0; i < d.length; i++) { l = (l + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.5; } }),
  };
  noiseBufs.breeze = breeze(c);      // długi brązowy szum: pomruk ognia
  return noiseBufs;
}

// Długa (48 s) pętla brązowego szumu, z przenikaniem na szwie, żeby nie było słychać powtórek
function breeze(c) {
  const len = c.sampleRate * 48, fade = c.sampleRate * 4;
  const raw = new Float32Array(len + fade);
  for (let i = 0, l = 0; i < raw.length; i++) { l = (l + 0.02 * (Math.random() * 2 - 1)) / 1.02; raw[i] = l * 3.5; }
  const b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
  d.set(raw.subarray(0, len));
  for (let i = 0; i < fade; i++) { const k = (i / fade) * Math.PI / 2; d[i] = raw[i] * Math.sin(k) + raw[len + i] * Math.cos(k); }
  return b;
}

// Ciągła pętla szumu: źródło -> filtry -> gain. set() wygładza głośność, żeby nie trzaskało.
class Layer {
  constructor(c, kind, filters, out) {
    this.c = c;
    this.src = c.createBufferSource();
    this.src.buffer = buffers(c)[kind]; this.src.loop = true;
    this.src.start(0, Math.random() * 3);
    this.nodes = filters.map((f) => { const n = c.createBiquadFilter(); n.type = f[0]; n.frequency.value = f[1]; n.Q.value = f[2] ?? 0.7; return n; });
    this.gain = c.createGain(); this.gain.gain.value = 0;
    let node = this.src;
    for (const n of this.nodes) node = node.connect(n);
    node.connect(this.gain).connect(out);
  }
  set(level, freq, tau = 0.6) {
    const t = this.c.currentTime;
    this.gain.gain.setTargetAtTime(level, t, tau);
    if (freq !== undefined) this.nodes[0].frequency.setTargetAtTime(freq, t, tau);
  }
}

// Numer wersji dźwięku widoczny w menu: pozwala sprawdzić, czy gra w przeglądarce ma najnowszy kod
export const AMB_VER = 7;

export class Ambience {
  // ciągłe warstwy, które właśnie grają (do podglądu w menu „Dźwięk”)
  playing() {
    const names = { wind: 'bryza', rain: 'deszcz', fire: 'ogień', crowd: 'gwar' };
    const on = Object.keys(names).filter((k) => (this.lvl[k] || 0) > 0.001).map((k) => names[k]);
    return `v${AMB_VER} · szum w tle: ${on.join(', ') || 'brak'}`;
  }

  constructor() {
    this.ready = false;
    this.ev = {};          // liczniki zdarzeń losowych
    this.lvl = {};         // ostatnio ustawione poziomy (do testów)
    this.out = null;
  }

  init() {
    const c = audioCtx();
    if (!c) return false;
    this.c = c;
    this.out = bus('amb');
    const o = this.out;
    // bryza: nagranie (CREDITS.md); gdy się nie wczyta, po prostu jej nie ma
    this.breezeGain = c.createGain(); this.breezeGain.gain.value = 0; this.breezeGain.connect(o);
    this.breezeBuf = null; this.breezeNext = 0;
    if (BREEZE) fetch('assets/audio/breeze.m4a').then((r) => r.arrayBuffer()).then((d) => c.decodeAudioData(d))
      .then((b) => { this.breezeBuf = b; }).catch((e) => console.warn('brak nagrania bryzy', e));
    this.rain = new Layer(c, 'white', [['highpass', 900, 0.5], ['lowpass', 4000, 0.5]], o);
    this.rumble = new Layer(c, 'breeze', [['lowpass', 220, 0.7]], o);       // niski pomruk ognia
    this.murmur = new Layer(c, 'white', [['bandpass', 420, 1.3], ['lowpass', 1100, 0.7]], o);   // gwar rozmów
    // gwar „oddycha”: powolna fala głośności. Osobny mnożnik ZA poziomem warstwy, żeby przy poziomie 0 była cisza
    // (fala dodana wprost do gain.gain grała szum wszędzie, także na dworze).
    const wobble = c.createGain(); this.murmur.gain.disconnect(); this.murmur.gain.connect(wobble).connect(o);
    const lfo = c.createOscillator(), lg = c.createGain();
    lfo.frequency.value = 0.09; lg.gain.value = 0.12; lfo.connect(lg); lg.connect(wobble.gain); lfo.start();
    this.ready = true;
    return true;
  }

  // losowe kawałki nagrania zachodzące na siebie, żeby nie było słychać pętli
  breezeTick(level) {
    const c = this.c, t = c.currentTime, buf = this.breezeBuf;
    this.breezeGain.gain.setTargetAtTime(level, t, 2);
    if (!buf || level <= 0 || t + 0.5 < this.breezeNext) return;
    const len = rnd(9, 14), fade = 3, at = Math.max(t, this.breezeNext);
    const src = c.createBufferSource(), g = c.createGain();
    src.buffer = buf;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(1, at + fade);
    g.gain.setValueAtTime(1, at + len - fade);
    g.gain.linearRampToValueAtTime(0, at + len);
    src.connect(g).connect(this.breezeGain);
    src.start(at, rnd(0, Math.max(0, buf.duration - len)), len);
    this.breezeNext = at + len - fade;
  }

  // ---------- zdarzenia pojedyncze ----------
  _out(pan = 0) {
    const c = this.c;
    if (!c.createStereoPanner) return this.out;
    const p = c.createStereoPanner(); p.pan.value = pan; p.connect(this.out);
    return p;
  }
  _tone(freq, dur, type, peak, when = 0, slide = 1, pan = 0) {
    const c = this.c, t0 = c.currentTime + when;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slide !== 1) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + Math.min(0.02, dur / 3));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(this._out(pan));
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
  _burst(dur, freq, q, peak, when = 0, pan = 0) {
    const c = this.c, t0 = c.currentTime + when;
    const s = c.createBufferSource(); s.buffer = buffers(c).white;
    const f = c.createBiquadFilter(), g = c.createGain();
    f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f).connect(g).connect(this._out(pan));
    s.start(t0, Math.random() * 3, dur + 0.05);
  }

  bird(near) {
    const pan = rnd(-0.8, 0.8), base = rnd(2400, 4600), v = near ? 0.05 : 0.025;
    const kind = Math.floor(rnd(0, 3));
    if (kind === 0) {                                  // trel: seria szybkich dźwięków
      const n = Math.floor(rnd(3, 7));
      for (let i = 0; i < n; i++) this._tone(base * rnd(0.9, 1.15), 0.07, 'sine', v, i * 0.085, rnd(0.8, 1.3), pan);
    } else if (kind === 1) {                           // gwizd w górę lub w dół
      this._tone(base * 0.8, 0.22, 'sine', v, 0, rnd(1.4, 1.9), pan);
      if (Math.random() < 0.6) this._tone(base * 1.3, 0.15, 'sine', v * 0.8, 0.28, 0.7, pan);
    } else {                                           // dwa krótkie „ćwir-ćwir”
      this._tone(base, 0.09, 'triangle', v, 0, 1.25, pan);
      this._tone(base * 1.1, 0.09, 'triangle', v, 0.16, 1.25, pan);
    }
  }
  chirp() {                                           // świerszcz: trzy krótkie, ciche dźwięki
    const pan = rnd(-0.8, 0.8), f = rnd(3900, 4400);
    for (let i = 0; i < 3; i++) this._tone(f, 0.035, 'sine', 0.008, i * 0.06, 1, pan);
  }
  owl() {
    const pan = rnd(-0.7, 0.7);
    this._tone(420, 0.35, 'sine', 0.05, 0, 0.9, pan);
    this._tone(350, 0.6, 'sine', 0.05, 0.5, 0.88, pan);
  }
  crackle(power = 1) {                                // trzask polana
    this._burst(rnd(0.012, 0.04), rnd(1500, 4200), rnd(0.8, 2), rnd(0.03, 0.09) * power, 0, rnd(-0.5, 0.5));
    if (Math.random() < 0.3) this._burst(rnd(0.01, 0.025), rnd(3000, 6000), 1, 0.04 * power, rnd(0.02, 0.08));
  }
  voice(level) {                                      // pojedyncza „sylaba” rozmowy, bez słów
    const c = this.c, t0 = c.currentTime, dur = rnd(0.12, 0.28);
    const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
    o.type = 'sawtooth';
    const f0 = rnd(95, 210);
    o.frequency.setValueAtTime(f0, t0); o.frequency.linearRampToValueAtTime(f0 * rnd(0.85, 1.2), t0 + dur);
    f.type = 'bandpass'; f.frequency.value = rnd(450, 1200); f.Q.value = 3;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(level, t0 + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(f).connect(g).connect(this._out(rnd(-0.8, 0.8)));
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
  clink() {                                           // stuknięcie kufli
    const p = rnd(-0.6, 0.6), f = rnd(2300, 3100);
    this._tone(f, 0.12, 'triangle', 0.025, 0, 1, p);
    this._tone(f * 1.51, 0.08, 'sine', 0.015, 0, 1, p);
    this._burst(0.03, 4500, 2, 0.02, 0, p);
  }
  laugh() {                                           // salwa śmiechu: kilka krótkich sylab
    const n = Math.floor(rnd(3, 6));
    for (let i = 0; i < n; i++) setTimeout(() => { if (this.ready) this.voice(0.035); }, i * 140);
  }
  bellows() {                                         // miech w kuźni
    const c = this.c, t0 = c.currentTime;
    const s = c.createBufferSource(); s.buffer = buffers(c).white;
    const f = c.createBiquadFilter(), g = c.createGain();
    f.type = 'bandpass'; f.frequency.setValueAtTime(500, t0); f.frequency.linearRampToValueAtTime(1100, t0 + 0.7); f.Q.value = 0.6;
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(0.07, t0 + 0.45); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.1);
    s.connect(f).connect(g).connect(this.out); s.start(t0, 0, 1.2);
  }
  distantHammer() {
    this._tone(1480, 0.5, 'triangle', 0.012, 0, 1, 0.4);
    this._tone(2210, 0.35, 'sine', 0.008, 0.01, 1, 0.4);
  }
  thunder(when, level) {                              // trzask i dwa przewalające się pomruki
    const pan = rnd(-0.6, 0.6);
    this._burst(0.18, rnd(700, 1100), 0.6, 0.12 * level, when, pan);
    this._burst(1.6, rnd(120, 170), 0.7, 0.5 * level, when + 0.08, pan);
    this._burst(2.4, rnd(60, 90), 0.8, 0.45 * level, when + 0.5, -pan);
  }
  creak() {                                           // skrzypnięcie belek
    this._tone(rnd(110, 170), 0.35, 'sawtooth', 0.012, 0, rnd(0.8, 1.2));
  }

  _chance(key, dt, ratePerSec) {                      // zdarzenie Poissona
    return Math.random() < 1 - Math.exp(-ratePerSec * dt);
  }

  // s: { mapId, indoor, weather, dark, season }
  update(dt, s) {
    if (!this.ready) { if (!this.init()) return; }
    const c = this.c;
    if (c.state !== 'running') return;
    dt = Math.min(dt, 0.1);
    const w = s.weather;
    const out = s.indoor ? 0 : 1;
    const isTavern = s.mapId === 'tavern_interior';
    const isForge = s.mapId === 'forge_interior';
    const isRoom = s.mapId.startsWith('tavern_room') || s.mapId === 'tavern_hall';
    const night = s.dark;
    const wind = clamp(w.strength, 0, 1.6), rain = clamp(w.rain);

    // wiatr: na zewnątrz pełny, w środku przytłumiony przez ściany
    const wm = getVol('wind') * 2;                   // suwak „Wiatr i pogoda”: 5 = jak domyślnie, 10 = dwa razy głośniej
    // bardzo powolne falowanie: co kilkadziesiąt sekund trochę inna siła, dochodzi do niej niezauważalnie
    this.swellT = (this.swellT ?? 0) - dt;
    if (this.swellT <= 0) { this.swellT = rnd(20, 40); this.swell = rnd(0.85, 1.1); }
    // zamiast syntetycznego wiatru: prawdziwe nagranie bryzy z ptakami, tylko w dzień na zewnątrz bez ulewy
    const breeze = out * (1 - clamp((night - 0.3) / 0.3)) * (1 - clamp(rain * 2)) * BREEZE * wm;
    this.breezeTick(breeze);
    // deszcz: w środku tylko stłumiony szum o dachu
    this.rain.set((out ? 0.04 * rain : 0.015 * rain) * wm, out ? 1400 : 600, 0.8);
    // grzmot chwilę po błysku (weather.strikes rośnie przy każdej błyskawicy)
    if (this.strikes !== undefined && w.strikes > this.strikes) this.thunder(rnd(0.4, 1.6), (out ? 1 : 0.45) * wm);
    this.strikes = w.strikes;
    // niski pomruk ognia: tawerna (kominek), kuźnia (palenisko), chaty i sklep ciszej
    const fire = s.indoor ? (isTavern ? 0.035 : isForge ? 0.08 : isRoom ? 0.01 : 0.02) : 0;
    this.rumble.set(fire, undefined, 0.8);
    // gwar: tylko w tawernie, głośniej wieczorem
    const crowd = isTavern ? 0.025 + 0.025 * clamp((night - 0.3) / 0.7) : 0;
    const bazaar = out && s.mapId === 'hollowmere' ? 0.035 * (s.market || 0) : 0;      // gwar targu
    this.murmur.set(crowd + bazaar, undefined, 1.0);
    // świerszcze: ciepła noc na zewnątrz bez deszczu
    const warm = s.season === 'summer' ? 1 : s.season === 'spring' || s.season === 'autumn' ? 0.55 : 0;
    const crick = out * clamp((night - 0.55) / 0.35) * warm * (1 - clamp(rain * 3)) * (1 - clamp(wind - 0.5));

    this.lvl = { wind: breeze, rain: (out ? 0.04 * rain : 0.015 * rain) * wm, fire, crowd: crowd + bazaar, crick };

    // ---- zdarzenia ----
    const day = 1 - clamp((night - 0.2) / 0.5);
    if (out) {
      if (crick > 0.05 && this._chance('cricket', dt, 0.16 * crick)) this.chirp();   // średnio raz na 6 s
      const birdRate = day * (1 - clamp(rain * 2.5)) * (1 - clamp(wind - 0.6)) * (s.season === 'winter' ? 0.15 : 1) * (1 - clamp(w.fog * 0.4)) * 0.5;
      if (this._chance('bird', dt, birdRate)) this.bird(Math.random() < 0.3);
      if (night > 0.7 && rain < 0.2 && this._chance('owl', dt, 0.03)) this.owl();
      if (day > 0.5 && rain < 0.3 && s.mapId === 'hollowmere' && this._chance('hammer', dt, 0.045)) this.distantHammer();   // kuźnia w oddali
    }
    if (s.indoor) {
      if (isTavern) {
        if (this._chance('crack', dt, 2.2)) this.crackle(0.9);
        if (this._chance('voice', dt, 0.25 + night * 0.35)) this.voice(0.012);
        if (this._chance('clink', dt, 0.12 + night * 0.12)) this.clink();
        if (this._chance('laugh', dt, 0.035 + night * 0.05)) this.laugh();
        if (this._chance('creak', dt, 0.03)) this.creak();
      } else if (isForge) {
        if (this._chance('crack', dt, 3)) this.crackle(1.1);
        if (this._chance('bellows', dt, 0.07)) this.bellows();
      } else if (!isRoom) {
        if (this._chance('crack', dt, 1.3)) this.crackle(0.6);
        if (this._chance('creak', dt, 0.02)) this.creak();
      } else if (this._chance('creak', dt, 0.015)) this.creak();
      if (rain > 0.3 && this._chance('drip', dt, 1.5 * rain)) this._tone(rnd(900, 1500), 0.05, 'sine', 0.006, 0, 0.6, rnd(-0.5, 0.5));
    }
  }
}
