// Efekty otoczenia (pikselami w buforze gry): liście z brzóz, iskry z kuźni, ćmy i świetliki nocą,
// ptaki zrywające się przy podejściu oraz kurz w smugach światła w tawernie.
// world(): przed światłem (liście, ptaki, cienie). glow(): po świetle, więc świeci (iskry, owady, kurz).

const rnd = (a, b) => a + Math.random() * (b - a);
const px = (ctx, x, y, c, a = 1) => { ctx.globalAlpha = a; ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); };

const BIRCH_LEAF = {
  autumn: ['#e0b02a', '#c88a1e', '#a8601a'],
  summer: ['#9ab84a', '#7ea03c'],
  spring: ['#b8d86a', '#d8e8a0'],
  winter: [],
};

// stałe miejsca ptaków w wiosce (na trawie, z dala od budynków)
const BIRD_SPOTS = {
  hollowmere: [[240, 680], [880, 470], [230, 300], [900, 230], [1090, 440], [600, 880]],
};

// źródła: kuźnia (ognisko z manifestu smithy: 115,79) i lampy
const FORGE_OFF = [46, -22];       // względem stóp kuźni
const LAMP_OFF = [0, -33];         // lampa: stopy → płomień

// poświata świetlika 13x13 w 4 poziomach jasności (żółto-zielone pierścienie, rysowane trybem 'lighter')
const FF_SPRITES = [];
function fireflySprite(lvl) {
  if (FF_SPRITES[lvl]) return FF_SPRITES[lvl];
  const c = document.createElement('canvas'); c.width = 13; c.height = 13;
  const g = c.getContext('2d');
  const k = (lvl + 1) / 4;
  for (let y = 0; y < 13; y++) for (let x = 0; x < 13; x++) {
    const d = Math.hypot(x - 6, y - 6);
    if (d > 5.6) continue;
    const a = Math.pow(1 - d / 5.6, 1.6) * 0.85 * k;
    if (a < 0.03) continue;
    g.globalAlpha = a; g.fillStyle = d < 2.2 ? '#d8f060' : '#8cc02c';
    g.fillRect(x, y, 1, 1);
  }
  return (FF_SPRITES[lvl] = c);
}

export class AmbientFx {
  constructor() {
    this.t = 0;
    this.leaves = []; this.sparks = []; this.bugs = []; this.birds = new Map(); this.motes = []; this.embers = [];
    this.timers = { leaf: 0, spark: 0 };
  }

