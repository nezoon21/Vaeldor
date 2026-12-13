// Winiety miejsc w menu i Kronice (pixel art rysowany w kodzie) oraz wspólne kawałki: ikony, paski, „kiedy”.
import { t } from '../core/i18n.js';

const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const SKY = {
  dusk: ['#221842', '#683464', '#c4585a', '#f49c56'],
  night: ['#06081a', '#10183a', '#22305c', '#3e4e76'],
  day: ['#3e78b8', '#68a4d0', '#a0ccda', '#d6e6d0'],
};

export function sceneKind(state) {
  if (!state) return 'night';
  if (state.indoor) return 'tavern';
  const h = state.time.minutes / 60;
  return h < 5 || h >= 20 ? 'night' : h >= 17 || h < 7 ? 'dusk' : 'day';
}

// portrait: obrazek postaci z zapisu (data URL); bez niego rysujemy bieżącego bohatera
export function sceneCanvas(kind, hero, w = 64, H = 68, portrait = null) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = H;
  cv.className = 'scene';
  const g = cv.getContext('2d');
  let seed = w * 31 + kind.length * 97;
  const rnd = (n) => { seed = (seed * 16807) % 2147483647; return seed % n; };
  const R = (x, y, rw, rh, c) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, rw | 0, rh | 0); };
  const P = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); };
  const E = (x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
  const gy = Math.round(H * 0.72);
  let lx = 8, ly = gy - 6;
  if (kind === 'tavern') {
    for (let x = 0; x < w; x += 8) { R(x, 0, 8, gy, ['#341e14', '#3c2214', '#2e1b12'][rnd(3)]); R(x, 0, 1, gy, '#180d09'); }
    R(0, 3, w, 4, '#22130c'); R(0, 7, w, 1, '#5c3a22');
    for (let y = gy - 30; y < gy; y += 5) for (let x = 1 + (Math.floor(y / 5) % 2) * 3; x < 22; x += 7) R(x, y, 6, 4, ['#605654', '#50484a', '#6e625c'][rnd(3)]);
    R(0, gy - 33, 26, 3, '#7a4e28'); R(6, gy - 16, 12, 16, '#0e0606');
    P([[7, gy], [9, gy - 9], [11, gy - 14], [14, gy - 7], [16, gy]], '#c83c14');
    P([[9, gy], [11, gy - 10], [14, gy]], '#ff8c1e'); P([[10, gy], [11, gy - 5], [13, gy]], '#ffdc6e');
    for (const y of [gy - 31, gy - 18]) R(w - 22, y, 20, 2, '#84542c');
    for (let i = 0, x = w - 20; x < w - 4; x += 4, i++) R(x, gy - 36 + (i % 2), 3, 5, ['#5a8264', '#963c32', '#aaa082', '#505a8c'][i % 4]);
    R(w - 17, gy - 8, 13, 13, '#6e4422'); R(w - 17, gy - 4, 13, 1, '#5a5a68');
    R(0, gy, w, H - gy, '#462a1a');
    for (let y = gy + 3; y < H; y += 4) { R(0, y, w, 1, '#26160e'); for (let x = rnd(14); x < w; x += 19) R(x, y - 3, 1, 3, '#26160e'); }
    E(w / 2, H - 6, 17, 5, '#c49242'); E(w / 2, H - 6, 15, 4, '#702024');
    lx = 11; ly = gy - 8;
  } else {
    const sky = SKY[kind];
    for (let y = 0; y < gy; y++) {
      const v = (y / gy) * 2.999;
      for (let x = 0; x < w; x++) R(x, y, 1, 1, sky[Math.max(0, Math.min(3, Math.floor(v + (BAYER[y % 4][x % 4] + 0.5) / 16 - 0.5)))]);
    }
    if (kind === 'night') for (let i = 0; i < w; i++) R(rnd(w), rnd(Math.max(2, gy - 16)), 1, 1, i % 3 ? '#96a0d2' : '#f0f4ff');
    const mx = w - 14, my = kind === 'dusk' ? gy - 22 : 11;
    E(mx, my, 6, 6, kind === 'night' ? '#e0e6f4' : '#ffe296');
    if (kind === 'night') for (const [dx, dy] of [[-2, -2], [2, 1], [-1, 3]]) R(mx + dx, my + dy, 1, 1, '#a0accc');
    const far = { dusk: '#452a52', night: '#182444', day: '#5c86a0' }[kind];
    P([[0, gy - 14], [w * 0.2, gy - 30], [w * 0.38, gy - 16], [w * 0.62, gy - 34], [w * 0.84, gy - 18], [w, gy - 26], [w, gy], [0, gy]], far);
    const near = { dusk: '#2e1c36', night: '#0c1426', day: '#345a48' }[kind];
    for (let x = -2; x < w + 4; x += 5) P([[x - 3, gy - 3], [x, gy - 10 - rnd(9)], [x + 3, gy - 3]], near);
    for (const [bx, bw, bh] of [[1, 17, 12], [w - 20, 17, 10], [w - 34, 11, 7]]) {
      R(bx, gy - bh, bw, bh, kind === 'day' ? '#967a60' : '#604a46');
      for (const tx of [bx, bx + (bw >> 1), bx + bw - 1]) R(tx, gy - bh, 1, bh, '#341e18');
      P([[bx - 2, gy - bh], [bx + bw / 2, gy - bh - 10], [bx + bw + 2, gy - bh]], '#86362a');
      for (let k = 3; k < 9; k += 3) R(bx + (bw >> 1) - k, gy - bh - 10 + k, k * 2, 1, '#5c2220');
      for (const wx of [bx + 3, bx + bw - 6]) R(wx, gy - bh + 3, 3, 4, kind === 'day' ? '#466482' : '#ffcc68');
    }
    const ground = { dusk: '#4a422a', night: '#162428', day: '#588036' }[kind];
    R(0, gy, w, H - gy, ground);
    P([[w / 2 - 4, gy], [w / 2 + 4, gy], [w / 2 + 18, H], [w / 2 - 18, H]], { dusk: '#7c6848', night: '#38403c', day: '#a09458' }[kind]);
    for (let i = 0; i < w * 3; i++) R(rnd(w), gy + 1 + rnd(H - gy - 1), 1, 1 + rnd(2), rnd(2) ? 'rgba(0,0,0,.25)' : 'rgba(220,230,140,.22)');
  }
  const frame = hero?.anims?.down?.idle?.[0];
  if (typeof portrait === 'string' && portrait.startsWith('data:image/png;base64,')) {
    E(w / 2 + 1, H - 6, 11, 3, 'rgba(0,0,0,.5)');
    const im = new Image();
    im.onload = () => g.drawImage(im, Math.round(w / 2 - im.width / 2), H - 6 - im.height);
    im.src = portrait;
  } else if (frame) {
    E(w / 2 + 1, H - 6, 11, 3, 'rgba(0,0,0,.5)');
    if (frame instanceof HTMLCanvasElement || frame instanceof HTMLImageElement) g.drawImage(frame, Math.round(w / 2 - frame.width / 2), H - 6 - frame.height);
    else if (hero.img) g.drawImage(hero.img, frame[0], frame[1], hero.w, hero.h, Math.round(w / 2 - hero.w / 2), H - 6 - hero.h, hero.w, hero.h);
  }
  if (kind !== 'day') {                                   // ciepła poświata okna / kominka
    const gl = g.createRadialGradient(lx, ly, 2, lx, ly, 32);
    gl.addColorStop(0, 'rgba(255,150,50,.34)'); gl.addColorStop(1, 'rgba(255,150,50,0)');
    g.globalCompositeOperation = 'lighter'; g.fillStyle = gl; g.fillRect(0, 0, w, H); g.globalCompositeOperation = 'source-over';
  }
  return cv;
}

