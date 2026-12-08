// Wiersze ustawień dźwięku wspólne dla menu pauzy i ekranu tytułowego.
import { t } from '../core/i18n.js';
import { play, soundOn, toggleSound, getVol, setVol } from './sfx.js';

export const VOLS = ['master', 'music', 'sfx', 'amb', 'wind'];
const bar = (v) => '▮'.repeat(Math.round(v * 10)) + '▯'.repeat(10 - Math.round(v * 10));

export function audioItems() {
  return [
    ...VOLS.map((k) => ({ id: 'vol:' + k, label: t('pause.vol.' + k), val: bar(getVol(k)) })),
    { id: 'mute', label: t(soundOn() ? 'pause.sound_on' : 'pause.sound_off') },
    { id: 'back', label: t('pause.back') },
  ];
}

// delta: +1/-1 kratka; null = klik (kratka w górę, po 10 od zera)
export function adjustVol(k, delta) {
  const cur = Math.round(getVol(k) * 10);
  const nv = delta === null ? (cur >= 10 ? 0 : cur + 1) : Math.max(0, Math.min(10, cur + delta));
  setVol(k, nv / 10);
  play('select');
}

// Obsługa wiersza ustawień; zwraca true, jeśli wiersz „wróć” został wybrany
export function activateAudio(it) {
  if (it.id === 'back') return true;
  if (it.id === 'mute') toggleSound();
  else adjustVol(it.id.slice(4), null);
  return false;
}
