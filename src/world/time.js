import { t } from '../core/i18n.js';

// Czas świata: 1 sekunda realna = 2 minuty gry, pełna doba trwa 12 minut.
export const MINUTES_PER_SECOND = 2;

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

  // 0 = pełny dzień, 1 = pełna noc
  darkness() {
    const h = this.hour;
    if (h < 5) return 1;
    if (h < 7) return 1 - (h - 5) / 2;
    if (h < 18) return 0;
    if (h < 21) return (h - 18) / 3;
    return 1;
  }

  // Siła pomarańczowej poświaty o zmierzchu i świcie
  duskGlow() {
    const h = this.hour;
    const peak = (center) => Math.max(0, 1 - Math.abs(h - center) / 1.2);
    return Math.max(peak(19), peak(6)) * 0.35;
  }
}
