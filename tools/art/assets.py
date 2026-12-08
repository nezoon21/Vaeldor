"""Generatory grafik Vaeldoru: teren, roslinnosc, budynki, postacie. Wersja 2 (po krytyce)."""
import math
import random
import numpy as np
from lib import (R, LIGHT, canvas, put, dither_pick, quant_pick, tile_noise, char_sprite,
                 inner_outline, selective_outline, clean_spikes, multiply_rect, hx)

T = 16
G = R['grass']
D = R['dirt']

# ---------------------------------------------------------------- TEREN

def grass_tile(seed):
    """2 wartosci (~12 krokow jasnosci) w miekkich plamach 6-10 px; kepki tylko na krawedziach plam od lewej-gory."""
    rnd = random.Random(seed)
    n = tile_noise(T, T, seed, ((1, 1.0), (2, 0.35)))
    img = canvas(T, T)
    hi = n > 0.62
    edge = (np.abs(n - 0.62) < 0.07)
    for y in range(T):
        for x in range(T):
            if edge[y, x] and rnd.random() < 0.5:
                hi[y, x] = not hi[y, x]
            img[y, x] = G[4] if hi[y, x] else G[3]
    for y in range(T):
        for x in range(T):
            if hi[y, x] and (not hi[(y - 1) % T, x] or not hi[y, (x - 1) % T]) and rnd.random() < 0.35:
                img[y, x] = G[5]
                img[(y + 1) % T, x] = G[3] if not hi[(y + 1) % T, x] else G[4]
    for _ in range(rnd.randint(1, 3)):
        x, y = rnd.randrange(T), rnd.randrange(T)
        img[y, x] = G[5]
        img[(y + 1) % T, x] = G[2]
    return img


PATH_NOISE = None


def path_mask_value(fx, fy, corners):
    global PATH_NOISE
    if PATH_NOISE is None:
        PATH_NOISE = tile_noise(T, T, 77, ((1, 1.0), (2, 0.7), (4, 0.4)))
    tl, tr, bl, br = corners
    u = min(1.0, max(0.0, (fx + 0.5) / T))
    v = min(1.0, max(0.0, (fy + 0.5) / T))
    f = (tl * (1 - u) + tr * u) * (1 - v) + (bl * (1 - u) + br * u) * v
    return f + (PATH_NOISE[int(fy) % T, int(fx) % T] - 0.5) * 0.42


def path_tile(corners, seed=5):
    """Ziemia z 2 wartosciami w plamach, koleiny 2 px, grupki kamykow, warga pod trawa, nieregularne kepki."""
    img = grass_tile(seed)
    key = sum(c << i for i, c in enumerate(corners))
    rnd = random.Random(seed * 31 + key)
    dn = tile_noise(T, T, 300 + seed, ((1, 1.0), (2, 0.5)))
    m = lambda x, y: path_mask_value(x, y, corners) > 0.5
    for y in range(T):
        for x in range(T):
            if not m(x, y):
                continue
            if not m(x, y - 1):
                img[y, x] = D[2]                 # warga pod krawedzia trawy
            elif not m(x - 1, y) or not m(x, y - 2):
                img[y, x] = D[3]
            else:
                img[y, x] = D[5] if (dn[y, x] > 0.55) != (abs(dn[y, x] - 0.55) < 0.06 and rnd.random() < 0.5) else D[4]
    horiz = corners[0] == corners[1] or corners[2] == corners[3]
    if rnd.random() < 0.6:
        x, y = rnd.randrange(T), rnd.randrange(3, T - 4)
        for i in range(rnd.randint(4, 8)):
            for k in (0, 1):
                px, py = ((x + i) % T, y + k) if horiz else (x + k, (y + i) % T)
                if 0 <= px < T and 0 <= py < T and m(px, py) and m(px, py - 1):
                    img[py, px] = D[3]
    if rnd.random() < 0.35:
        cx, cy = rnd.randrange(3, T - 4), rnd.randrange(3, T - 4)
        for _ in range(rnd.randint(2, 4)):
            x, y = cx + rnd.randint(-2, 2), cy + rnd.randint(-2, 2)
            if all(m(x + dx, y + dy) for dx in (0, 1) for dy in (-1, 0, 1)) and 0 <= x < T - 1 and 0 <= y < T - 1:
                img[y, x] = R['stone'][6]
                img[y, x + 1] = R['stone'][3]
                img[y + 1, x + 1] = D[2]
    for x in range(T):
        for y in range(T):
            if m(x, y) and not m(x, y - 1):
                if rnd.random() < 0.6:
                    ln = rnd.choice((1, 2, 3))
                    for i in range(ln):
                        if y + i < T and m(x, y + i):
                            img[y + i, x] = G[3] if i < ln - 1 else G[4]
                    if y + ln < T and m(x, y + ln):
                        img[y + ln, x] = D[2]
                break
    return img


