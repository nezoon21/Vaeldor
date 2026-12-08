"""Vaeldor: roslinnosc i natura (agent B).

Wszystkie funkcje zwracaja numpy (h, w, 4) uint8, tlo przezroczyste, bez wypalonych cieni rzucanych.
Kotwica: srodek dolnej krawedzi sprite'a = punkt styku z ziemia.
Swiatlo z lewej-gory, obrys selektywny w najciemniejszym kolorze rampy materialu.
"""
import math
import random
import numpy as np
from lib import BAYER4, canvas, dither_pick, tile_noise, selective_outline, clean_spikes, ramp, LIGHT
from epic import E, blobs_v1

L, B, G, S, D, W = E['leaf'], E['bark'], E['grass'], E['stone'], E['dirt'], E['wood']

# ---------------------------------------------------------------- rampy wlasne (przesuniecie barwy)
# iglaste: chlodniejsze, w strone turkusu/granatu
PINE = ramp('#07120f', '#0b1f18', '#112f20', '#18422a', '#215731', '#2f6d38', '#4b8a46')
# brzoza: jasny, cieply kolor kory; cienie chlodne (fiolet)
BIRCH = ramp('#1c1a26', '#46445a', '#7e7c8e', '#b4b2b6', '#dad6cc', '#f0ebda')
# lisc brzozy: jasniejszy, bardziej zolty
BLEAF = [E['leaf'][0], E['leaf'][1], E['leaf'][2], E['leaf'][3], E['leaf'][4]] + ramp('#6a9c40', '#9cbf52')
# siano / slome
HAY = ramp('#3a2418', '#6a4422', '#9a6c2c', '#c09a3e', '#ddc064', '#f2e09a')
# grzyby
CAP_R = E['cloak']
CAP_B = ramp('#1e1014', '#3a2220', '#5c3628', '#80502f', '#a46c3c', '#c48c52')
MOSS = ramp('#12281c', '#1c4026', '#30602c', '#4f8232', '#7aa63c', '#a8c650', '#cee07a')
STEM = ramp('#4a3a40', '#8a7a78', '#bdb0a0', '#e2d8c4', '#f6f0e0')


# ---------------------------------------------------------------- narzedzia

def outline(img, mask, dark, light, wrap_x=False, wrap_y=False):
    """selective_outline z opcja zawijania (dla kafelkow, zeby nie bylo obrysu na szwie)."""
    h, w = mask.shape
    out = img.copy()
    for y in range(h):
        for x in range(w):
            if not mask[y, x]:
                continue
            for dx, dy in ((1, 0), (0, 1), (-1, 0), (0, -1)):
                nx, ny = x + dx, y + dy
                if wrap_x: nx %= w
                if wrap_y: ny %= h
                if not (0 <= nx < w and 0 <= ny < h) or not mask[ny, nx]:
                    out[y, x] = dark if (dx > 0 or dy > 0) else light
                    break
    img[:] = out


def alpha(img):
    return img[:, :, 3] > 0


def reflect_rim(img, mask, color, frac=(0.3, 0.85)):
    """1 px odbitego swiatla tuz nad dolnym obrysem (srodkowa czesc szerokosci)."""
    h, w = mask.shape
    xs = np.where(mask.any(axis=0))[0]
    if len(xs) == 0:
        return
    x0, x1 = xs.min(), xs.max()
    for x in range(w):
        t = (x - x0) / max(1, x1 - x0)
        if not (frac[0] <= t <= frac[1]):
            continue
        for y in range(h - 2, 0, -1):
            if mask[y, x] and (y + 1 >= h or not mask[y + 1, x]):
                if mask[y - 1, x] and (y - 2 < 0 or mask[y - 2, x]):
                    img[y - 1, x] = color
                break


def stamp_line(store, x0, y0, x1, y1, r0, r1):
    """Gruba linia: zapisuje dla kazdego piksela normalna (nx, ny) wzgledem osi. store: dict."""
    n = int(max(abs(x1 - x0), abs(y1 - y0)) * 2) + 1
    for i in range(n + 1):
        t = i / n
        cx, cy, r = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r0 + (r1 - r0) * t
        rr = max(r, 0.5)
        for y in range(int(cy - rr) - 1, int(cy + rr) + 2):
            for x in range(int(cx - rr) - 1, int(cx + rr) + 2):
                dx, dy = (x + .5 - cx) / rr, (y + .5 - cy) / rr
                d = dx * dx + dy * dy
                if d <= 1.0 or (r < 0.8 and abs(x + .5 - cx) < .6 and abs(y + .5 - cy) < .6):
                    if (x, y) not in store or store[(x, y)][2] > d:
                        store[(x, y)] = (dx, dy, d)


def shade_store(img, store, rmp, lo, hi, base=0.5):
    h, w = img.shape[:2]
    mask = np.zeros((h, w), bool)
    for (x, y), (dx, dy, d) in store.items():
        if 0 <= x < w and 0 <= y < h:
            nz = math.sqrt(max(0.0, 1 - min(1.0, d)))
            lam = max(0.0, dx * LIGHT[0] + dy * LIGHT[1] + nz * LIGHT[2])
            img[y, x] = dither_pick(rmp, base - .45 + lam, x, y, lo, hi)
            mask[y, x] = True
    return mask


# ---------------------------------------------------------------- dab (rozwiniecie epic.tree)