  // ---------- warstwa świata (przed światłem) ----------
  world(ctx, dt, o) {
    this.t += dt;
    const { world, season, darkness, weather, player, camX, camY, viewW, viewH, hour } = o;
    if (world.indoor) return;
    const vis = (x, y, m = 40) => x > camX - m && x < camX + viewW + m && y > camY - m && y < camY + viewH + m;

    // liście z brzóz: lecą z korony, kołyszą się i opadają
    const cols = BIRCH_LEAF[season];
    const calm = weather.type === 'windy' ? 3 : 1;
    this.timers.leaf -= dt;
    if (this.timers.leaf <= 0 && cols.length) {
      this.timers.leaf = rnd(0.25, 0.6) / calm;
      const vb = this.birches(world).filter((b) => vis(b.x, b.y, 20));
      if (vb.length) {
        const b = vb[Math.floor(Math.random() * vb.length)];
        this.leaves.push({ x: b.x + rnd(-10, 10), y: b.y - rnd(24, 44), vy: rnd(7, 12), ph: rnd(0, 6), c: cols[Math.floor(Math.random() * cols.length)], ground: b.y + rnd(-2, 8), age: 0 });
      }
    }
    const wind = weather.dir * (4 + weather.strength * 26);
    for (let i = this.leaves.length - 1; i >= 0; i--) {
      const l = this.leaves[i];
      l.age += dt;
      l.y += l.vy * dt; l.x += (wind + Math.sin(this.t * 2.4 + l.ph) * 7) * dt;
      if (l.y >= l.ground) {
        if (l.age > 40) { this.leaves.splice(i, 1); continue; }
        l.y = l.ground; l.vy = 0; l.rest = (l.rest || 0) + dt;
        if (l.rest > 6) { this.leaves.splice(i, 1); continue; }
        ctx.globalAlpha = Math.min(1, 6 - l.rest);
        ctx.fillStyle = l.c; ctx.fillRect(Math.round(l.x), Math.round(l.y), 3, 1); ctx.fillRect(Math.round(l.x) + 1, Math.round(l.y) + 1, 1, 1);
        ctx.globalAlpha = 1; continue;
      }
      const f = Math.floor(this.t * 5 + l.ph) % 3;
      ctx.fillStyle = l.c;
      const x = Math.round(l.x), y = Math.round(l.y);
      if (f === 0) { ctx.fillRect(x, y, 3, 1); ctx.fillRect(x + 1, y + 1, 1, 1); } else if (f === 1) { ctx.fillRect(x, y, 2, 2); } else { ctx.fillRect(x + 1, y, 1, 2); ctx.fillRect(x, y + 1, 2, 1); }
    }
    ctx.globalAlpha = 1;

    // ptaki: siedzą, zrywają się gdy gracz podejdzie, wracają po jakimś czasie
    if (darkness < 0.55 && weather.type !== 'rain') {
      const spots = BIRD_SPOTS[world.id] || [];
      spots.forEach((s, i) => {
        let flock = this.birds.get(world.id + i);
        if (!flock) {
          flock = { x: s[0], y: s[1], state: 'sit', wait: rnd(0, 20), birds: [] };
          this.birds.set(world.id + i, flock);
        }
        const d = Math.hypot(player.x - s[0], player.y - s[1]);
        if (flock.state === 'sit') {
          if (!flock.birds.length) flock.birds = Array.from({ length: 2 + (i % 3) }, (_, k) => ({ dx: rnd(-7, 7), dy: rnd(-3, 3), face: Math.random() < 0.5 ? -1 : 1, hop: rnd(0, 6), z: 0, vx: 0, vy: 0, flap: rnd(0, 6) }));
          if (d < 52) {
            flock.state = 'fly'; flock.age = 0;
            const away = Math.sign(s[0] - player.x) || 1;
            flock.birds.forEach((b) => { b.vx = away * rnd(26, 46); b.vy = rnd(-12, -4); b.vz = rnd(22, 36); b.delay = rnd(0, 0.35); });
          }
        } else if (flock.state === 'fly') {
          flock.age += dt;
          if (flock.age > 5) { flock.state = 'gone'; flock.wait = 40 + rnd(0, 30); flock.birds = []; }
        } else if (flock.state === 'gone') {
          flock.wait -= dt;
          if (flock.wait <= 0 && d > 150) flock.state = 'sit';
        }
        if (!vis(s[0], s[1], 60) && flock.state !== 'fly') return;
        for (const b of flock.birds) {
          if (flock.state === 'sit') {
            b.hop += dt;
            const hop = Math.floor(b.hop * 1.3) % 9 === 0 && (b.hop % 1) < 0.15 ? 1 : 0;
            const x = Math.round(s[0] + b.dx), y = Math.round(s[1] + b.dy);
            ctx.globalAlpha = 0.35; ctx.fillStyle = '#10140c'; ctx.fillRect(x - 1, y + 1, 4, 1);
            ctx.globalAlpha = 1;
            const f = b.face, hx = f > 0 ? x + 4 : x - 2;
            ctx.fillStyle = '#4a2e1a'; ctx.fillRect(x, y - 3 - hop, 4, 2);                 // grzbiet
            ctx.fillStyle = '#7a5230'; ctx.fillRect(x + 1, y - 3 - hop, 2, 1);             // jasny pas na grzbiecie
            ctx.fillStyle = '#d8c090'; ctx.fillRect(x + (f > 0 ? 1 : 0), y - 1 - hop, 3, 1); // jasny brzuch
            ctx.fillStyle = '#2a1a10'; ctx.fillRect(hx, y - 4 - hop, 2, 2);                // główka
            ctx.fillStyle = '#e8d8b0'; ctx.fillRect(hx + (f > 0 ? 0 : 1), y - 3 - hop, 1, 1); // policzek
            ctx.fillStyle = '#d8a030'; ctx.fillRect(f > 0 ? hx + 2 : hx - 1, y - 3 - hop, 1, 1); // dziób
            ctx.fillStyle = '#3a2412'; ctx.fillRect(x + (f > 0 ? -1 : 4), y - 2 - hop, 1, 1);   // ogon
          } else if (flock.state === 'fly') {
            if (b.delay > 0) { b.delay -= dt; }
            else {
              b.dx += b.vx * dt; b.dy += b.vy * dt; b.z += b.vz * dt; b.vz += 6 * dt; b.flap += dt * 14;
            }
            const x = Math.round(s[0] + b.dx), y = Math.round(s[1] + b.dy - b.z);
            const fade = Math.max(0, 1 - flock.age / 4.5);
            // cień na ziemi
            ctx.globalAlpha = 0.22 * fade; ctx.fillStyle = '#10140c';
            ctx.fillRect(Math.round(s[0] + b.dx) - 1, Math.round(s[1] + b.dy) + 1, 3, 1);
            ctx.globalAlpha = fade;
            ctx.fillStyle = '#3a2412';
            const up = Math.floor(b.flap) % 2 === 0;
            ctx.fillRect(x - 1, y, 3, 1);                                             // tułów
            ctx.fillStyle = '#6a4428'; ctx.fillRect(x, y - 1, 1, 1); 
            ctx.fillStyle = '#3a2412';
            if (up) { ctx.fillRect(x - 3, y - 2, 2, 1); ctx.fillRect(x - 4, y - 1, 1, 1); ctx.fillRect(x + 2, y - 2, 2, 1); ctx.fillRect(x + 4, y - 1, 1, 1); }
            else { ctx.fillRect(x - 3, y + 1, 2, 1); ctx.fillRect(x - 4, y + 2, 1, 1); ctx.fillRect(x + 2, y + 1, 2, 1); ctx.fillRect(x + 4, y + 2, 1, 1); }
            ctx.globalAlpha = 1;
          }
        }
      });
    }
  }