# ---------------------------------------------------------------- ROSLINNOSC

def blob_shade(w, h, blobs, rmp, seed, lo=1, hi=None, tex=0.12, dither=True):
    """Ksztalt z kul (cx, cy, r): kazda kepa cieniowana osobno swiatlem z lewej-gory, bez linii wewnatrz."""
    hi = len(rmp) - 1 if hi is None else hi
    img = canvas(w, h)
    owner = -np.ones((h, w), dtype=int)
    tn = tile_noise(w, h, seed, ((4, 1.0), (8, 0.6)))
    for y in range(h):
        for x in range(w):
            best = None
            for i, (cx, cy, r) in enumerate(blobs):
                dx, dy = (x + 0.5 - cx) / r, (y + 0.5 - cy) / r
                d2 = dx * dx + dy * dy
                if d2 <= 1:
                    z = math.sqrt(1 - d2) * r + cy * 0.4
                    if best is None or z > best[0]:
                        best = (z, i, dx, dy, math.sqrt(1 - d2))
            if best is None:
                continue
            _, i, dx, dy, nz = best
            owner[y, x] = i
            lam = max(0.0, dx * LIGHT[0] + dy * LIGHT[1] + nz * LIGHT[2])
            v = 0.02 + 0.95 * lam ** 1.3 + (tn[y, x] - 0.5) * tex
            img[y, x] = dither_pick(rmp, v, x, y, lo, hi) if dither else quant_pick(rmp, v, lo, hi)
    return img, owner >= 0, owner


