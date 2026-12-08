// Pogoda zależna od pory roku. Deterministyczna: stan na 6-godzinny blok wynika z numeru dnia, więc nic nie trzeba zapisywać
// (po wczytaniu gry pogoda jest ta sama). Poziomy płynnie dochodzą do celu, wiatr ma podmuchy.
import { dateOf } from './calendar.js';

export const TYPES = ['clear', 'cloudy', 'rain', 'fog', 'snow', 'windy'];
// Wagi losowania: [clear, cloudy, rain, fog, snow, windy] wg pory roku
const WEIGHTS = {
  spring: [30, 22, 26, 10, 0, 12],
  summer: [52, 18, 14, 3, 0, 13],
  autumn: [18, 24, 28, 18, 0, 12],
  winter: [20, 20, 2, 12, 36, 10],
};
// Wiatr bazowy dla typu pogody
const BASE_WIND = { clear: 0.15, cloudy: 0.3, rain: 0.5, fog: 0.05, snow: 0.35, windy: 1.0 };

const hash = (n) => { let h = (n * 374761393 + 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

function pick(block, season) {
  const w = WEIGHTS[season];
  let r = hash(block) * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < w.length; i++) { r -= w[i]; if (r < 0) return TYPES[i]; }
  return 'clear';
}

// Typ pogody dla bloku (dzień * 4 + ćwiartka doby); 45% szans, że zostaje jak w poprzednim bloku (fronty trwają)
export function weatherFor(day, hour) {
  const block = day * 4 + Math.floor(hour / 6);
  const at = (b) => pick(b, dateOf(Math.floor(b / 4)).season);
  const type = hash(block + 9001) < 0.45 ? at(block - 1) : at(block);
  return { type, power: 0.55 + hash(block + 77) * 0.45, dir: hash(block + 5) < 0.5 ? -1 : 1 };
}

export class Weather {
  constructor() {
    this.rain = 0; this.snow = 0; this.fog = 0; this.cloud = 0; this.wind = 0.15;
    this.dir = 1; this.gust = 0; this.t = 0;
    this.type = 'clear'; this.forced = null;
    this._init = false;
    this.wet = 0; this.cover = 0; this._abs = null;   // wilgoć ziemi (kałuże) i śnieg zalegający na ziemi, 0..1
  }

  force(type) { this.forced = type; }

  // Ziemia pamięta pogodę: deszcz zalewa ścieżki (kałuże), potem wysychają; śnieg zostaje i topnieje zależnie od pory roku
  _ground(type, power, dMin, season) {
    if (type === 'rain') this.wet = Math.min(1, this.wet + dMin / 25 * power);
    else this.wet = Math.max(0, this.wet - dMin / (type === 'fog' ? 240 : type === 'cloudy' ? 180 : 110));
    if (type === 'snow') this.cover = Math.min(1, this.cover + dMin / 90 * power);
    else {
      const melt = { winter: 1800, autumn: 420, spring: 300, summer: 120 }[season] / (type === 'clear' ? 1.3 : 1);
      this.cover = Math.max(0, this.cover - dMin / melt - (type === 'rain' ? dMin / 90 : 0));
    }
  }
  _groundTick(time) {
    const abs = time.day * 1440 + time.minutes;
    if (this._abs === null) {                       // pierwsze wczytanie: odtwórz ostatnie 24 h z kalendarza
      this.wet = 0; this.cover = 0;
      for (let t = abs - 1440; t < abs; t += 30) {
        const d = Math.max(1, Math.floor(t / 1440)), w = weatherFor(d, (t % 1440 + 1440) % 1440 / 60);
        this._ground(w.type, w.power, 30, dateOf(d).season);
      }
    } else {
      let left = Math.max(0, Math.min(720, abs - this._abs));
      while (left > 0) {
        const step = Math.min(30, left), t = abs - left;
        const d = Math.max(1, Math.floor(t / 1440)), w = this.forced ? { type: this.forced, power: 0.9 } : weatherFor(d, (t % 1440) / 60);
        this._ground(w.type, w.power, step, dateOf(d).season);
        left -= step;
      }
    }
    this._abs = abs;
  }

  update(dt, time) {
    this.t += dt;
    this._groundTick(time);
    const w = this.forced ? { type: this.forced, power: 0.9, dir: this.dir } : weatherFor(time.day, time.hour);
    this.type = w.type;
    this.dir = w.dir;
    const p = w.power;
    const target = {
      rain: w.type === 'rain' ? p : 0,
      snow: w.type === 'snow' ? p : 0,
      fog: w.type === 'fog' ? p : 0,
      cloud: w.type === 'cloudy' ? p : w.type === 'rain' ? 0.9 : w.type === 'snow' ? 0.7 : w.type === 'fog' ? 0.4 : w.type === 'windy' ? 0.3 : 0,
      wind: BASE_WIND[w.type] * (0.7 + p * 0.3),
    };
    const k = this._init ? Math.min(1, dt * 0.35) : 1;   // pierwszy raz od razu, potem płynnie
    this._init = true;
    for (const key of Object.keys(target)) this[key] += (target[key] - this[key]) * k;
    // podmuchy: dwie nałożone fale, silniejsze przy mocnym wietrze
    const g = Math.max(0, Math.sin(this.t * 0.9) * Math.sin(this.t * 0.37 + 1.3));
    this.gust = g * (0.25 + this.wind * 0.75);
  }

  // Siła wiatru z podmuchem, 0..~1.6
  get strength() { return this.wind + this.gust * 0.6; }

  // Zaciemnienie dnia przy chmurach i opadach (łączone z ciemnością pory dnia)
  get dim() { return Math.min(0.3, this.cloud * 0.1 + this.rain * 0.14 + this.fog * 0.08 + this.snow * 0.06); }
}
