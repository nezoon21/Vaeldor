// Kamera „jak w Fortnite” (12.12.2026, Anthony wybrał wariant A). Domyślnie: widok z góry 3/4, mysz obraca o ±35°
// (14.12.2026: modele 2.5D są dopracowane tylko w tym zakresie); przy granicy obrót płynnie zwalnia.
//   ?kam=b  nisko zza pleców (szkic)    ?kam=0  dawna kamera bez myszy
// Kliknięcie w grę łapie kursor (Esc oddaje); obracać można też przeciągając prawym przyciskiem.
import { Player } from '../entities/player.js';
import { Npc } from '../entities/npc.js';
import { Enemy } from '../entities/enemy.js';
import { Crowd } from '../entities/crowd.js';

const q = (new URLSearchParams(location.search).get('kam') || 'a').toLowerCase();
// Limit obrotu w radianach; na dworze było bez limitu (żeby przywrócić 360°: out = Infinity)
const YAW_MAX = { out: 35 * Math.PI / 180, indoor: 0.6 }, YAW_SOFT = 10 * Math.PI / 180;
const clampYaw = (y, indoor) => { const m = indoor ? YAW_MAX.indoor : YAW_MAX.out; return Math.max(-m, Math.min(m, y)); };
// obrót od gracza: w stronę granicy coraz wolniej, z powrotem normalnie
function turn(d) {
  const m = CAM.indoor ? YAW_MAX.indoor : YAW_MAX.out;
  if (d * CAM.yaw > 0) d *= Math.max(0, Math.min(1, (m - Math.abs(CAM.yaw)) / YAW_SOFT));
  CAM.yaw = clampYaw(CAM.yaw + d, CAM.indoor);
}
export const CAM = q === 'a' || q === 'b' ? {
  mode: q, yaw: 0,
  pitch: q === 'a' ? 0.74 : 0.24,
  dist: q === 'a' ? 17 : 6,
  fov: q === 'a' ? 40 : 55,
  lookY: q === 'a' ? 1.1 : 1.7,
  side: q === 'a' ? 0 : 0.9,        // przesunięcie w bok (przez prawe ramię)
  ahead: q === 'a' ? 0 : 1.5,
  bars: [], drawBar: null,
  // osobny kąt na zewnątrz i w środku: po wyjściu z domu kamera stoi tak, jak przed wejściem
  world: null, out: 0, indoor: false,
  enter(world) {
    if (world !== this.world) {
      if (this.world && !this.indoor) this.out = this.yaw;
      this.yaw = world.indoor ? 0 : this.out;
      this.world = world; this.indoor = !!world.indoor;
    }
    this.yaw = clampYaw(this.yaw, this.indoor);
  },
} : null;

// Kierunek w świecie -> który sprite pokazać przy obróconej kamerze
const VEC = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
function viewDir(dir, yaw) {
  const v = VEC[dir]; if (!v || !yaw) return dir;
  const x = v[0] * Math.cos(yaw) - v[1] * Math.sin(yaw), y = v[0] * Math.sin(yaw) + v[1] * Math.cos(yaw);
  return Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : (y < 0 ? 'up' : 'down');
}
// Na czas rysowania podmieniamy facing na widziany z kamery, potem wraca (logika gry liczy w świecie)
function wrap(Cls, people) {
  const orig = Cls.prototype.sortables;
  Cls.prototype.sortables = function () {
    const list = people(this), keep = list.map((p) => p.facing);
    for (const p of list) p.facing = viewDir(p.facing, Player.viewYaw);
    const out = orig.call(this);
    list.forEach((p, i) => { p.facing = keep[i]; });
    return out;
  };
}

if (CAM) {
  Player.viewYaw = 0;
  CAM.drawBar = Enemy.prototype.drawBar;
  Enemy.prototype.drawBar = function () { CAM.bars.push(this); };       // renderer rysuje je prosto
  wrap(Player, (p) => [p]); wrap(Npc, (n) => [n]); wrap(Enemy, (e) => [e]); wrap(Crowd, (c) => c.walkers);

  const hint = document.createElement('div');
  Object.assign(hint.style, { position: 'fixed', left: '50%', top: '8px', transform: 'translateX(-50%)', padding: '4px 12px', background: 'rgba(10,8,12,.8)', color: '#f0dcb0', font: '13px monospace', border: '1px solid #6a5030', zIndex: 60, pointerEvents: 'none', whiteSpace: 'nowrap' });
  hint.textContent = 'Kamera: dwa palce w bok po gładziku, klawisze , . albo kliknij i ruszaj myszką (Esc oddaje)';
  document.body.appendChild(hint);
  hint.style.transition = 'opacity 1s';
  setTimeout(() => { hint.style.opacity = 0; }, 12000);

  // okna gry (rozmowa, sklep, karta, menu) potrzebują kursora
  const busy = () => { const v = window.vaeldor; return !!v && [v.dialogue, v.shop, v.sheet, v.pause, v.title, v.wmap, v.calwin].some((w) => w && w.open); };
  setInterval(() => { if (document.pointerLockElement && busy()) document.exitPointerLock(); }, 150);
  let drag = false, last = [0, 0];
  const game = () => document.getElementById('game');
  window.addEventListener('mousedown', (e) => {
    if (e.target !== game()) return;
    if (e.button === 2) { drag = true; last = [e.clientX, e.clientY]; }
    else if (!document.pointerLockElement && !busy() && game().requestPointerLock) game().requestPointerLock();
  });
  window.addEventListener('mouseup', () => { drag = false; });
  window.addEventListener('mousemove', (e) => {
    if (!drag && !document.pointerLockElement) return;
    const locked = !!document.pointerLockElement;
    const dx = locked ? e.movementX : e.clientX - last[0], dy = locked ? e.movementY : e.clientY - last[1];
    last = [e.clientX, e.clientY];
    turn(-dx * 0.0045);
    if (CAM.mode === 'b') CAM.pitch = Math.max(0.08, Math.min(0.6, CAM.pitch + dy * 0.002));
  });
  // gładzik: przesunięcie dwoma palcami w bok obraca (w górę i w dół dalej przybliża)
  window.addEventListener('wheel', (e) => {
    if (e.target !== game()) return;
    e.preventDefault();                               // Safari: bez cofania strony gestem
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) turn(Math.max(-60, Math.min(60, e.deltaX)) * 0.005);
  }, { passive: false });
  // okna gry potrzebują kursora
  window.addEventListener('keydown', (e) => {
    if (/^(KeyE|KeyI|KeyM|KeyK|KeyC|KeyP|Tab|Escape)$/.test(e.code) && document.pointerLockElement) document.exitPointerLock();
    if (e.code === 'Slash') CAM.yaw = 0;
    if (e.code === 'Comma') turn(-0.08);
    if (e.code === 'Period') turn(0.08);
  });
}
