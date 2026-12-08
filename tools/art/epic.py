"""Styl 'epic' Vaeldoru: bogata faktura (jak v1) + ciemniejsza, nasycona paleta i mocne swiatlo."""
import math
import random
import sys
import numpy as np
import lib
from lib import (canvas, put, dither_pick, tile_noise, char_sprite, inner_outline, selective_outline,
                 clean_spikes, paste, shadow_ellipse, shadow_rect, save, ramp, hx, LIGHT)

E = {
    'grass':   ramp('#0d1f24', '#14342d', '#1f4d33', '#2f6a37', '#4a873c', '#6fa446', '#9cc45a'),
    'dirt':    ramp('#2a1c22', '#46302c', '#674634', '#866045', '#a17a55', '#b99569', '#d4b88a'),
    'stone':   ramp('#1b1a26', '#2e2c3c', '#474659', '#666779', '#8a8b9c', '#b1b2bf', '#d8d9e2'),
    'wood':    ramp('#1e1218', '#361f21', '#55302a', '#764534', '#965e42', '#b57b55'),
    'plaster': ramp('#4a3a40', '#6e5a54', '#94806a', '#b7a283', '#d2c09c', '#e7dab9'),
    'roof':    ramp('#220e1a', '#3b1422', '#5e1f2b', '#862e33', '#a8433d', '#c6604b', '#de8460'),
    'leaf':    ramp('#0b1c1f', '#112c28', '#1a432f', '#265e35', '#3d7b3b', '#5f9a44', '#8cbd57'),
    'bark':    ramp('#1a1016', '#2e1c1e', '#4a2c26', '#674030', '#86573c'),
    'glass':   ramp('#141c34', '#22385e', '#33598a', '#5a8ab8', '#98c2e0', '#e0f0fa'),
    'iron':    ramp('#121018', '#24222e', '#3e3c4c', '#626274', '#9a9aae'),
    'gold':    ramp('#4a2810', '#88521a', '#c88a2a', '#f0c858'),
    'skin':    ramp('#3a1e26', '#6a3434', '#a05a46', '#c98264', '#e8ae88'),
    'hair':    ramp('#120c12', '#241820', '#3a2628', '#583a32', '#7a5240'),
    'leather': ramp('#160e12', '#2c1c1e', '#4a3028', '#6c4834', '#8e6444'),
    'cloak':   ramp('#1e0a14', '#3c1020', '#64182a', '#8e2634', '#b43e40'),
    'pants':   ramp('#121220', '#20203a', '#343456', '#4c4c72'),
    'fl_r':    ramp('#4a1028', '#8a2034', '#c83c40', '#f07058'),
    'fl_y':    ramp('#5a3a0a', '#a8781a', '#e0b030', '#fae288'),
    'fl_w':    ramp('#545474', '#9ca0c0', '#d8dcf0', '#ffffff'),
    'fl_b':    ramp('#18185a', '#2e3a96', '#5070d0', '#90b0f6'),
}
T = 16
G, D, L, RF = E['grass'], E['dirt'], E['leaf'], E['roof']

# ---------------------------------------------------------------- teren (faktura jak v1)

def grass_tile(seed):
    rnd = random.Random(seed)
    n = tile_noise(T, T, seed, ((1, 1.0), (2, 0.6), (4, 0.3)))
    img = canvas(T, T)
    for y in range(T):
        for x in range(T):
            img[y, x] = dither_pick(G, 0.15 + 0.7 * n[y, x], x, y, 2, 4)
    for _ in range(10):
        x, y = rnd.randrange(T), rnd.randrange(T)
        ln = rnd.choice((2, 2, 3))
        for i in range(ln):
            img[(y - i) % T, x] = G[5] if i == ln - 1 else G[4]
        img[(y + 1) % T, x] = G[1]
    for _ in range(3):
        x, y = rnd.randrange(T), rnd.randrange(T)
        img[y, x] = G[1]
        img[y, (x + 1) % T] = G[2]
    return img


