// Pogoda Hollowmere. Deterministyczna z daty: typ dnia losowany z tabeli pory roku, dzień dzieli się na 4 bloki po 6 h
// (noc, poranek, południe, wieczór), więc prognoza w kalendarzu zgadza się z tym, co dzieje się w grze.
// Przez pierwszą godzinę bloku poziomy przechodzą płynnie z poprzedniego. Wiatr to osobna warstwa (siła dnia + typ).
import { dateOf } from './calendar.js';

export const TYPES = ['clear', 'cloudy', 'rain', 'storm', 'fog', 'snow', 'blizzard', 'heat'];
// Wagi typu dnia, w kolejności TYPES
const WEIGHTS = {
  spring: [32, 24, 26, 7, 11, 0, 0, 0],
  summer: [44, 16, 10, 11, 3, 0, 0, 16],
  autumn: [20, 26, 28, 7, 19, 0, 0, 0],
  winter: [22, 22, 3, 0, 12, 30, 11, 0],
};
// Przebieg doby dla typu dnia: [noc, poranek, południe, wieczór]
const DAY_PLAN = {
  clear: ['clear', 'clear', 'clear', 'clear'],
  cloudy: ['cloudy', 'cloudy', 'cloudy', 'cloudy'],
  rain: ['cloudy', 'rain', 'rain', 'rain'],
  storm: ['cloudy', 'cloudy', 'storm', 'rain'],
  fog: ['fog', 'fog', 'cloudy', 'fog'],
  snow: ['cloudy', 'snow', 'snow', 'snow'],
  blizzard: ['snow', 'blizzard', 'blizzard', 'snow'],
  heat: ['clear', 'clear', 'heat', 'heat'],
};
// Wiatr bazowy typu (dodaje się do wiatru dnia)
const BASE_WIND = { clear: 0.1, cloudy: 0.2, rain: 0.35, storm: 0.95, fog: 0, snow: 0.2, blizzard: 1.05, heat: 0.02 };

