// Rysowanie pixel-perfect: świat rysuje się w małym buforze 1:1 (1 piksel sprite'a = 1 piksel bufora),
// w pełnych pikselach, a bufor jest powiększany na ekran o CAŁKOWITĄ skalę, bez wygładzania.
//
// Kolejność warstw (dokument świata): teren (z cieniami i płaskimi dekoracjami, gotowy canvas),
// obiekty i postacie sortowane po stopach (dachy i korony przezroczystnieją nad postacią),
// efekty, światło (dzień: grading jak epic.grade; noc: wariant C jak night.light_frame), interfejs w HTML.
import { overlaps } from './objects.js';
import { drawSway } from '../gfx/weather_fx.js';
import { DYN_SHADOW, sun, fogColor } from '../core/persp.js';
import { DEPTH, drawExtrude, drawAOOverlay, drawContactAO, normalMap, drawMistBack, drawMistFront, drawBloom, drawTilt } from './depth.js';

const FADED = 0.4;        // przezroczystość dachu/korony nad postacią
const FADE_SPEED = 6;     // jak szybko dach znika i wraca (na sekundę)
const NIGHT_IMG = 0.35;   // od tej ciemności budynki mają zapalone okna

// Noc (tools/art/night.py): ambient, kolor światła, pasma z ditheringiem Bayera
const AMB = [0.24, 0.29, 0.52];
const LCOL = [1.55, 1.08, 0.55];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16);

