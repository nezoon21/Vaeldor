// Zawody świąteczne (osobno od ozdób w festival.js). Turniej łuczników: tarcze, łucznicy-goście i strzelanie
// gracza: celownik krąży po tarczy, E wypuszcza strzałę; wiatr znosi, deszcz rozedrgał rękę, burza odwołuje.
export const RANGE = [684, 668];                       // linia strzału gracza
const TARGETS = [[684, 582], [610, 582], [758, 582]];  // środkowa jest dla gracza
const ARCHERS = [['guest_lena', 610, 668, 1], ['guest_tomm', 758, 668, 2]];
const CY = 23, ARROWS = 5, FLIGHT = 0.32;
const score = (r) => (r <= 2.6 ? 10 : r <= 5 ? 7 : r <= 7.6 ? 4 : r <= 10.5 ? 1 : 0);

export class Archery {
  constructor(sprites) { this.sp = sprites; this.on = false; this.t = 0; this.aim = null; this.fly = []; this.stuck = [[], [], []]; this.blocks = []; this.built = null; this.storm = false; this.talk = 4; this.wind = 0; }

  block(world, x, y, w, h) { const r = { x: x - (w >> 1), y: y - h, w, h }, o = { baseRect: () => r }; this.blocks.push(o); world.collision.dynamic.push(o); }
  clear() {
    if (this.built) for (const b of this.blocks) { const d = this.built.collision.dynamic, i = d.indexOf(b); if (i >= 0) d.splice(i, 1); }
    this.blocks = []; this.built = null; this.on = false; this.aim = null; this.fly = []; this.stuck = [[], [], []];
  }

  // ctx: { active, world, weather, player, press, ready, done(), say, t, bubbles, npcGfx, play }
  update(dt, ctx) {
    if (!ctx.active) { if (this.on) this.clear(); return; }
    if (this.built !== ctx.world) {
      this.clear(); this.built = ctx.world; this.on = true;
      for (const [x, y] of TARGETS) this.block(ctx.world, x, y, 20, 6);
      this.gfx = ctx.npcGfx;
    }
    this.on = true; this.t += dt; this.open = ctx.open;
    const w = ctx.weather;
    this.storm = w.storm > 0.5; this.wind = Math.max(-1, Math.min(1, w.wind || 0));
    for (const a of this.fly) {
      a.t += dt;
      if (a.t >= FLIGHT) { if (a.hit) this.stuck[a.to].push([a.dx, a.dy]); a.done = true; if (a.mine) ctx.play('thock'); }
    }
    this.fly = this.fly.filter((a) => !a.done);
    for (const s of this.stuck) if (s.length > 7) s.shift();
    if (!this.open || this.storm) { this.aim = null; return; }

    ARCHERS.forEach(([, x, y, to], i) => {                 // goście strzelają co kilka sekund
      const was = Math.floor((this.t + i * 1.7) / 3.4), now = Math.floor((this.t + i * 1.7 + dt) / 3.4);
      if (was === now) return;
      const a = Math.random() * 7, r = Math.random() * 8;
      this.shoot(x, y, to, Math.cos(a) * r, Math.sin(a) * r, false);
    });
    this.talk -= dt;
    if (this.talk <= 0) {
      this.talk = 9 + Math.random() * 8;
      const near = ARCHERS.filter(([, x, y]) => Math.hypot(x - ctx.player.x, y - ctx.player.y) < 100);
      if (near.length) {
        const [id, x, y] = near[Math.floor(Math.random() * near.length)], line = ctx.t(`fest.archer.${id.slice(6)}${1 + Math.floor(Math.random() * 2)}`);
        ctx.bubbles.show({ x, y, gfx: this.gfx[id] }, line, 3.5 + line.length * 0.05);
      }
    }

    const p = ctx.player, at = Math.hypot(p.x - RANGE[0], p.y - RANGE[1]);
    if (!this.aim) {
      if (ctx.ready && at < 22 && ctx.press) { this.aim = { t: Math.random() * 9, left: ARROWS, total: 0, cd: 0.4 }; ctx.say('contest.start', 6); }
      return;
    }
    const m = this.aim, rain = w.rain > 0.3 ? 1.5 : 1;
    if (at > 30) { this.aim = null; ctx.say('contest.left', 4); return; }
    p.facing = 'up';
    m.t += dt; m.cd -= dt;
    m.dx = (Math.sin(m.t * 2.3) * 7 + Math.sin(m.t * 5.1) * 2.2) * rain;
    m.dy = (Math.sin(m.t * 3.1 + 1) * 6 + Math.sin(m.t * 6.7) * 1.8) * rain;
    if (ctx.press && m.cd <= 0 && m.left > 0) {
      const dx = m.dx + this.wind * 5 + (Math.random() - 0.5) * 1.5, dy = m.dy + (Math.random() - 0.5) * 1.5, pts = score(Math.hypot(dx, dy));
      this.shoot(p.x, p.y, 0, dx, dy, true);
      m.left--; m.total += pts; m.cd = 0.9; ctx.play('whoosh');
      ctx.say(Math.abs(this.wind) > 0.2 ? 'contest.shot_wind' : 'contest.shot', 3, { pts, total: m.total, left: m.left });
      if (!m.left) { this.aim = null; this.result = m.total; ctx.done(m.total); }
    }
  }
  shoot(x, y, to, dx, dy, mine) { this.fly.push({ x, y, to, dx, dy, mine, hit: Math.hypot(dx, dy) <= 12, t: 0 }); }
  get busy() { return !!this.aim; }

  sortables() {
    if (!this.on) return [];
    const out = [];
    const add = (name, fx, fy, ox, oy, id, lift = 0) => { const d = this.sp[name]; out.push({ footX: fx, footY: fy, x: fx + ox, y: fy + oy, lift, img: d.frames[0], id }); };
    TARGETS.forEach(([x, y], i) => {
      add('fest_target', x, y, -13, -36, 4400 + i);
      this.stuck[i].forEach(([dx, dy], k) => add('fest_stuck', x, y + 0.3 + k * 0.01, Math.round(dx) - 2, -CY + Math.round(dy) - 2, 4410 + i * 8 + k));
    });
    for (const [id, x, y] of ARCHERS) {
      if (!this.open || this.storm) break;
      const g = this.gfx[id], list = g.anims.up.idle;
      out.push({ footX: x, footY: y, x: x - g.foot.x, y: y - g.foot.y, img: list[Math.floor(this.t / 0.7) % list.length], id: 4440 + x });
      add('fest_bow', x - 7, y + 0.5, -4, -30, 4450 + x);
    }
    this.fly.forEach((a, i) => {
      const k = Math.min(1, a.t / FLIGHT), [tx, ty] = TARGETS[a.to];
      add('fest_arrow', a.x + (tx + a.dx - a.x) * k, a.y + (ty + 1 - a.y) * k, -2, -8, 4460 + i, 22 + (CY - a.dy - 22) * k);
    });
    if (this.aim) add('fest_reticle', TARGETS[0][0], TARGETS[0][1] + 0.8, Math.round(this.aim.dx + this.wind * 5) - 4, -CY + Math.round(this.aim.dy) - 4, 4490);
    return out;
  }
}
