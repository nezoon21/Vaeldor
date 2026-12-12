// Towarzysz: bestia zawarta w kreatorze (flags.char.beast) chodzi za bohaterem. Klatki z src/ui/beasts.js (idle/chód/bieg,
// rysowane proceduralnie, zwrócone w prawo; w lewo odbijamy). Nie blokuje ruchu gracza, sam omija podstawy obiektów.
import { beastArt, ANIM_FRAMES, BEASTS_ON } from '../ui/beasts.js';
import { rect } from '../engine/objects.js';

const SCALE = 0.66;                      // bestia 90x72 -> 59x48 px w świecie (bohater ma 24x40)
const FLOAT = { scout: 7, healer: 5 };   // latają / pływają nad ziemią (px)
const FR = { idle: 0.28, walk: 0.11, run: 0.075 };
const FOOT = { x: 45, y: 0 };            // punkt stóp liczony z obrazu (wyznaczany z pikseli)

function build(arch, v) {   // 3 tryby x klatki x 2 kierunki, zmniejszone SCALE
  const out = { idle: [], walk: [], run: [] };
  let footY = 0;
  for (const mode of Object.keys(out)) for (let f = 0; f < ANIM_FRAMES[mode]; f++) {
    const a = beastArt(arch, f, v, mode), w = Math.round(a.w * SCALE), h = Math.round(a.h * SCALE);
    const mk = (flip) => {
      const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
      x.imageSmoothingEnabled = true; if (flip) { x.translate(w, 0); x.scale(-1, 1); }
      x.drawImage(a.full, 0, 0, w, h);
      const im = x.getImageData(0, 0, w, h), d = im.data; for (let i = 3; i < d.length; i += 4) d[i] = d[i] > 110 ? 255 : 0;   // ostre krawędzie pixel artu
      x.putImageData(im, 0, 0);
      return c;
    };
    out[mode].push({ right: mk(false), left: mk(true) });
    if (mode === 'idle' && f === 0) {   // dolna krawędź widocznych pikseli = stopy
      const d = out.idle[0].right.getContext('2d').getImageData(0, 0, w, h).data;
      for (let y = h - 1; y >= 0 && !footY; y--) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { footY = y + 1; break; }
    }
  }
  return { frames: out, w: Math.round(BW_ * SCALE), h: Math.round(BH_ * SCALE), footY };
}
const BW_ = 90, BH_ = 72;

export class Companion {
  constructor() { this.x = 0; this.y = 0; this.dir = 'right'; this.mode = 'idle'; this.t = 0; this.set = null; this.key = ''; this.stuck = 0; this.lift = 0; this.worldId = null; }

  setBeast(beast) {
    const key = beast ? beast.arch + ':' + (beast.color || 0) : '';
    if (key === this.key) return;
    this.key = key; this.arch = beast && beast.arch; this.set = beast ? build(beast.arch, beast.color || 0) : null; this.placed = false;
  }

  update(dt, { world, worldId, player, flags }) {
    const c = flags && flags.char; this.setBeast(BEASTS_ON && c && c.created && c.beast && c.beast.arch ? c.beast : null);
    if (!this.set) return;
    if (!this.placed || worldId !== this.worldId || Math.hypot(player.x - this.x, player.y - this.y) > 260) {
      this.worldId = worldId; this.placed = true; this.x = player.x - 22; this.y = player.y + 4; this.stuck = 0;
    }
    const dx = player.x - this.x, dy = player.y - this.y, d = Math.hypot(dx, dy), want = 26;
    const far = d > want + 10, sprint = d > 80 || player.running;
    let sp = 0;
    if (far) sp = Math.min(sprint ? 150 : 82, (d - want) * 4 + 18);
    const prev = this.mode;
    this.mode = !far ? 'idle' : sprint ? 'run' : 'walk';
    if (sp > 0) {
      const ux = dx / d, uy = dy / d, step = sp * dt, free = (x, y) => !world.collision.hit(rect(x - 7, y - 4, 14, 6));
      let nx = this.x + ux * step, ny = this.y + uy * step;
      if (free(nx, ny)) { this.x = nx; this.y = ny; this.stuck = 0; }
      else if (free(nx, this.y)) { this.x = nx; this.stuck = 0; }
      else if (free(this.x, ny)) { this.y = ny; this.stuck = 0; }
      else { this.stuck += dt; if (this.stuck > 1.2) { this.x = player.x - 18 * Math.sign(ux || 1); this.y = player.y + 3; this.stuck = 0; } }
      if (Math.abs(ux) > 0.2) this.dir = ux < 0 ? 'left' : 'right';
    } else if (Math.abs(dx) > 6) this.dir = dx < 0 ? 'left' : 'right';
    if (this.mode !== prev) this.t = 0;
    this.t += dt;
    const fl = FLOAT[this.arch] || 0;
    this.lift = fl ? fl + Math.sin(this.t * 3 + 1) * 1.5 : 0;
  }

  sortables(worldId) {
    if (!this.set || worldId !== this.worldId) return [];
    const list = this.set.frames[this.mode], f = list[Math.floor(this.t / FR[this.mode]) % list.length], img = f[this.dir];
    return [{ footX: Math.round(this.x), footY: Math.round(this.y), id: 5000, alpha: 1, x: Math.round(this.x) - (img.width >> 1), y: Math.round(this.y) - this.set.footY, img, lift: Math.round(this.lift) }];
  }

  drawUnderlay(ctx, worldId) {
    if (!this.set || worldId !== this.worldId) return;
    ctx.fillStyle = 'rgba(29,26,51,0.38)'; ctx.beginPath(); ctx.ellipse(Math.round(this.x), Math.round(this.y), 12, 3, 0, 0, Math.PI * 2); ctx.fill();
  }
}
