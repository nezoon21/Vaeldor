// Zachowania zwierząt (niezależne od grafiki i mapy; wpięcie do świata po zakończeniu wątku NPC).
// Użycie: const a = new Animal('hen', x, y, {home:{x,y,r}, seed}); a.update(dt, ctx);
// ctx = { player:{x,y}|null, night:bool, blocked:(x,y)=>bool }  (blocked = kolizja podstawy, opcjonalne)
// Wynik do rysowania: a.x, a.y, a.dir ('left'|'right'), a.anim, a.t (czas w animacji).

export const SPECIES = {
  //          prędkość px/s, strach (promień ucieczki), zasięg od domu, anim. „zajęcia”, nocny sen
  cat:    { speed: 26, run: 70, fear: 36, roam: 120, busy: ['sit', 'lick'], sleepsNight: false, napChance: .35 },
  hen:    { speed: 14, run: 48, fear: 40, roam: 60,  busy: ['peck', 'peck', 'peck'], sleepsNight: true },
  rooster:{ speed: 14, run: 50, fear: 30, roam: 60,  busy: ['peck', 'crow'], sleepsNight: true },
  duck:   { speed: 14, run: 40, fear: 34, roam: 80,  busy: ['preen', 'idle'], sleepsNight: true },
  goose:  { speed: 15, run: 44, fear: 0,  roam: 80,  busy: ['honk', 'idle'], sleepsNight: true, aggro: 44 },
  pig:    { speed: 12, run: 38, fear: 26, roam: 44,  busy: ['root', 'root', 'idle'], sleepsNight: true },
  cow:    { speed: 9,  run: 30, fear: 20, roam: 60,  busy: ['graze', 'graze', 'chew'], sleepsNight: true },
  sheep:  { speed: 10, run: 42, fear: 34, roam: 70,  busy: ['graze', 'graze'], sleepsNight: true, flock: true },
  goat:   { speed: 13, run: 46, fear: 28, roam: 70,  busy: ['graze', 'idle', 'headbutt'], sleepsNight: true },
  horse:  { speed: 20, run: 70, fear: 24, roam: 70,  busy: ['graze', 'idle', 'swish'], sleepsNight: true },
  donkey: { speed: 14, run: 40, fear: 0,  roam: 50,  busy: ['graze', 'bray'], sleepsNight: true },
  dog:    { speed: 22, run: 62, fear: 0,  roam: 90,  busy: ['sit', 'sniff', 'scratch'], sleepsNight: true, follows: 60 },
  hound:  { speed: 24, run: 66, fear: 0,  roam: 110, busy: ['sniff', 'sit'], sleepsNight: false, follows: 60 },
  pigeon: { speed: 14, run: 60, fear: 44, roam: 70,  busy: ['peck', 'peck', 'coo'], sleepsNight: true, flies: true },
  sparrow:{ speed: 20, run: 80, fear: 52, roam: 50,  busy: ['peck', 'hop'], sleepsNight: true, flies: true },
  mouse:  { speed: 28, run: 90, fear: 56, roam: 40,  busy: ['sniff', 'idle'], sleepsNight: false, nocturnal: true },
  bee:    { speed: 40, run: 40, fear: 0,  roam: 22,  busy: [], sleepsNight: true, flies: true, hover: true },
};

// Mała deterministyczna losowość (mulberry32), żeby zwierzęta były powtarzalne w testach
function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

export class Animal {
  constructor(species, x, y, opts = {}) {
    this.sp = SPECIES[species];
    if (!this.sp) throw new Error('Nieznany gatunek: ' + species);
    this.species = species;
    this.x = x; this.y = y;
    this.home = opts.home || { x, y, r: this.sp.roam };
    this.variant = opts.variant ?? 0;            // wariant wyglądu (umaszczenie), losowany przez spawner
    this.rand = rng(opts.seed ?? Math.floor(x * 7919 + y * 104729));
    this.dir = this.rand() < .5 ? 'left' : 'right';
    this.anim = 'idle'; this.t = 0;
    this.state = 'idle'; this.timer = 1 + this.rand() * 3;
    this.target = null; this.vx = 0; this.vy = 0;
    this.airborne = 0;                          // ptaki: czas lotu po spłoszeniu
    this.tame = 0;                               // poziom przyjaźni z graczem (0-3): oswojone nie uciekają, psy chodzą za graczem
    this.herd = null;                            // owce: wspólny punkt stada ustawia spawner
  }

  _set(state, anim, timer) { this.state = state; this.anim = anim; this.timer = timer; this.t = 0; }

  _free(x, y, ctx) { return !ctx.blocked || !ctx.blocked(x, y); }

  _step(dx, dy, speed, dt, ctx) {
    const d = Math.hypot(dx, dy) || 1;
    const nx = this.x + dx / d * speed * dt, ny = this.y + dy / d * speed * dt;
    if (this.sp.flies && this.airborne > 0) { this.x = nx; this.y = ny; }
    else if (this._free(nx, ny, ctx)) { this.x = nx; this.y = ny; }
    else if (this._free(nx, this.y, ctx)) this.x = nx;
    else if (this._free(this.x, ny, ctx)) this.y = ny;
    else return false;                                    // zablokowany: wybierz nowy cel
    if (Math.abs(dx) > .2) this.dir = dx > 0 ? 'right' : 'left';
    return true;
  }