_PN = tile_noise(T, T, 77, ((1, 1.0), (2, 0.7), (4, 0.4)))

def _pm(fx, fy, c):
    tl, tr, bl, br = c
    u = min(1.0, max(0.0, (fx + 0.5) / T)); v = min(1.0, max(0.0, (fy + 0.5) / T))
    f = (tl * (1 - u) + tr * u) * (1 - v) + (bl * (1 - u) + br * u) * v
    return f + (_PN[int(fy) % T, int(fx) % T] - 0.5) * 0.42 > 0.5


def path_tile(c, seed=5):
    img = grass_tile(seed)
    rnd = random.Random(seed * 31 + sum(v << i for i, v in enumerate(c)))
    dn = tile_noise(T, T, 300 + seed, ((1, 1.0), (2, 0.5), (5, 0.3)))
    m = lambda x, y: _pm(x, y, c)
    for y in range(T):
        for x in range(T):
            if not m(x, y):
                if m(x, y + 1):
                    img[y, x] = G[2]
                continue
            if not m(x, y - 1):
                img[y, x] = D[1]
            elif not m(x - 1, y) or not m(x, y - 2):
                img[y, x] = D[2]
            else:
                img[y, x] = dither_pick(D, 0.25 + 0.6 * dn[y, x], x, y, 3, 5)
    horiz = c[0] == c[1] or c[2] == c[3]
    if rnd.random() < 0.6:
        x, y = rnd.randrange(T), rnd.randrange(3, T - 4)
        for i in range(rnd.randint(4, 8)):
            for k in (0, 1):
                px, py = ((x + i) % T, y + k) if horiz else (x + k, (y + i) % T)
                if 0 <= px < T and 0 <= py < T and m(px, py) and m(px, py - 1):
                    img[py, px] = D[2]
    if rnd.random() < 0.45:
        cx, cy = rnd.randrange(3, T - 4), rnd.randrange(3, T - 4)
        for _ in range(rnd.randint(2, 4)):
            x, y = cx + rnd.randint(-2, 2), cy + rnd.randint(-2, 2)
            if 0 <= x < T - 1 and 1 <= y < T - 1 and all(m(x + dx, y + dy) for dx in (0, 1) for dy in (-1, 0, 1)):
                img[y, x] = E['stone'][5]; img[y, x + 1] = E['stone'][3]; img[y + 1, x + 1] = D[1]
    for x in range(T):
        for y in range(T):
            if m(x, y) and not m(x, y - 1):
                if rnd.random() < 0.6:
                    ln = rnd.choice((1, 2, 3))
                    for i in range(ln):
                        if y + i < T and m(x, y + i):
                            img[y + i, x] = G[3] if i < ln - 1 else G[4]
                    if y + ln < T and m(x, y + ln):
                        img[y + ln, x] = D[1]
                break
    return img


# ---------------------------------------------------------------- roslinnosc (jak v1, gestszy lisc)

def blobs_v1(w, h, blobs, rmp, seed, lo, hi, tex):
    img = canvas(w, h)
    owner = -np.ones((h, w), dtype=int)
    zb = np.full((h, w), -1.0)
    tn = tile_noise(w, h, seed, ((3, 1.0), (6, 0.8), (9, 0.5)))
    for y in range(h):
        for x in range(w):
            best = None
            for i, (cx, cy, r) in enumerate(blobs):
                dx, dy = (x + .5 - cx) / r, (y + .5 - cy) / r
                d2 = dx * dx + dy * dy
                if d2 <= 1:
                    z = math.sqrt(1 - d2) * r + cy * .35
                    if best is None or z > best[0]:
                        best = (z, i, dx, dy, math.sqrt(1 - d2))
            if best is None:
                continue
            z, i, dx, dy, nz = best
            owner[y, x] = i; zb[y, x] = z
            lam = max(0., dx * LIGHT[0] + dy * LIGHT[1] + nz * LIGHT[2])
            v = 0.05 + 0.9 * lam + (tn[y, x] - .5) * tex - .12 * (y / h)
            img[y, x] = dither_pick(rmp, v, x, y, lo, hi)
    for y in range(1, h):
        for x in range(w):
            o = owner[y, x]
            if o >= 0 and owner[y - 1, x] >= 0 and owner[y - 1, x] != o and zb[y, x] > zb[y - 1, x]:
                img[y - 1, x] = rmp[lo]
    return img, owner >= 0


