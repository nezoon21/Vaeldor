// Życie tawerny: kości na stole zachodnim (gracze przy nim rzucają co kilka sekund), nuty barda, "Z z z" śpiącego włóczęgi.
// Rysowane pikselami w świecie (ctx po przesunięciu kamery). Bez dźwięku: muzyka bardzie jest w src/audio/music.js.
const PIPS = [[], [[1, 1]], [[0, 0], [2, 2]], [[0, 0], [1, 1], [2, 2]], [[0, 0], [2, 0], [0, 2], [2, 2]], [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]]];
const NOTE = ['..##', '..#.', '..#.', '.##.', '###.', '##..'];
const Z = ['###', '..#', '.#.', '#..', '###'];

export class TavernLife {
  constructor(npcs, bubbles, t) {
    this.byId = (id) => npcs.find((n) => n.id === id);
    this.bubbles = bubbles; this.t = t;
    this.dice = { t: 3, roll: 0, a: 3, b: 5, c: 2, d: 6 };
    this.parts = []; this.noteCd = 0; this.zCd = 0;
  }

  update(dt, worldId, player) {
    if (worldId !== 'tavern_interior') { this.parts.length = 0; return; }
    const d = this.dice, p1 = this.byId('dicer1'), p2 = this.byId('drunk1');
    d.t -= dt;
    if (d.roll > 0) {
      d.roll -= dt;
      if (d.roll <= 0 && p1 && p2 && p1.present && p2.present) {
        const who = Math.random() < 0.5 ? p1 : p2;
        if (Math.hypot(player.x - who.x, player.y - who.y) < 110 && !this.bubbles.has(who)) {
          const n = 5; this.bubbles.show(who, this.t(`crowd.dice.${1 + Math.floor(Math.random() * n)}`), 2.2);
        }
      }
    } else if (d.t <= 0) { d.t = 6 + Math.random() * 7; d.roll = 0.75; }
    const bard = this.byId('bard');
    this.noteCd -= dt;
    if (bard && bard.present && this.noteCd <= 0) { this.noteCd = 0.7 + Math.random() * 0.8; this.parts.push({ k: 'n', x: bard.x + 5 + Math.random() * 8, y: bard.y - 30, t: 0, v: Math.random() < 0.5 ? 1 : 0 }); }
    const sl = this.byId('sleeper');
    this.zCd -= dt;
    if (sl && sl.present && this.zCd <= 0) { this.zCd = 1.8; this.parts.push({ k: 'z', x: sl.x + 6, y: sl.y - 24, t: 0, v: 0 }); }
    for (const p of this.parts) p.t += dt;
    this.parts = this.parts.filter((p) => p.t < (p.k === 'n' ? 2.6 : 3.4));
  }

  draw(ctx, worldId) {
    if (worldId !== 'tavern_interior') return;
    const d = this.dice, p1 = this.byId('dicer1'), p2 = this.byId('drunk1');
    if (p1 && p2 && p1.present && p2.present) {
      const spots = [[91, 122], [99, 125]];
      const vals = [d.a, d.b];
      for (let i = 0; i < 2; i++) {
        let [x, y] = spots[i], v = vals[i];
        if (d.roll > 0) {
          const u = 1 - d.roll / 0.75;
          y -= Math.round(Math.sin(u * Math.PI) * 9); x += Math.round((i ? -1 : 1) * (1 - u) * 3);
          v = 1 + (Math.floor(u * 14) + i * 3) % 6;
          if (u > 0.98) { d.a = 1 + Math.floor(Math.random() * 6); d.b = 1 + Math.floor(Math.random() * 6); }
        }
        ctx.fillStyle = '#2a1a1c'; ctx.fillRect(x - 1, y - 1, 5, 5);
        ctx.fillStyle = '#e8dcc0'; ctx.fillRect(x, y, 3, 3);
        ctx.fillStyle = '#a89878'; ctx.fillRect(x + 2, y + 2, 1, 1);
        ctx.fillStyle = '#2a1a1c';
        for (const [px, py] of PIPS[v]) if (v === 1 || v === 2 || v === 3 || true) ctx.fillRect(x + (px === 2 ? 2 : px), y + (py === 2 ? 2 : py), 1, 1);
      }
    }
    for (const p of this.parts) {
      const a = p.k === 'n' ? Math.min(1, p.t * 3, (2.6 - p.t) * 1.5) : Math.min(1, p.t * 3, (3.4 - p.t) * 1.2);
      ctx.globalAlpha = Math.max(0, a) * 0.9;
      const x = Math.round(p.x + Math.sin(p.t * 3 + p.v * 2) * 3 + p.t * (p.k === 'n' ? 3 : 2)), y = Math.round(p.y - p.t * (p.k === 'n' ? 9 : 5));
      const g = p.k === 'n' ? NOTE : Z, col = p.k === 'n' ? '#efe2b8' : '#b4c4e0', sh = '#1a1420';
      for (let r = 0; r < g.length; r++) for (let c = 0; c < g[r].length; c++) if (g[r][c] === '#') {
        ctx.fillStyle = sh; ctx.fillRect(x + c + 1, y + r + 1, 1, 1);
      }
      for (let r = 0; r < g.length; r++) for (let c = 0; c < g[r].length; c++) if (g[r][c] === '#') {
        ctx.fillStyle = col; ctx.fillRect(x + c, y + r, 1, 1);
      }
    }
    ctx.globalAlpha = 1;
  }
}