  _pickTarget(ctx) {
    const h = this.home;
    for (let k = 0; k < 6; k++) {
      const a = this.rand() * Math.PI * 2, r = (.25 + this.rand() * .75) * h.r;
      let tx = h.x + Math.cos(a) * r, ty = h.y + Math.sin(a) * r * .7;
      if (h.box) { tx = h.box[0] + this.rand() * (h.box[2] - h.box[0]); ty = h.box[1] + this.rand() * (h.box[3] - h.box[1]); }
      if (this.herd) { tx = this.herd.x + (this.rand() - .5) * 28; ty = this.herd.y + (this.rand() - .5) * 20; }
      if (this._free(tx, ty, ctx)) return { x: tx, y: ty };
    }
    return { x: h.x, y: h.y };
  }

  update(dt, ctx = {}) {
    this.t += dt;
    const sp = this.sp, p = ctx.player;
    const dP = p ? Math.hypot(p.x - this.x, p.y - this.y) : Infinity;
    if (this.airborne > 0) this.airborne -= dt;

    // sen: wg pory doby
    const sleepy = ctx.night ? sp.sleepsNight : sp.nocturnal;
    if (sleepy && !sp.nocturnal && this.state !== 'sleep' && this.state !== 'flee' && dP > 40) {
      this._set('sleep', 'sleep', 5 + this.rand() * 6);
    }
    if (this.state === 'sleep') {
      if (dP < sp.fear * .7 || (!sleepy && (this.timer -= dt) <= 0)) this._set('idle', 'idle', 1 + this.rand() * 2);
      return;
    }

    // ucieczka przed graczem (ptaki wzlatują, reszta ucieka w przeciwną stronę)
    const fearR = sp.fear * (p && p.running ? 1.6 : 0.85);   // biegnący gracz płoszy z dalszej odległości
    if (sp.fear && !this.tame && dP < fearR && this.state !== 'flee') {
      this._set('flee', sp.flies ? 'fly' : 'run', 1.2 + this.rand() * 1.2);
      if (sp.flies) this.airborne = this.timer + .4;
      this.target = { x: this.x + (this.x - p.x) * 3, y: this.y + (this.y - p.y) * 3 };
    }
    // gęsi atakują blisko; pies chodzi za graczem, jeśli go zna (opts.follow ustawia spawner)
    if (sp.aggro && dP < sp.aggro && this.state !== 'flee' && this.state !== 'attack') this._set('attack', 'honk', 1.5);
    if (sp.follows && (this.follow || this.tame >= 2) && dP < 140 && dP > sp.follows && this.state !== 'flee') {
      this.state = 'follow'; this.anim = 'walk';
      this._step(p.x - this.x, p.y - this.y, sp.run * .7, dt, ctx);
      return;
    }

    switch (this.state) {
      case 'idle': case 'busy':
        if ((this.timer -= dt) <= 0) {
          if (this.state === 'idle' && sp.busy.length && this.rand() < .6) {
            this._set('busy', sp.busy[Math.floor(this.rand() * sp.busy.length)], 2 + this.rand() * 4);
          } else if (this.rand() < .25 && !sp.hover) {
            this._set('idle', 'idle', 1.5 + this.rand() * 3);
          } else {
            this.target = this._pickTarget(ctx);
            this._set('walk', 'walk', 6 + this.rand() * 4);
          }
        }
        if (sp.hover) { this.anim = 'fly'; this.x += Math.sin(this.t * 3.1) * .3; this.y += Math.cos(this.t * 2.3) * .25; }
        break;
      case 'walk': {
        const dx = this.target.x - this.x, dy = this.target.y - this.y;
        if (Math.hypot(dx, dy) < 2 || (this.timer -= dt) <= 0 || !this._step(dx, dy, sp.speed, dt, ctx))
          this._set('idle', 'idle', 1 + this.rand() * 3);
        break;
      }
      case 'flee': {
        const dx = this.target.x - this.x, dy = this.target.y - this.y;
        this._step(dx, dy, sp.run, dt, ctx);
        if ((this.timer -= dt) <= 0) {
          this.airborne = 0;
          // pies i gęś po ucieczce wracają do domu, reszta się uspokaja
          this.target = { x: this.home.x, y: this.home.y }; this._set('walk', 'walk', 6);
        }
        break;
      }
      case 'attack':
        if (p) this._step(p.x - this.x, p.y - this.y, sp.run * .8, dt, ctx);
        if ((this.timer -= dt) <= 0) this._set('idle', 'idle', 2);
        break;
    }
    // zagroda: twardy zakres ruchu (pole home.box = [x0,y0,x1,y1])
    const bx = this.home.box;
    if (bx) { this.x = Math.max(bx[0], Math.min(bx[2], this.x)); this.y = Math.max(bx[1], Math.min(bx[3], this.y)); }
    // dom: nie oddalaj się za bardzo (np. po ucieczce)
    const dh = Math.hypot(this.x - this.home.x, this.y - this.home.y);
    if (!bx && dh > this.home.r * 2 && this.state !== 'flee') { this.target = { x: this.home.x, y: this.home.y }; this._set('walk', 'walk', 8); }
  }
}

// Wygodny spawner stada/podwórka: losuje wariant dla każdego zwierzęcia (nic się nie powtarza)
export function spawnGroup(species, n, home, variants, seed = 1) {
  const r = rng(seed), out = [];
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, d = r() * home.r * .8;
    const sx = home.box ? home.box[0] + r() * (home.box[2] - home.box[0]) : home.x + Math.cos(a) * d;
    const sy = home.box ? home.box[1] + r() * (home.box[3] - home.box[1]) : home.y + Math.sin(a) * d * .7;
    const an = new Animal(species, sx, sy,
      { home, seed: seed * 1000 + i, variant: Math.floor(r() * variants) });
    out.push(an);
  }
  if (SPECIES[species].flock) { const herd = { x: home.x, y: home.y }; out.forEach(a => a.herd = herd); }
  return out;
}
