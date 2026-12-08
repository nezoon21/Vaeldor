// Nakładka debug (F3): ścieżki, strefy wejść, podstawy (kolizje), punkty stóp, dachy/korony, błędy walidatora.
// Rysowana w buforze świata, więc linie mają dokładnie 1 piksel świata.
import { TILE } from '../gfx/assets.js';
import { PATH, ENTRANCE } from './occupancy.js';

function frame(ctx, r, color) {
  ctx.fillStyle = color;
  ctx.fillRect(r.x, r.y, r.w, 1);
  ctx.fillRect(r.x, r.y + r.h - 1, r.w, 1);
  ctx.fillRect(r.x, r.y, 1, r.h);
  ctx.fillRect(r.x + r.w - 1, r.y, 1, r.h);
}

const overlapsView = (a, v) => a.x < v.x + v.w && v.x < a.x + a.w && a.y < v.y + v.h && v.y < a.y + a.h;

export function drawDebug(ctx, { world, player, view, blink }) {
  const occ = world.occupancy;
  const tx0 = Math.max(0, Math.floor(view.x / TILE)), ty0 = Math.max(0, Math.floor(view.y / TILE));
  const tx1 = Math.min(world.w - 1, Math.floor((view.x + view.w) / TILE));
  const ty1 = Math.min(world.h - 1, Math.floor((view.y + view.h) / TILE));

  // Ścieżki (zielone) i strefy wejść (niebieskie)
  for (let y = ty0; y <= ty1; y++) {
    for (let x = tx0; x <= tx1; x++) {
      if (occ.has(x, y, ENTRANCE)) {
        ctx.fillStyle = 'rgba(64, 140, 255, 0.35)';
        ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
      } else if (occ.has(x, y, PATH)) {
        ctx.fillStyle = 'rgba(120, 255, 120, 0.12)';
        ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
      }
    }
  }
  for (const e of occ.entrances) frame(ctx, e.rect, '#4a8cff');

  // Dachy i korony (cyjan), podstawy (czerwone), punkty stóp (żółte)
  for (const o of world.objects) {
    if (!overlapsView(o.bounds(), view)) continue;
    const oh = o.fadeRect();
    if (oh) frame(ctx, oh, 'rgba(80, 230, 230, 0.6)');
    const b = o.baseRect();
    if (b) frame(ctx, b, '#ff4a4a');
    ctx.fillStyle = '#ffe14a';
    ctx.fillRect(o.x - 1, o.y, 3, 1);
    ctx.fillRect(o.x, o.y - 1, 1, 3);
  }

  // Gracz: hitbox stóp, ciało (do dachów) i punkt stóp
  frame(ctx, player.bodyRect(), 'rgba(255, 255, 255, 0.5)');
  frame(ctx, player.baseRect(Math.round(player.x), Math.round(player.y)), '#ff4aff');
  ctx.fillStyle = '#ffe14a';
  ctx.fillRect(Math.round(player.x) - 1, Math.round(player.y), 3, 1);
  ctx.fillRect(Math.round(player.x), Math.round(player.y) - 1, 1, 3);

  // Problemy z walidatora: miganie
  if (blink) {
    for (const p of world.report.problems) {
      ctx.fillStyle = p.level === 'error' ? 'rgba(255, 0, 80, 0.6)' : 'rgba(255, 170, 0, 0.5)';
      ctx.fillRect(p.rect.x, p.rect.y, p.rect.w, p.rect.h);
    }
  }
}
