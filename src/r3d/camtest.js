// Prototypy kamery „jak w Fortnite” do wypróbowania (12.12.2026). Bez ?kam gra wygląda jak dotąd.
//   ?kam=a  widok z góry 3/4, mysz obraca kamerę o 360° wokół bohatera
//   ?kam=b  nisko zza pleców (przez ramię), mysz obraca
// Kliknięcie w grę łapie kursor (Esc oddaje); obracać można też przeciągając prawym przyciskiem.
// We wnętrzach zostaje zwykła kamera (są zbudowane pod widok od południa).
import { Player } from '../entities/player.js';
import { Npc } from '../entities/npc.js';
import { Enemy } from '../entities/enemy.js';
import { Crowd } from '../entities/crowd.js';

const q = (new URLSearchParams(location.search).get('kam') || '').toLowerCase();
export const CAM = q === 'a' || q === 'b' ? {
  mode: q, yaw: 0,
  pitch: q === 'a' ? 0.74 : 0.24,
  dist: q === 'a' ? 17 : 6,
  fov: q === 'a' ? 40 : 55,
  lookY: q === 'a' ? 1.1 : 1.7,
  side: q === 'a' ? 0 : 0.9,        // przesunięcie w bok (przez prawe ramię)
  ahead: q === 'a' ? 0 : 1.5,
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
  wrap(Player, (p) => [p]); wrap(Npc, (n) => [n]); wrap(Enemy, (e) => [e]); wrap(Crowd, (c) => c.walkers);

  const hint = document.createElement('div');
  Object.assign(hint.style, { position: 'fixed', left: '50%', top: '8px', transform: 'translateX(-50%)', padding: '4px 12px', background: 'rgba(10,8,12,.8)', color: '#f0dcb0', font: '13px monospace', border: '1px solid #6a5030', zIndex: 60, pointerEvents: 'none', whiteSpace: 'nowrap' });
  hint.textContent = `Kamera ${CAM.mode.toUpperCase()} · kliknij i ruszaj myszką · Esc oddaje kursor · tylko na zewnątrz`;
  document.body.appendChild(hint);

  let drag = false, last = [0, 0];
  const game = () => document.getElementById('game');
  window.addEventListener('mousedown', (e) => {
    if (e.target !== game()) return;
    if (e.button === 2) { drag = true; last = [e.clientX, e.clientY]; }
    else if (!document.pointerLockElement && game().requestPointerLock) game().requestPointerLock();
  });
  window.addEventListener('mouseup', () => { drag = false; });
  window.addEventListener('mousemove', (e) => {
    if (!drag && !document.pointerLockElement) return;
    const locked = !!document.pointerLockElement;
    const dx = locked ? e.movementX : e.clientX - last[0], dy = locked ? e.movementY : e.clientY - last[1];
    last = [e.clientX, e.clientY];
    CAM.yaw -= dx * 0.0045;
    if (CAM.mode === 'b') CAM.pitch = Math.max(0.08, Math.min(0.6, CAM.pitch + dy * 0.002));
  });
  // okna gry potrzebują kursora
  window.addEventListener('keydown', (e) => {
    if (/^(KeyE|KeyI|KeyM|KeyK|KeyC|KeyP|Tab|Escape)$/.test(e.code) && document.pointerLockElement) document.exitPointerLock();
    if (e.code === 'Slash') CAM.yaw = 0;
  });
}