export class Renderer {
  constructor(canvas, tile, targetTilesW = 26) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.tile = tile;
    [this.buf, this.bctx] = this.mk();
    [this.emis, this.ectx] = this.mk();
    [this.nbuf, this.nctx] = this.mk();   // mapy normalnych (pakiet głębi, ?glebia)
    this.targetTilesW = targetTilesW;
    this.scale = 4;
    this.viewW = 320;
    this.viewH = 180;
  }

  mk() {
    const c = document.createElement('canvas');
    return [c, c.getContext('2d', { willReadFrequently: true })];
  }

  // Skala liczona w pikselach urządzenia, więc na ekranach Retina też jest całkowita
  resize() {
    const dpr = window.devicePixelRatio || 1;
    const devW = Math.floor(window.innerWidth * dpr);
    const devH = Math.floor(window.innerHeight * dpr);
    this.scale = Math.max(1, Math.round(devW / (this.targetTilesW * this.tile)));
    this.canvas.width = devW;
    this.canvas.height = devH;
    this.viewW = Math.ceil(devW / this.scale);
    this.viewH = Math.ceil(devH / this.scale);
    for (const c of [this.buf, this.emis, this.nbuf]) {
      c.width = this.viewW;
      c.height = this.viewH;
    }
    this.cssScale = this.scale / dpr;
    this.prepareGrade();
  }

  // Dzienny grading (epic.grade) i nocna winieta jako współczynniki out = rgb * A + B dla każdego piksela
  prepareGrade() {
    const w = this.viewW, h = this.viewH, n = w * h;
    this.dayA = new Float32Array(n * 3);
    this.dayB = new Float32Array(n * 3);
    this.nightV = new Float32Array(n);
    this.fogF = new Float32Array(n);   // mgła w oddali: dithering Bayera od górnej krawędzi
    for (let y = 0; y < h; y++) {
      const a = Math.pow(Math.max(0, 1 - y / (h * 0.5)), 1.5) * 0.5, q = a * 5, base = Math.floor(q);
      for (let x = 0; x < w; x++) this.fogF[y * w + x] = (base + (q - base > BAYER[(y & 3) * 4 + (x & 3)] ? 1 : 0)) / 5;
    }
    this.acc = new Float32Array(n);
    this.accX = new Float32Array(n);
    this.accY = new Float32Array(n);
    const warm = [255, 196, 120], cool = [40, 34, 86], vig = [12, 10, 24];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const t = (x / w) * 0.6 + (y / h) * 0.4;
        const aw = 0.16 * Math.max(0, Math.min(1, 1 - t * 1.4));
        const ac = 0.28 * Math.max(0, Math.min(1, t * 1.3 - 0.25));
        const d = Math.hypot((x - w / 2) / (w / 2), (y - h / 2) / (h / 2));
        const v = Math.max(0, Math.min(0.32, (d - 0.7) * 0.45));
        this.nightV[i] = Math.max(0, Math.min(0.45, (d - 0.65) * 0.6));
        for (let c = 0; c < 3; c++) {
          const k1 = (warm[c] / 255) * aw * 0.6;
          const A = (1 - k1) * (1 - ac) * (1 - v);
          const B = ((255 * k1) * (1 - ac) + cool[c] * ac) * (1 - v) + vig[c] * v;
          this.dayA[i * 3 + c] = A;
          this.dayB[i * 3 + c] = B;
        }
      }
    }
  }

  // Dachy i korony: półprzezroczyste, gdy postać stoi ZA obiektem i pas dachu ją zasłania
  updateFades(objects, actor, dt) {
    const body = actor.bodyRect();
    for (const o of objects) {
      const r = o.fadeRect();
      if (!r) continue;
      const target = actor.y < o.y && overlaps(r, body) ? FADED : 1;
      const step = FADE_SPEED * dt;
      o.fadeAlpha += Math.max(-step, Math.min(step, target - o.fadeAlpha));
    }
  }

  // scene: { world, camX, camY, time, darkness, dusk, lights, sortables: [{footY, footX, id, img, x, y, alpha, emissiveCut}], effects(ctx), debug(ctx) }
  render(scene) {
    const { world, camX, camY } = scene;
    const c = scene.c || 1;              // ściśnięcie ziemi w pionie (perspektywa pod skosem, src/core/persp.js)
    const squash = [1, 0, 0, c, -camX, -camY * c];
    this.c = c;
    const ctx = this.bctx, ectx = this.ectx;
    const night = (scene.nightImages ?? scene.darkness) >= NIGHT_IMG;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#0b0c16';
    ctx.fillRect(0, 0, this.viewW, this.viewH);
    ectx.setTransform(1, 0, 0, 1, 0, 0);
    ectx.clearRect(0, 0, this.viewW, this.viewH);
    const lit = scene.darkness > 0.01;

    // 1. Teren z cieniami i płaskimi dekoracjami
    ctx.setTransform(...squash);
    ctx.drawImage(world.ground, 0, 0);
    ectx.setTransform(1, 0, 0, 1, -camX, -camY);
    if (scene.underlay) scene.underlay(ctx);
    const out3 = !world.indoor && DEPTH.on;
    const nctx = out3 && DEPTH.normals ? this.nctx : null;
    if (nctx) { nctx.setTransform(1, 0, 0, 1, 0, 0); nctx.clearRect(0, 0, this.viewW, this.viewH); }
    const mistK = this.mistK(scene.hour ?? 12);
    if (out3 && DEPTH.mist) drawMistBack(ctx, this.viewW, this.viewH, camX, camY, c, scene.time, fogColor(scene.hour ?? 12), mistK);

    // 2. Obiekty i postacie po stopach
    const view = { x: camX, y: camY, w: this.viewW, h: this.viewH / c };
    const list = [];
    for (const o of world.objects) {
      if (!overlaps(o.bounds(), view)) continue;
      const f = o.frameIndex(scene.time);
      const img = night && o.def.night ? o.def.night : o.def.frames[f];
      const p = o.drawPos();
      list.push({
        footY: o.y, footX: o.x, id: o.id, obj: o, img, x: p.x, y: p.y, shadowKind: o.def.shadow ? o.def.kind : null,
        fade: o.def.fade, fadeAlpha: o.fadeAlpha, phase: o.id,
        sway: o.def.kind === 'tree' ? 1 : (o.def.name.startsWith('bush') ? 2 : 0),
        emis: night && o.def.emisNight ? o.def.emisNight : (o.def.emis ? o.def.emis[f] : null),
      });
    }
    list.push(...scene.sortables);
    if (c < 1 && !world.indoor) this.drawShadows(ctx, list, scene, camX, camY, c);
    if (out3 && DEPTH.ao) { ctx.setTransform(...squash); drawContactAO(ctx, list); }
    list.sort((a, b) => a.footY - b.footY || a.footX - b.footX || a.id - b.id);
    for (const d of list) {
      const a = d.alpha ?? 1;
      // Sprite stoi pionowo (nie ściska się), tylko jego stopy trafiają w ściśniętą ziemię
      const ty = Math.round((d.footY - camY) * c - d.footY);
      ctx.setTransform(1, 0, 0, 1, -camX, ty);
      ectx.setTransform(1, 0, 0, 1, -camX, ty);
      const okind = d.obj ? d.obj.def.kind : null;
      if (nctx) nctx.setTransform(1, 0, 0, 1, -camX, ty);
      if (out3 && DEPTH.walls && okind && a >= 0.99) { ctx.globalAlpha = 1; drawExtrude(ctx, d, d.x - camX, okind, nctx); }
      if (d.fade && d.fadeAlpha < 0.999) {
        const { y0, y1 } = d.fade, w = d.img.width, h = d.img.height;
        ctx.globalAlpha = a;
        ctx.drawImage(d.img, 0, y1, w, h - y1, d.x, d.y + y1, w, h - y1);
        if (y0 > 0) ctx.drawImage(d.img, 0, 0, w, y0, d.x, d.y, w, y0);
        ctx.globalAlpha = a * d.fadeAlpha;
        ctx.drawImage(d.img, 0, y0, w, y1 - y0, d.x, d.y + y0, w, y1 - y0);
      } else {
        ctx.globalAlpha = a;
        if (d.sway && scene.wind && scene.wind.amp > 0.01) drawSway(ctx, d.img, d.x, d.y, scene.wind.amp, d.phase, scene.wind.t, d.sway);
        else ctx.drawImage(d.img, d.x, d.y);
      }
      if (out3 && a >= 0.99) {
        if (DEPTH.ao && okind === 'building') { ctx.globalAlpha = 1; drawAOOverlay(ctx, d); }
        if (nctx && d.img) {
          const nm = normalMap(d.img);
          if (d.fade && d.fadeAlpha < 0.999) { const y1 = d.fade.y1, w = d.img.width, h = d.img.height; nctx.drawImage(nm, 0, y1, w, h - y1, d.x, d.y + y1, w, h - y1); }
          else nctx.drawImage(nm, d.x, d.y);
        }
      }
      // Warstwa świecących pikseli: to, co zasłania, wycina światło spod siebie
      if (lit && a >= 0.99) {
        ectx.globalCompositeOperation = 'destination-out';
        ectx.drawImage(d.img, d.x, d.y);
        if (d.emis) {
          ectx.globalCompositeOperation = 'source-over';
          ectx.globalAlpha = d.fadeAlpha ?? 1;
          ectx.drawImage(d.emis, d.x, d.y);
          ectx.globalAlpha = 1;
        }
      }
    }
    ctx.globalAlpha = 1;
    ectx.globalCompositeOperation = 'source-over';
    ctx.setTransform(...squash);

    // 3. Efekty (kurz, powidoki są w sortables)
    if (scene.effects) scene.effects(ctx);
    if (out3 && DEPTH.mist) drawMistFront(ctx, this.viewW, this.viewH, camX, camY, c, scene.time, fogColor(scene.hour ?? 12), mistK);

    // 4. Światło i grading
    this.applyLight(scene, camX, camY, lit, c, nctx);
    if (out3 && DEPTH.bloom && lit) drawBloom(this.bctx, this.emis, this.viewW, this.viewH, Math.min(1, scene.darkness * 1.4));
    if (out3 && DEPTH.tilt) drawTilt(this.bctx, this.buf, this.viewW, this.viewH);
    if (scene.post) { this.bctx.setTransform(1, 0, 0, 1, 0, 0); scene.post(this.bctx, this.viewW, this.viewH); }

    if (scene.debug) {
      ctx.setTransform(...squash);
      scene.debug(ctx);
    }

    // Powiększenie bufora na ekran: całkowita skala, bez wygładzania
    const out = this.ctx;
    out.setTransform(1, 0, 0, 1, 0, 0);
    out.imageSmoothingEnabled = false;
    out.drawImage(this.buf, 0, 0, this.viewW * this.scale, this.viewH * this.scale);
    if (scene.fade > 0) {
      out.fillStyle = `rgba(6, 6, 14, ${scene.fade})`;
      out.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }

  // Siła mgły warstwowej: gęsta o świcie i o zmierzchu, rzadka w południe
  mistK(hour) {
    const t = Math.max(0, Math.min(1, (hour - 6) / 13));
    return hour < 5 || hour > 20 ? 0.8 : 0.45 + 0.55 * Math.max(0, 1 - Math.sin(Math.PI * t) * 1.3);
  }

  // Cienie dynamiczne: sylweta sprite'a ścięta wg słońca (godzina), cache na (obraz, kwant godziny). Jedno złożenie z alfą.
  drawShadows(ctx, list, scene, camX, camY, c) {
    const S = sun(scene.hour ?? 12, c), key = Math.round((scene.hour ?? 12) * 4);
    this.shCache = this.shCache || new WeakMap();
    if (!this.shl) [this.shl, this.shlc] = this.mk();
    if (this.shl.width !== this.viewW || this.shl.height !== this.viewH) { this.shl.width = this.viewW; this.shl.height = this.viewH; }
    const sc = this.shlc;
    sc.setTransform(1, 0, 0, 1, 0, 0); sc.clearRect(0, 0, this.viewW, this.viewH);
    let any = false;
    for (const d of list) {
      if (!d.shadowKind || !DYN_SHADOW.has(d.shadowKind) || !d.img) continue;
      const k = d.shadowKind === 'building' ? 1 : d.shadowKind === 'tree' ? 0.85 : 0.7;
      let ent = this.shCache.get(d.img);
      if (!ent || ent.key !== key) {
        const W = d.img.width, H = d.img.height;
        const ox = Math.ceil(Math.max(0, -S.lx * k * H)), cw = W + ox + Math.ceil(Math.max(0, S.lx * k * H)) + 1, chh = Math.ceil(H * S.ly * k) + 2;
        const [cv, g] = this.mk(); cv.width = cw; cv.height = chh;
        const [sil, q] = this.mk(); sil.width = W; sil.height = H;
        q.drawImage(d.img, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#0e1428'; q.fillRect(0, 0, W, H);
        for (let r = 0; r < H; r++) { const z = H - 1 - r; g.drawImage(sil, 0, r, W, 1, Math.round(ox + z * S.lx * k), Math.round(z * S.ly * k), W, 1); }
        ent = { key, cv, ox }; this.shCache.set(d.img, ent);
      }
      sc.setTransform(1, 0, 0, 1, -camX, Math.round((d.footY - camY) * c));
      sc.drawImage(ent.cv, d.x - ent.ox, 0);
      any = true;
    }
    if (!any) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 0.42; ctx.drawImage(this.shl, 0, 0); ctx.globalAlpha = 1;
  }

  applyLight({ darkness: dk, dusk, lights, hour }, camX, camY, lit, c = 1, nctx = null) {
    const fogOn = c < 1, fc = fogColor(hour ?? 12), F = this.fogF;
    const w = this.viewW, h = this.viewH;
    const ctx = this.bctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const img = ctx.getImageData(0, 0, w, h);
    const px = img.data;
    const A = this.dayA, B = this.dayB, V = this.nightV, acc = this.acc;
    let em = null;
    const nb = nctx ? nctx.getImageData(0, 0, w, h).data : null, AX = this.accX, AY = this.accY;
    let slx = 0, sly = 0, slz = 1;
    if (nb) { const S = sun(hour ?? 12, 1); const L = Math.hypot(S.lx, S.ly * 1.6, 0.9); slx = -S.lx / L; sly = -S.ly * 1.6 / L; slz = 0.9 / L; }

    if (lit) {
      em = this.ectx.getImageData(0, 0, w, h).data;
      // Suma świateł (stoją w miejscu: wariant C)
      acc.fill(0);
      if (nb) { AX.fill(0); AY.fill(0); }
      for (const s of lights) {
        const lx = s.x - camX, ly = (s.y - camY) * c, r = s.r, kv = 1.25 / c;
        const x0 = Math.max(0, Math.floor(lx - r)), x1 = Math.min(w - 1, Math.ceil(lx + r));
        const y0 = Math.max(0, Math.floor(ly - r / kv)), y1 = Math.min(h - 1, Math.ceil(ly + r / kv));
        for (let y = y0; y <= y1; y++) {
          const dy = (y + 0.5 - ly) * kv;
          for (let x = x0; x <= x1; x++) {
            const dx = x + 0.5 - lx;
            const d = Math.sqrt(dx * dx + dy * dy) / r;
            if (d < 1) {
              const wgt = Math.pow(1 - d, 1.6) * s.strength, j = y * w + x;
              acc[j] += wgt;
              if (nb) { const dl = d * r + 0.001; AX[j] -= wgt * dx / dl; AY[j] -= wgt * dy / dl; }
            }
          }
        }
      }
    }

    const duskR = 1 + dusk * 0.35, duskG = 1 + dusk * 0.05, duskB = 1 - dusk * 0.25;
    for (let y = 0; y < h; y++) {
      const by = ((y + camY) & 3) * 4;
      for (let x = 0; x < w; x++) {
        const i = y * w + x, p = i * 4, q = i * 3;
        let r = px[p], g = px[p + 1], b = px[p + 2];
        if (fogOn) { const f = F[i]; if (f > 0) { r += (fc[0] - r) * f; g += (fc[1] - g) * f; b += (fc[2] - b) * f; } }
        // dzień
        let dr = (r * A[q] + B[q]) * duskR;
        let dg = (g * A[q + 1] + B[q + 1]) * duskG;
        let db = (b * A[q + 2] + B[q + 2]) * duskB;
        let nx = 0, ny = 0, nz = 1, hasN = false;
        if (nb && nb[p + 3]) {
          hasN = true; nx = nb[p] / 127.5 - 1; ny = nb[p + 1] / 127.5 - 1; nz = nb[p + 2] / 255;
          // słońce: strona zwrócona do słońca cieplejsza i jaśniejsza, odwrócona chłodna
          const sd = nx * slx + ny * sly + nz * slz - 0.62;
          const k = 1 + sd * 0.55;
          dr *= k + (sd > 0 ? sd * 0.12 : 0); dg *= k; db *= k - (sd > 0 ? sd * 0.1 : sd * 0.12);
        }
        if (lit) {
          let nr, ng, nb;
          if (em[p + 3]) {
            nr = r * 1.15 + 13; ng = g * 1.15 + 13; nb = b * 1.15 + 13;
          } else {
            const qv = acc[i] * 4;
            const base = Math.floor(qv);
            let lvl = base + (qv - base > BAYER[by + ((x + camX) & 3)] ? 1 : 0);
            lvl = Math.min(6, lvl) / 4 * 0.85;
            if (hasN && acc[i] > 0.01) {   // światło z kierunkiem: bok zwrócony do latarni jaśnieje, drugi gaśnie
              const lx3 = AX[i], ly3 = AY[i], lz3 = acc[i] * 1.1, L = Math.hypot(lx3, ly3, lz3);
              const df = Math.max(0, (nx * lx3 + ny * ly3 + nz * lz3) / L);
              lvl *= 0.4 + 0.85 * df;
            }
            nr = r * (AMB[0] + LCOL[0] * lvl);
            ng = g * (AMB[1] + LCOL[1] * lvl);
            nb = b * (AMB[2] + LCOL[2] * lvl);
          }
          const v = V[i];
          nr = nr * (1 - v) + 6 * v; ng = ng * (1 - v) + 6 * v; nb = nb * (1 - v) + 18 * v;
          dr += (nr - dr) * dk; dg += (ng - dg) * dk; db += (nb - db) * dk;
        }
        px[p] = dr; px[p + 1] = dg; px[p + 2] = db;
      }
    }
    ctx.putImageData(img, 0, 0);
  }
}