const ICONS = {
  sword: ['..........oo', '........ookw', '........okwo', '......ookwo.', '.....okwwo..', '.o..okwwo...', '.oookwwo....', '..oowwo.....', '..ooooo.....', '.obo..oo....', 'obo.........', 'oo..........'],
  book: ['............', '.oooooooooo.', '.orrrrrrrro.', '.orggggggro.', '.orrrggrrro.', '.orrrggrrro.', '.orggggggro.', '.orrrrrrrro.', '.ooooooooooo', '.owwwwwwwwwo', '.ooooooooooo', '............'],
  gear: ['....oooo....', '.oo.ogGo.oo.', '.oGooggooGo.', '.ooggggggoo.', 'ooggoooogGoo', 'ogggo..oggGo', 'ogggo..oggGo', 'ooggoooogGoo', '.ooggggggoo.', '.oGooggooGo.', '.oo.ogGo.oo.', '....oooo....'],
  quill: ['.........ooo', '........owwo', '.......owwwo', '......owwwo.', '.....owwko..', '....owwko...', '...owwko....', '...okko.....', '..okoo......', '..oo........', '.oo...ooooo.', 'oo..........'],
  door: ['...oooooo...', '..obbbbbbo..', '.obboooobbo.', '.obobbbbobo.', '.obobbbbobo.', '.obobbbbobo.', '.obobbbgobo.', '.obobbbbobo.', '.obobbbbobo.', '.obobbbbobo.', 'oooooooooooo', '............'],
};
const PAL = { o: '#1e100c', w: '#eee8d6', k: '#9696aa', b: '#7a4a28', r: '#80222c', g: '#e0ac46', G: '#966424' };
export function icon(name) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 12;
  cv.className = 'mi';
  const g = cv.getContext('2d');
  ICONS[name].forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.') { g.fillStyle = PAL[c]; g.fillRect(x, y, 1, 1); } }));
  return cv;
}

export const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };

export const clock = (min) => `${Math.floor(min / 60)}:${String(Math.floor(min % 60)).padStart(2, '0')}`;
export const whenInGame = (s) => t('menu.when', { day: s.time.day, time: clock(s.time.minutes) });
export const placeName = (s) => (s.place ? t(s.place) : 'Hollowmere');
export function whoIs(flags) {
  const c = flags?.char || {};
  return t('menu.who', { name: c.name || t('menu.noname'), race: t(`race.${c.race || 'human'}`).toLowerCase(), lvl: c.level || 1 });
}
export function ago(iso) {
  const ms = Date.now() - Date.parse(iso);
  if (!Number.isFinite(ms)) return '';
  if (ms < 60000) return t('chron.now');
  if (ms < 3600000) return t('chron.min', { n: Math.floor(ms / 60000) });
  if (ms < 86400000) return t('chron.hours', { n: Math.floor(ms / 3600000) });
  return new Date(iso).toLocaleDateString();
}
export function keys(list) {
  const box = el('div', 'keys');
  for (const [k, label] of list) { const s = el('span'); s.append(el('kbd', '', k), label); box.append(s); }
  return box;
}
