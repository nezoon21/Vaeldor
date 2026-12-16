import { t } from '../core/i18n.js';

import { DAY_REAL_MINUTES, sunSeason } from './calendar.js';

// Czas świata: pełna doba trwa DAY_REAL_MINUTES (calendar.js); przy 24 min to 1 minuta gry na sekundę.
export const MINUTES_PER_SECOND = 1440 / (DAY_REAL_MINUTES * 60);

export class GameTime {
  constructor(day = 1, minutes = 7 * 60) {
    this.day = day;
    this.minutes = minutes;
  }

  update(dt, speed = 1) {
    this.minutes += dt * MINUTES_PER_SECOND * speed;
    while (this.minutes >= 1440) {
      this.minutes -= 1440;
      this.day += 1;
    }
  }

  get hour() { return this.minutes / 60; }

  label() {
    const h = Math.floor(this.minutes / 60);
    const m = Math.floor(this.minutes % 60);
    return t('ui.time', { day: this.day, hh: String(h).padStart(2, '0'), mm: String(m).padStart(2, '0') });
  }

  // Godzina „słoneczna”: latem świt wcześniej i zmierzch później, zimą odwrotnie. Przy s = 0 równa zegarowej.
  get lightHour() {
    const s = this.sunForce ?? sunSeason(this.day);
    const pts = [[0, 0], [6 - 1.2 * s, 6], [12, 12], [19 + 1.6 * s, 19], [24, 24]];
    const h = this.hour;
    let i = 0; while (i < 3 && h > pts[i + 1][0]) i++;
    const [a, x] = pts[i], [b, y] = pts[i + 1];
    return x + (h - a) / (b - a) * (y - x);
  }

  // 0 = pełny dzień, 1 = pełna noc
  darkness() {
    const h = this.lightHour;
    if (h < 5) return 1;
    if (h < 7) return 1 - (h - 5) / 2;
    if (h < 18) return 0;
    if (h < 21) return (h - 18) / 3;
    return 1;
  }

  // Siła pomarańczowej poświaty o zmierzchu i świcie
  duskGlow() {
    const h = this.lightHour;
    const peak = (center) => Math.max(0, 1 - Math.abs(h - center) / 1.2);
    return Math.max(peak(19), peak(6)) * 0.35;
  }
}
