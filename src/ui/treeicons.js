// Ikony węzłów Sieci Zasłony (24x24): barwne tło żywiołu + jasny motyw z obrysem. Rysowane z brył jak quickicons.
import { pad, R } from './quickicons.js';

const bone = R.white, st = R.steel, gold = R.gold, fire = R.fire, ice = R.ice, leaf = R.leaf, red = R.red, wood = R.wood, violet = R.plum, cyan = R.cyan;
const shade = ['#120c1e', '#2a1c44', '#4a3478', '#8a6ad0'];
const BG = {   // tło: [brzeg, środek]
  red: ['#2a0a10', '#7a2420'], gold: ['#2a1c08', '#7a5416'], blue: ['#08142c', '#1c4a80'], violet: ['#160a26', '#4a2470'], green: ['#0a1c0e', '#2c5a28'],
  steel: ['#10141e', '#3a4660'], cyan: ['#06181e', '#175a66'], brown: ['#1c1008', '#5c381c'],
};

const sword = (k, x0, y0, x1, y1) => {   // od rękojeści do czubka
  const dx = Math.sign(x1 - x0), dy = Math.sign(y1 - y0), gx = x0 + dx * 4, gy = y0 + dy * 4;
  k.L(gx, gy, x1, y1, st[2]); k.L(gx + 1, gy, x1, y1 - dy, st[3]); k.L(gx, gy + 1, x1 - dx, y1, st[1]);
  k.L(gx - 3, gy + 3 * dx * dy, gx + 3, gy - 3 * dx * dy, gold[2]); k.L(x0, y0, gx, gy, wood[2]); k.E(x0, y0, 1.4, 1.4, gold);
};
const skull = (k, cx, cy, s = 1, eye = cyan[2]) => {
  k.E(cx, cy, 6 * s, 5.4 * s, bone); k.F([[cx - 3.4 * s, cy + 3 * s], [cx + 3.4 * s, cy + 3 * s], [cx + 2.4 * s, cy + 7.4 * s], [cx - 2.4 * s, cy + 7.4 * s]], bone[1]);
  for (const d of [-1, 1]) { k.E(cx + d * 2.4 * s, cy + .6 * s, 1.8 * s, 1.8 * s, [shade[0], shade[0], shade[0], shade[0]]); k.P(cx + d * 2.4 * s, cy + .6 * s, eye); }
  k.P(cx, cy + 3 * s, shade[0]); for (let x = -2; x <= 2; x += 2) k.L(cx + x * s, cy + 5.4 * s, cx + x * s, cy + 7 * s, shade[1]);
};
const shield = (k, cx, cy, w, h, r) => {
  k.F([[cx - w, cy - h], [cx + w, cy - h], [cx + w, cy], [cx, cy + h + 2], [cx - w, cy]], r[1]);
  k.F([[cx - w + 2, cy - h + 2], [cx, cy - h + 2], [cx, cy + h - 1], [cx - w + 2, cy]], r[2]);
  k.L(cx - w, cy - h, cx + w, cy - h, r[3]); k.L(cx - w, cy - h, cx - w, cy, r[3]);
};
const flame = (k, cx, cy, s = 1) => {
  k.E(cx, cy + 3 * s, 6 * s, 6 * s, fire); k.F([[cx - 5 * s, cy + 2 * s], [cx - 1, cy - 9 * s], [cx + 2 * s, cy - 2 * s]], fire[1]);
  k.F([[cx, cy + 1], [cx + 5 * s, cy - 6 * s], [cx + 6 * s, cy + 3 * s]], fire[2]); k.E(cx, cy + 4.5 * s, 3 * s, 4 * s, [fire[2], fire[3], fire[3], '#fffbe0']);
};
const crown = (k, cx, cy) => {
  k.F([[cx - 9, cy - 4], [cx - 4, cy + 1], [cx, cy - 8], [cx + 4, cy + 1], [cx + 9, cy - 4], [cx + 7, cy + 6], [cx - 7, cy + 6]], gold[2]);
  k.L(cx - 7, cy + 6, cx + 7, cy + 6, gold[0]); k.L(cx - 7, cy + 4, cx + 7, cy + 4, gold[3]); k.E(cx, cy + 2, 1.6, 1.6, red);
  for (const [x, y] of [[-9, -5], [0, -9], [9, -5]]) k.E(cx + x, cy + y, 1.3, 1.3, gold);
};
const arrow = (k, x0, y0, x1, y1, tip = st[3]) => {
  const dx = Math.sign(x1 - x0), dy = Math.sign(y1 - y0);
  k.L(x0, y0, x1, y1, wood[3]); k.F([[x1 + dx * 2, y1 + dy * 2], [x1 - dx * 4, y1 + (dx ? 0 : dy)], [x1 + (dy ? 0 : dx), y1 - dy * 4]], tip);
  k.L(x0, y0, x0 - 1, y0 - 3, red[2]); k.L(x0, y0, x0 + 3, y0 + 1, red[2]); k.L(x0 + 2, y0 - 2, x0 + 1, y0 - 4, red[1]);
};
const figure = (k, cx, cy, r) => { k.E(cx, cy - 5, 3, 3.2, r); k.F([[cx - 2, cy - 2], [cx + 2, cy - 2], [cx + 5, cy + 9], [cx - 5, cy + 9]], r[1]); k.L(cx - 2, cy - 1, cx - 4, cy + 8, r[2]); };
const heart = (k, cx, cy, r) => { k.E(cx - 3.5, cy - 2, 4.4, 4.4, r); k.E(cx + 3.5, cy - 2, 4.4, 4.4, r); k.F([[cx - 8, cy], [cx + 8, cy], [cx, cy + 9]], r[1]); k.P(cx - 5, cy - 4, r[3]); };
const bolt = (k, r = gold) => { k.F([[14, 2], [6, 13], [11, 13], [8, 22], [18, 9], [13, 9], [17, 2]], r[2]); k.L(14, 2, 7, 13, r[3]); k.L(9, 21, 17, 10, r[1]); };
const paw = (k, cx, cy, r) => { k.E(cx, cy + 3, 4.6, 4, r); for (const [x, y] of [[-6, -1], [-2.5, -5], [2.5, -5], [6, -1]]) k.E(cx + x, cy + y, 2, 2.4, r); };