OAKS = [
    # klasyczny, okragly (jak w referencji)
    dict(w=48, h=56, cx=24, top=34, base=55, hw=3,
         blobs=[(24, 22, 15), (13, 28, 10), (35, 28, 10), (18, 13, 10), (31, 13, 10), (24, 33, 10), (24, 9, 8)]),
    # szeroki, rozlozysty, nizszy
    dict(w=52, h=54, cx=27, top=32, base=53, hw=4,
         blobs=[(26, 20, 13), (12, 25, 10), (40, 24, 10), (19, 12, 9), (34, 11, 9), (27, 30, 9), (6, 29, 5), (46, 28, 5), (26, 7, 6)]),
    # wyzszy, smuklejszy, asymetryczny
    dict(w=44, h=62, cx=22, top=40, base=61, hw=3,
         blobs=[(22, 24, 13), (12, 31, 9), (32, 30, 9), (15, 16, 9), (29, 15, 9), (21, 8, 8), (22, 37, 8), (33, 21, 7)]),
]


def _trunk(img, cx, top, base, hw, rnd):
    """Pien z rozszerzeniem korzeni, pionowa faktura kory."""
    h, w = img.shape[:2]
    cracks = {cx - hw + 2 + rnd.randrange(2), cx + rnd.randrange(2)}
    for y in range(top, base + 1):
        flare = max(0, y - (base - 3))
        half = hw + flare
        lx, rx = cx - half - (1 if flare >= 3 else 0), cx + half
        for x in range(lx, rx + 1):
            t = (x - lx) / max(1, rx - lx)
            c = dither_pick(B, .95 - t * .9, x, y, 1, 4)
            if x in cracks and y < base - 2 and (y * 3 + x) % 7 != 0:
                c = B[1]
            if (x * 5 + y // 2) % 9 == 0 and 0.15 < t < 0.6:
                c = B[3]
            img[y, x] = c
    # korzenie: ciemna szczelina miedzy nimi
    for y in range(base - 2, base + 1):
        img[y, cx] = B[1]
    m = alpha(img)
    selective_outline(img, m, B[0], B[1])
    return m


def _leaf_sparkle(img, cm, rnd, n, w, h, rmp=L):
    for _ in range(n):
        x, y = rnd.randrange(3, w - 4), rnd.randrange(2, h - 4)
        if cm[y, x] and cm[y + 1, x + 1] and cm[y, x + 1] and (x / w + y / h) < .9 + rnd.uniform(-.12, .12):
            img[y, x] = rmp[6]; img[y, x + 1] = rmp[5]; img[y + 1, x + 1] = rmp[4]


def _dark_pockets(img, cm, rnd, n, w, h, rmp=L):
    """Ciemne kieszenie miedzy kepami lisci po stronie cienia: glebia korony."""
    for _ in range(n):
        x, y = rnd.randrange(w // 2, w - 4), rnd.randrange(h // 4, h - 4)
        if cm[y, x] and cm[y, x + 1] and cm[y - 1, x] and cm[y + 1, x]:
            img[y, x] = rmp[1]; img[y, x + 1] = rmp[2]


def oak(seed=0):
    """Dab, 3 warianty sylwetki (seed % 3): 48x56, 52x54, 44x62."""
    cfg = OAKS[seed % 3]
    w, h = cfg['w'], cfg['h']
    rnd = random.Random(seed * 101 + 7)
    img = canvas(w, h)
    tm = _trunk(img, cfg['cx'], cfg['top'], cfg['base'], cfg['hw'], rnd)
    bl = [(cx + rnd.uniform(-1.2, 1.2), cy + rnd.uniform(-1, 1), r + rnd.uniform(-.6, .6)) for cx, cy, r in cfg['blobs']]
    can, cm = blobs_v1(w, h, bl, L, seed + 5, 1, 6, .3)
    # cien korony na pniu
    for y in range(cfg['top'], cfg['top'] + 6):
        for x in range(w):
            if tm[y, x] and not cm[y, x]:
                img[y, x] = B[1] if y < cfg['top'] + 4 else (B[2] if img[y, x][0] > B[2][0] else img[y, x])
    img[cm] = can[cm]
    _leaf_sparkle(img, cm, rnd, 40, w, h)
    _dark_pockets(img, cm, rnd, 6, w, h)
    selective_outline(img, cm, L[0], L[1])
    return img


# ---------------------------------------------------------------- sosna / swierk

def pine(seed=0):
    """Drzewo iglaste 32x64, pietra galezi, chlodna ciemna zielen. 2 warianty (seed % 2)."""
    w, h = 32, 64
    rnd = random.Random(seed * 13 + 3)
    var = seed % 2
    img = canvas(w, h)
    cx = 16.0
    # pien
    for y in range(48, h):
        for x in range(13, 19):
            t = (x - 13) / 5
            img[y, x] = dither_pick(B, .95 - t * .9, x, y, 1, 4)
            if x == 15 and y % 4 == 1:
                img[y, x] = B[1]
    img[h - 1, 12] = B[2]; img[h - 2, 12] = B[2]; img[h - 1, 19] = B[1]; img[h - 2, 19] = B[1]
    selective_outline(img, alpha(img), B[0], B[1])

    if var == 0:
        tiers = [(0, 12, 4.5), (5, 21, 7.5), (11, 30, 10.0), (18, 40, 12.5), (26, 51, 15.0)]
    else:
        tiers = [(0, 10, 3.5), (4, 17, 5.5), (9, 25, 7.5), (15, 33, 9.5), (21, 41, 11.5), (28, 51, 13.5)]
    owner = -np.ones((h, w), int)
    loc = np.zeros((h, w, 2))
    rows_jit = {}

    def skirt(k, x):
        a, b, hw = tiers[k]
        u = abs(x + .5 - cx) / hw
        tip = 1 if ((x + seed + k * 3) // 2) % 3 == 0 else 0
        return b + tip - int(u * u * 2.5)

    for k in range(len(tiers) - 1, -1, -1):
        a, b, hw = tiers[k]
        for y in range(a, b + 3):
            f = max(0.0, (y - a) / (b - a))
            j = rows_jit.setdefault((k, y), rnd.choice((0, 0, 1)) if f > .3 else 0)
            half = hw * min(1.0, f) ** 1.35 + 1.0 + j * .9
            for x in range(w):
                if abs(x + .5 - cx) <= half and y <= skirt(k, x):
                    owner[y, x] = k
                    loc[y, x] = ((x + .5 - cx) / max(half, 1), f)
    tn = tile_noise(w, h, seed + 40, ((4, 1.), (8, .7)))
    idx = np.zeros((h, w), int)
    for y in range(h):
        for x in range(w):
            k = owner[y, x]
            if k < 0:
                continue
            nx, f = loc[y, x]
            v = .6 - .48 * nx + .2 * min(f, 1.0) - .14 * (y / h) + (tn[y, x] - .5) * .2
            if nx < -.55 and f > .2:                     # swiatlo na lewym skraju pietra
                v += .22
            fl = 1 + max(0.0, min(1.0, v)) * 5
            i = int(fl)
            if fl - i > BAYER4[y % 4, x % 4]:
                i += 1
            idx[y, x] = max(1, min(6, i))
    # kepki igiel: male "daszki" (jasny szczyt, boki, ciemny spod) w siatce przesunietej co rzad
    for k, (a, b, hw) in enumerate(tiers):
        for ty, y in enumerate(range(a + 3, b, 3)):
            for x in range(1 + (ty % 2) * 2 + seed % 2, w - 1, 4):
                if owner[y, x] != k or owner[y + 1, x - 1] != k or owner[y + 1, x + 1] != k:
                    continue
                l = idx[y, x]
                idx[y, x] = min(6, l + 1)
                idx[y + 1, x - 1] = min(6, max(idx[y + 1, x - 1], l))
                idx[y + 1, x + 1] = max(1, l - 1)
                if y + 2 < h and owner[y + 2, x] == k:
                    idx[y + 2, x] = max(1, idx[y + 2, x] - 2)
    # ciemne podciecie pod kazdym pietrem
    for y in range(h):
        for x in range(w):
            k = owner[y, x]
            if k > 0:
                d = y - skirt(k - 1, x)
                if d == 1:
                    idx[y, x] = 1
                elif d == 2:
                    idx[y, x] = max(1, min(idx[y, x], 2))
                elif d == 3:
                    idx[y, x] = max(1, idx[y, x] - 1)
    for y in range(h):
        for x in range(w):
            if owner[y, x] >= 0:
                img[y, x] = PINE[idx[y, x]]
    clean_spikes(img)
    mask = (owner >= 0) & alpha(img)
    selective_outline(img, mask, PINE[0], PINE[1])
    return img


# ---------------------------------------------------------------- brzoza


# korona brzozy: kilka wiszacych, wydluzonych mas z postrzepionym brzegiem i zwisajacymi pasmami,
# zamiast wielu malych kulek (wygladaly jak winogrona). Masy: (cx, cy, rx, ry).
BIRCH_CROWNS = [
    [(17, 13, 9.5, 9), (9, 24, 6.5, 7.5), (26, 21, 6.5, 8), (19, 4.5, 6, 4.5)],
    [(10, 16, 7.5, 9), (24, 12, 8, 9.5), (17, 6, 6.5, 5), (5, 25, 4.5, 5.5), (29, 25, 4.5, 5.5)],
]


def _birch_crown(w, h, masses, seed):
    rnd = random.Random(seed * 13 + 5)
    img = canvas(w, h)
    owner = -np.ones((h, w), dtype=int)
    val = np.zeros((h, w))
    edge = tile_noise(w, h, seed + 40, ((2, 1.0), (4, .6)))
    leaf = tile_noise(w, h, seed + 41, ((2, 1.0), (3, .7)))
    for y in range(h):
        for x in range(w):
            best = None
            for i, (cx, cy, rx, ry) in enumerate(masses):
                dx, dy = (x + .5 - cx) / rx, (y + .5 - cy) / ry
                d2 = dx * dx + dy * dy
                lim = 1 + (edge[y, x] - .5) * 1.05
                if d2 <= lim:
                    nz = math.sqrt(max(0., 1 - min(d2, 1)))
                    z = nz * min(rx, ry) + cy * .4
                    if best is None or z > best[0]:
                        best = (z, i, dx, dy, nz)
            if best is None:
                continue
            z, i, dx, dy, nz = best
            # przeswity: na obrzezach masy liscie rzedna, widac galezie i pien
            if nz < .62 and leaf[y, x] < .33:
                continue
            owner[y, x] = i
            lam = max(0., dx * LIGHT[0] + dy * LIGHT[1] + nz * LIGHT[2])
            val[y, x] = .16 + .85 * lam + (leaf[y, x] - .5) * .7 - .1 * (y / h)
    # zwisajace pasma pod kazda masa (brzoza placzaca)
    for x in range(w):
        for y in range(h - 2, 0, -1):
            if owner[y, x] >= 0 and owner[y + 1, x] < 0 and (x * 7 + seed) % 3 != 0:
                n = rnd.choice((1, 2, 2, 3, 4))
                for k in range(1, n + 1):
                    if y + k < h - 1 and owner[y + k, x] < 0:
                        owner[y + k, x] = owner[y, x]
                        val[y + k, x] = val[y, x] - .12 * k
                break
    for y in range(h):
        for x in range(w):
            if owner[y, x] >= 0:
                img[y, x] = dither_pick(BLEAF, val[y, x], x, y, 1, 6)
    # miekki podzial mas: tylko po stronie cienia i tylko o jeden stopien ciemniej
    for y in range(1, h):
        for x in range(w):
            o = owner[y, x]
            if o >= 0 and owner[y - 1, x] >= 0 and owner[y - 1, x] != o and (x + y) % 3:
                img[y - 1, x] = BLEAF[2]
    # swietliste kepki lisci po stronie swiatla
    for _ in range(18):
        x, y = rnd.randrange(2, w - 3), rnd.randrange(1, h - 3)
        if owner[y, x] >= 0 and owner[y, x + 1] >= 0 and val[y, x] > .55:
            img[y, x] = BLEAF[6]; img[y, x + 1] = BLEAF[5]
    return img, owner >= 0


def birch(seed=0):
    """Brzoza 34x56: bialy pien z czarnymi plamami, jasna, przewiewna korona. 2 warianty (seed % 2)."""
    w, h = 34, 56
    rnd = random.Random(seed * 7 + 11)
    var = seed % 2
    img = canvas(w, h)
    store = {}
    if var == 0:
        stems = [((16.5, h - 1), (16, 12), 2.6, 1.5)]
        branches = [((16.3, 30), (8, 21), 1.1, .7), ((16.2, 24), (25, 15), 1.1, .7), ((16, 18), (11, 9), 1.0, .6)]
        bl = [(15, 11, 5), (21, 9, 4.5), (11, 6, 4), (19, 3.5, 3.5), (8, 20, 4.5), (5, 15, 3.5),
              (25, 15, 4.5), (29, 20, 3.5), (13, 17, 3.5), (18, 24, 3.5), (26, 4.5, 3), (4, 25, 3), (23, 22, 3)]
    else:
        stems = [((15, h - 1), (11, 15), 2.3, 1.3), ((18, h - 1), (23, 11), 2.1, 1.2)]
        branches = [((12.6, 31), (5, 23), 1.0, .6), ((20.6, 30), (28, 21), 1.0, .6)]
        bl = [(10, 13, 4.5), (5, 21, 4), (15, 7, 4), (23, 10, 5), (28, 17, 4), (7, 6, 3.5),
              (24, 3.5, 3.5), (16, 19, 3.5), (27, 25, 3.5), (3, 13, 3), (20, 16, 3), (12, 24, 3)]
    for (x0, y0), (x1, y1), r0, r1 in stems + branches:
        stamp_line(store, x0, y0, x1, y1, r0, r1)
    tm = shade_store(img, store, BIRCH, 1, 5, .62)
    # czarne plamy (przetchlinki): krotkie poziome kreski
    for (x, y) in sorted(store.keys()):
        if not (0 <= x < w and 0 <= y < h) or not tm[y, x]:
            continue
        if (y % 4 == (x % 2) * 2 and (x * 5 + y * 3 + seed) % 5 < 2) or (y > h - 4 and (x + y) % 2 == 0):
            img[y, x] = BIRCH[0]
            if x + 1 < w and tm[y, x + 1] and y < h - 4:
                img[y, x + 1] = BIRCH[1]
    selective_outline(img, tm, BIRCH[0], BIRCH[1])
    crown_masses = BIRCH_CROWNS[var]
    can, cm = _birch_crown(w, h, crown_masses, seed)
    img[cm] = can[cm]
    clean_spikes(img)
    cm &= alpha(img)
    selective_outline(img, cm, BLEAF[0], BLEAF[2])
    return img


# ---------------------------------------------------------------- martwe drzewo

def dead_tree(seed=0):
    """Martwe drzewo 40x50. seed % 2: 0 = proste z konarami i dziupla, 1 = pochylone ze zlamanym wierzcholkiem."""
    w, h = 40, 50
    rnd = random.Random(seed * 17 + 5)
    img = canvas(w, h)
    store = {}
    var = seed % 2
    cx = 20 if var == 0 else 14
    DB = ramp('#120c12', '#22161a', '#382624', '#52382e', '#6e4c3a')

    def branch(x, y, ang, ln, r, depth):
        x1 = x + math.cos(ang) * ln
        y1 = y - math.sin(ang) * ln
        stamp_line(store, x, y, x1, y1, r, max(.5, r * .6))
        if depth > 0:
            for da in (rnd.uniform(.35, .7), -rnd.uniform(.35, .7)):
                if rnd.random() < .85:
                    branch(x1, y1, ang + da, ln * rnd.uniform(.55, .75), max(.5, r * .6), depth - 1)

    for dx in (-5, 5):
        stamp_line(store, cx + dx * .3, h - 4, cx + dx, h - 1, 1.6, .9)
    if var == 0:
        stamp_line(store, cx, h - 1, cx - 1, 22, 3.6, 2.4)
        stamp_line(store, cx - 1, 22, cx + 1, 12, 2.4, 1.6)
        branch(cx - 1, 28, math.radians(150 + rnd.uniform(-8, 8)), 11, 1.6, 2)
        branch(cx, 24, math.radians(35 + rnd.uniform(-8, 8)), 12, 1.6, 2)
        branch(cx + 1, 13, math.radians(100 + rnd.uniform(-10, 10)), 8, 1.2, 1)
        branch(cx - 1, 36, math.radians(190), 6, 1.1, 0)
        top = (cx, 11)
    else:
        # pien pochylony w prawo, gruby do samego przelomu
        stamp_line(store, cx, h - 1, cx + 5, 30, 3.8, 3.0)
        stamp_line(store, cx + 5, 30, cx + 11, 17, 3.0, 2.6)
        branch(cx + 6, 29, math.radians(160), 10, 1.4, 1)
        branch(cx + 7, 26, math.radians(40), 10, 1.4, 2)
        branch(cx + 3, 37, math.radians(15), 6, 1.0, 0)
        top = (cx + 11, 15)
    tm = shade_store(img, store, DB, 1, 4, .5)
    # faktura kory: bruzdy wzdluz pnia
    for (x, y) in store:
        if 0 <= x < w and 0 <= y < h and tm[y, x] and y > 16 and store[(x, y)][2] < .5 and (x * 3 + y // 4) % 5 == 0:
            img[y, x] = DB[1]
    if var == 0:
        hx_, hy = cx - 1, 33
        for (x, y) in ((hx_, hy), (hx_ + 1, hy), (hx_, hy + 1), (hx_ + 1, hy + 1), (hx_, hy + 2)):
            img[y, x] = DB[0]
        img[hy - 1, hx_] = DB[3]; img[hy + 2, hx_ + 1] = DB[3]
        img[11, cx + 1] = D[5]; img[11, cx] = D[4]
    else:
        # postrzepiony przelom: zebate drzazgi + jasne drewno w srodku
        tx, ty = top
        for x in range(tx - 3, tx + 4):
            for y in range(ty - 4, ty + 2):
                if 0 <= x < w and 0 <= y < h:
                    jag = ty - (3 if (x - tx) in (-2, 1) else 1 if (x - tx) in (-1, 2) else 0)
                    if y < jag:
                        img[y, x] = 0
                    elif tm[y, x] and y <= jag + 1:
                        img[y, x] = D[5] if x < tx else D[4]
        for (x, y) in ((tx - 2, ty - 3), (tx + 1, ty - 3)):
            img[y, x] = D[5]; img[y + 1, x] = D[4]
    clean_spikes(img)
    tm = alpha(img)
    saved = {(y, x): img[y, x].copy() for y in range(h) for x in range(w)
             if tm[y, x] and tuple(img[y, x]) in (tuple(D[4]), tuple(D[5]))}
    selective_outline(img, tm, DB[0], DB[1])
    for (y, x), c in saved.items():
        if (y == 0 or not tm[y - 1, x]):
            img[y, x] = c
    return img


# ---------------------------------------------------------------- krzak

def bush(seed=0, berries=False):
    """Krzak 24x17, ksztalt zalezny od seeda, opcjonalnie z owocami."""
    w, h = 24, 17
    rnd = random.Random(seed * 31 + 1)
    shapes = [
        [(8, 10, 7), (15, 10, 7), (11.5, 6.5, 6)],
        [(7, 11, 6), (13, 9, 7.5), (19, 11, 5.5)],
        [(9, 10, 7.5), (16, 11, 6), (14, 6, 5), (6, 7, 4.5)],
    ]
    bl = [(x + rnd.uniform(-.7, .7), y + rnd.uniform(-.5, .5), r) for x, y, r in shapes[seed % 3]]
    img, mask = blobs_v1(w, h, bl, L, seed + 3, 1, 6, .35)
    _leaf_sparkle(img, mask, rnd, 8, w, h)
    if berries:
        R_ = E['fl_r']
        placed = 0
        for _ in range(60):
            x, y = rnd.randrange(3, w - 4), rnd.randrange(3, h - 4)
            if all(mask[y + a, x + b] for a in (-1, 0, 1, 2) for b in (-1, 0, 1, 2)):
                img[y, x] = R_[3]; img[y, x + 1] = R_[2]; img[y + 1, x] = R_[2]; img[y + 1, x + 1] = R_[1]
                placed += 1
                if placed >= 5:
                    break
    reflect_rim(img, mask, L[2])
    selective_outline(img, mask, L[0], L[1])
    return img


# ---------------------------------------------------------------- kamienie

ROCK_SIZES = {'small': (10, 8), 'medium': (15, 11), 'large': (22, 16)}


def _crack(img, mask, rnd, x, y, n):
    for _ in range(n):
        if not (mask[y, x] and mask[y, x + 1] and mask[y + 1, x]):
            break
        img[y, x] = S[1]
        if mask[y, x - 1]:
            img[y, x - 1] = S[4]
        y += 1
        x += rnd.choice((-1, 0, 1))


def rock(size='medium', seed=0):
    """Kamien: 'small' 10x8, 'medium' 15x11, 'large' 22x16."""
    w, h = ROCK_SIZES[size]
    rnd = random.Random(seed * 19 + len(size))
    if size == 'small':
        bl = [(w * .45, h * .62, h * .5), (w * .63, h * .66, h * .4)]
    elif size == 'medium':
        bl = [(w * .42, h * .6, h * .52), (w * .66, h * .66, h * .42), (w * .5, h * .5, h * .4)]
    else:
        bl = [(w * .38, h * .58, h * .52), (w * .66, h * .64, h * .42), (w * .52, h * .45, h * .4), (w * .82, h * .74, h * .26)]
    bl = [(x + rnd.uniform(-.6, .6), y + rnd.uniform(-.4, .4), r) for x, y, r in bl]
    img, mask = blobs_v1(w, h, bl, S, seed + 2, 1, 5, .12)
    if size != 'small':
        _crack(img, mask, rnd, int(w * .55) + rnd.randint(-1, 1), int(h * .25), h // 3)
    # jasny gorny brzeg (krawedz plaszczyzny)
    for x in range(w):
        for y in range(h):
            if mask[y, x]:
                if x < w * .55 and y + 1 < h and mask[y + 1, x]:
                    img[y + 1, x] = S[5]
                break
    reflect_rim(img, mask, S[2])
    selective_outline(img, mask, S[0], S[1])
    return img


def boulder(seed=0):
    """Glaz 30x22 z mchem na wierzchu."""
    w, h = 30, 22
    rnd = random.Random(seed * 23 + 9)
    bl = [(11, 13, 10), (20, 14, 9), (15, 9, 8), (25, 17, 5)]
    bl = [(x + rnd.uniform(-.8, .8), y + rnd.uniform(-.5, .5), r) for x, y, r in bl]
    img, mask = blobs_v1(w, h, bl, S, seed + 4, 1, 6, .14)
    _crack(img, mask, rnd, 17, 10, 6)
    _crack(img, mask, rnd, 8, 14, 3)
    # mech: gruba warstwa na gorze, splywa po lewej, faktura liscia
    mn = tile_noise(w, h, seed + 8, ((2, 1.), (5, .6)))
    moss = np.zeros_like(mask)
    for x in range(w):
        ys = np.where(mask[:, x])[0]
        if len(ys) == 0:
            continue
        top = ys.min()
        th = int(3 + 4 * mn[top, x] - 4 * (x / w) ** 2 + (2 if x < w * .45 else 0))
        for y in range(top, min(top + th, h)):
            if mask[y, x]:
                moss[y, x] = True
    for y in range(h):
        for x in range(w):
            if moss[y, x]:
                depth = y - np.where(mask[:, x])[0].min()
                v = .85 - .12 * depth - .35 * (x / w) + (mn[y, x] - .5) * .3
                img[y, x] = dither_pick(MOSS, v, x, y, 2, 6)
                if y + 1 < h and mask[y + 1, x] and not moss[y + 1, x]:
                    img[y + 1, x] = S[1]   # cien pod mchem
    for _ in range(10):
        x, y = rnd.randrange(2, w - 3), rnd.randrange(1, h - 3)
        if moss[y, x] and moss[y, x + 1] and x < w * .6:
            img[y, x] = MOSS[6]
    reflect_rim(img, mask, S[2])
    edge_light = moss.copy()
    selective_outline(img, mask, S[0], S[1])
    # obrys mchu w rampie liscia (lewa-gora)
    for y in range(h):
        for x in range(w):
            if edge_light[y, x] and (y == 0 or not mask[y - 1, x] or x == 0 or not mask[y, x - 1]):
                img[y, x] = MOSS[0] if x > w * .6 else MOSS[1]
    return img


# ---------------------------------------------------------------- wysoka trawa

def tall_grass(seed=0):
    """Kepka trawy 16x16. 3 warianty (seed % 3): niska kepa, wysokie zdzbla, trawa z klosami."""
    w = h = 16
    rnd = random.Random(seed * 37 + 2)
    var = seed % 3
    img = canvas(w, h)
    n, hmin, hmax = [(8, 6, 9), (9, 8, 10), (7, 7, 10)][var]
    blades = []
    for i in range(n):
        bx = 3 + int(round(i * 9 / (n - 1) + rnd.uniform(-.4, .4)))
        u = (bx - 7.5) / 5
        hh = int(rnd.randint(hmin, hmax) * (1 - .35 * u * u))
        lean = u * rnd.uniform(1.5, 3.5) + rnd.uniform(-.5, .5)
        blades.append((bx, hh, lean))
    # tylne (srodek, wyzsze) najpierw ciemniej, przednie (boki) jasniej
    order = sorted(range(n), key=lambda i: abs(blades[i][0] - 7.5))
    m = np.zeros((h, w), bool)
    tips = []
    for rank, i in enumerate(order):
        bx, hh, lean = blades[i]
        back = rank < n // 2
        last = None
        for k in range(hh):
            t = k / max(1, hh - 1)
            x = int(round(bx + lean * t * t))
            y = h - 1 - k
            if not (0 <= x < w and 0 <= y < h):
                continue
            wid = 2 if t < .55 else 1
            for d in range(wid):
                if x + d < w:
                    lit = d == 0
                    if t < .2:
                        c = G[1]
                    elif t < .42:
                        c = G[3] if lit else G[2]
                    elif t < .7:
                        c = G[5] if lit else G[4]
                    else:
                        c = G[6] if (lit or not back) else G[5]
                    img[y, x + d] = c
                    m[y, x + d] = True
            last = (x, y)
        tips.append(last)
    if var == 2:
        for x, y in tips[::2]:
            for k, c in ((0, HAY[5]), (1, HAY[4]), (2, HAY[3]), (3, HAY[2])):
                if 0 <= y + k < h:
                    img[y + k, x] = c; m[y + k, x] = True
    # zewnetrzny ciemny obrys z prawej i u nasady (oddziela od trawy)
    out = img.copy()
    for y in range(h):
        for x in range(w):
            if m[y, x]:
                continue
            if x > 0 and m[y, x - 1]:
                out[y, x] = G[1]
            elif y > 0 and m[y - 1, x] and y > h - 4:
                out[y, x] = G[1]
    img[:] = out
    return img


# ---------------------------------------------------------------- grzyby

def _mushroom(img, x, ybase, cw, ch, sh, cap, dots):
    """Jeden grzyb: nozka sh, kapelusz cw x ch (polelipsa)."""
    h, w = img.shape[:2]
    cx = x + cw / 2
    # nozka
    sx0 = int(cx - 1)
    for y in range(ybase - sh, ybase + 1):
        img[y, sx0] = STEM[3]; img[y, sx0 + 1] = STEM[2]
        if cw >= 7:
            img[y, sx0 + 2] = STEM[1]
    img[ybase, sx0] = STEM[2]
    # kapelusz
    ytop = ybase - sh - ch
    m = np.zeros((h, w), bool)
    for y in range(ytop, ybase - sh + 1):
        for xx in range(x, x + cw):
            dx = (xx + .5 - cx) / (cw / 2)
            dy = (y + .5 - (ybase - sh + .5)) / (ch + .5)
            if dx * dx + dy * dy <= 1.05:
                m[y, xx] = True
                lam = .9 - .55 * (dx + 1) / 2 + .35 * dy
                img[y, xx] = dither_pick(cap, lam, xx, y, 1, len(cap) - 1)
    # blaszki pod kapeluszem
    yb = ybase - sh
    for xx in range(x + 1, x + cw - 1):
        if m[yb, xx]:
            img[yb, xx] = STEM[1] if (xx % 2) else cap[1]
    if dots:
        for (dx, dy) in ((-1, -1), (1, 0), (-2, 1), (2, -1)):
            px, py = int(cx + dx), int(yb - ch // 2 + dy)
            if m[py, px] and px >= x + 1 and px < x + cw - 1:
                img[py, px] = STEM[4] if dx < 1 else STEM[3]
    outline(img, m, cap[0], cap[1])
    img[yb, x] = cap[0]; img[yb, x + cw - 1] = cap[0]


def mushrooms(seed=0):
    """Kepka grzybow 16x16: muchomory (seed%3==0), brazowe (1) albo mieszane (2)."""
    img = canvas(16, 16)
    var = seed % 3
    rnd = random.Random(seed * 3 + 1)
    specs = [(1, 15, 7, 4, 4), (8, 14, 6, 3, 3), (11, 15, 5, 2, 1)]
    for i, (x, yb, cw, ch, sh) in enumerate(specs):
        cap = CAP_R if (var == 0 or (var == 2 and i == 0)) else CAP_B
        _mushroom(img, x + rnd.randint(-1, 0), yb, cw, ch, sh, cap, cap is CAP_R)
    # trawa u nasady
    for x in range(1, 15):
        if rnd.random() < .5 and not img[15, x, 3]:
            img[15, x] = G[3]; img[14, x] = G[4] if rnd.random() < .5 else G[3]
    return img


# ---------------------------------------------------------------- pniak i kloda

def stump(seed=0):
    """Pniak 22x18: sloje na wierzchu, korzenie, kepka mchu."""
    w, h = 22, 18
    rnd = random.Random(seed * 41 + 3)
    img = canvas(w, h)
    cx, ty, rx, ry = 11, 5, 7.5, 3.6
    side = np.zeros((h, w), bool)
    for y in range(int(ty), h):
        flare = max(0, y - (h - 5))
        half = rx + flare * 1.2
        for x in range(w):
            dx = x + .5 - cx
            if abs(dx) <= half:
                yb = h - 1 - (1 if abs(dx) > rx + 1 else 0)
                if y <= yb:
                    side[y, x] = True
                    t = (dx + half) / (2 * half)
                    v = .95 - t * .9
                    c = dither_pick(B, v, x, y, 1, 4)
                    if (x * 3 + y // 3) % 4 == 0 and .1 < t < .8:
                        c = B[1]
                    img[y, x] = c
    # szczelina miedzy korzeniami
    for y in range(h - 3, h):
        img[y, int(cx) - 4] = B[1]; img[y, int(cx) + 3] = B[0]
    # wierzch: elipsa ze slojami
    top = np.zeros((h, w), bool)
    for y in range(h):
        for x in range(w):
            dx, dy = (x + .5 - cx) / rx, (y + .5 - ty) / ry
            d = math.sqrt(dx * dx + dy * dy)
            if d <= 1:
                top[y, x] = True
                ring = int(d * 4.2) % 2
                c = D[5] if ring == 0 else D[4]
                if d > .82:
                    c = W[4]
                if dx > .1 and dy > .1 and d < .82:
                    c = D[4] if ring == 0 else D[3]
                img[y, x] = c
    img[int(ty), int(cx)] = D[2]
    # pekniecie
    for i in range(3):
        img[int(ty) + i - 1, int(cx) + 1 + i] = D[2]
    mask = side | top
    # mech
    for x in range(4, 10):
        ln = 1 + (x * 7 + seed) % 3 + (1 if x < 7 else 0)
        for k in range(ln):
            y = 8 + k
            if side[y, x] and not top[y, x]:
                img[y, x] = MOSS[5 - min(k, 2)] if x < 7 else MOSS[3 - min(k, 1)]
    reflect_rim(img, mask, B[2])
    selective_outline(img, mask, B[0], B[1])
    # dolny brzeg wierzchu (krawedz kory)
    for x in range(w):
        for y in range(h - 1, -1, -1):
            if top[y, x]:
                if y + 1 < h and side[y + 1, x]:
                    img[y + 1, x] = B[3] if x < cx else B[2]
                break
    return img


def log(seed=0):
    """Lezaca kloda 30x14: przekroj ze slojami z lewej, kora, mech na grzbiecie."""
    w, h = 30, 14
    rnd = random.Random(seed * 43 + 5)
    img = canvas(w, h)
    ex, cy, rx, ry = 5, 7, 3.6, 5.8
    body = np.zeros((h, w), bool)
    for y in range(h):
        for x in range(int(ex), w - 1):
            dy = (y + .5 - cy) / ry
            endr = rx * 0.7
            xr = w - 2 - endr * math.sqrt(max(0, 1 - dy * dy))
            if abs(dy) <= 1 and x <= xr:
                body[y, x] = True
                v = .85 - .7 * (dy + 1) / 2
                c = dither_pick(B, v, x, y, 1, 4)
                if (y + (x // 5)) % 3 == 0 and (x * 7 + y) % 4 != 0:
                    c = B[max(1, B.index(c) - 1) if c in B else 1]
                img[y, x] = c
    # przekroj
    face = np.zeros((h, w), bool)
    for y in range(h):
        for x in range(w):
            dx, dy = (x + .5 - ex) / rx, (y + .5 - cy) / ry
            d = math.sqrt(dx * dx + dy * dy)
            if d <= 1:
                face[y, x] = True
                ring = int(d * 3.5) % 2
                c = D[5] if ring == 0 else D[4]
                if d > .8:
                    c = W[3]
                if dx > .2 and dy > .2 and d <= .8:
                    c = D[3]
                img[y, x] = c
    img[int(cy), int(ex)] = D[2]
    # mech na grzbiecie
    mn = tile_noise(w, h, seed + 3, ((3, 1.), (6, .5)))
    for x in range(int(ex) + 3, w - 4):
        ys = np.where(body[:, x] & ~face[:, x])[0]
        if len(ys) and mn[0, x] > .45:
            t = ys.min()
            for k in range(1 + int(mn[1, x] * 3)):
                img[t + k, x] = MOSS[5 - k] if (x + k) % 2 else MOSS[4 - k]
    # sek z galezia
    bx = int(w * .6)
    img[3, bx] = B[1]; img[3, bx + 1] = B[3]; img[2, bx + 1] = B[3]; img[2, bx + 2] = B[2]
    mask = body | face
    clean_spikes(img)
    mask &= alpha(img)
    reflect_rim(img, mask, B[2], (.35, .95))
    selective_outline(img, mask, B[0], B[1])
    for y in range(h):  # krawedz przekroju jasniejsza (od swiatla)
        for x in range(w):
            if face[y, x] and x + 1 < w and body[y, x + 1] and not face[y, x + 1] and 1 < y < h - 2:
                img[y, x + 1] = B[1]
    return img


# ---------------------------------------------------------------- kwiaty

def flowers(kind='r', seed=0):
    """Kepa 3-5 kwiatow 16x16 z rozeta lisci. kind: 'r','y','w','b'."""
    rmp = E['fl_' + kind]
    centre = E['fl_y'][3] if kind != 'y' else D[3]
    w = h = 16
    rnd = random.Random(seed * 53 + ord(kind))
    img = canvas(w, h)
    m = np.zeros((h, w), bool)
    n = 3 + seed % 3
    spots = [(5, 5), (10, 4), (8, 8), (12, 9), (3, 9)]
    spots = spots[:n]
    spots = [(x + rnd.randint(-1, 1), y + rnd.randint(-1, 1)) for x, y in spots]
    # lodygi
    for x0, y0 in spots:
        for y in range(y0 + 1, 14):
            img[y, x0] = G[5] if y < y0 + 4 else G[4]; m[y, x0] = True
    # rozeta: kilka spiczastych lisci rozchodzacych sie od nasady
    for (ex, ey) in ((2, 12), (5, 10), (11, 10), (14, 12), (8, 11)):
        n_ = max(abs(ex - 8), abs(ey - 15))
        for i in range(n_ + 1):
            x = int(round(8 + (ex - 8) * i / n_)); y = int(round(15 + (ey - 15) * i / n_))
            lit = ex <= 8
            for dy in (0, 1):
                if y + dy < h and (i < n_ or dy == 0):
                    t = i / n_
                    if dy == 1 or t < .3:
                        c = G[1]
                    elif t < .7:
                        c = G[4] if lit else G[3]
                    else:
                        c = G[6] if lit else G[5]
                    img[y + dy, x] = c; m[y + dy, x] = True
    for x in range(5, 12):
        img[15, x] = G[1]; m[15, x] = True
    # glowki: platki wokol srodka, swiatlo z lewej-gory
    for x0, y0 in sorted(spots, key=lambda p: p[1]):
        for dx, dy, c in ((0, -1, 3), (-1, 0, 3), (1, 0, 2), (0, 1, 1)):
            img[y0 + dy, x0 + dx] = rmp[c]; m[y0 + dy, x0 + dx] = True
        if kind in ('w', 'y') or (x0 + seed) % 2 == 0:
            for dx, dy, c in ((-1, -1, 2), (1, 1, 1)):
                img[y0 + dy, x0 + dx] = rmp[c]; m[y0 + dy, x0 + dx] = True
        img[y0, x0] = centre
    # ciemny obrys z prawej/dolu (czytelnosc na trawie)
    out = img.copy()
    for y in range(h):
        for x in range(w):
            if not m[y, x] and ((x > 0 and m[y, x - 1]) or (y > 0 and m[y - 1, x])):
                out[y, x] = G[1]
    img[:] = out
    return img
