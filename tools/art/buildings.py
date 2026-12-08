"""Vaeldor: architektura wioski (agent A).

Funkcje: tavern, house, smithy, shop, farmhouse. Kazda zwraca RGBA uint8 (h, w, 4).
lit=True -> wersja nocna z zapalonymi oknami (kolory E['gold'][2]/[3] = emisyjne).

Wspolny "zestaw wioski": te same gonty, te same belki, ten sam kamien fundamentu,
swiatlo z lewej-gory, obrys materialowy (najciemniejszy kolor rampy danego materialu).
Podstawa budynku (sciany) zaczyna sie w x = BASE_X[nazwa] i jest wielokrotnoscia 16 px.
"""
import math
import random
import numpy as np
from epic import E, T
from lib import canvas, dither_pick, tile_noise, clean_spikes, ramp, BAYER4

# ---------------------------------------------------------------- rampy wlasne (hue-shift)
STRAW = ramp('#22141e', '#3e2a2c', '#634633', '#8a6a3c', '#ae8c48', '#cdb05c', '#e6d282')
AWN = ramp('#161a30', '#263452', '#3c5676', '#5e7f98', '#86a4b0')       # wyblakly blekit
RF_OLD = ramp('#1c0c16', '#2e1220', '#481a26', '#62262c', '#7a3834', '#924c40', '#a86452')  # stara, ciemna dachowka
SLATE = ramp('#0f111d', '#1a1e30', '#283049', '#3a4662', '#52607c', '#6e7e98', '#97a6ba')   # lupek
SHAKE = ramp('#1a0e14', '#2e1a1c', '#4a2c26', '#664030', '#82573c', '#9e704a', '#ba8c5c')   # gont drewniany
CREAM = ramp('#5a4650', '#8a7466', '#b4a088', '#d6c8a8', '#ece2c6')    # kremowe plotno

W_, P, S, I, GD, RF, L, GL = (E['wood'], E['plaster'], E['stone'], E['iron'], E['gold'],
                              E['roof'], E['leaf'], E['glass'])
EMIS = {tuple(GD[2]), tuple(GD[3])}

_RAMPS = [S, W_, P, RF, RF_OLD, SLATE, SHAKE, I, GD, GL, L, E['bark'], E['dirt'], E['leather'], E['fl_r'], E['fl_y'],
          E['fl_w'], E['fl_b'], STRAW, AWN, CREAM, E['cloak']]
C2R = {}
for _r in _RAMPS:
    for _i, _c in enumerate(_r):
        C2R.setdefault(tuple(_c), (_r, _i))

EXTRA = {'house': 16, 'smithy': 16, 'shop': 16, 'farmhouse': 16, 'tavern': 18, 'guardhouse': 10}   # o ile wyzszy parter (px)
DOOR_H = {'house': 38, 'smithy': 38, 'shop': 38, 'farmhouse': 37, 'guardhouse': 38}
BASE_X = {}   # x poczatku sciany (wyrownanie do siatki) w kazdym sprite


# ---------------------------------------------------------------- prymitywy

def rect(img, x0, y0, x1, y1, c):
    h, w = img.shape[:2]
    img[max(0, y0):min(h, y1 + 1), max(0, x0):min(w, x1 + 1)] = c


def px(img, x, y, c):
    if 0 <= y < img.shape[0] and 0 <= x < img.shape[1]:
        img[y, x] = c


def hsh(*a):
    v = 2166136261
    for k in a:
        v = ((v ^ (k & 0xffffffff)) * 16777619) & 0xffffffff
    return v


def shade(img, x0, y0, x1, y1, steps=1, fade=None):
    """Przyciemnia piksele o `steps` w ICH WLASNEJ rampie (cien wewnatrz obiektu, bez kolorow spoza palety).
    fade='down': pelny cien u gory, zanik ditheringiem w dol."""
    for y in range(max(0, y0), min(img.shape[0], y1 + 1)):
        for x in range(max(0, x0), min(img.shape[1], x1 + 1)):
            if img[y, x, 3] == 0:
                continue
            if fade == 'down' and y1 > y0:
                t = (y - y0) / (y1 - y0)
                if t > BAYER4[y % 4, x % 4] * .9 + .05:
                    continue
            k = C2R.get(tuple(img[y, x]))
            if k:
                r, i = k
                img[y, x] = r[max(0, i - steps)]


def mat_outline(img):
    """Obrys selektywny: krawedz sylwetki -> najciemniejszy kolor rampy materialu (prawo/dol),
    o stopien jasniejszy po stronie swiatla (lewo/gora)."""
    a = img[:, :, 3] > 0
    h, w = a.shape
    out = img.copy()
    for y in range(h):
        for x in range(w):
            if not a[y, x]:
                continue
            dark = light = False
            for dx, dy in ((1, 0), (0, 1), (-1, 0), (0, -1)):
                nx, ny = x + dx, y + dy
                if not (0 <= nx < w and 0 <= ny < h) or not a[ny, nx]:
                    if dx > 0 or dy > 0:
                        dark = True
                    else:
                        light = True
            if dark or light:
                k = C2R.get(tuple(img[y, x]))
                if k is None or tuple(img[y, x]) in EMIS:
                    continue
                r, _ = k
                out[y, x] = r[0] if dark else r[min(1, len(r) - 1)]
    img[:] = out


# ---------------------------------------------------------------- materialy

def stone_wall(img, x0, y0, x1, y1, seed=1, row_h=5):
    """Mur z ciosow: gorna krawedz kazdego kamienia jasna, fuga ciemna, prawa strona ciemniejsza."""
    rnd = random.Random(seed)
    ww = max(1, x1 - x0)
    r = 0
    y = y0
    while y <= y1:
        x = x0 - rnd.randint(0, 6)
        while x <= x1:
            bw = rnd.choice((6, 7, 8, 9, 10, 11))
            t = (x + bw / 2 - x0) / ww
            base = 4 if rnd.random() < .35 - t * .35 else 3
            if rnd.random() < .12 + t * .25:
                base = 2 if base == 3 else 3
            for yy in range(y, min(y + row_h, y1 + 1)):
                for xx in range(max(x, x0), min(x + bw, x1 + 1)):
                    ly, lx = yy - y, xx - x
                    if ly == row_h - 1 or lx == bw - 1:
                        c = S[1]
                    elif ly == 0:
                        c = S[base + 1]
                    elif lx == 0:
                        c = S[base + 1]
                    elif ly == row_h - 2 and lx > 1:
                        c = S[base - 1]
                    else:
                        c = S[base]
                        if hsh(xx, yy, seed) % 13 == 0:
                            c = S[base - 1]
                    img[yy, xx] = c
            x += bw
        y += row_h
        r += 1