def tree(seed=1):
    """Korona z 9 mniejszych kep (r 6-9), kazda z wlasnym oswietleniem i cieniem; 3 wartosci + akcenty."""
    w, h = 48, 58
    rnd = random.Random(seed)
    L = R['leaf']
    img = canvas(w, h)
    for y in range(32, 54):
        half = 3 + (max(0, y - 48) // 2)
        for x in range(24 - half, 24 + half + 1):
            t = (x - (24 - half)) / (2 * half)
            c = R['bark'][4] if t < 0.25 else R['bark'][3] if t < 0.6 else R['bark'][2]
            if (x * 5 + y // 4) % 7 == 0 and t > 0.2:
                c = R['bark'][1]
            img[y, x] = c
    tmask = img[:, :, 3] > 0
    selective_outline(img, tmask, R['bark'][0], R['bark'][1])
    base = [(24, 21, 9), (15, 16, 7.5), (33, 16, 7.5), (24, 10, 7.5), (11, 26, 7.5), (37, 26, 7.5),
            (18, 31, 8), (31, 31, 8), (24, 27, 8)]
    blobs = [(cx + rnd.uniform(-1.2, 1.2), cy + rnd.uniform(-1, 1), r + rnd.uniform(-0.5, 0.8)) for cx, cy, r in base]
    can, cmask, owner = blob_shade(w, h, blobs, L, seed + 5, lo=2, hi=4, tex=0.08, dither=False)
    for y in range(32, 41):
        for x in range(w):
            if tmask[y, x] and not cmask[y, x]:
                img[y, x] = R['bark'][1]
    for y in range(h):
        for x in range(w):
            if cmask[y, x]:
                img[y, x] = can[y, x]
    # akcenty swiatla na lewej-gorze kazdej kepy
    for (cx, cy, r) in blobs:
        hx_, hy_ = int(cx - r * 0.45), int(cy - r * 0.5)
        for dx, dy in ((0, 0), (1, 0), (0, 1), (2, 0)):
            x, y = hx_ + dx, hy_ + dy
            if 0 <= x < w and 0 <= y < h and cmask[y, x] and img[y, x].tolist() == list(L[4]):
                img[y, x] = L[5]
    selective_outline(img, cmask, L[1], L[2])
    clean_spikes(img)
    return img


def bush(seed=3, berries=True):
    w, h = 22, 16
    rnd = random.Random(seed)
    L = R['leaf']
    blobs = [(8, 10, 7), (15, 10, 6.5), (11, 6.5, 6)]
    img, mask, _ = blob_shade(w, h, blobs, L, seed, lo=2, hi=5, tex=0.08, dither=False)
    if berries:
        for _ in range(5):
            x, y = rnd.randrange(4, w - 4), rnd.randrange(4, h - 4)
            if mask[y, x]:
                img[y, x] = R['flower_r'][2]
                img[y - 1, x] = R['flower_r'][3]
                img[y, x + 1] = R['flower_r'][1]
    selective_outline(img, mask, L[1], L[2])
    return img


def rock(seed=4, w=14, h=11):
    S = R['stone']
    blobs = [(w * 0.42, h * 0.62, h * 0.58), (w * 0.64, h * 0.68, h * 0.45)]
    img, mask, _ = blob_shade(w, h, blobs, S, seed, lo=2, hi=5, tex=0.05, dither=False)
    # odbite swiatlo przy dolnej krawedzi
    for x in range(w):
        for y in range(h - 1, 0, -1):
            if mask[y, x]:
                if mask[y - 1, x]:
                    img[y - 1, x] = S[3] if img[y - 1, x].tolist() == list(S[2]) else img[y - 1, x]
                break
    # pekniecie
    cx = w // 2
    for i in range(3):
        if mask[3 + i, cx + i // 2]:
            img[3 + i, cx + i // 2] = S[2]
    selective_outline(img, mask, S[0], S[2])
    return img


def flower(kind, seed):
    rmp = R['flower_' + kind]
    img = canvas(5, 6)
    img[3, 2] = G[2]
    img[4, 2] = G[3]
    img[5, 2] = G[2]
    for dx, dy, c in ((0, -1, 2), (-1, 0, 2), (1, 0, 1), (0, 1, 1), (0, 0, 3)):
        img[2 + dy, 2 + dx] = rmp[c]
    return img


# ---------------------------------------------------------------- BUDYNKI

def timber_v(img, x0, y0, y1):
    """Pionowy slup 3 px: jasny lewy brzeg, ciemny prawy."""
    for y in range(y0, y1 + 1):
        img[y, x0] = R['wood'][4]
        img[y, x0 + 1] = R['wood'][3]
        img[y, x0 + 2] = R['wood'][2]


def timber_h(img, x0, x1, y0):
    """Pozioma belka 3 px: jasna gora, ciemny spod."""
    for x in range(x0, x1 + 1):
        img[y0, x] = R['wood'][4]
        img[y0 + 1, x] = R['wood'][3]
        img[y0 + 2, x] = R['wood'][1]


def window(img, x0, y0, lit=False):
    w, h = 12, 11
    W_ = R['wood']
    for side in (x0 - 4, x0 + w):
        for y in range(y0, y0 + h):
            for x in range(side, side + 4):
                c = W_[3] if (x - side) % 2 == 0 else W_[2]
                if y == y0:
                    c = W_[4]
                if y in (y0 + 3, y0 + h - 3):
                    c = W_[1]
                img[y, x] = c
    for y in range(y0, y0 + h):
        for x in range(x0, x0 + w):
            if x in (x0, x0 + w - 1) or y in (y0, y0 + h - 1):
                img[y, x] = W_[1]
            else:
                t = (x - x0) / w + (y - y0) / h
                img[y, x] = R['gold'][3] if lit else quant_pick(R['glass'], 0.75 - t * 0.45, 1, 4)
    if not lit:
        for i in range(3):
            put(img, x0 + 2 + i, y0 + 4 - i, R['glass'][5])
            put(img, x0 + 7 + i, y0 + 8 - i, R['glass'][4])
    for y in range(y0 + 1, y0 + h - 1):
        img[y, x0 + w // 2] = W_[2]
    for x in range(x0 + 1, x0 + w - 1):
        img[y0 + h // 2, x] = W_[2]
    for x in range(x0 - 1, x0 + w + 1):
        img[y0 + h, x] = W_[5]
        img[y0 + h + 1, x] = W_[3]
        img[y0 + h + 2, x] = W_[1]
    rnd = random.Random(x0 * 13 + y0)
    for x in range(x0, x0 + w):
        img[y0 + h - 1, x] = R['leaf'][rnd.choice((3, 4, 4, 5))]
        if rnd.random() < 0.4:
            img[y0 + h - 2, x] = R[rnd.choice(('flower_r', 'flower_y', 'flower_w'))][2]
            img[y0 + h - 1, x] = R['leaf'][3]


def door(img, x0, y0):
    w, h = 14, 22
    W_ = R['wood']
    mask = np.zeros(img.shape[:2], dtype=bool)
    for y in range(y0, y0 + h):
        for x in range(x0, x0 + w):
            dx = x - (x0 + w / 2 - 0.5)
            dy = y - (y0 + 6)
            if y < y0 + 6 and dx * dx / ((w / 2) ** 2) + dy * dy / 36 > 1:
                continue
            mask[y, x] = True
            b = (x - x0) % 4
            img[y, x] = W_[1] if b == 0 else W_[4] if b == 1 else W_[3]
    for yy in (y0 + 8, y0 + 16):
        for x in range(x0 + 1, x0 + 9):
            img[yy, x] = R['iron'][3] if x == x0 + 1 else R['iron'][2]
            img[yy + 1, x] = R['iron'][1]
    img[y0 + 12, x0 + 10] = R['gold'][3]
    img[y0 + 13, x0 + 10] = R['gold'][1]
    # kamienna futryna: jasna z lewej, ciemna z prawej
    S = R['stone']
    H_, Wd = img.shape[:2]
    for y in range(y0 - 2, y0 + h):
        for x in range(x0 - 2, x0 + w + 2):
            if mask[y, x]:
                continue
            near = any(0 <= x + dx < Wd and 0 <= y + dy < H_ and mask[y + dy, x + dx]
                       for dx in (-2, -1, 0, 1, 2) for dy in (-2, -1, 0, 1, 2))
            if near:
                img[y, x] = S[4] if x < x0 + w / 2 else S[3]
                if y < y0 + 1 and x < x0 + w / 2:
                    img[y, x] = S[5]
    for x in range(x0 - 3, x0 + w + 3):
        img[y0 + h, x] = S[5]
        img[y0 + h + 1, x] = S[3]


def tavern():
    tiles_w = 8
    ov = 5
    W = tiles_w * T + ov * 2
    roof_h, wall_h = 40, 44
    H = roof_h + wall_h
    img = canvas(W, H)
    rnd = random.Random(42)
    P = R['plaster']
    S = R['stone']
    RF = R['roof']

    # --- sciana: plaski tynk, kilka plam i rys
    wy0 = roof_h
    for y in range(wy0, H):
        for x in range(ov, W - ov):
            img[y, x] = P[4]
    for _ in range(7):
        x, y = rnd.randrange(ov + 4, W - ov - 4), rnd.randrange(wy0 + 8, H - 10)
        for i in range(rnd.randint(2, 4)):
            img[y + i, x + (i // 2)] = P[2]
    for _ in range(4):
        x, y = rnd.randrange(ov + 4, W - ov - 8), rnd.randrange(wy0 + 20, H - 9)
        for dx in range(rnd.randint(3, 6)):
            img[y, x + dx] = P[3]
            img[y + 1, x + dx] = P[3]
    # cien rzucany przez okap
    for y in range(wy0, wy0 + 4):
        for x in range(ov, W - ov):
            img[y, x] = P[1] if y < wy0 + 2 else P[2]
    # fundament: kamienie z jasnym wierzchem
    for y in range(H - 6, H):
        for x in range(ov, W - ov):
            row = (y - (H - 6)) // 3
            ry = (y - (H - 6)) % 3
            bx = (x + row * 5) // 9
            seam = (x + row * 5) % 9 == 0
            c = S[3 + (bx * 7 + row) % 2]
            if ry == 0:
                c = S[5]
            if ry == 2 or seam:
                c = S[1]
            img[y, x] = c
    # szkielet
    for px in (ov, ov + 40, W - ov - 44, W - ov - 3):
        timber_v(img, px, wy0 + 4, H - 7)
    timber_h(img, ov, W - ov - 1, wy0 + 3)
    timber_h(img, ov, W - ov - 1, H - 9)
    for i in range(14):
        img[wy0 + 7 + i, ov + 4 + i] = R['wood'][3]
        img[wy0 + 7 + i, ov + 5 + i] = R['wood'][2]
        img[wy0 + 7 + i, W - ov - 5 - i] = R['wood'][4]
        img[wy0 + 7 + i, W - ov - 6 - i] = R['wood'][3]
    # okna, drzwi, szyld, latarnia
    window(img, ov + 18, wy0 + 11)
    window(img, W - ov - 30, wy0 + 11)
    door_x = ov + 3 * T + 1
    door(img, door_x, H - 6 - 22)
    sx = door_x + 18
    for x in range(sx, sx + 9):
        img[wy0 + 9, x] = R['iron'][3] if x == sx else R['iron'][2]
    for y in range(wy0 + 10, wy0 + 21):
        for x in range(sx + 2, sx + 14):
            edge = y in (wy0 + 10, wy0 + 20) or x in (sx + 2, sx + 13)
            img[y, x] = R['wood'][1] if edge else R['wood'][4 if y < wy0 + 12 else 3]
    mug = ['.gggg..', 'gwwwwg.', 'gaaaaggg', 'gaaaag.g', 'gaaaaggg', '.gggg..']
    for yy, row in enumerate(mug):
        for xx, ch in enumerate(row):
            if ch != '.':
                img[wy0 + 12 + yy, sx + 5 + xx] = {'g': R['gold'][1], 'w': R['flower_w'][3], 'a': R['gold'][2]}[ch]
    lx = door_x - 7
    for y in range(wy0 + 12, wy0 + 19):
        for x in range(lx, lx + 5):
            edge = x in (lx, lx + 4) or y in (wy0 + 12, wy0 + 18)
            img[y, x] = R['iron'][1] if edge else (R['gold'][3] if y < wy0 + 15 else R['gold'][2])
    img[wy0 + 11, lx + 2] = R['iron'][2]
    img[wy0 + 10, lx + 2] = R['iron'][2]

    # --- dach: rzedy 4 px u gory, 5 px przy okapie; spod dachowki ciemny, lewy-gorny rog jasny
    for y in range(4, roof_h):
        for x in range(W):
            img[y, x] = RF[3]
    under, hl = hx('#8a3a30'), hx('#e08a60')
    y = 4
    r = 0
    rows = []
    while y < roof_h - 5:
        rh = 4 if y < 4 + (roof_h - 9) // 2 else 5
        rows.append((y, min(rh, roof_h - 5 - y), r))
        y += rh
        r += 1
    n_rows = len(rows)
    for (ry0, rh, r) in rows:
        off = 3 * (r % 2)
        base = 5 - int(2.4 * r / max(1, n_rows - 1))
        for yy in range(ry0, ry0 + rh):
            ry = yy - ry0
            for x in range(W):
                sx_ = (x + off) % 6
                sid = (x + off) // 6 + r * 31
                idx = base - 1 if (sid * 2654435761 >> 9) % 13 == 0 and base >= 4 else base
                if ry == rh - 1:
                    c = under if idx >= 3 else RF[1]
                elif sx_ == 0:
                    c = RF[max(1, idx - 1)]
                elif sx_ in (1, 2) and ry == 0:
                    c = hl if idx >= 4 else RF[idx + 1]
                else:
                    c = RF[idx]
                img[yy, x] = c
    rows_y1 = roof_h - 5
    # kalenica: grzbiet z jasnym wierzchem
    for x in range(W):
        img[0, x] = RF[0]
        img[1, x] = RF[6]
        img[2, x] = RF[5]
        img[3, x] = RF[1]
    # mech: kepki 2x2 przy okapie
    moss = hx('#6b7a3a'); moss_l = hx('#8a9a4a')
    for _ in range(4):
        cx = rnd.randrange(8, W - 10)
        cy = rows_y1 - rnd.randint(2, 4)
        img[cy, cx] = moss_l; img[cy, cx + 1] = moss
        img[cy + 1, cx] = moss; img[cy + 1, cx + 1] = moss
    # deska okapowa i cien pod nia
    for x in range(W):
        img[roof_h - 5, x] = RF[1]
        img[roof_h - 4, x] = R['wood'][5]
        img[roof_h - 3, x] = R['wood'][4]
        img[roof_h - 2, x] = R['wood'][2]
        img[roof_h - 1, x] = R['wood'][0]
    for y in range(0, roof_h):
        img[y, 0] = R['wood'][1]
        img[y, 1] = R['wood'][5]
        img[y, 2] = R['wood'][4]
        img[y, W - 1] = R['wood'][0]
        img[y, W - 2] = R['wood'][2]
        img[y, W - 3] = R['wood'][3]

    # komin z hue-shiftowanego kamienia
    cw, ch_ = 10, 18
    full = canvas(W, H + 12)
    full[12:, :] = img
    cx0 = W - 30
    for y in range(ch_):
        for x in range(cw):
            row = y // 3
            seam = (x + row * 3) % 5 == 0 or y % 3 == 2
            c = S[1] if seam else (S[5] if x < 3 else S[4] if x < 7 else S[3])
            if x == 0:
                c = S[2]
            if x == cw - 1:
                c = S[0]
            full[y, cx0 + x] = c
    for x in range(cw):
        full[0, cx0 + x] = S[6]
        full[1, cx0 + x] = S[1]
    multiply_rect(full, ov, 12 + wy0, W - ov - 1, 12 + wy0 + 2, hx('#6a4a5a'), 0.45)
    # ciemny pas u podstawy komina
    for x in range(cx0 - 1, cx0 + cw + 1):
        full[18, x] = R['roof'][0]
        full[19, x] = R['roof'][1]
    for y in range(12 + wy0, 12 + H):
        full[y, ov - 1] = R['wood'][1]
        full[y, W - ov] = R['wood'][0]
    return full


# ---------------------------------------------------------------- POSTAC

PLAYER_DOWN = [
    '................',
    '................',
    '................',
    '.....qqqqqq.....',
    '....qJJjjhhq....',
    '...qjjJjhhhhq...',
    '..qjjhhhhhhhHo..',
    '..qjhhhhhhhhHo..',
    '..qhhHhhhhHhHo..',
    '..qHhtsssssHHo..',
    '..oHsewssewsHo..',
    '..oHsesssessHo..',
    '..oHrssssssrHo..',
    '...oSsssmssSo...',
    '....oSssssSo....',
    '.....oSSSSo.....',
    '....occllcco....',
    '...occllllcCo...',
    '..occlllllcCCo..',
    '.oclcllllccCCco.',
    '.oclCcllccCCCco.',
    '.ocCCcccccCCCCo.',
    '.otoBBbybBBBoto.',
    '.oSoCcccccCCoSo.',
    '...oCcccccCCo...',
    '...oCCCCCCCCo...',
    '...oppPPppPPo...',
    '...oppPooppPo...',
    '...oppPooppPo...',
    '...oKkkooKkko...',
    '...oKnkooKnko...',
    '...oooo..oooo...',
]


def player_down():
    cmap = {
        'o': R['hair'][0], 'q': R['hair'][2],
        'H': R['hair'][1], 'h': R['hair'][3], 'j': R['hair'][4], 'J': R['hair'][5],
        's': R['skin'][3], 't': R['skin'][4], 'S': R['skin'][2], 'r': R['flower_r'][3],
        'e': R['hair'][0], 'w': R['flower_w'][3], 'm': R['skin'][1],
        'c': R['cloth'][3], 'l': R['cloth'][4], 'C': R['cloth'][2],
        'B': R['leather'][1], 'b': R['leather'][3], 'y': R['gold'][3],
        'P': R['pants'][1], 'p': R['pants'][2],
        'K': R['leather'][1], 'k': R['leather'][2], 'n': R['leather'][4],
    }
    return char_sprite(PLAYER_DOWN, cmap)