const ICONS = {
  sword: ['red', (k) => sword(k, 4, 20, 20, 4)],
  swords: ['red', (k) => { sword(k, 4, 20, 19, 5); sword(k, 20, 20, 5, 5); }],
  whirl: ['red', (k) => { for (const [r, c] of [[9, st[2]], [8, st[3]], [5, st[1]]]) { k.arc(12, 12, r, -30, 110, c); k.arc(12, 12, r, 150, 290, c); } sword(k, 8, 16, 18, 6); }],
  horn: ['brown', (k) => { k.F([[3, 14], [15, 6], [18, 17], [6, 17]], gold[1]); k.L(3, 14, 15, 6, gold[3]); k.E(16.5, 11.5, 3, 6.4, gold); for (const r of [5, 8]) k.arc(16, 11, r, -40, 40, bone[3]); }],
  charge: ['red', (k) => { for (const y of [7, 12, 17]) k.L(2, y, 10, y, fire[2]); k.F([[9, 5], [22, 12], [9, 19], [13, 12]], st[2]); k.L(9, 5, 21, 12, st[3]); }],
  cleave: ['red', (k) => { k.L(6, 21, 16, 5, wood[2]); k.L(7, 21, 17, 5, wood[1]); k.E(15, 7, 6, 5, st); k.arc(15, 7, 8, -150, 30, fire[3]); }],
  blood: ['red', (k) => { k.E(12, 15, 6.4, 6.4, red); k.F([[6, 14], [12, 2], [18, 14]], red[2]); k.E(9.5, 13, 1.4, 2.4, [red[3], red[3], red[3], red[3]]); }],
  kingslayer: ['gold', (k) => { crown(k, 12, 8); sword(k, 12, 23, 12, 2); }],
  banner: ['red', (k) => { k.L(5, 2, 5, 23, wood[2]); k.F([[6, 3], [21, 4], [17, 9], [21, 15], [6, 14]], red[2]); k.L(6, 3, 20, 4, red[3]); crown(k, 12, 9); }],
  shield: ['steel', (k) => shield(k, 12, 10, 8, 9, st)],
  wall: ['steel', (k) => { for (const x of [6, 18]) shield(k, x, 11, 4, 6, st); shield(k, 12, 12, 6, 8, gold); }],
  counter: ['steel', (k) => { shield(k, 9, 11, 7, 8, st); arrow(k, 16, 18, 20, 7); }],
  shout: ['steel', (k) => { figure(k, 9, 13, st); for (const r of [6, 9, 12]) k.arc(10, 8, r, -35, 45, gold[3]); }],
  quake: ['brown', (k) => { k.F([[2, 15], [22, 15], [22, 22], [2, 22]], wood[2]); k.L(12, 15, 9, 22, shade[0]); k.L(12, 15, 16, 21, shade[0]); for (const [x, y] of [[6, 11], [17, 9], [12, 5]]) k.E(x, y, 2.6, 2.4, R.spud); shield(k, 12, 9, 4, 4, st); }],
  thorns: ['green', (k) => { shield(k, 12, 11, 6, 7, st); for (const [x, y, a, b] of [[4, 4, 7, 7], [20, 4, 17, 7], [2, 13, 6, 12], [22, 13, 18, 12], [12, 2, 12, 5]]) { k.L(x, y, a, b, leaf[3]); k.P(x, y, bone[3]); } }],
  phoenix: ['gold', (k) => { heart(k, 12, 12, red); for (const d of [-1, 1]) { k.L(12 + d * 6, 9, 12 + d * 11, 3, gold[3]); k.L(12 + d * 7, 11, 12 + d * 11, 8, gold[2]); } k.L(12, 9, 12, 15, gold[3]); k.L(9, 12, 15, 12, gold[3]); }],
  tower: ['steel', (k) => { k.F([[6, 8], [18, 8], [19, 22], [5, 22]], st[1]); k.F([[6, 8], [11, 8], [10, 22], [5, 22]], st[2]); for (const x of [5, 10, 15]) k.F([[x, 3], [x + 4, 3], [x + 4, 8], [x, 8]], st[2]); k.F([[10, 16], [14, 16], [14, 22], [10, 22]], shade[0]); k.L(5, 3, 8, 3, st[3]); }],
  hammer: ['steel', (k) => { k.L(5, 21, 15, 9, wood[2]); k.L(6, 22, 16, 10, wood[1]); k.F([[10, 3], [21, 11], [18, 15], [7, 7]], st[2]); k.L(10, 3, 21, 11, st[3]); k.L(7, 7, 18, 15, st[0]); }],
  stealth: ['violet', (k) => { figure(k, 12, 12, violet); k.E(12, 7.5, 2.4, 2, [shade[0], shade[0], shade[0], shade[0]]); k.P(11, 7, cyan[3]); k.P(13, 7, cyan[3]); }],
  dagger: ['violet', (k) => { sword(k, 6, 19, 18, 5); k.P(19, 18, red[2]); k.E(18, 19, 1.6, 2, red); }],
  poison: ['green', (k) => { k.E(12, 15, 7, 7, leaf); k.F([[9, 3], [15, 3], [14, 9], [10, 9]], cyan[2]); k.F([[8, 2], [16, 2], [16, 4], [8, 4]], wood[3]); for (const [x, y] of [[9, 14], [14, 17], [13, 12]]) k.E(x, y, 1.3, 1.3, [leaf[3], leaf[3], leaf[3], bone[3]]); }],
  swap: ['violet', (k) => { figure(k, 7, 12, violet); figure(k, 17, 12, R.white); k.arc(12, 10, 8, 200, 340, cyan[3]); k.L(20, 7, 17, 6, cyan[3]); }],
  clones: ['violet', (k) => { figure(k, 5, 13, shade); figure(k, 19, 13, shade); figure(k, 12, 11, violet); k.P(11, 6, cyan[3]); k.P(13, 6, cyan[3]); }],
  shadowlord: ['violet', (k) => { k.E(12, 14, 9, 9, shade); crown(k, 12, 7); for (const d of [-1, 1]) k.E(12 + d * 3, 16, 1.6, 1.2, [cyan[3], cyan[3], cyan[3], cyan[3]]); }],
  hand: ['violet', (k) => { k.E(12, 16, 5.4, 5, violet); for (const [x, y] of [[6, 8], [10, 5], [14, 5], [18, 8]]) { k.L(12, 15, x, y, violet[2]); k.L(13, 15, x + 1, y, violet[1]); k.P(x, y - 1, cyan[3]); } k.arc(12, 12, 11, 180, 360, cyan[2]); }],
  silent: ['violet', (k) => { k.E(12, 12, 9, 9, shade); sword(k, 12, 22, 12, 2); k.L(3, 12, 21, 12, red[3]); }],
  coins: ['gold', (k) => { for (const [x, y] of [[8, 17], [16, 18], [12, 13]]) { k.E(x, y, 5, 4, gold); k.E(x, y, 2, 1.6, [gold[1], gold[1], gold[3], gold[3]]); } crown(k, 12, 6); }],
  trap: ['brown', (k) => { k.arc(12, 14, 9, 0, 360, st[1]); k.arc(12, 14, 8, 0, 360, st[2]); for (let x = 5; x <= 19; x += 4) { k.F([[x - 1, 9], [x + 1, 9], [x, 13]], st[3]); k.F([[x - 1, 19], [x + 1, 19], [x, 15]], st[3]); } k.E(12, 14, 2, 2, red); }],
  track: ['brown', (k) => { paw(k, 8, 14, R.spud); paw(k, 17, 7, R.spud); }],
  wolf: ['cyan', (k) => { k.F([[4, 3], [9, 8], [15, 8], [20, 3], [20, 13], [12, 22], [4, 13]], st[1]); k.F([[4, 3], [9, 8], [12, 8], [12, 22], [4, 13]], st[2]); k.F([[9, 14], [15, 14], [12, 21]], bone[2]); for (const d of [-1, 1]) k.L(12 + d * 5, 11, 12 + d * 2, 13, gold[3]); k.E(12, 18, 1.6, 1.3, [shade[0], shade[0], shade[0], shade[0]]); }],
  beast: ['brown', (k) => { paw(k, 12, 13, R.spud); for (const x of [6, 10, 14, 18]) k.P(x, x === 6 || x === 18 ? 9 : 5, bone[3]); crown(k, 12, 17); }],
  snare: ['green', (k) => { for (const r of [3, 7, 10]) k.arc(12, 12, r, 0, 360, leaf[2]); for (let a = 0; a < 8; a++) k.L(12, 12, 12 + Math.round(Math.cos(a * .785) * 11), 12 + Math.round(Math.sin(a * .785) * 11), R.cloth[2]); }],
  mark: ['red', (k) => { for (const [r, c] of [[10, red[2]], [9, red[1]], [5, bone[2]]]) k.arc(12, 12, r, 0, 360, c); for (const [a, b, c, d] of [[12, 0, 12, 7], [12, 17, 12, 23], [0, 12, 7, 12], [17, 12, 23, 12]]) k.L(a, b, c, d, gold[3]); k.E(12, 12, 2, 2, red); }],
  forest: ['green', (k) => { for (const [x, y, s] of [[6, 11, 5], [18, 11, 5], [12, 8, 7]]) { k.E(x, y, s, s, leaf); k.L(x, y + 3, x, 22, wood[2]); k.L(x + 1, y + 5, x + 1, 22, wood[1]); } }],
  bow: ['green', (k) => { k.arc(6, 12, 11, -68, 68, wood[2]); k.arc(5, 12, 11, -68, 68, wood[3]); k.L(10, 2, 10, 22, bone[2]); arrow(k, 4, 12, 19, 12); }],
  arrow: ['green', (k) => { arrow(k, 4, 20, 18, 6); for (const r of [3, 5]) k.arc(19, 5, r, 0, 360, gold[3]); }],
  rain: ['blue', (k) => { for (const [x, y] of [[5, 13], [11, 18], [17, 14]]) arrow(k, x + 2, y - 11, x, y); }],
  leap: ['green', (k) => { figure(k, 8, 9, leaf); arrow(k, 11, 13, 20, 18); k.arc(10, 22, 9, 200, 300, bone[3]); }],
  ricochet: ['cyan', (k) => { k.L(2, 18, 9, 5, wood[3]); k.L(9, 5, 15, 18, wood[3]); arrow(k, 15, 18, 20, 8); for (const [x, y] of [[9, 5], [15, 18]]) k.E(x, y, 2, 2, gold); }],
  eye: ['gold', (k) => { k.F([[2, 12], [8, 6], [16, 6], [22, 12], [16, 18], [8, 18]], bone[2]); k.E(12, 12, 5.4, 5.4, gold); k.E(12, 12, 2, 4, [shade[0], shade[0], shade[0], shade[0]]); k.P(10, 10, bone[3]); k.L(2, 12, 8, 5, wood[3]); k.L(22, 12, 16, 5, wood[3]); }],
  stormarrow: ['blue', (k) => { bolt(k, ice); arrow(k, 3, 21, 17, 8); }],
  wind: ['cyan', (k) => { for (const [y, w] of [[6, 14], [12, 18], [18, 11]]) { k.L(2, y, w, y, cyan[2]); k.L(2, y + 1, w - 3, y + 1, cyan[3]); k.arc(w, y - 2.5, 2.5, -90, 90, cyan[3]); } }],
  hourglass: ['gold', (k) => { k.F([[6, 3], [18, 3], [12, 12]], cyan[2]); k.F([[12, 12], [6, 21], [18, 21]], cyan[1]); k.F([[9, 6], [15, 6], [12, 11]], gold[2]); k.F([[12, 16], [8, 20], [16, 20]], gold[2]); for (const y of [2, 21]) k.F([[4, y], [20, y], [20, y + 2], [4, y + 2]], wood[3]); }],
  dragon: ['red', (k) => { k.F([[3, 10], [10, 4], [13, 8], [22, 2], [19, 12], [22, 16], [12, 21], [8, 15]], red[1]); k.F([[3, 10], [10, 4], [13, 8], [8, 15]], red[2]); k.E(10, 10, 1.6, 1.4, [gold[3], gold[3], gold[3], gold[3]]); arrow(k, 3, 22, 14, 13); }],
  hawk: ['gold', (k) => { for (const d of [-1, 1]) { k.F([[12, 10], [12 + d * 11, 3], [12 + d * 9, 10], [12 + d * 4, 15]], R.spud[2]); k.L(12, 10, 12 + d * 11, 3, R.spud[3]); } k.E(12, 11, 3.4, 5, R.egg); k.F([[10, 7], [14, 7], [12, 11]], gold[2]); k.F([[9, 15], [15, 15], [12, 22]], R.spud[1]); }],
  fireball: ['red', (k) => { flame(k, 14, 9, .9); k.L(2, 21, 9, 15, fire[2]); k.L(2, 17, 7, 13, fire[1]); k.L(6, 22, 12, 18, fire[1]); }],
  frost: ['blue', (k) => { for (let a = 0; a < 6; a++) { const c = Math.cos(a * 1.047), s = Math.sin(a * 1.047); k.L(12, 12, 12 + c * 10, 12 + s * 10, ice[2]); k.L(12 + c * 6, 12 + s * 6, 12 + c * 8 - s * 3, 12 + s * 8 + c * 3, ice[3]); k.L(12 + c * 6, 12 + s * 6, 12 + c * 8 + s * 3, 12 + s * 8 - c * 3, ice[3]); } k.E(12, 12, 2.4, 2.4, ice); }],
  teleport: ['violet', (k) => { k.E(12, 12, 9, 10, violet); k.E(12, 12, 6, 7, shade); for (const r of [3, 6, 9]) k.arc(12, 12, r, r * 40, r * 40 + 220, cyan[r > 5 ? 2 : 3]); }],
  bolt: ['blue', (k) => bolt(k)],
  meteor: ['red', (k) => { k.F([[22, 1], [9, 9], [15, 15]], fire[1]); k.F([[19, 1], [8, 11], [13, 16]], fire[2]); flame(k, 9, 13, .7); k.E(9, 15, 6, 6, R.spud); k.P(7, 13, fire[3]); k.L(9, 14, 12, 17, fire[2]); }],
  raise: ['cyan', (k) => { k.F([[3, 17], [21, 17], [23, 22], [1, 22]], wood[1]); for (const x of [5, 19]) { k.L(x, 17, x, 10, bone[2]); for (const d of [-2, 0, 2]) k.L(x, 10, x + d, 7, bone[3]); } skull(k, 12, 9); k.arc(12, 12, 11, 200, 340, cyan[2]); }],
  legion: ['cyan', (k) => { skull(k, 6, 9, .72); skull(k, 18, 9, .72); skull(k, 12, 13); }],
  lich: ['violet', (k) => { skull(k, 12, 13, 1.1, '#8ff0f4'); crown(k, 12, 5); }],
  winter: ['blue', (k) => { k.arc(12, 14, 10, 180, 360, ice[2]); k.arc(12, 14, 9, 180, 360, ice[3]); for (const [x, h] of [[5, 7], [10, 11], [15, 9], [19, 6]]) k.F([[x - 2, 21], [x, 21 - h], [x + 2, 21]], ice[2]); for (const [x, y] of [[8, 7], [14, 5], [17, 10], [11, 9]]) k.P(x, y, bone[3]); }],
  crowns: ['violet', (k) => { for (const [x, y, c] of [[4, 17, fire], [8, 21, R.ice], [16, 21, leaf], [20, 17, gold], [12, 19, violet]]) k.E(x, y, 2.2, 2.2, c); crown(k, 12, 9); }],
  heal: ['green', (k) => { k.F([[9, 3], [15, 3], [15, 9], [21, 9], [21, 15], [15, 15], [15, 21], [9, 21], [9, 15], [3, 15], [3, 9], [9, 9]], leaf[2]); k.L(9, 3, 9, 9, leaf[3]); k.L(3, 9, 9, 9, leaf[3]); k.E(12, 12, 3, 3, R.egg); }],
  stone: ['brown', (k) => { k.E(12, 13, 9, 9, R.spud); k.L(12, 4, 9, 12, shade[1]); k.L(9, 12, 14, 16, shade[1]); k.L(14, 16, 11, 22, shade[1]); }],
  leaf: ['green', (k) => { k.E(12, 11, 6, 9, leaf); k.L(12, 3, 12, 22, leaf[3]); for (const y of [7, 11, 15]) { k.L(12, y + 2, 8, y, leaf[0]); k.L(12, y + 2, 16, y, leaf[0]); } }],
  revive: ['gold', (k) => { for (let a = 0; a < 12; a++) k.L(12, 9, 12 + Math.cos(a * .524) * 11, 9 + Math.sin(a * .524) * 11, gold[a % 2 ? 1 : 3]); heart(k, 12, 12, red); }],
  grace: ['blue', (k) => { for (const [x, y] of [[6, 7], [11, 6], [17, 7]]) k.E(x, y, 5, 4, R.white); for (const [x, y] of [[6, 14], [11, 17], [16, 14], [8, 20], [18, 20]]) { k.L(x, y, x - 1, y + 2, leaf[3]); k.P(x - 1, y + 3, gold[3]); } }],
  saint: ['gold', (k) => { k.arc(12, 6, 6, 0, 360, gold[3]); figure(k, 12, 14, R.egg); k.L(12, 12, 12, 19, gold[2]); k.L(9, 14, 15, 14, gold[2]); }],
  treant: ['green', (k) => { k.F([[8, 9], [16, 9], [19, 22], [13, 18], [5, 22]], wood[2]); k.E(12, 6, 8, 5, leaf); for (const d of [-1, 1]) { k.L(12 + d * 4, 12, 12 + d * 10, 8, wood[2]); k.P(12 + d * 2, 11, gold[3]); } }],
  voice: ['green', (k) => { k.E(12, 12, 6, 8, leaf); k.L(12, 5, 12, 21, leaf[3]); for (const r of [8, 11]) { k.arc(12, 12, r, -35, 35, gold[3]); k.arc(12, 12, r, 145, 215, gold[3]); } }],
  sphere: ['violet', (k) => { k.E(12, 12, 9, 9, violet); k.E(12, 12, 4.4, 4.4, cyan); k.arc(12, 12, 11, 20, 130, gold[3]); k.arc(12, 12, 11, 200, 310, gold[3]); }],
  stars: ['blue', (k) => { for (const [x, y, s] of [[8, 8, 6], [17, 14, 4], [7, 18, 3]]) { k.F([[x, y - s], [x + s / 3, y - s / 3], [x + s, y], [x + s / 3, y + s / 3], [x, y + s], [x - s / 3, y + s / 3], [x - s, y], [x - s / 3, y - s / 3]], gold[2]); k.P(x, y, bone[3]); } }],
  heart: ['red', (k) => heart(k, 12, 11, red)],
  mana: ['blue', (k) => { k.E(12, 15, 6.4, 6.4, R.ice); k.F([[6, 14], [12, 2], [18, 14]], R.ice[2]); k.E(9.5, 13, 1.4, 2.4, [bone[3], bone[3], bone[3], bone[3]]); }],
  stamina: ['green', (k) => bolt(k, leaf)],
  target: ['gold', (k) => { for (const [r, c] of [[10, red[2]], [7, bone[2]], [4, red[2]]]) k.E(12, 12, r, r, [c, c, c, c]); k.E(12, 12, 1.5, 1.5, gold); }],
  bag: ['brown', (k) => { k.E(12, 15, 8, 7, wood); k.F([[9, 4], [15, 4], [14, 9], [10, 9]], wood[2]); k.L(8, 9, 16, 9, gold[3]); }],
  flame: ['red', (k) => flame(k, 12, 10)],
  gate: ['cyan', (k) => { k.arc(12, 11, 8, 180, 360, st[2]); k.arc(12, 11, 9, 180, 360, st[3]); for (const x of [3, 4, 20, 21]) k.L(x, 11, x, 22, st[x < 12 ? 2 : 1]); k.F([[6, 11], [18, 11], [18, 22], [6, 22]], cyan[0]); k.E(12, 15, 4, 6, cyan); }],
  rune: ['cyan', (k) => { k.arc(12, 12, 10, 0, 360, cyan[2]); k.L(12, 4, 12, 20, cyan[3]); k.L(12, 9, 6, 4, cyan[3]); k.L(12, 9, 18, 4, cyan[3]); }],
};