def plaster(img, x0, y0, x1, y1, seed=8):
    """Plaski tynk (2 tony: jasny z lewej, cien z prawej) + 2-3 zacieki i pekniecie. Bez rastra."""
    ww = max(1, x1 - x0)
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            t = (x - x0) / ww
            c = P[4] if t < .72 else P[3]
            if .70 <= t < .74 and (x + y) % 2:
                c = P[3]
            img[y, x] = c
    rnd = random.Random(seed)
    if ww < 10 or y1 - y0 < 8:
        return
    for _ in range(2 + seed % 2):        # zacieki / przebarwienia
        cx, cy = rnd.randrange(x0 + 2, x1 - 4), rnd.randrange(y0 + 2, y1 - 2)
        for k in range(rnd.randint(3, 6)):
            px(img, cx + k, cy + (k % 2), P[3] if img[cy, cx, 3] and k % 3 else P[2])
            if k in (1, 2):
                px(img, cx + k, cy + 1 + (k % 2), P[3])
    cx, cy = rnd.randrange(x0 + 3, x1 - 3), rnd.randrange(y0 + 2, max(y0 + 3, y1 - 6))
    for k in range(5):                    # pekniecie zygzakiem
        px(img, cx + (k % 2) - k // 3, cy + k, P[1] if k % 2 else P[2])


def planks(img, x0, y0, x1, y1, seed=3, ph=4):
    """Poziome deski (dom wiejski): gora deski jasna, dolna fuga ciemna, slojowanie."""
    rnd = random.Random(seed)
    ww = max(1, x1 - x0)
    for y in range(y0, y1 + 1):
        row = (y - y0) // ph
        ly = (y - y0) % ph
        joint = (rnd.Random if False else None)
        for x in range(x0, x1 + 1):
            t = (x - x0) / ww
            seg = (x + row * 13) // 23
            var = hsh(seg, row, seed) % 3
            if ly == ph - 1:
                c = W_[1]
            elif (x + row * 13) % 23 == 0:
                c = W_[1]
            elif ly == 0:
                c = W_[5] if t < .5 and var else W_[4]
            else:
                v = .62 - t * .3 + (var - 1) * .08
                c = dither_pick(W_, v, x, y, 2, 4)
                if hsh(x // 3, y, seed) % 17 == 0:
                    c = W_[2]
            img[y, x] = c


def beam(img, x0, y0, x1, y1):
    """Belka szachulca. Pozioma: gora jasna; pionowa: lewo jasne."""
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if x1 - x0 >= y1 - y0:
                c = W_[4] if y == y0 else W_[1] if y == y1 else W_[3]
            else:
                c = W_[4] if x == x0 else W_[1] if x == x1 else W_[3]
                if x1 - x0 >= 3 and x == x0 + 1:
                    c = W_[3]
                if x1 - x0 >= 3 and x == x1 - 1:
                    c = W_[2]
            if (x * 3 + y * 7) % 13 == 0 and c == W_[3]:
                c = W_[2]
            img[y, x] = c


def brace(img, x0, y0, n, d=1):
    """Ukosna belka (zastrzal) 2 px."""
    for i in range(n):
        px(img, x0 + d * i, y0 + i, W_[3])
        px(img, x0 + d * i + d, y0 + i, W_[2] if d > 0 else W_[4])


def shingles(img, mask, top, bottom, xr0, xr1, seed=0, bias=None, rmp=None, rh=5, sw=6):
    rmp = RF if rmp is None else rmp
    """Gonty jak w zatwierdzonej tawernie: rzedy 5 px, przesuniecie 3, dither miedzy poziomami.
    bias(x, y) -> dodatek do jasnosci (np. polac lewa/prawa)."""
    h = max(1, bottom - top)
    ww = max(1, xr1 - xr0)
    for y in range(top, bottom + 1):
        row = (y - top) // rh
        ry = (y - top) % rh
        off = (sw // 2) * (row % 2)
        for x in range(xr0, xr1 + 1):
            if not mask(x, y):
                continue
            sx = (x + off) % sw
            sid = (x + off) // sw + row * 31
            var = (sid * 2654435761 >> 7) % 7
            base = .66 - .25 * ((y - top) / h) - .14 * ((x - xr0) / ww) + \
                (-.1 if var == 0 else .08 if var == 1 else 0)
            if bias:
                base += bias(x, y)
            if ry == rh - 1:
                c = rmp[1]
            elif sx == 0:
                c = rmp[2]
            else:
                c = dither_pick(rmp, base + .12 * (1 - ry / rh), x, y, 2, 6)
            img[y, x] = c


def moss(img, mask, x0, x1, y0, y1, n, seed):
    rnd = random.Random(seed)
    for _ in range(n):
        cx, cy = rnd.randrange(x0, x1), rnd.randrange(y0, y1)
        if not (mask(cx, cy) and mask(cx - 2, cy) and mask(cx + 2, cy)):
            continue
        for d in range(-2, 3):
            if rnd.random() < .7:
                img[cy, cx + d] = L[rnd.choice((3, 4))]
        img[cy - 1, cx] = L[5]


def thatch(img, mask, top, bottom, xr0, xr1, seed=0, bias=None):
    """Strzecha: warstwy 6 px, pionowe zdzbla, jasna dolna warga kazdej warstwy, ciemna gora (pod warstwa wyzej)."""
    h = max(1, bottom - top)
    ww = max(1, xr1 - xr0)
    for y in range(top, bottom + 1):
        for x in range(xr0, xr1 + 1):
            if not mask(x, y):
                continue
            row0 = (y - top) // 6
            wav = (hsh(x // 3, row0, seed) % 5) - 2          # nierowne kepki
            ly = (y - top + wav) % 6
            rw = (y - top + wav) // 6
            strand = (hsh(x, rw, seed) % 5) / 4.0
            clump = hsh((x + rw * 3) // 6, rw, seed + 1) % 7
            base = .62 - .22 * ((y - top) / h) - .16 * ((x - xr0) / ww) + (strand - .5) * .22
            base += -.15 if clump == 0 else .06 if clump == 1 else 0
            if bias:
                base += bias(x, y)
            if ly == 0:
                v = base - .3
            elif ly == 5:
                v = base + .18
            else:
                v = base + (ly - 2.5) * .04
            img[y, x] = dither_pick(STRAW, v, x, y, 1, 6)


def eave(img, x0, x1, y, rmp=None):
    """Okap: ciemna linia pokrycia + deska czolowa (te same kolory drewna w kazdym budynku)."""
    rmp = RF if rmp is None else rmp
    for x in range(x0, x1 + 1):
        img[y, x] = rmp[1]
        img[y + 1, x] = W_[4] if x % 9 else W_[5]
        img[y + 2, x] = W_[3]
        img[y + 3, x] = W_[1]


def ridge(img, x0, x1, y, rmp=None):
    rmp = RF if rmp is None else rmp
    for x in range(x0, x1 + 1):
        img[y, x] = rmp[1]
        img[y + 1, x] = rmp[5] if x % 4 else rmp[4]
        img[y + 2, x] = rmp[4]
        img[y + 3, x] = rmp[1]


def gable_trim(img, x, y0, y1, left=True):
    """Deska szczytowa na bocznej krawedzi dachu."""
    for y in range(y0, y1 + 1):
        if left:
            img[y, x] = W_[1]; img[y, x + 1] = W_[4]; img[y, x + 2] = W_[3]
        else:
            img[y, x] = W_[1]; img[y, x - 1] = W_[2]; img[y, x - 2] = W_[3]


def chimney(img, x0, y0, w, y1, seed=2):
    """Komin kamienny: czapa szersza o 1 px, ciemny otwor, sadza u gory, obrobka blacharska u dolu."""
    for y in range(y0 + 3, y1 + 1):
        row = (y - y0) // 3
        for x in range(x0, x0 + w):
            lx = x - x0
            seam = (x + row * 3) % 6 == 0 or (y - y0) % 3 == 0
            t = lx / (w - 1)
            c = S[1] if seam else (S[4] if t < .35 else S[3] if t < .75 else S[2])
            if not seam and (y - y0) % 3 == 1 and t < .75:
                c = S[5] if t < .35 else S[4]
            if lx == 0:
                c = S[3] if seam else S[5]
            if lx == w - 1:
                c = S[1]
            if y < y0 + 7 and hsh(x, y, seed) % 3 == 0:
                c = S[1]
            img[y, x] = c
    for x in range(x0 - 1, x0 + w + 1):
        img[y0, x] = S[1]
        img[y0 + 1, x] = S[5] if x < x0 + w * .6 else S[4]
        img[y0 + 2, x] = S[2]
    for x in range(x0 + 1, x0 + w - 1):
        img[y0, x] = S[0]
    for x in range(x0 - 1, x0 + w + 1):
        img[y1, x] = I[3] if x < x0 + 2 else I[2]
        img[y1 + 1, x] = I[1]


# ---------------------------------------------------------------- detale

def window(img, x0, y0, w, h, lit, warm_day=False, shutters=True, box=True, panes=(2, 2), seed=0):
    if shutters:
        for side, left in ((x0 - 4, True), (x0 + w, False)):
            for y in range(y0, y0 + h):
                for x in range(side, side + 4):
                    c = W_[3] if (x - side) % 2 == 0 else W_[2]
                    if left and x == side:
                        c = W_[4]
                    if not left and x == side + 3:
                        c = W_[1]
                    if y in (y0 + 2, y0 + h - 3):
                        c = W_[1]
                    img[y, x] = c
    for y in range(y0, y0 + h):
        for x in range(x0, x0 + w):
            if x in (x0, x0 + w - 1) or y in (y0, y0 + h - 1):
                img[y, x] = W_[1]
                continue
            fx, fy = (x - x0) / w, (y - y0) / h
            if lit:
                v = .35 + .45 * (fy > .3) + .2 * ((x + y) % 3 == 0) - .2 * (fy < .2)
                img[y, x] = GD[3] if v > .62 else GD[2]
            elif warm_day and fy > .45:
                img[y, x] = dither_pick(GD, .55 + .3 * ((x + y) % 3 == 0), x, y, 1, 3)
            else:
                img[y, x] = dither_pick(GL, .8 - (fx + fy) * .45, x, y, 1, 4)
                if not warm_day and fy > .55:
                    img[y, x] = GL[1] if (x + y) % 2 else GL[0]
    if not lit:
        for i in range(min(3, h - 4)):
            px(img, x0 + 2 + i, y0 + 3 + (1 if i else 0) - i, GL[5])
    nx, ny = panes
    for k in range(1, nx):
        xx = x0 + round(k * (w - 1) / nx)
        for y in range(y0 + 1, y0 + h - 1):
            img[y, xx] = W_[1] if lit else W_[2]
    for k in range(1, ny):
        yy = y0 + round(k * (h - 1) / ny)
        for x in range(x0 + 1, x0 + w - 1):
            img[yy, x] = W_[1] if lit else W_[2]
    for x in range(x0 - 1, x0 + w + 1):
        img[y0 + h, x] = W_[4]
        img[y0 + h + 1, x] = W_[1]
    if box:
        r2 = random.Random(seed + x0)
        for x in range(x0, x0 + w):
            img[y0 + h - 1, x] = L[r2.choice((3, 4, 4, 5))]
            if r2.random() < .35:
                img[y0 + h - 2, x] = E[r2.choice(('fl_r', 'fl_y', 'fl_w'))][2]
        for x in range(x0 - 1, x0 + w + 1):
            img[y0 + h, x] = W_[4] if x < x0 + w - 2 else W_[3]
            img[y0 + h + 1, x] = W_[2]
            img[y0 + h + 2, x] = W_[1]


def door(img, x0, y0, w, h, double=False, arch=True, frame='stone'):
    """Drzwi z desek; double=True -> skrzydla dwudzielne. Luk z ciosow (frame='stone') lub z belek."""
    mask = np.zeros(img.shape[:2], bool)
    ar = min(6, w // 2)
    for y in range(y0, y0 + h):
        for x in range(x0, x0 + w):
            ddx = x - (x0 + w / 2 - .5)
            ddy = y - (y0 + ar)
            if arch and y < y0 + ar and ddx * ddx / ((w / 2) ** 2) + ddy * ddy / (ar * ar) > 1:
                continue
            mask[y, x] = True
            lx = x - x0
            half = w // 2
            if double and lx in (half - 1, half):
                img[y, x] = W_[0] if lx == half - 1 else W_[1]
                continue
            b = lx % 3
            img[y, x] = W_[1] if b == 0 else W_[3] if (lx // 3) % 2 == 0 else W_[2]
            if y < y0 + 3 and img[y, x] is not None:
                pass
    # cien u gory otworu (wneka)
    for x in range(x0, x0 + w):
        for y in range(y0, y0 + h):
            if mask[y, x]:
                img[y, x] = W_[1]
                if y + 1 < img.shape[0] and mask[y + 1, x]:
                    img[y + 1, x] = W_[1] if (x % 2) else W_[2]
                break
    for k, yy in enumerate((y0 + ar + 2, y0 + h - 6)):
        for x in range(x0 + 1, x0 + w - 1):
            if mask[yy, x] and not (double and x in (x0 + w // 2 - 1, x0 + w // 2)):
                img[yy, x] = I[3] if x in (x0 + 1, x0 + w // 2 + 1) else I[2]
                img[yy + 1, x] = I[1]
    hy = y0 + h // 2 + 1
    if double:
        for hx_ in (x0 + w // 2 - 3, x0 + w // 2 + 2):
            img[hy, hx_] = GD[1]; img[hy + 1, hx_] = GD[1]
            img[hy - 1, hx_] = E['fl_y'][2] if hx_ < x0 + w // 2 else GD[1]
    else:
        img[hy, x0 + w - 4] = E['fl_y'][2]; img[hy + 1, x0 + w - 4] = GD[1]
    # obramienie
    for y in range(y0 - 3, y0 + h):
        for x in range(x0 - 3, x0 + w + 3):
            if mask[y, x]:
                continue
            near = any(0 <= y + a < img.shape[0] and 0 <= x + b < img.shape[1] and mask[y + a, x + b]
                       for a in (-3, -2, -1, 0, 1, 2) for b in (-3, -2, -1, 0, 1, 2, 3) if abs(a) + abs(b) <= 3)
            if not near:
                continue
            if frame == 'stone':
                ang = math.atan2(y - (y0 + ar), x - (x0 + w / 2))
                seg = int((ang + math.pi) / (math.pi / 7))
                c = S[5] if x < x0 + w / 2 - 2 else S[4] if x < x0 + w / 2 + 3 else S[2]
                if y < y0 + ar and (seg % 2 == 0):
                    c = S[4] if x < x0 + w / 2 else S[3]
                if y >= y0 + ar and (y - y0) % 5 == 0:
                    c = S[1]
                img[y, x] = c
            else:
                img[y, x] = W_[4] if x < x0 + w / 2 else W_[2]
    # stopien
    for x in range(x0 - 4, x0 + w + 4):
        img[y0 + h, x] = S[5] if x < x0 + w * .7 else S[4]
        img[y0 + h + 1, x] = S[2]
    return mask


def barrel(img, x0, y0, w=10, h=13):
    """Beczka 3/4: elipsa wieka u gory, klepki z cieniowaniem walca, dwie obrecze."""
    cx = x0 + (w - 1) / 2
    for y in range(y0, y0 + h):
        for x in range(x0, x0 + w):
            ly = y - y0
            bulge = 0 if 2 < ly < h - 3 else 1
            if x < x0 + bulge or x > x0 + w - 1 - bulge:
                continue
            t = (x - x0) / (w - 1)
            if ly < 3:
                if ly == 0 and (x == x0 + bulge or x == x0 + w - 1 - bulge):
                    continue
                c = W_[5] if ly == 1 and t < .7 else W_[4] if ly < 2 else W_[2]
                if ly == 1 and 0.25 < t < 0.75:
                    c = W_[3]
            else:
                c = W_[5] if t < .2 else W_[4] if t < .45 else W_[3] if t < .75 else W_[2]
                if (x - x0) % 3 == 2:
                    c = W_[max(1, W_.index(c) - 1)] if c in W_ else c
                if ly in (4, h - 4):
                    c = I[3] if t < .3 else I[2] if t < .75 else I[1]
                if ly in (5, h - 3) and t > .1:
                    c = W_[1] if t > .6 else W_[2]
            img[y, x] = c
    for x in range(x0 + 1, x0 + w - 1):
        img[y0 + h - 1, x] = W_[1]


def crate(img, x0, y0, w=12, h=11):
    """Skrzynia: wieko widoczne z gory (3 px), front z deskami i ukosna listwa."""
    for y in range(y0, y0 + h):
        for x in range(x0, x0 + w):
            lx, ly = x - x0, y - y0
            if ly < 3:
                c = W_[5] if lx < w * .6 else W_[4]
                if ly == 2:
                    c = W_[2]
                if lx in (0, w - 1):
                    c = W_[3]
            else:
                frame = lx in (0, 1, w - 2, w - 1) or ly in (3, h - 2, h - 1)
                if frame:
                    c = W_[4] if lx < 2 or ly == 3 else W_[2]
                    if ly == h - 1:
                        c = W_[1]
                else:
                    c = W_[3] if (ly - 4) % 3 != 2 else W_[2]
                    diag = (lx - 2) - (h - 3 - ly) * (w - 4) / (h - 5)
                    if abs(diag) < 1.1:
                        c = W_[4]
            img[y, x] = c


def lantern(img, x, y, lit):
    """Latarnia scienna 5x7 na wsporniku."""
    rect(img, x - 2, y - 1, x + 1, y - 1, I[2])
    for yy in range(y, y + 7):
        for xx in range(x - 2, x + 3):
            edge = xx in (x - 2, x + 2) or yy in (y, y + 6)
            if edge:
                img[yy, xx] = I[1]
            else:
                img[yy, xx] = (GD[3] if yy < y + 3 else GD[2]) if lit else (GL[3] if yy < y + 3 else GL[1])
    img[y + 1, x - 2] = I[2]
    img[y - 2, x] = I[1]


def sacks(img, x0, y0):
    """Dwa worki z ziarnem."""
    for k, (ox, oy) in enumerate(((0, 2), (7, 0))):
        for y in range(9):
            hw = [2, 3, 4, 4, 4, 4, 4, 4, 3][y]
            for x in range(-hw, hw + 1):
                t = (x + hw) / (2 * hw)
                c = CREAM[4] if t < .3 else CREAM[3] if t < .7 else CREAM[2]
                if y == 8:
                    c = CREAM[1]
                if y == 1:
                    c = W_[2]
                px(img, x0 + ox + 4 + x, y0 + oy + y, c)
        px(img, x0 + ox + 4, y0 + oy, CREAM[3])


# ---------------------------------------------------------------- latwy dostep do swiatel

def emissive_lights(img, ox=0, oy=0, r=24, s=.75):
    """Znajduje skupiska pikseli emisyjnych i zwraca liste (x, y, promien, sila) dla night.light_frame."""
    m = np.zeros(img.shape[:2], bool)
    for y in range(img.shape[0]):
        for x in range(img.shape[1]):
            if tuple(img[y, x]) in EMIS:
                m[y, x] = True
    seen = np.zeros_like(m)
    out = []
    for y in range(m.shape[0]):
        for x in range(m.shape[1]):
            if m[y, x] and not seen[y, x]:
                st = [(y, x)]; seen[y, x] = True; pts = []
                while st:
                    cy, cx = st.pop(); pts.append((cy, cx))
                    for dy in (-2, -1, 0, 1, 2):
                        for dx in (-2, -1, 0, 1, 2):
                            ny, nx = cy + dy, cx + dx
                            if 0 <= ny < m.shape[0] and 0 <= nx < m.shape[1] and m[ny, nx] and not seen[ny, nx]:
                                seen[ny, nx] = True; st.append((ny, nx))
                if len(pts) < 4:
                    continue
                ys, xs = zip(*pts)
                n = len(pts)
                out.append((ox + sum(xs) / n + .5, oy + max(ys) + 4, r * min(1.6, .6 + n / 100), s * (1.3 if n > 60 else 1)))
    return m, out


# ================================================================= BUDYNKI

def _finish(img):
    clean_spikes(img)
    mat_outline(img)
    return img


def house(lit=False):
    """Zwykly dom: tynk + szachulec, dach z gontow, komin. 7 kafli podstawy."""
    ov = 5
    BW = 7 * T
    W = BW + 2 * ov
    top, roof_h, wall_h = 14, 40, 34 + EXTRA['house']
    H = top + roof_h + wall_h
    img = canvas(W, H)
    BASE_X['house'] = ov
    wy0 = top + roof_h
    x0, x1 = ov, ov + BW - 1
    plaster(img, x0, wy0, x1, H - 7, 11)
    stone_wall(img, x0, H - 6, x1, H - 1, 4, row_h=3)
    for px_ in (x0, x0 + 36, x1 - 39, x1 - 3):
        beam(img, px_, wy0, px_ + 3, H - 7)
    beam(img, x0, wy0, x1, wy0 + 2)
    for i in range(10):
        img[wy0 + 4 + i, x0 + 4 + i] = W_[3]; img[wy0 + 4 + i, x0 + 5 + i] = W_[2]
        img[wy0 + 4 + i, x1 - 4 - i] = W_[3]; img[wy0 + 4 + i, x1 - 5 - i] = W_[2]
    shade(img, x0, wy0 + 3, x1, wy0 + 6, 1, fade='down')
    wy_win = wy0 + 9 + EXTRA['house'] * 2 // 3
    window(img, x0 + 15, wy_win, 12, 11, lit, seed=1)
    window(img, x1 - 26, wy_win, 12, 11, lit, seed=2)
    door(img, x0 + 47, H - 6 - DOOR_H['house'], 18, DOOR_H['house'], frame='stone')
    # dach
    rm = lambda x, y: True
    shingles(img, rm, top, wy0 - 4, 0, W - 1, seed=3, rmp=RF_OLD)
    moss(img, rm, 6, W - 6, top + 10, wy0 - 8, 11, 5)
    ridge(img, 0, W - 1, top, RF_OLD)
    eave(img, 0, W - 1, wy0 - 4, RF_OLD)
    gable_trim(img, 0, top, wy0 - 1, True)
    gable_trim(img, W - 1, top, wy0 - 1, False)
    chimney(img, W - 32, 0, 10, top + 12, 7)
    return _finish(img)


def tavern(lit=False):
    """Karczma 'Pod Zlamanym Kuflem': 10 kafli podstawy, parter kamienny, pietro z szachulca wysuniete
    nad parter, szczyt poprzeczny, lukarna, wielki szyld na zelaznym wysiegniku, beczki i skrzynie."""
    ML, MR = 24, 8
    BW = 10 * T
    W = ML + BW + MR
    BASE_X['tavern'] = ML
    top = 30                       # miejsce na szczyt i komin
    roof_h = 40
    up_h = 28
    gf_h = 34 + EXTRA['tavern']
    R0, R1 = top, top + roof_h     # dach: R0..R1 (R1 = dolna krawedz okapu)
    U0, U1 = R1, R1 + up_h
    H = U1 + gf_h
    img = canvas(W, H)
    x0, x1 = ML, ML + BW - 1
    jx0, jx1 = x0 - 3, x1 + 3      # pietro wysuniete
    rx0, rx1 = jx0 - 4, jx1 + 4    # okap
    gc = x0 + 60                   # os szczytu i drzwi
    gw = 30                        # pol-szerokosc szczytu (sciana)

    # --- parter z kamienia
    stone_wall(img, x0, U1, x1, H - 1, 21)
    # cien pod wysunietym pietrem (podsufitka) + konce legarow
    shade(img, x0, U1, x1, U1 + 5, 2, fade='down')
    shade(img, x0, U1, x1, U1 + 1, 1)

    # --- pietro: szachulec
    plaster(img, jx0, U0, jx1, U1 - 1, 13)
    beam(img, jx0, U0, jx1, U0 + 2)
    beam(img, jx0, U1 - 4, jx1, U1 - 1)
    for i, x in enumerate(range(jx0 + 1, jx1 - 1, 8)):
        img[U1, x] = W_[4]; img[U1, x + 1] = W_[2]; img[U1 + 1, x] = W_[2]; img[U1 + 1, x + 1] = W_[1]
    posts = [jx0, jx0 + 26, gc - gw, gc + gw - 3, jx1 - 44, jx1 - 3]
    for p in posts:
        beam(img, p, U0 + 3, p + 3, U1 - 5)
    # zastrzaly w polach
    for p, d in ((jx0 + 4, 1), (jx0 + 25, -1), (jx1 - 40, 1), (jx1 - 4, -1)):
        brace(img, p, U0 + 3, 17, d)
    # okna pietra
    window(img, jx0 + 9, U0 + 7, 10, 10, lit, warm_day=True, shutters=False, box=False, seed=3)
    window(img, jx1 - 33, U0 + 7, 12, 10, lit, warm_day=True, box=True, seed=4)
    window(img, gc - 8, U0 + 7, 16, 10, lit, warm_day=True, shutters=False, box=True, panes=(3, 2), seed=5)
    shade(img, jx0, U0 + 3, jx1, U0 + 6, 1, fade='down')

    # --- dach glowny (gonty), szczyt poprzeczny, lukarna
    PK = R0 - 12                   # kalenica szczytu wystaje ponad dach glowny
    A = PK + 10                    # wierzcholek sciany szczytu
    gx0, gx1 = gc - gw - 1, gc + gw  # krawedzie sciany szczytu przy okapie
    ox0, ox1 = gx0 - 13, gx1 + 13    # krawedzie dachu szczytu przy okapie

    def main_roof(x, y):
        return rx0 <= x <= rx1 and R0 <= y < R1

    def in_tri(x, y, apx, apy, bl, br, by):
        if y < apy or y > by:
            return False
        t = (y - apy) / max(1, by - apy)
        return apx - (apx - bl) * t - .5 <= x <= apx + (br - apx) * t + .5

    shingles(img, main_roof, R0, R1 - 4, rx0, rx1, seed=1)
    moss(img, main_roof, rx0 + 6, rx1 - 6, R0 + 8, R1 - 8, 9, 3)
    ridge(img, rx0, rx1, R0)
    eave(img, rx0, rx1, R1 - 4)
    gable_trim(img, rx0, R0, R1 - 1, True)
    gable_trim(img, rx1, R0, R1 - 1, False)

    # dach szczytu: duzy trojkat (gc,R0)-(ox0,R1)-(ox1,R1), polac lewa jasna, prawa w cieniu
    def cross(x, y):
        return in_tri(x, y, gc, PK, ox0, ox1, R1 + 1)
    shingles(img, cross, PK, R1 + 1, ox0, ox1, seed=7,
             bias=lambda x, y: .2 if x < gc else -.3)
    # kosze (doliny) i kalenica szczytu
    for y in range(PK, R1 + 2):
        t = (y - PK) / (R1 + 1 - PK)
        xl = round(gc - (gc - ox0) * t)
        xr = round(gc + (ox1 - gc) * t)
        if y >= R0 + 3:
            px(img, xl, y, RF[1]); px(img, xl - 1, y, RF[0])
            px(img, xr, y, RF[0]); px(img, xr + 1, y, RF[1])
        else:
            px(img, xl, y, RF[5]); px(img, xl + 1, y, RF[4])
            px(img, xr, y, RF[1]); px(img, xr - 1, y, RF[2])
    for y in range(PK, A + 1):
        img[y, gc - 1] = RF[6]; img[y, gc] = RF[4]; img[y, gc + 1] = RF[1]
    for k in range(-2, 3):
        px(img, gc + k, PK - 1, RF[1]); px(img, gc + k, PK, RF[5] if k < 1 else RF[3])
    # sciana szczytu (szachulec w trojkacie)
    def gtri(x, y):
        return in_tri(x, y, gc, A + 3, gx0 + 1, gx1 - 1, R1 + 2)
    for y in range(A, R1 + 3):
        for x in range(gx0, gx1 + 1):
            if gtri(x, y):
                t = (x - gx0) / (gx1 - gx0)
                img[y, x] = P[4] if t < .65 else P[3]
    beam(img, gc - 2, A + 5, gc + 1, R1 + 2)
    for y in range(A + 14, R1 + 3):
        t = (y - (A + 14))
        px(img, gc - 4 - t, y, W_[3]); px(img, gc - 5 - t, y, W_[4])
        px(img, gc + 3 + t, y, W_[3]); px(img, gc + 4 + t, y, W_[2])
    beam(img, gx0 + 4, R1 + 1, gx1 - 4, R1 + 3)
    # okienko w szczycie (okragle)
    cy_, cx_ = A + 12, gc
    for y in range(cy_ - 4, cy_ + 5):
        for x in range(cx_ - 4, cx_ + 5):
            d = math.hypot(x - cx_ + .0, y - cy_ + .0)
            if d <= 4.4:
                if d > 3.3:
                    img[y, x] = W_[1] if (x >= cx_ or y >= cy_) else W_[4]
                elif lit:
                    img[y, x] = GD[3] if y > cy_ - 2 else GD[2]
                else:
                    img[y, x] = GL[4] if (x - cx_) + (y - cy_) < -2 else GL[2]
    for k in range(-3, 4):
        img[cy_, cx_ + k] = W_[1] if lit else W_[2]; img[cy_ + k, cx_] = W_[1] if lit else W_[2]
    # deski wiatrowe (bargeboards) wzdluz krawedzi szczytu
    for y in range(A + 1, R1 + 3):
        t = (y - (A + 1)) / (R1 + 2 - (A + 1))
        xl = round(gc - (gc - (gx0 - 3)) * t)
        xr = round(gc + ((gx1 + 3) - gc) * t)
        for k, c in enumerate((W_[1], W_[5], W_[4], W_[2])):
            px(img, xl + k - 1, y, c)
        for k, c in enumerate((W_[1], W_[2], W_[3], W_[2])):
            px(img, xr - k + 1, y, c)
    for k in range(-2, 3):
        px(img, gc + k, A, W_[1]); px(img, gc + k, A + 1, W_[4] if k < 1 else W_[2])
    px(img, gc, A - 1, W_[1])
    shade(img, gx0 + 2, A + 4, gx1 - 2, A + 7, 1, fade='down')

    # lukarna na prawej polaci (wlasny daszek dwuspadowy)
    dx0, dw = gx1 + 20, 16
    dy0 = R0 + 17
    for y in range(dy0, R1 - 4):
        for x in range(dx0, dx0 + dw):
            img[y, x] = P[4] if x < dx0 + dw * .6 else P[3]
    for y in range(dy0, R1 - 4):
        img[y, dx0] = W_[4]; img[y, dx0 + 1] = W_[3]; img[y, dx0 + dw - 1] = W_[1]; img[y, dx0 + dw - 2] = W_[2]
    window(img, dx0 + 4, dy0 + 3, 8, 9, lit, warm_day=True, shutters=False, box=False, panes=(2, 1))
    dcx = dx0 + dw / 2 - .5
    dap = dy0 - 11
    for y in range(dap, dy0 + 3):
        t = (y - dap) / (dy0 + 2 - dap)
        hw_ = 1 + t * (dw / 2 + 3)
        for x in range(int(math.floor(dcx - hw_)), int(math.ceil(dcx + hw_)) + 1):
            d = abs(x - dcx)
            if d > hw_:
                continue
            if d > hw_ - 2:
                c = (W_[4] if d > hw_ - 1 else W_[5]) if x < dcx else (W_[1] if d > hw_ - 1 else W_[2])
            else:
                row = (y - dap) % 4
                if x < dcx:
                    c = RF[1] if row == 3 else RF[5] if row == 0 else RF[4]
                else:
                    c = RF[0] if row == 3 else RF[3] if row == 0 else RF[2]
            img[y, x] = c
    shade(img, dx0 + 2, dy0 + 3, dx0 + dw - 3, dy0 + 4, 1)
    shade(img, dx0 + dw, dy0, dx0 + dw + 2, R1 - 5, 1)

    # --- parter: drzwi, okna, latarnia
    door(img, gc - 13, H - 2 - 44, 26, 44, double=True)
    wd = 12
    window(img, x0 + 12, U1 + 10 + wd, 16, 12, lit, warm_day=True, shutters=False, box=False, panes=(3, 2))
    window(img, x1 - 56, U1 + 10 + wd, 16, 12, lit, warm_day=True, shutters=False, box=False, panes=(3, 2))
    # kamienne nadproza okien
    for wx in (x0 + 12, x1 - 56):
        for x in range(wx - 2, wx + 18):
            img[U1 + 8 + wd, x] = S[5] if x < wx + 10 else S[4]
            img[U1 + 9 + wd, x] = S[2]
    lantern(img, gc + 22, U1 + 11 + wd, lit)

    # --- komin (prawy szczyt, masywny)
    chimney(img, x1 - 24, 0, 14, R0 + 10, 9)

    # --- szyld na zelaznym wysiegniku (lewy naroznik pietra)
    by = U0 + 6
    bx_wall = jx0
    for x in range(bx_wall - 20, bx_wall + 1):
        img[by, x] = I[3] if x < bx_wall - 6 else I[2]
        img[by + 1, x] = I[1]
    for k in range(6):   # podpora ukosna
        px(img, bx_wall - 1 - k, by + 6 - k, I[2]); px(img, bx_wall - k, by + 6 - k, I[1])
    for (sx_, sy_) in ((bx_wall - 11, by - 2), (bx_wall - 10, by - 3), (bx_wall - 9, by - 3), (bx_wall - 8, by - 2),
                       (bx_wall - 16, by - 1), (bx_wall - 17, by - 2)):
        px(img, sx_, sy_, I[2])
    px(img, bx_wall - 20, by - 1, I[3]); px(img, bx_wall - 21, by, I[2])
    sw, sh = 22, 21
    sx0, sy0 = bx_wall - 20, by + 4
    for cx in (sx0 + 3, sx0 + sw - 4):
        for y in range(by + 2, sy0):
            img[y, cx] = I[3] if y % 2 else I[1]
    for y in range(sy0, sy0 + sh):
        for x in range(sx0, sx0 + sw):
            lx, ly = x - sx0, y - sy0
            if lx in (0, sw - 1) or ly in (0, sh - 1):
                c = W_[1] if (lx == sw - 1 or ly == sh - 1) else W_[2]
            elif lx in (1, sw - 2) or ly in (1, sh - 2):
                c = W_[4] if (lx == 1 or ly == 1) else W_[2]
            else:
                c = W_[3] if (ly // 4) % 2 else dither_pick(W_, .55 - lx / sw * .2, x, y, 2, 3)
                if (ly % 4) == 0:
                    c = W_[2]
            img[y, x] = c
    mug = ['..f.ff.f....',
           '.fFFFFFFf...',
           'fFFFFFFFFf..',
           'gfffffffg...',
           'gabaaaaaggg.',
           'gabaaaaag.gg',
           'gabaaaaag..g',
           'gabaaaaag..g',
           'gabaaaaag.gg',
           'gabaaaaaggg.',
           'gabaaaaag...',
           '.ggggggg....']
    cm = {'f': CREAM[4], 'F': CREAM[3], 'g': W_[0], 'a': E['fl_y'][2], 'b': E['fl_y'][3]}
    mx, my = sx0 + 5, sy0 + 4
    for yy, row in enumerate(mug):
        for xx, ch in enumerate(row):
            if ch != '.':
                img[my + yy, mx + xx] = cm[ch]
    # pekniecie kufla (zlamany kufel)
    for (a, b) in ((3, 4), (4, 5), (4, 6), (5, 7), (6, 7), (6, 8)):
        img[my + b, mx + a] = W_[1]

    # --- beczki i skrzynie przy scianie
    crate(img, x0 + 2, H - 12, 12, 11)
    crate(img, x0 + 4, H - 21, 10, 9)
    barrel(img, x1 - 34, H - 13, 10, 13)
    barrel(img, x1 - 24, H - 13, 10, 13)
    barrel(img, x1 - 29, H - 25, 10, 12)
    barrel(img, x1 - 12, H - 13, 10, 13)
    return _finish(img)


def smithy(lit=False):
    """Kuznia: kamienny budynek (lewa czesc) + otwarta wiata na slupach (prawa) z paleniskiem,
    kowadlem i stojakiem z narzedziami. Masywny komin nad paleniskiem. 8 kafli."""
    ov = 5
    BW = 8 * T
    W = BW + 2 * ov
    BASE_X['smithy'] = ov
    top = 22
    roof_h = 38
    wall_h = 36 + EXTRA['smithy']
    R0, R1 = top, top + roof_h
    H = R1 + wall_h
    img = canvas(W, H)
    x0, x1 = ov, ov + BW - 1
    split = x0 + 66                    # granica: dom | wiata
    # budynek kamienny
    stone_wall(img, x0, R1, split, H - 1, 31)
    shade(img, x0, R1, split, R1 + 4, 1, fade='down')
    dh = DOOR_H['smithy']
    door(img, x0 + 32, H - 6 - dh, 18, dh, frame='wood')
    for y in range(H - 9 - dh, H - 6 - dh):
        for x in range(x0 + 27, x0 + 55):
            img[y, x] = W_[4] if y == H - 9 - dh else W_[1] if y == H - 7 - dh else W_[3]
    window(img, x0 + 10, R1 + 8 + EXTRA['smithy'] * 2 // 3, 10, 10, lit, shutters=True, box=False, seed=7)
    # wiata: tylna sciana w glebokim cieniu
    for y in range(R1, H - 1):
        for x in range(split + 1, x1 + 1):
            t = (y - R1) / wall_h
            img[y, x] = dither_pick(S, .2 + .15 * t, x, y, 0, 2) if (x + y // 4) % 7 else S[0]
    stone_wall(img, split + 1, H - 3, x1, H - 1, 5, row_h=3)
    # stojak z narzedziami na tylnej scianie
    rk_y = R1 + 8 + EXTRA['smithy'] // 2
    for x in range(split + 4, split + 26):
        img[rk_y, x] = W_[4]; img[rk_y + 1, x] = W_[1]
    for k, kind in enumerate(('ham', 'tong', 'ham2', 'saw')):
        tx = split + 6 + k * 5
        for y in range(rk_y + 2, rk_y + 12):
            img[y, tx] = W_[3] if kind != 'tong' else I[3]
        if kind == 'ham':
            rect(img, tx - 1, rk_y + 2, tx + 2, rk_y + 4, I[3]); img[rk_y + 4, tx + 2] = I[1]
            img[rk_y + 2, tx - 1] = I[4]
        elif kind == 'ham2':
            rect(img, tx - 2, rk_y + 2, tx + 1, rk_y + 3, I[3]); img[rk_y + 2, tx - 2] = I[4]
        elif kind == 'tong':
            for y in range(rk_y + 2, rk_y + 12):
                img[y, tx + 1] = I[2]
            img[rk_y + 11, tx - 1] = I[3]; img[rk_y + 11, tx + 2] = I[2]
        else:
            for y in range(rk_y + 3, rk_y + 11):
                img[y, tx] = I[4] if y % 2 else I[3]; img[y, tx + 1] = I[2]
            img[rk_y + 2, tx] = W_[3]
        px(img, tx, rk_y + 1, I[1])
    # palenisko (kamienna skrzynia z zarem)
    fx0, fx1 = x1 - 30, x1 - 4
    fy0 = H - 19
    for y in range(fy0, H - 1):
        for x in range(fx0, fx1 + 1):
            lx = x - fx0
            row = (y - fy0) // 4
            seam = (y - fy0) % 4 == 3 or (x + row * 4) % 8 == 0
            t = lx / (fx1 - fx0)
            img[y, x] = S[1] if seam else (S[5] if t < .2 else S[4] if t < .55 else S[3])
            if (y - fy0) % 4 == 0 and not seam:
                img[y, x] = S[5] if t < .55 else S[4]
    # palenisko z gory (3/4): kamienna krawedz, loze wegla, zar w srodku, jezyki ognia
    for y in range(fy0 - 6, fy0):
        for x in range(fx0, fx1 + 1):
            img[y, x] = S[4] if x < fx0 + 10 else S[3]
    for x in range(fx0, fx1 + 1):
        img[fy0 - 6, x] = S[5] if x < fx1 - 6 else S[4]
        img[fy0 - 1, x] = S[5] if x < fx1 - 8 else S[4]
    ecx, ecy = (fx0 + fx1) / 2, fy0 - 3.5
    for y in range(fy0 - 5, fy0 - 1):
        for x in range(fx0 + 2, fx1 - 1):
            d = ((x + .5 - ecx) / 11.5) ** 2 + ((y + .5 - ecy) / 2.6) ** 2
            if d > 1:
                continue
            if d < .3:
                c = GD[3] if (x + y) % 3 else GD[2]
            elif d < .6:
                c = GD[2] if (x * 3 + y) % 4 else GD[3]
            elif d < .85:
                c = GD[1] if (x + y) % 2 else I[1]
            else:
                c = I[0] if x % 3 else GD[1]
            img[y, x] = c
    for x in range(fx0, fx1 + 1):
        img[fy0, x] = S[1]
    # miech przy palenisku
    for y in range(fy0 + 5, fy0 + 12):
        hw = 3 if y < fy0 + 10 else 2
        for x in range(fx0 - 9, fx0 - 9 + 2 * hw):
            img[y, x] = E['leather'][3] if x < fx0 - 6 else E['leather'][2]
        if (y - fy0) % 2 == 0:
            img[y, fx0 - 9] = E['leather'][1]
    rect(img, fx0 - 3, fy0 + 8, fx0 - 1, fy0 + 8, I[2])
    # komin nad paleniskiem: masywny, przez dach wiaty
    chx = fx0 + 4
    chimney(img, chx, 0, 18, R0 + 12, 13)
    # okap paleniska (stozek)
    for y in range(R1 + 4, fy0 - 6):
        t = (y - (R1 + 4)) / max(1, fy0 - 6 - R1 - 4)
        hw = 9 + t * 4
        cx = chx + 9
        for x in range(int(cx - hw), int(cx + hw) + 1):
            tt = (x - (cx - hw)) / (2 * hw)
            img[y, x] = S[4] if tt < .3 else S[3] if tt < .7 else S[2]
            if (y + x // 5) % 4 == 0:
                img[y, x] = S[2]
    # ogien i iskry (po okapie paleniska, zeby byly na wierzchu)
    for (fx, hgt) in ((-7, 4), (-4, 7), (-1, 10), (2, 8), (5, 5), (8, 3)):
        cx = int(ecx) + fx
        for k in range(hgt):
            y = fy0 - 4 - k
            px(img, cx, y, GD[3] if k < hgt - 1 else GD[2])
            if k < hgt - 1:
                px(img, cx + 1, y, GD[3] if k < hgt * .6 else GD[2])
            if k < hgt * .5:
                px(img, cx - 1, y, GD[2])
    for (sx_, sy_) in ((-3, 15), (4, 17), (0, 20), (7, 13)):   # iskry
        px(img, int(ecx) + sx_, fy0 - sy_, GD[3])
    # kowadlo na pniu (przed paleniskiem)
    ax, ay = split + 14, H - 14
    for y in range(ay + 6, H - 1):
        for x in range(ax + 2, ax + 9):
            img[y, x] = E['bark'][4] if x < ax + 4 else E['bark'][3] if x < ax + 7 else E['bark'][2]
    for x in range(ax + 2, ax + 9):
        img[ay + 6, x] = W_[5] if x < ax + 6 else W_[4]
    anvil = ['hhhhhhhhhh..',
             'HHHHHHHHHHhh',
             '.MMMMMMMMm..',
             '...MMMMm....',
             '...MMMMm....',
             '..MMMMMMm...']
    for yy, row in enumerate(anvil):
        for xx, ch in enumerate(row):
            if ch != '.':
                img[ay + yy, ax + xx] = {'h': I[4], 'H': I[3], 'M': I[2], 'm': I[1]}[ch]
    for k in range(6):   # rozzarzony pret na kowadle
        img[ay - 1, ax + 2 + k] = GD[3] if k < 2 else GD[2] if k < 3 else I[3]
    # slupy wiaty
    for p in (split + 1, x1 - 3):
        beam(img, p, R1, p + 3, H - 3)
        rect(img, p - 1, H - 3, p + 4, H - 1, S[3]); rect(img, p - 1, H - 3, p + 4, H - 3, S[5])
    # dach: budynek (gonty) + wiata nizsza (gonty, ta sama technika)
    def mroof(x, y):
        return 0 <= x <= split + 4 and R0 <= y < R1
    shingles(img, mroof, R0, R1 - 4, 0, W - 1, seed=4, rmp=SLATE, rh=4, sw=8)
    
    ridge(img, 0, split + 4, R0, SLATE)
    eave(img, 0, split + 4, R1 - 4, SLATE)
    gable_trim(img, 0, R0, R1 - 1, True)
    LR0 = R0 + 12
    def lroof(x, y):
        return split + 5 <= x <= W - 1 and LR0 <= y < R1
    shingles(img, lroof, LR0, R1 - 4, 0, W - 1, seed=8, bias=lambda x, y: -.06, rmp=SLATE, rh=4, sw=8)
    for x in range(split + 5, W):
        img[LR0, x] = W_[4]; img[LR0 + 1, x] = W_[1]
    eave(img, split + 5, W - 1, R1 - 4, SLATE)
    gable_trim(img, W - 1, LR0, R1 - 1, False)
    for y in range(LR0, R1):
        img[y, split + 5] = SLATE[0]; img[y, split + 4] = W_[1]
    # komin przechodzi przez dach wiaty
    chimney(img, chx, 0, 18, LR0 + 6, 13)
    shade(img, split + 1, R1, x1, R1 + 6, 1)
    return _finish(img)


def shop(lit=False):
    """Kram 'Pod Waga': szachulec, pasiasta markiza nad wystawa z towarem, szyld z waga. 7 kafli."""
    ov = 5
    BW = 7 * T
    W = BW + 2 * ov
    BASE_X['shop'] = ov
    top, roof_h, wall_h = 14, 38, 38 + EXTRA['shop']
    R0, R1 = top, top + roof_h
    H = R1 + wall_h
    img = canvas(W, H)
    x0, x1 = ov, ov + BW - 1
    plaster(img, x0, R1, x1, H - 7, 21)
    stone_wall(img, x0, H - 6, x1, H - 1, 12, row_h=3)
    for p in (x0, x0 + 70, x1 - 3):
        beam(img, p, R1, p + 3, H - 7)
    beam(img, x0, R1, x1, R1 + 2)
    shade(img, x0, R1 + 3, x1, R1 + 6, 1, fade='down')
    # drzwi z prawej
    door(img, x0 + 80, H - 6 - DOOR_H['shop'], 18, DOOR_H['shop'], frame='wood')
    # wystawa: duze okno wielodzielne
    wx0, wy0_, ww, wh = x0 + 8, R1 + 12 + EXTRA['shop'] // 2, 58, 17 + EXTRA['shop'] // 3
    for y in range(wy0_, wy0_ + wh):
        for x in range(wx0, wx0 + ww):
            lx, ly = x - wx0, y - wy0_
            if lx in (0, ww - 1) or ly in (0, wh - 1) or lx % 19 == 0:
                img[y, x] = W_[1]
                continue
            if lit:
                img[y, x] = GD[3] if ly > 6 and (x + y) % 3 else GD[2]
            else:                         # otwarty kram: ciemne drewniane wnetrze, deski pionowe
                img[y, x] = W_[0] if ly < 7 else (W_[2] if lx % 4 == 0 else W_[1])
    shelf = wy0_ + 10
    for x in range(wx0 + 1, wx0 + ww - 1):
        img[shelf, x] = W_[4] if not lit else W_[2]
        img[shelf + 1, x] = W_[1]
    ly0 = wy0_ + wh                       # blat lady
    for y in range(ly0, ly0 + 7):
        for x in range(wx0 - 3, wx0 + ww + 3):
            c = W_[5] if y == ly0 else W_[4] if y == ly0 + 1 else W_[3] if (x // 5) % 2 else W_[2]
            if y == ly0 + 6:
                c = W_[1]
            img[y, x] = c
    # towar: rysowany na osobnej masce i obrysowany ciemno, zeby czytal sie w skali 1x
    gm = np.zeros(img.shape[:2], bool)
    def put(x, y, c):
        img[y, x] = c; gm[y, x] = True
    def sprite(x0_, ybot, rows, pal):
        for yy, row in enumerate(rows):
            for xx, ch in enumerate(row):
                if ch != '.':
                    put(x0_ + xx, ybot - len(rows) + 1 + yy, pal[ch])
    def dk(col, i):                       # noca towar jako ciemna sylwetka na tle swiatla
        return col[max(0, i - 2)] if lit else col[i]
    fr, fy, fb = E['fl_r'], E['fl_y'], E['fl_b']
    # 1) polka: butelki i sloje
    bottle = ['.c.', '.n.', 'hgd', 'hgd', 'ggd']
    for k, col in enumerate((L, fb, fr, L, fb)):
        bx = wx0 + 3 + k * 4
        sprite(bx, shelf - 1, bottle, {'c': W_[4], 'n': dk(col, 1), 'h': dk(col, 3), 'g': dk(col, 2), 'd': dk(col, 1)})
    jar = ['cccc', 'hyyd', 'hyyd', 'yyyd']
    for k in range(3):
        sprite(wx0 + 26 + k * 6, shelf - 1, jar, {'c': W_[3], 'h': dk(fy, 3), 'y': dk(fy, 2), 'd': dk(fy, 1)})
    sack = ['.tt..', 'cccc.', 'hccdd', 'hcccd', 'ccccd']
    sprite(wx0 + 46, shelf - 1, sack, {'t': dk(CREAM, 1), 'c': dk(CREAM, 3), 'h': dk(CREAM, 4), 'd': dk(CREAM, 2)})
    # 2) lada: bele sukna w piramidce (czolo zwoju jasniejsze)
    bolt = ['hmmmmmmd', 'mmmmmmmd', 'nnnnnnnd']
    for (bx, by, col) in ((wx0 + 1, ly0, E['cloak']), (wx0 + 9, ly0, AWN), (wx0 + 5, ly0 - 3, CREAM)):
        lo = 1 if col is not CREAM else 2
        sprite(bx, by, bolt, {'h': dk(col, lo + 2), 'm': dk(col, lo + 1), 'n': dk(col, lo), 'd': dk(col, lo)})
    # 3) chleby
    loaf = ['.hhhh.', 'hmsmsm', 'mmmmmd', '.dddd.']
    for bx, by in ((wx0 + 19, ly0), (wx0 + 25, ly0), (wx0 + 22, ly0 - 3)):
        sprite(bx, by, loaf, {'h': dk(W_, 5), 'm': dk(W_, 4), 's': dk(fy, 3), 'd': dk(W_, 3)})
    # 4) krag sera z wycietym klinem
    cheese = ['.hhhhh.', 'hyyyyyd', 'hyyywwd', 'yyyywwd', '.ddddd.']
    sprite(wx0 + 32, ly0, cheese, {'h': dk(fy, 3), 'y': dk(fy, 2), 'w': dk(fy, 3), 'd': dk(fy, 1)})
    # 5) kosz jablek
    kb0, kb1 = wx0 + 41, wx0 + 56
    for y in range(ly0 - 3, ly0 + 1):
        for x in range(kb0, kb1):
            put(x, y, W_[1] if y == ly0 else (W_[4] if (x + y) % 2 else W_[2]))
    apple = ['.s.', 'haa', 'aad']
    for r, (n_, off) in enumerate(((5, 0), (4, 1), (3, 3))):
        for c in range(n_):
            ax_, ay_ = kb0 + off + c * 3, ly0 - 5 - r * 2
            for yy, row in enumerate(apple):
                for xx, ch in enumerate(row):
                    if ch == '.' or (ch == 's' and (c + r) % 2):
                        continue
                    col = fr if (c + r) % 4 else L
                    put(ax_ + xx, ay_ + yy, {'s': W_[1], 'h': dk(col, 3), 'a': dk(col, 2), 'd': dk(col, 1)}[ch])
    # ciemny obrys towaru (tylko na tle wnetrza i blatu, nie na samym towarze)
    oc = W_[0] if not lit else GD[0]
    for y in range(wy0_ + 1, ly0 + 2):
        for x in range(wx0 - 2, wx0 + ww + 2):
            if gm[y, x]:
                continue
            if any(gm[y + dy, x + dx] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                img[y, x] = oc
    # markiza w pasy: rzut 3/4, opada ku widzowi, dolny brzeg z falbana
    aw0, aw1 = wx0 - 6, wx0 + ww + 5
    ay0, ay1 = R1 + 3, wy0_ + 1
    for y in range(ay0, ay1 + 3):
        for x in range(aw0, aw1 + 1):
            stripe = ((x - aw0) // 5) % 2
            if y > ay1:
                k = (x - aw0) % 5
                if y == ay1 + 2 and k in (0, 4):
                    continue
                c = (AWN[3] if stripe else CREAM[3]) if y == ay1 + 1 else (AWN[1] if stripe else CREAM[1])
                if y == ay1 + 2 and k == 1:
                    c = AWN[2] if stripe else CREAM[2]
            else:
                t = (y - ay0) / (ay1 - ay0)
                v = .85 - t * .45 - .15 * (x - aw0) / (aw1 - aw0)
                rr = AWN if stripe else CREAM
                c = dither_pick(rr, v, x, y, 1, 4)
            img[y, x] = c
    for x in range(aw0, aw1 + 1):
        img[ay0, x] = W_[4]; img[ay0 - 1, x] = W_[1]
    # wsporniki markizy
    for x0_ in (aw0 + 1, aw1 - 1):
        px(img, x0_, ay1 + 3, I[2])
    shade(img, wx0 - 3, ay1 + 3, wx0 + ww + 2, ay1 + 6, 1, fade='down')
    # szyld z waga nad drzwiami (wysiegnik)
    sgx, sgy = x0 + 77, R1 + 1
    sw, sh = 24, 13
    sx0 = sgx - 2
    sy0 = sgy + 4
    for x in range(sx0, sx0 + sw + 2):
        pass
    # szyld wisi na belce okapu pod dachem, nad drzwiami
    for y in range(sy0, sy0 + sh):
        for x in range(sx0, sx0 + sw):
            lx, ly = x - sx0, y - sy0
            if lx in (0, sw - 1) or ly in (0, sh - 1):
                c = W_[1] if (lx == sw - 1 or ly == sh - 1) else W_[2]
            elif ly == 1 or lx == 1:
                c = W_[3]
            else:
                c = W_[1] if (x + y) % 5 else W_[2]
            img[y, x] = c
    for cx in (sx0 + 3, sx0 + sw - 4):
        img[sy0 - 1, cx] = I[1]; img[sy0 - 2, cx] = I[2]
    # waga: slupek, belka, dwie szale (mosiadz = rampa fl_y, nie swieci)
    Y = E['fl_y']
    mx = sx0 + sw // 2
    for y in range(sy0 + 2, sy0 + 11):
        img[y, mx] = Y[2]
    img[sy0 + 2, mx] = Y[3]
    for x in range(mx - 2, mx + 3):
        img[sy0 + 11, x] = Y[1]
    for x in range(mx - 8, mx + 9):
        img[sy0 + 3, x] = Y[3] if x < mx else Y[2]
    for side in (-7, 7):
        img[sy0 + 4, mx + side] = Y[1]; img[sy0 + 5, mx + side] = Y[1]
        for x in range(mx + side - 3, mx + side + 4):
            img[sy0 + 6, x] = Y[3] if x < mx + side else Y[2]
        for x in range(mx + side - 2, mx + side + 3):
            img[sy0 + 7, x] = Y[1]
    # dach
    rm = lambda x, y: R0 <= y < R1
    shingles(img, rm, R0, R1 - 4, 0, W - 1, seed=12, rmp=SHAKE, rh=6, sw=5)
    moss(img, rm, 6, W - 6, R0 + 10, R1 - 8, 5, 21)
    ridge(img, 0, W - 1, R0, SHAKE)
    eave(img, 0, W - 1, R1 - 4, SHAKE)
    gable_trim(img, 0, R0, R1 - 1, True)
    gable_trim(img, W - 1, R0, R1 - 1, False)
    chimney(img, 18, 0, 9, R0 + 10, 3)
    return _finish(img)


def farmhouse(lit=False):
    """Zagroda: drewniane sciany z desek, kamienny fundament, gruba strzecha, stos drewna z boku. 7 kafli."""
    ov = 5
    BW = 7 * T
    W = BW + 2 * ov
    BASE_X['farmhouse'] = ov
    top, roof_h, wall_h = 12, 42, 32 + EXTRA['farmhouse']
    R0, R1 = top, top + roof_h
    H = R1 + wall_h
    img = canvas(W, H)
    x0 = ov
    hx1 = ov + 88                    # koniec domu, dalej stos drewna
    x1 = ov + BW - 1
    planks(img, x0, R1, hx1, H - 6, 5)
    stone_wall(img, x0, H - 5, hx1, H - 1, 41, row_h=3)
    for p in (x0, hx1 - 3):
        beam(img, p, R1, p + 3, H - 6)
    shade(img, x0, R1, hx1, R1 + 7, 1, fade='down')
    shade(img, x0, R1, hx1, R1 + 2, 1)
    wy_ = R1 + 9 + EXTRA['farmhouse'] * 2 // 3
    window(img, x0 + 13, wy_, 11, 10, lit, seed=9)
    window(img, hx1 - 24, wy_, 11, 10, lit, seed=10, box=False)
    door(img, x0 + 39, H - 5 - DOOR_H['farmhouse'], 17, DOOR_H['farmhouse'], frame='wood')
    # stos drewna pod okapem (z prawej): okragle czola polan ze slojami
    B_ = E['bark']
    wx0 = hx1 + 3
    beam(img, x1 - 3, R1, x1, H - 2)
    rect(img, x1 - 4, H - 2, x1 + 1, H - 1, S[3]); rect(img, x1 - 4, H - 2, x1 + 1, H - 2, S[5])
    log = ['.bbb.',
           'bLLlb',
           'bLcrb',
           'blrrk',
           '.bkk.']
    lm = {'b': B_[2], 'k': B_[1], 'L': STRAW[5], 'l': STRAW[4], 'c': STRAW[2], 'r': STRAW[3]}
    for r, (off, n) in enumerate(((0, 4), (2, 3), (0, 4), (2, 3))):
        for c in range(n):
            lx0 = wx0 + off + c * 4
            ly0 = H - 6 - r * 4
            if lx0 + 5 > x1 - 3:
                continue
            for yy, rowp in enumerate(log):
                for xx, ch in enumerate(rowp):
                    if ch != '.':
                        px(img, lx0 + xx, ly0 + yy, lm[ch])
    # strzecha: grubsza, zaokraglony okap, opada nizej niz gonty
    HIP = 14
    def tcut(y):
        d = y - R0
        return max(0, int(round(HIP - d * HIP / 18.0))) if d < 18 else 0

    def troof(x, y):
        if not (R0 <= y <= R1 + 3):
            return False
        if y > R1 - 2:
            return (hsh(x // 4, 77) % 2) + R1 >= y and 1 <= x <= W - 2
        c = tcut(y)
        return c <= x <= W - 1 - c

    def hipb(x, y):
        c = tcut(y)
        if x < c + 12 - (y - R0) * .5 and x < W // 2:
            return .14
        if x > W - 1 - c - 12 + (y - R0) * .5 and x > W // 2:
            return -.24
        return 0
    thatch(img, troof, R0 + 2, R1 + 3, 0, W - 1, seed=4, bias=hipb)
    # kalenica strzechy: zwiazana warstwa z krzyzujacymi sie witkami
    for y in range(R0, R0 + 7):
        for x in range(HIP + 1, W - HIP - 1):
            if not troof(x, y):
                continue
            v = .6 - .08 * (y - R0) - .2 * x / W
            c = dither_pick(STRAW, v, x, y, 2, 5)
            if y == R0 + 6:
                c = STRAW[1]
            elif (x + y) % 7 == 0 or (x - y) % 7 == 0:
                c = W_[3] if y < R0 + 3 else W_[2]
            img[y, x] = c
    # gruba warga okapu: jasny brzeg, pod nim ciemny spod strzechy
    for x in range(W):
        col = [y for y in range(R1 - 6, R1 + 4) if troof(x, y)]
        if not col:
            continue
        yb = max(col)
        img[yb, x] = STRAW[1]
        if yb - 1 >= 0: img[yb - 1, x] = STRAW[2]
        if yb - 4 >= 0 and troof(x, yb - 4): img[yb - 4, x] = STRAW[5] if x < W * .6 else STRAW[4]
        if yb - 3 >= 0: img[yb - 3, x] = STRAW[4] if x < W * .6 else STRAW[3]
    # boczne krawedzie strzechy zaokraglone
    for y in range(R0, R1 + 4):
        for x in range(W):
            if troof(x, y) and img[y, x, 3]:
                if not troof(x - 1, y) and x < W // 2:
                    img[y, x] = STRAW[4]
                    px(img, x + 1, y, STRAW[5] if y > R0 + 2 else STRAW[4])
                if not troof(x + 1, y) and x > W // 2:
                    img[y, x] = STRAW[1]
                    px(img, x - 1, y, STRAW[2])
    shade(img, x0, R1 + 4, x1, R1 + 7, 1, fade='down')
    # komin (ten sam kamien co w calej wiosce)
    chimney(img, 22, 0, 9, R0 + 12, 6)
    return _finish(img)


ALL = [('tavern', tavern), ('house', house), ('smithy', smithy), ('shop', shop), ('farmhouse', farmhouse)]