def tree(seed=1):
    w, h = 48, 58
    rnd = random.Random(seed)
    img = canvas(w, h)
    B = E['bark']
    for y in range(34, 54):
        half = 3 + (max(0, y - 48) // 2)
        for x in range(24 - half, 24 + half + 1):
            t = (x - (24 - half)) / (2 * half)
            c = dither_pick(B, .9 - t * .8, x, y, 1, 4)
            if (x * 7 + y // 3) % 5 == 0:
                c = B[1]
            img[y, x] = c
    tm = img[:, :, 3] > 0
    selective_outline(img, tm, B[0], B[1])
    bl = [(24, 22, 15), (13, 28, 10), (35, 28, 10), (18, 13, 10), (31, 13, 10), (24, 33, 10), (24, 9, 8)]
    bl = [(cx + rnd.uniform(-1, 1), cy + rnd.uniform(-1, 1), r) for cx, cy, r in bl]
    can, cm = blobs_v1(w, h, bl, L, seed + 5, 1, 6, .3)
    for y in range(34, 40):
        for x in range(w):
            if tm[y, x] and not cm[y, x]:
                img[y, x] = B[1]
    for y in range(h):
        for x in range(w):
            if cm[y, x]:
                img[y, x] = can[y, x]
    for _ in range(34):
        x, y = rnd.randrange(4, w - 6), rnd.randrange(2, 36)
        if cm[y, x] and cm[y + 1, x + 1] and (x + y) < 52 + rnd.randint(-6, 6):
            img[y, x] = L[6]; img[y, x + 1] = L[5]; img[y + 1, x + 1] = L[4]
    selective_outline(img, cm, L[0], L[1])
    return img


def bush(seed=3, berries=True):
    w, h = 22, 16
    rnd = random.Random(seed)
    img, mask = blobs_v1(w, h, [(8, 9, 7), (14, 9, 7), (11, 6, 6)], L, seed, 1, 6, .35)
    if berries:
        for _ in range(6):
            x, y = rnd.randrange(3, w - 3), rnd.randrange(3, h - 4)
            if mask[y, x]:
                img[y, x] = E['fl_r'][2]; img[y - 1, x] = E['fl_r'][3]
    selective_outline(img, mask, L[0], L[1])
    return img


def rock(seed=4, w=14, h=11):
    S = E['stone']
    img, mask = blobs_v1(w, h, [(w * .45, h * .6, h * .55), (w * .62, h * .65, h * .45)], S, seed, 1, 5, .12)
    selective_outline(img, mask, S[0], S[1])
    return img


def flower(kind, seed):
    rmp = E['fl_' + kind]
    img = canvas(5, 6)
    img[3, 2] = G[2]; img[4, 2] = G[3]; img[5, 2] = G[2]
    for dx, dy, c in ((0, -1, 2), (-1, 0, 2), (1, 0, 1), (0, 1, 1), (0, 0, 3)):
        img[2 + dy, 2 + dx] = rmp[c]
    return img


# ---------------------------------------------------------------- tawerna (uklad v1, ciemniejsza paleta)

def tavern():
    W_, P, S, I, GD = E['wood'], E['plaster'], E['stone'], E['iron'], E['gold']
    ov = 5
    W = 8 * T + ov * 2
    roof_h, wall_h = 46, 36
    H = roof_h + wall_h
    img = canvas(W, H)
    rnd = random.Random(42)
    wy0 = roof_h
    pn = tile_noise(W, wall_h, 8, ((3, 1.), (7, .6)))
    for y in range(wy0, H):
        for x in range(ov, W - ov):
            v = .55 + (pn[y - wy0, x] - .5) * .25 - .1 * (x - ov) / (W - 2 * ov)
            img[y, x] = dither_pick(P, v, x, y, 2, 5)
    for y in range(wy0, wy0 + 5):
        for x in range(ov, W - ov):
            img[y, x] = P[1] if y < wy0 + 3 else dither_pick(P, .3, x, y, 1, 3)
    for y in range(H - 6, H):
        for x in range(ov, W - ov):
            row = (y - (H - 6)) // 3
            ry = (y - (H - 6)) % 3
            bx = (x + row * 4) // 8
            c = S[3 + (bx * 7 + row) % 2]
            if ry == 0: c = S[5]
            if ry == 2 or (x + row * 4) % 8 == 0: c = S[1]
            img[y, x] = c
    def tim(x0, y0, x1, y1):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                if x1 - x0 >= 2:
                    t = (x - x0) / max(1, x1 - x0)
                    c = W_[4] if t < .34 else W_[3] if t < .67 else W_[2]
                else:
                    c = W_[4] if y == y0 else W_[3] if y < y1 else W_[1]
                if (x * 3 + y * 7) % 11 == 0: c = W_[2]
                img[y, x] = c
    for px in (ov, ov + 40, W - ov - 44, W - ov - 4):
        tim(px, wy0 + 3, px + 3, H - 7)
    tim(ov, wy0 + 3, W - ov - 1, wy0 + 5)
    for i in range(12):
        img[wy0 + 6 + i, ov + 4 + i] = W_[3]; img[wy0 + 6 + i, ov + 5 + i] = W_[2]
        img[wy0 + 6 + i, W - ov - 6 - i] = W_[4]; img[wy0 + 6 + i, W - ov - 5 - i] = W_[3]
    # okna (cieple swiatlo w srodku: tawerna zyje)
    def window(x0, y0):
        w, h = 12, 11
        for side in (x0 - 4, x0 + w):
            for y in range(y0, y0 + h):
                for x in range(side, side + 4):
                    c = W_[3] if (x - side) % 2 == 0 else W_[2]
                    if y in (y0 + 2, y0 + h - 3): c = W_[1]
                    img[y, x] = c
        for y in range(y0, y0 + h):
            for x in range(x0, x0 + w):
                if x in (x0, x0 + w - 1) or y in (y0, y0 + h - 1):
                    img[y, x] = W_[1]
                else:
                    warm = (y - y0) > h * .45
                    img[y, x] = dither_pick(GD, .55 + .3 * ((x + y) % 3 == 0), x, y, 1, 3) if warm else \
                        dither_pick(E['glass'], .8 - ((x - x0) / w + (y - y0) / h) * .45, x, y, 1, 4)
        for i in range(3):
            put(img, x0 + 2 + i, y0 + 4 - i, E['glass'][5])
        for y in range(y0 + 1, y0 + h - 1): img[y, x0 + w // 2] = W_[2]
        for x in range(x0 + 1, x0 + w - 1): img[y0 + h // 2, x] = W_[2]
        for x in range(x0 - 1, x0 + w + 1):
            img[y0 + h, x] = W_[4]; img[y0 + h + 1, x] = W_[2]; img[y0 + h + 2, x] = W_[1]
        r2 = random.Random(x0)
        for x in range(x0, x0 + w):
            img[y0 + h - 1, x] = L[r2.choice((3, 4, 4, 5))]
            if r2.random() < .35:
                img[y0 + h - 2, x] = E[r2.choice(('fl_r', 'fl_y', 'fl_w'))][2]
    window(ov + 18, wy0 + 9)
    window(W - ov - 30, wy0 + 9)
    # drzwi
    dx0, dy0, dw, dh = ov + 3 * T + 1, H - 28, 14, 22
    mask = np.zeros((H, W), dtype=bool)
    for y in range(dy0, dy0 + dh):
        for x in range(dx0, dx0 + dw):
            ddx = x - (dx0 + dw / 2 - .5); ddy = y - (dy0 + 6)
            if y < dy0 + 6 and ddx * ddx / ((dw / 2) ** 2) + ddy * ddy / 36 > 1:
                continue
            mask[y, x] = True
            b = (x - dx0) % 3
            img[y, x] = W_[1] if b == 0 else W_[3] if ((x - dx0) // 3) % 2 == 0 else W_[2]
    for yy in (dy0 + 8, dy0 + 16):
        for x in range(dx0 + 1, dx0 + 9):
            img[yy, x] = I[3] if x == dx0 + 1 else I[2]; img[yy + 1, x] = I[1]
    img[dy0 + 12, dx0 + 10] = GD[3]; img[dy0 + 13, dx0 + 10] = GD[1]
    for y in range(dy0 - 2, dy0 + dh):
        for x in range(dx0 - 2, dx0 + dw + 2):
            if mask[y, x]: continue
            if any(0 <= y + a < H and 0 <= x + b < W and mask[y + a, x + b] for a in (-2, -1, 0, 1, 2) for b in (-2, -1, 0, 1, 2)):
                img[y, x] = S[4] if x < dx0 + dw / 2 else S[2]
    for x in range(dx0 - 3, dx0 + dw + 3):
        img[dy0 + dh, x] = S[5]; img[dy0 + dh + 1, x] = S[2]
    # szyld i latarnia
    sx = dx0 + 18
    for x in range(sx, sx + 7): img[wy0 + 8, x] = I[2]
    for y in range(wy0 + 9, wy0 + 20):
        for x in range(sx + 2, sx + 14):
            img[y, x] = W_[1] if (y in (wy0 + 9, wy0 + 19) or x in (sx + 2, sx + 13)) else W_[4 if y < wy0 + 12 else 3]
    mug = ['.gggg..', 'gwwwwg.', 'gaaaaggg', 'gaaaag.g', 'gaaaaggg', '.gggg..']
    for yy, row in enumerate(mug):
        for xx, ch in enumerate(row):
            if ch != '.':
                img[wy0 + 11 + yy, sx + 5 + xx] = {'g': GD[1], 'w': E['fl_w'][3], 'a': GD[2]}[ch]
    lx = dx0 - 7
    for y in range(wy0 + 10, wy0 + 17):
        for x in range(lx, lx + 5):
            img[y, x] = I[1] if (x in (lx, lx + 4) or y in (wy0 + 10, wy0 + 16)) else GD[3 if y < wy0 + 13 else 2]
    img[wy0 + 9, lx + 2] = I[2]
    # dach v1: gonty z ditheringiem, mech, kalenica
    for y in range(roof_h):
        for x in range(W):
            img[y, x] = RF[3]
    for y in range(3, roof_h - 4):
        row = (y - 3) // 5; ry = (y - 3) % 5; off = 3 * (row % 2)
        for x in range(W):
            sx_ = (x + off) % 6
            sid = (x + off) // 6 + row * 31
            var = (sid * 2654435761 >> 7) % 7
            base = .62 - .25 * (y / roof_h) - .12 * (x / W) + (-.1 if var == 0 else .08 if var == 1 else 0)
            if ry == 4: c = RF[1]
            elif sx_ == 0: c = RF[2]
            else: c = dither_pick(RF, base + .12 * (1 - ry / 5), x, y, 2, 6)
            img[y, x] = c
    for _ in range(9):
        cx, cy = rnd.randrange(6, W - 6), rnd.randrange(14, roof_h - 8)
        for d in range(-2, 3):
            if rnd.random() < .7: img[cy, cx + d] = L[rnd.choice((3, 4))]
        img[cy - 1, cx] = L[5]
    for x in range(W):
        img[0, x] = RF[0]; img[1, x] = RF[5] if x % 4 else RF[4]; img[2, x] = RF[4]; img[3, x] = RF[1]
        img[roof_h - 4, x] = RF[1]; img[roof_h - 3, x] = W_[4]; img[roof_h - 2, x] = W_[3]; img[roof_h - 1, x] = W_[0]
    for y in range(roof_h):
        img[y, 0] = W_[0]; img[y, 1] = W_[4]; img[y, 2] = W_[3]
        img[y, W - 1] = W_[0]; img[y, W - 2] = W_[2]; img[y, W - 3] = W_[3]
    full = canvas(W, H + 14)
    full[14:, :] = img
    cx0, cw = W - 30, 10
    for y in range(20):
        for x in range(cw):
            row = y // 3
            seam = (x + row * 2) % 5 == 0 or y % 3 == 0
            c = S[1] if seam else S[4 if x < 4 else 3]
            if x == 0: c = S[2]
            if x == cw - 1: c = S[0]
            full[y + 1, cx0 + x] = c
    for x in range(cw):
        full[1, cx0 + x] = S[5]; full[2, cx0 + x] = S[1]
    # dym z komina
    for i, (sx2, sy2) in enumerate(((3, 0), (5, -3), (2, -6))):
        pass
    for y in range(14 + wy0, 14 + H):
        full[y, ov - 1] = W_[1]; full[y, W - ov] = W_[0]
    return full


# ---------------------------------------------------------------- bohater

HERO = [
    '..........gw....',
    '.....oooo.wg....',
    '....oqhhjo.w....',
    '...oqhhjjjhow...',
    '..oqhhhhjjhHow..',
    '..oqHhhhhhhHHo..',
    '..oHHssssssHHo..',
    '..oHseSssSesHo..',
    '..oHssssssssHo..',
    '..oHSssmmssSHo..',
    '...oSSssssSSo...',
    '....oSSSSSSo....',
    '..ooCcMmmMcCoo..',
    '.oCcMmmaaiMmmcCo',
    '.oCcMMaaiiaMMcCo',
    '.oCcoAaaiiaAocCo',
    '.oCcoAaaiiaAocCo',
    '.oCcsAAaaaAAscCo',
    '.oCcoBBByBBBocCo',
    '.oCcoAaaaaaAocCo',
    '.oCCoAaAAaAAoCCo',
    '.orCoAAAAAAAoCro',
    '..oCrPPpPPpPrCo.',
    '..ooCPppPPppCoo.',
    '...oCPppoppPCo..',
    '...ooPppoppPoo..',
    '....oPppoppPo...',
    '....oKkkoKkko...',
    '....oKknoKkno...',
    '...oKKknoKKkno..',
    '...ooooooooooo..',
    '................',
]


def hero():
    H_, S, Lt, Cl, Ir = E['hair'], E['skin'], E['leather'], E['cloak'], E['iron']
    cmap = {
        'o': H_[0], 'q': H_[2], 'H': H_[1], 'h': H_[3], 'j': H_[4],
        's': S[3], 'S': S[2], 'e': H_[0], 'm': S[1],
        'A': Lt[2], 'a': Lt[3], 'i': Lt[4], 'M': Ir[2], 'm': Ir[4],
        'C': Cl[1], 'c': Cl[2], 'r': Cl[4],
        'B': Lt[1], 'y': E['gold'][3], 'P': E['pants'][1], 'p': E['pants'][2],
        'K': Lt[1], 'k': Lt[2], 'n': Lt[4], 'g': E['gold'][2], 'w': Lt[3],
    }
    # usta i naramienniki dziela litere 'm'; usta rysujemy osobno
    img = char_sprite(HERO, cmap)
    for x in (7, 8):
        img[9, x] = S[1]
    return img


# ---------------------------------------------------------------- swiatlo sceny (jak w Sea of Stars)

def grade(scene):
    h, w = scene.shape[:2]
    out = scene.astype(float)
    yy, xx = np.mgrid[0:h, 0:w]
    t = (xx / w * .6 + yy / h * .4)
    warm = np.array([255, 196, 120], float)
    cool = np.array([40, 34, 86], float)
    a_w = .16 * np.clip(1 - t * 1.4, 0, 1)
    a_c = .28 * np.clip(t * 1.3 - .25, 0, 1)
    rgb = out[:, :, :3]
    rgb = rgb + (255 - rgb) * (warm / 255) * a_w[..., None] * .6
    rgb = rgb * (1 - a_c[..., None]) + cool * a_c[..., None]
    # smugi swiatla po skosie
    for k, off in enumerate((-40, 60, 150)):
        band = np.abs((xx - yy * .8) - off) < 14 + k * 3
        rgb[band] = rgb[band] + (warm - rgb[band]) * .07
    # winieta
    d = np.sqrt(((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2)
    v = np.clip((d - .7) * .45, 0, .32)
    rgb = rgb * (1 - v[..., None]) + np.array([12, 10, 24]) * v[..., None]
    out[:, :, :3] = rgb
    return np.clip(out, 0, 255).astype(np.uint8)


# ---------------------------------------------------------------- scena

def scene(out):
    TW, TH = 20, 12
    corners = [[0] * (TW + 1) for _ in range(TH + 1)]
    def mark(a, b, c_, d):
        for cy in range(b, d + 1):
            for cx in range(a, c_ + 1):
                corners[cy][cx] = 1
    mark(0, 8, TW, 10); mark(6, 6, 7, 8); mark(14, 10, 15, TH)
    sc = canvas(TW * T, TH * T)
    grass = [grass_tile(s) for s in (1, 2, 3, 4)]
    cache = {}
    for ty in range(TH):
        for tx in range(TW):
            c = (corners[ty][tx], corners[ty][tx + 1], corners[ty + 1][tx], corners[ty + 1][tx + 1])
            if c == (0, 0, 0, 0):
                tile = grass[(tx * 7 + ty * 13) % 4]
            else:
                k = (c, (tx * 5 + ty * 11) % 4)
                if k not in cache:
                    cache[k] = path_tile(c, 5 + k[1])
                tile = cache[k]
            sc[ty * T:(ty + 1) * T, tx * T:(tx + 1) * T] = tile
    rnd = random.Random(9)
    for _ in range(7):
        cx0, cy0, kind = rnd.randrange(10, TW * T - 16), rnd.randrange(10, TH * T - 16), rnd.choice('rywb')
        for _ in range(rnd.randint(3, 5)):
            x, y = cx0 + rnd.randint(-8, 8), cy0 + rnd.randint(-6, 6)
            tx, ty = x // T, y // T
            if 0 <= tx < TW and 0 <= ty < TH and not any(corners[ty + a][tx + b] for a in (0, 1) for b in (0, 1)):
                paste(sc, flower(kind, rnd.randrange(9)), x, y)
    objs = []
    tav = tavern()
    objs.append((96, tav, 3 * T - 5, 96 - tav.shape[0], None))
    for bx, by, s in ((268, 92, 1), (300, 186, 2), (22, 186, 3), (214, 62, 4)):
        t = tree(s)
        objs.append((by, t, bx - 24, by - t.shape[0] + 4, (bx + 4, by - 1, 15, 5)))
    objs.append((100, bush(3), 148, 84, (161, 100, 10, 3)))
    objs.append((170, bush(8, False), 60, 155, (73, 171, 10, 3)))
    for rx, ry, s in ((206, 168, 4), (126, 176, 6), (300, 120, 7)):
        r = rock(s)
        objs.append((ry, r, rx, ry - r.shape[0], (rx + 9, ry, 7, 2.5)))
    objs.append((150, hero(), 112, 119, (121, 150, 6, 2)))
    objs.sort(key=lambda o: o[0])
    shadow_rect(sc, 3 * T + 3, 96, 11 * T + 3, 99, .5, (16, 22, 36))
    shadow_rect(sc, 11 * T, 58, 11 * T + 3, 95, .5, (16, 22, 36))
    for o in objs:
        if o[4]:
            shadow_ellipse(sc, *o[4], strength=.4, tint=(16, 22, 36))
    for o in objs:
        paste(sc, o[1], o[2], o[3])
    sc = grade(sc)
    save(sc, out, 4)
    save(sc, out.replace('.png', '_1x.png'), 1)
    return sc


if __name__ == '__main__':
    scene(sys.argv[1] if len(sys.argv) > 1 else '/home/claude/art/epic.png')
    print('ok')