// węzeł -> motyw
const BY_ID = {
  defender: { skill: ['shout', 'wall', 'counter'], adv: ['charge', 'shield'], key: 'tower', weapon: ['hammer', 'quake', 'hammer'], spec: ['tower', 'saint'], great: ['shout', 'quake', 'thorns', 'phoenix'], title: ['wall', 'phoenix'] },
  warrior: { skill: ['charge', 'whirl', 'horn'], adv: ['cleave', 'whirl'], key: 'blood', weapon: ['sword', 'swords', 'cleave'], spec: ['blood', 'swords'], great: ['cleave', 'swords', 'mark', 'blood'], title: ['kingslayer', 'banner'] },
  rogue: { skill: ['stealth', 'dagger', 'poison'], adv: ['stealth', 'swords'], key: 'blood', weapon: ['dagger', 'dagger', 'silent'], spec: ['dagger', 'stealth'], great: ['swap', 'clones', 'hand', 'silent'], title: ['shadowlord', 'coins'] },
  hunter: { skill: ['trap', 'track', 'beast'], adv: ['poison', 'wolf'], key: 'heart', weapon: ['arrow', 'arrow', 'wolf'], spec: ['eye', 'beast'], great: ['wolf', 'beast', 'snare', 'mark'], title: ['beast', 'forest'] },
  archer: { skill: ['arrow', 'rain', 'leap'], adv: ['ricochet', 'eye'], key: 'hourglass', weapon: ['bow', 'bow', 'bow'], spec: ['mark', 'wind'], great: ['stormarrow', 'rain', 'wind', 'hourglass'], title: ['dragon', 'hawk'] },
  mage: { skill: ['fireball', 'frost', 'teleport'], adv: ['bolt', 'meteor'], key: 'sphere', weapon: ['flame', 'rune', 'stars'], spec: ['flame', 'rune'], great: ['raise', 'legion', 'meteor', 'winter'], title: ['lich', 'crowns'] },
  guardian: { skill: ['heal', 'stone', 'leaf'], adv: ['grace', 'shield'], key: 'heart', weapon: ['leaf', 'sphere', 'forest'], spec: ['saint', 'leaf'], great: ['revive', 'grace', 'treant', 'forest'], title: ['saint', 'voice'] },
};
const STAT = { hpPct: 'heart', manaPct: 'mana', staPct: 'stamina', atkPct: 'sword', def: 'shield', crit: 'target', carry: 'bag', resFire: 'flame', resFrost: 'frost', resStorm: 'bolt', resEarth: 'stone' };
const CORE = { 'core.sphere': 'sphere', 'core.blades': 'swords', 'core.stars': 'stars', 'core.wall': 'wall', 'core.shade': 'clones' };

