// Drobne zawody świąteczne: Targ Farmerów (największa dynia), Dzień Łowców (tropy), przeciąganie liny na Dożynkach.
// Raz w roku każde; bez kar (bez potrzebnej rzeczy nic nie przepada).
export const PUMPKIN = [684, 584];
export const TRACKS = [[1340, 884], [168, 900], [712, 1152]];     // za murami: przy strumieniu, na zachodzie, za bramą południową
export const TUG = [640, 724];
const VEG = ['pumpkin', 'cabbage', 'potato', 'carrot', 'onion', 'turnip', 'wheat'];
const TUG_TIME = 7;

export class Fairs {
  constructor(sprites) { this.sp = sprites; this.tug = null; this.found = new Set(); this.year = 0; this.id = null; this.phase = 0; this.wet = false; this.hint = null; }

  // ctx: { id, phase, player, weather, year, flags, press, ready, inv, count, removeItem, addItem, say, win(feat), play }
  update(dt, ctx) {
    const { id, phase, player, flags, year, inv } = ctx;
    this.gfx = ctx.npcGfx;
    this.id = phase ? id : null; this.phase = phase; this.hint = null;
    this.wet = ctx.weather.rain > 0.3 || ctx.weather.storm > 0.5;
    if (year !== this.year) { this.year = year; this.found.clear(); }
    if (phase !== 2) { this.tug = null; return; }
    const near = (p, r = 26) => Math.hypot(player.x - p[0], player.y - p[1]) < r;

    if (id === 'farmfair' && flags.farmfairYear !== year && ctx.ready && near(PUMPKIN, 40)) {
      this.hint = 'fest.hint.farmfair';
      if (!ctx.press) return;
      const veg = VEG.find((v) => ctx.count(inv, v));
      if (!veg) return ctx.say('fest.wish.farmfair_empty', 8);
      flags.farmfairYear = year; ctx.removeItem(inv, veg, 1);
      if (veg === 'pumpkin') { ctx.addItem(inv, 'fair_ribbon', 1); inv.gold += 20; ctx.say('fest.wish.farmfair_win', 9); } else { inv.gold += 6; ctx.say('fest.wish.farmfair', 9, { veg }); }
      ctx.win('farm_fair');
    } else if (id === 'hunt' && flags.huntYear !== year && !this.wet) {
      const i = TRACKS.findIndex((p, k) => !this.found.has(k) && near(p, 24));
      if (i < 0 || !ctx.ready) return;
      this.hint = 'fest.hint.hunt';
      if (!ctx.press) return;
      this.found.add(i); ctx.play('select');
      if (this.found.size < TRACKS.length) return ctx.say(`fest.track${this.found.size}`, 7);
      flags.huntYear = year; ctx.addItem(inv, 'hunter_fang', 1); ctx.say('fest.wish.hunt', 9); ctx.win('hunt_day');
    } else if (id === 'harvest' && flags.tugYear !== year) {
      if (!this.tug) {
        if (!ctx.ready || !near(TUG)) return;
        this.hint = 'fest.hint.tug';
        if (ctx.press) { this.tug = { t: 0, pull: 0 }; ctx.say('contest.tug_start', TUG_TIME); }
        return;
      }
      if (!near(TUG, 40)) { this.tug = null; return ctx.say('contest.left', 4); }
      const m = this.tug;
      m.t += dt; this.hint = 'fest.hint.tug_pull';
      if (ctx.press && m.t > 0.3) { m.pull += 1; ctx.play('tick'); }
      m.pos = m.pull * 1.0 - m.t * 3.2;               // trzeba ~3,5 naciśnięć na sekundę
      if (m.t >= TUG_TIME) {
        const won = m.pos > 0; this.tug = null; flags.tugYear = year;
        if (won) { ctx.addItem(inv, 'fair_ribbon', 1); inv.gold += 10; ctx.say('contest.tug_win', 8); } else ctx.say('contest.tug_lose', 8);
        ctx.win('tug_of_war');
      }
    }
  }

  drawGround(ctx) {                                      // tropy leżą płasko na ziemi
    if (this.id !== 'hunt' || this.phase !== 2 || this.wet) return;
    const img = this.sp.fest_tracks.frames[0];
    TRACKS.forEach(([x, y], i) => { if (!this.found.has(i)) ctx.drawImage(img, x - 10, y - 4); });
  }

  sortables() {
    const out = [];
    const add = (name, x, y, id, lift = 0) => { const d = this.sp[name]; out.push({ footX: x, footY: y, x: x - (d.w >> 1), y: y - d.h, lift, img: d.frames[0], id }); };
    if (this.id === 'harvest' && this.phase === 2) {
      const shift = this.tug ? Math.max(-18, Math.min(18, -(this.tug.pos || 0) * 2)) : 0;
      add('fest_rope', TUG[0] + shift, TUG[1] - 6, 4510, 14); add('fest_knot', TUG[0] + shift, TUG[1] - 5, 4511, 9);
      [['guest_borys', -34], ['guest_tomm', 34]].forEach(([nid, dx], i) => {       // przeciwnicy na obu końcach liny
        const g = this.gfx?.[nid]; if (!g) return;
        const list = g.anims.down.idle, x = TUG[0] + shift + dx;
        out.push({ footX: x, footY: TUG[1] - 7, x: x - g.foot.x, y: TUG[1] - 7 - g.foot.y, img: list[0], id: 4512 + i });
      });
    }
    return out;
  }
}

// Świąteczne nakrycia głowy mieszkańców: nakładka na czubku sprite'a (tanio, bez nowych arkuszy)
const HATS = { thaw: 'fest_hat_flowers', harvest: 'fest_hat_wheat', farmfair: 'fest_hat_wheat', solstice: 'fest_hat_winter', archery: 'fest_hat_feather', hunt: 'fest_hat_feather' };
const tops = new WeakMap();
function headTop(gfx) {
  if (!tops.has(gfx)) {
    const c = gfx.anims.down.idle[0], a = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let i = 3; while (i < a.length && a[i] < 128) i += 4;
    tops.set(gfx, Math.floor(i / 4 / c.width));
  }
  return tops.get(gfx);
}
export function hats(sprites, id, people) {
  const d = HATS[id] && sprites[HATS[id]];
  if (!d) return [];
  return people.filter((p) => p.gfx?.anims?.down && p.present !== false).map((p, i) => ({
    footX: Math.round(p.x), footY: Math.round(p.y) + 0.6, x: Math.round(p.x) - (d.w >> 1), y: Math.round(p.y) + 0.6 - p.gfx.foot.y + headTop(p.gfx) + 4 - d.h, img: d.frames[0], alpha: p.alpha ?? 1, id: 5200 + i,
  }));
}