  birches(world) {
    if (this._bw !== world.id) { this._bw = world.id; this._b = world.objects.filter((b) => /^birch/.test(b.def.name || '')); }
    return this._b;
  }

  // ---------- warstwa blasku (po świetle) ----------
  glow(ctx, dt, o) {
    const { world, season, darkness, weather, camX, camY, viewW, viewH, hour } = o;
    const sx = (x) => x - camX, sy = (y) => y - camY;

    if (world.indoor) { this.tavern(ctx, dt, o); return; }
    const vis = (x, y, m = 30) => x > camX - m && x < camX + viewW + m && y > camY - m && y < camY + viewH + m;

    // iskry z kuźni (gdy palenisko pracuje: dniem w godzinach pracy kowala, aż do wieczora)
    const forges = world.objects.filter((b) => b.def.name === 'smithy');
    this.timers.spark -= dt;
    const working = hour >= 6 && hour < 21 && weather.type !== 'rain';
    for (const f of forges) {
      const fx = f.x + FORGE_OFF[0], fy = f.y + FORGE_OFF[1];
      if (!vis(fx, fy, 60)) continue;
      if (working && this.timers.spark <= 0) {
        this.timers.spark = rnd(0.08, 0.35);
        const n = 2 + Math.floor(Math.random() * 3);
        for (let k = 0; k < n; k++) this.sparks.push({ x: fx + rnd(-2, 2), y: fy + rnd(-1, 1), vx: rnd(-16, 16), vy: rnd(-70, -34), age: 0, life: rnd(0.7, 1.4) });
      }
    }
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.age += dt; s.vy += 60 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.age > s.life) { this.sparks.splice(i, 1); continue; }
      const k = s.age / s.life;
      const c = k < 0.3 ? '#fff0b0' : k < 0.65 ? '#ffb83a' : '#d8501c';
      px(ctx, sx(s.x), sy(s.y), c, 1 - k * 0.5);
      if (k < 0.65) px(ctx, sx(s.x) + 1, sy(s.y), c, 0.7 - k * 0.5);
      if (k < 0.3) px(ctx, sx(s.x) - Math.sign(s.vx), sy(s.y) - Math.sign(s.vy), '#ff9a2a', 0.5);
    }

    // owady przy lampach (ćmy) i na łąkach (świetliki w ciepłe noce)
    const night = darkness > 0.45 && weather.type !== 'rain';
    if (night) {
      if (!this.bugReady || this.bugWorld !== world.id) {
        this.bugWorld = world.id; this.bugReady = true; this.bugs = [];
        for (const b of world.objects) {
          if (b.def.kind !== 'lamp') continue;
          for (let k = 0; k < 2; k++) this.bugs.push({ type: 'moth', cx: b.x + LAMP_OFF[0], cy: b.y + LAMP_OFF[1], a: rnd(0, 6.28), r: rnd(5, 14), sp: rnd(1.5, 3) * (Math.random() < 0.5 ? -1 : 1), ph: rnd(0, 6), x: 0, y: 0 });
        }
        if (season !== 'winter') {   // wiosna i lato najgęściej, jesienią mniej
          const nFly = season === 'autumn' ? 55 : 85;
          for (let k = 0; k < nFly; k++) this.bugs.push({ type: 'fly', cx: rnd(40, world.w * 16 - 40), cy: rnd(80, world.h * 16 - 60), a: rnd(0, 6.28), r: rnd(6, 18), sp: rnd(0.3, 0.8), ph: rnd(0, 6), f1: rnd(1.3, 2.6), f2: rnd(0.5, 1.4), x: 0, y: 0 });
        }
      }
      for (const b of this.bugs) {
        b.a += b.sp * dt;
        if (b.type === 'moth') {
          b.x = b.cx + Math.cos(b.a) * b.r + Math.sin(this.t * 7 + b.ph) * 2;
          b.y = b.cy + Math.sin(b.a * 1.3) * b.r * 0.6 + Math.cos(this.t * 9 + b.ph) * 2;
          if (!vis(b.x, b.y)) continue;
          const flutter = Math.floor(this.t * 14 + b.ph) % 2;
          px(ctx, sx(b.x), sy(b.y), '#fff6dc', 1);
          px(ctx, sx(b.x), sy(b.y) + 1, '#f0e6c8', 0.8);
          px(ctx, sx(b.x) - 1, sy(b.y) - flutter, '#d8cca4', 0.8); px(ctx, sx(b.x) + 1, sy(b.y) - flutter, '#d8cca4', 0.8);
        } else {
          b.x = b.cx + Math.cos(b.a) * b.r + Math.sin(this.t * 0.7 + b.ph) * 6;
          b.y = b.cy + Math.sin(b.a * 1.3 + b.ph) * b.r * 0.7 + Math.sin(this.t * 1.1 + b.ph * 2) * 2;
          if (!vis(b.x, b.y, 12)) continue;
          // nierówny rytm: dwie fale o własnych okresach, błysk tylko na szczycie
          const w = Math.sin(this.t * b.f1 + b.ph) + 0.6 * Math.sin(this.t * b.f2 + b.ph * 2.3);
          const pulse = Math.min(1, Math.max(0, (w + 0.1) / 1.1));
          const X = Math.round(sx(b.x)), Y = Math.round(sy(b.y));
          // ledwo widoczne ciało owada także między błyskami
          ctx.globalAlpha = 0.4; ctx.fillStyle = '#1a2208'; ctx.fillRect(X, Y, 1, 1);
          if (pulse <= 0.02) continue;
          const prev = ctx.globalCompositeOperation;
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.3 + 0.7 * pulse;
          ctx.drawImage(fireflySprite(Math.min(3, Math.floor(pulse * 4))), X - 6, Y - 6);
          ctx.globalCompositeOperation = prev;
          ctx.globalAlpha = 1; ctx.fillStyle = pulse > 0.55 ? '#fbffd0' : '#e4f87a';
          ctx.fillRect(X, Y, 1, 1);
          if (pulse > 0.7) { ctx.globalAlpha = 0.9; ctx.fillRect(X, Y + 1, 1, 1); }
        }
      }
      ctx.globalAlpha = 1;
    }
  }

  // ---------- wnętrze tawerny: smugi światła z okien i kurz, iskry z kominka ----------
  tavern(ctx, dt, o) {
    const { world, darkness, hour, camX, camY } = o;
    if (world.id !== 'tavern_interior') return;
    if (window.vaeldor && window.vaeldor.renderer && window.vaeldor.renderer.inter) return;   // wnętrze 3D (?wnetrze=A|B) ma własne smugi, kurz i iskry
    const sx = (x) => x - camX, sy = (y) => y - camY;
    const day = darkness < 0.55 && hour >= 6.5 && hour < 19;
    const shafts = [[124, 50], [156, 50]];   // początek smugi na ścianie (okna)
    if (day) {
      const str = 1 - darkness * 1.4;
      for (const [x0, y0] of shafts) {
        // dithered skośny pas światła: od okna w dół i w prawo do podłogi
        for (let y = 0; y < 98; y++) {
          const w = 8 + y * 0.14, off = y * 0.55;
          for (let x = 0; x < w; x++) {
            if (((x + y) & 1) === 0 && (y & 1) === 0) continue;
            const a = (0.27 - y * 0.0018) * str * (x < 1.5 || x > w - 2 ? 0.6 : 1);
            if (a <= 0) continue;
            ctx.globalAlpha = a; ctx.fillStyle = '#ffe8a8';
            ctx.fillRect(Math.round(sx(x0 + x + off)), Math.round(sy(y0 + y)), 1, 1);
          }
        }
      }
      ctx.globalAlpha = 1;
      if (this.motes.length < 28 && Math.random() < dt * 14) {
        const sh = shafts[Math.floor(Math.random() * shafts.length)];
        const y = rnd(0, 90);
        this.motes.push({ x: sh[0] + y * 0.55 + rnd(1, 7), y: sh[1] + y, vx: rnd(-1.5, 1.5), vy: rnd(1, 3.5), ph: rnd(0, 6), age: 0, life: rnd(5, 10) });
      }
    } else if (this.motes.length) this.motes.length = Math.max(0, this.motes.length - 1);
    for (let i = this.motes.length - 1; i >= 0; i--) {
      const m = this.motes[i];
      m.age += dt; m.x += (m.vx + Math.sin(this.t * 0.9 + m.ph) * 2.2) * dt; m.y += (m.vy + Math.cos(this.t * 0.7 + m.ph) * 1.5) * dt;
      if (m.age > m.life || m.y > 160) { this.motes.splice(i, 1); continue; }
      const k = m.age / m.life;
      const tw = 0.55 + 0.45 * Math.sin(this.t * 2.2 + m.ph * 3);
      px(ctx, sx(m.x), sy(m.y), '#fff2c8', Math.sin(k * Math.PI) * tw);
    }
    // żar z kominka
    if (Math.random() < dt * 5) this.embers.push({ x: 230 + rnd(-8, 8), y: 70, vx: rnd(-3, 3), vy: rnd(-16, -8), age: 0, life: rnd(0.7, 1.4) });
    for (let i = this.embers.length - 1; i >= 0; i--) {
      const e = this.embers[i];
      e.age += dt; e.x += (e.vx + Math.sin(this.t * 6 + i) * 2) * dt; e.y += e.vy * dt;
      if (e.age > e.life) { this.embers.splice(i, 1); continue; }
      const k = e.age / e.life;
      px(ctx, sx(e.x), sy(e.y), k < 0.5 ? '#ffc040' : '#d85a20', 1 - k);
    }
    ctx.globalAlpha = 1;
  }
}