export function iconFor(n) {
  if (CORE[n.id]) return CORE[n.id];
  if (n.t === 'bridge') return 'gate';
  const C = BY_ID[n.r], tail = n.id.split('.')[1] || '';
  let m;
  if (C) {
    if ((m = tail.match(/^(?:skill|mod)(\d)/))) return C.skill[+m[1]];
    if (n.t === 'active') return C.adv[tail[0] === 'l' ? 0 : 1];
    if (n.t === 'key') return C.key;
    if ((m = tail.match(/^rank(\d)/))) return C.weapon[m[1] - 1];
    if ((m = tail.match(/^spec(\d)/))) return C.spec[+m[1]];
    if ((m = tail.match(/^great(\d)([ab])/))) return C.great[m[1] * 2 + (m[2] === 'b' ? 1 : 0)];
    if ((m = tail.match(/^title(\d)/))) return C.title[+m[1]];
  }
  if (n.t === 'start') return 'rune';
  return STAT[Object.keys(n.stats || {})[0]] || 'rune';
}

const cache = new Map();
export function treeIcon(name) {
  if (cache.has(name)) return cache.get(name);
  const [bg, draw] = ICONS[name] || ICONS.rune, k = pad();
  draw(k);
  const cv = document.createElement('canvas'); cv.width = cv.height = 24;
  const g = cv.getContext('2d'), [edge, mid] = BG[bg];
  const gr = g.createRadialGradient(10, 9, 1, 12, 12, 17);
  gr.addColorStop(0, mid); gr.addColorStop(1, edge);
  g.fillStyle = gr; g.fillRect(0, 0, 24, 24);
  g.drawImage(k.canvas(), 0, 0);
  cache.set(name, cv);
  return cv;
}
export const ICON_NAMES = Object.keys(ICONS);