const hash = (n) => { let h = (n * 374761393 + 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

function roll(day) {
  const w = WEIGHTS[dateOf(day).season];
  let r = hash(day * 7 + 3) * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < w.length; i++) { r -= w[i]; if (r < 0) return TYPES[i]; }
  return 'clear';
}

// Typ dnia: 35% szans, że front z wczoraj się utrzymuje (o ile pora roku go dopuszcza)
export function dayType(day) {
  if (day > 1 && hash(day + 9001) < 0.35) {
    const prev = roll(day - 1);
    if (WEIGHTS[dateOf(day).season][TYPES.indexOf(prev)] > 0) return prev;
  }
  return roll(day);
}

export function weatherFor(day, hour) {
  const block = Math.floor(hour / 6) % 4;
  const type = DAY_PLAN[dayType(day)][block];
  const gusty = hash(day + 4242);   // wiatr dnia: przeważnie słaby, czasem wichura
  const wind = Math.min(1.2, BASE_WIND[type] + (gusty > 0.82 ? 0.7 : gusty * 0.25));
  return { type, wind, power: 0.6 + hash(day * 4 + block + 77) * 0.4, dir: hash(day + 5) < 0.5 ? -1 : 1 };
}

// Docelowe poziomy zjawisk dla stanu pogody
function levels(w) {
  const t = w.type, p = w.power;
  return {
    rain: t === 'storm' ? 1 : t === 'rain' ? p * 0.85 : 0,
    storm: t === 'storm' ? 1 : 0,
    snow: t === 'blizzard' ? 1.6 : t === 'snow' ? p : 0,
    fog: t === 'fog' ? p : t === 'blizzard' ? 0.35 : 0,
    heat: t === 'heat' ? p : 0,
    cloud: { clear: 0, heat: 0, cloudy: p, rain: 0.9, storm: 1, snow: 0.7, blizzard: 1, fog: 0.4 }[t],
    wind: w.wind,
  };
}

export class Weather {
  constructor() {
    this.rain = 0; this.snow = 0; this.fog = 0; this.cloud = 0; this.wind = 0.15;
    this.dir = 1; this.gust = 0; this.t = 0;
    this.storm = 0; this.heat = 0;
    this.flash = 0; this.strikes = 0; this._next = 4;   // błyskawice: jasność, licznik uderzeń (dla dźwięku), czas do następnej
    this.type = 'clear'; this.forced = null;
    this._init = false;
    this.wet = 0; this.cover = 0; this._abs = null;   // wilgoć ziemi (kałuże) i śnieg zalegający na ziemi, 0..1
  }

  // 'windy' to wymuszenie samej warstwy wiatru (przy pochmurnym niebie)
  force(type) { this.forced = type || null; }
  _state(day, hour) {
    const f = this.forced;
    if (!f) return weatherFor(day, hour);
    return f === 'windy' ? { type: 'cloudy', power: 0.6, dir: this.dir, wind: 1.1 } : { type: f, power: 0.9, dir: this.dir, wind: BASE_WIND[f] + 0.15 };
  }

  // Zapis: stan ziemi (kałuże, śnieg) i aktualny typ; reszta wynika z daty
  save() { return { type: this.type, wet: Math.round(this.wet * 100) / 100, cover: Math.round(this.cover * 100) / 100 }; }
  load(data, time) {
    this._init = false; this.forced = null; this._abs = null; this.flash = 0;
    if (data && Number.isFinite(data.wet) && Number.isFinite(data.cover)) {
      this.wet = data.wet; this.cover = data.cover; this._abs = time.day * 1440 + time.minutes;
    }
  }

  // Ziemia pamięta pogodę: deszcz zalewa ścieżki (kałuże), potem wysychają; śnieg zostaje i topnieje zależnie od pory roku
  _ground(type, power, dMin, season) {
    const rainy = type === 'rain' || type === 'storm';
    if (rainy) this.wet = Math.min(1, this.wet + dMin / 25 * power);
    else this.wet = Math.max(0, this.wet - dMin / (type === 'fog' ? 240 : type === 'cloudy' ? 180 : type === 'heat' ? 60 : 110));
    if (type === 'snow' || type === 'blizzard') this.cover = Math.min(1, this.cover + dMin / 90 * power);
    else {
      const melt = { winter: 1800, autumn: 420, spring: 300, summer: 120 }[season] / (type === 'heat' ? 2 : type === 'clear' ? 1.3 : 1);
      this.cover = Math.max(0, this.cover - dMin / melt - (rainy ? dMin / 90 : 0));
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
        const d = Math.max(1, Math.floor(t / 1440)), w = this._state(d, (t % 1440) / 60);
        this._ground(w.type, w.power, step, dateOf(d).season);
        left -= step;
      }
    }
    this._abs = abs;
  }

  update(dt, time) {
    this.t += dt;
    this._groundTick(time);
    const w = this._state(time.day, time.hour);
    this.type = w.type;
    this.dir = w.dir;
    const target = levels(w);
    // pierwsza godzina bloku: przejście z poprzedniego stanu
    const into = time.minutes % 360;
    if (!this.forced && into < 60) {
      const abs = time.day * 1440 + time.minutes - into - 1, d = Math.floor(abs / 1440);
      if (d >= 1) {
        const prev = levels(weatherFor(d, (abs % 1440) / 60)), m = into / 60;
        for (const key of Object.keys(target)) target[key] = prev[key] + (target[key] - prev[key]) * m;
      }
    }
    const k = this._init ? Math.min(1, dt * 0.35) : 1;   // pierwszy raz od razu, potem płynnie
    this._init = true;
    for (const key of Object.keys(target)) this[key] += (target[key] - this[key]) * k;
    // podmuchy: dwie nałożone fale, silniejsze przy mocnym wietrze
    const g = Math.max(0, Math.sin(this.t * 0.9) * Math.sin(this.t * 0.37 + 1.3));
    this.gust = g * (0.25 + this.wind * 0.75);
    // burza: co kilka-kilkanaście sekund błyskawica (miękkie rozjaśnienie, bez stroboskopu), grzmot gra ambience.js
    this.flash = Math.max(0, this.flash - dt * 2.2);
    if (this.storm > 0.6) {
      this._next -= dt;
      if (this._next <= 0) { this._next = 7 + Math.random() * 14; this.flash = 1; this.strikes++; }
    }
  }

  // Siła wiatru z podmuchem, 0..~1.6
  get strength() { return this.wind + this.gust * 0.6; }

  // Zaciemnienie dnia przy chmurach i opadach (łączone z ciemnością pory dnia)
  get dim() { return Math.min(0.42, this.cloud * 0.1 + this.rain * 0.14 + this.fog * 0.08 + this.snow * 0.06 + this.storm * 0.14); }
}
