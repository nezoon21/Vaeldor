"""Wnetrze sklepu Maeve Ashdown w Hollowmere: sciana, lada, stoiska z koszami, koszyk do reki (styl epic, STYLE.md).

Te same zasady co interior.py (swiatlo z lewej-gory, obrys z rampy, bez rzucanych cieni). Rozmiar sali 18x12 kafelkow
jak w tawernie. Funkcje zwracaja RGBA uint8 (h, w, 4). Podglad: python3 shop_interior.py [plik.png]
"""
import math
import random
import sys
import numpy as np
from epic import E, T
from lib import canvas, dither_pick, ramp, selective_outline, R as LR
import buildings as B
import interior as IN

W_, I, GD, GL = E['wood'], E['iron'], E['gold'], E['glass']
DARKW = IN.DARKW
CREAM = B.CREAM
CLOTH_B = LR['cloth']
STRAW = ramp('#24160f', '#4a2e1e', '#785430', '#a27c42', '#c9a45a', '#e6cd86')
APPLE = ramp('#3a0c1c', '#7a1a2c', '#b02c38', '#d84c44', '#f08066')
PEAR = ramp('#1c2c0c', '#46601a', '#7c9a2a', '#b0c040', '#dcdc78')
PLUM = ramp('#160a26', '#341648', '#58286e', '#7c4896', '#a474bc')
BREAD = ramp('#34180e', '#6a3418', '#a05c24', '#cf8a38', '#ecb860', '#f8dc98')
CHEESE = ramp('#54340a', '#a0721a', '#d29e30', '#ecc650', '#f8e68a')
JAM = ramp('#2a0a14', '#601624', '#962a34', '#c04a44')
HONEY = ramp('#4a2a08', '#92601a', '#cc9028', '#f0c248')
LEATHER = E['leather']
RED = E['cloak']
ROPE = ramp('#3a2a24', '#7a6248', '#b09a70', '#d4c49a')
SLATE = ramp('#10161c', '#1c2830', '#2c3e44', '#42585c', '#6a8284')


def px(img, x, y, c):
    if 0 <= y < img.shape[0] and 0 <= x < img.shape[1]:
        img[y, x] = c


def fill(img, x0, y0, x1, y1, c):
    """Wypelnia prostokat [x0,x1) x [y0,y1)."""
    for y in range(max(0, y0), min(img.shape[0], y1)):
        for x in range(max(0, x0), min(img.shape[1], x1)):
            img[y, x] = c


def outline(img, rmp):
    m = img[:, :, 3] > 0
    selective_outline(img, m, rmp[0], rmp[1])
    return img


def ball(img, cx, cy, r, rmp, lo=1, hi=None):
    """Kulka cieniowana, swiatlo z lewej-gory, dithering Bayera na przejsciach."""
    hi = len(rmp) - 1 if hi is None else hi
    for y in range(int(cy - r - 1), int(cy + r + 2)):
        for x in range(int(cx - r - 1), int(cx + r + 2)):
            dx, dy = x + .5 - cx, y + .5 - cy
            d2 = dx * dx + dy * dy
            if d2 > r * r:
                continue
            nz = math.sqrt(max(0, 1 - d2 / (r * r)))
            L = -.5 * dx / r - .65 * dy / r + .55 * nz
            px(img, x, y, dither_pick(rmp, (L + .25) / 1.25, x, y, lo, hi))


def ell(img, cx, cy, rx, ry, rmp, lo=1, hi=None, tilt=0.0):
    """Elipsa cieniowana (bochenki, sery, miski)."""
    hi = len(rmp) - 1 if hi is None else hi
    for y in range(int(cy - ry - 1), int(cy + ry + 2)):
        for x in range(int(cx - rx - 1), int(cx + rx + 2)):
            dx, dy = (x + .5 - cx) / rx, (y + .5 - cy) / ry
            d2 = dx * dx + dy * dy
            if d2 > 1:
                continue
            nz = math.sqrt(1 - d2)
            L = -.5 * dx - .65 * dy + .55 * nz
            px(img, x, y, dither_pick(rmp, (L + .25) / 1.25, x, y, lo, hi))


def wicker(img, x0, y0, x1, y1, taper=2):
    """Plecionka (kosz): na przemian jasne/ciemne ploty 2 px, zwezenie ku dolowi, jasny brzeg od swiatla."""
    for y in range(y0, y1):
        t = int(taper * (y - y0) / max(1, y1 - y0))
        for x in range(x0 + t, x1 - t):
            row = (y - y0) % 2
            k = (x + row * 2) % 4
            c = STRAW[4] if k < 2 else STRAW[3]
            if row:
                c = STRAW[3] if k < 2 else STRAW[2]
            if x == x0 + t:
                c = STRAW[5]
            elif x >= x1 - t - 2:
                c = STRAW[2] if k < 2 else STRAW[1]
            if y >= y1 - 1:
                c = STRAW[1]
            px(img, x, y, c)



def jar(img, x, yb, h, col, lid=None):
    """Slojik: szeroki korpus z odbiciem, plocienna pokrywka przewiazana sznurkiem."""
    lid = lid or CREAM
    fill(img, x, yb - h, x + 6, yb, col[2])
    fill(img, x, yb - h, x + 1, yb, col[3]); fill(img, x + 5, yb - h + 1, x + 6, yb, col[1]); fill(img, x + 1, yb - 1, x + 5, yb, col[1])
    px(img, x + 2, yb - h + 2, GL[5]); px(img, x + 2, yb - h + 3, GL[4])
    fill(img, x - 1, yb - h - 2, x + 7, yb - h, lid[3]); fill(img, x - 1, yb - h - 2, x + 7, yb - h - 1, lid[4])
    fill(img, x, yb - h, x + 6, yb - h + 1, ROPE[1])


def bottle(img, x, yb, h, col):
    """Butelka: waska szyjka z korkiem, ramiona, korpus."""
    for y in range(yb - h, yb):
        t = y - (yb - h)
        if t < 3:
            xs = (x + 1, x + 3)
        elif t < 5:
            xs = (x, x + 4)
        else:
            xs = (x - 1, x + 5)
        for xx in range(*xs):
            px(img, xx, y, col[3] if xx == xs[0] else col[1] if xx == xs[1] - 1 else col[2])
    px(img, x + 2, yb - h - 1, W_[3]); px(img, x + 2, yb - h, W_[4])
    px(img, x, yb - h + 6, GL[5])

# ---------------------------------------------------------------- koszyk w rece gracza

def basket_front(w=13, h=8):
    """Przod koszyka (korpus z plecionki + rant), trzymany za ucho w dloni."""
    img = canvas(w, h)
    wicker(img, 0, 2, w, h, taper=2)
    for x in range(w):                                    # rant: dwa pasy, jasny od swiatla
        px(img, x, 1, STRAW[5] if x < w - 3 else STRAW[3])
        px(img, x, 2, STRAW[4] if x < w - 3 else STRAW[2])
    return outline(img, STRAW)


def basket_back(w=13, h=12):
    """Tyl: ucho (luk) i ciemne wnetrze; pomiedzy tym a przodem gra rysuje przedmioty z koszyka."""
    img = canvas(w, h)
    for x in range(1, w - 1):                             # wnetrze: ciemna elipsa
        px(img, x, h - 3, STRAW[0])
    for i in range(0, 8):                                 # ucho: luk 2 px
        a = math.pi * i / 7
        x = int(round(w / 2 - 1 + (w / 2 - 1.2) * math.cos(a)))
        y = int(round(h - 3 - 8 * math.sin(a)))
        px(img, x, y, STRAW[5] if i < 4 else STRAW[3])
        px(img, x + 1, y, STRAW[4] if i < 4 else STRAW[2])
    return outline(img, STRAW)


# ---------------------------------------------------------------- stoiska

def _trestle(img, x0, x1, ytop, yfoot, front=7):
    """Stol na kozlach: blat widoczny z gory (7 px) i front z desek."""
    for y in range(ytop, ytop + 7):
        for x in range(x0, x1):
            t = (x - x0) / (x1 - x0)
            c = W_[5] if y == ytop + 1 and t < .75 else dither_pick(W_, .72 - t * .22 - (y - ytop) * .02, x, y, 3, 5)
            if y == ytop:
                c = W_[4]
            if y == ytop + 6:
                c = W_[2]
            px(img, x, y, c)
    for y in range(ytop + 7, ytop + 7 + front):
        for x in range(x0, x1):
            lx = x % 8
            c = dither_pick(DARKW, .6 - (x - x0) / (x1 - x0) * .2 - (y - ytop - 7) * .01, x, y, 2, 5)
            if lx == 7:
                c = DARKW[1]
            if y == ytop + 7:
                c = W_[1]
            px(img, x, y, c)
    for lx in (x0 + 2, x1 - 5):                             # nogi
        for y in range(ytop + 7 + front, yfoot):
            for i, c in enumerate((W_[3], W_[3], W_[2], W_[1])):
                px(img, lx + i, y, c)


def _fruit_basket(img, x0, y0, w, kind, seed):
    """Kosz z owocami: korpus + gorka kulek, przedni rant zasłania dol kulek."""
    rnd = random.Random(seed)
    wicker(img, x0, y0 + 4, x0 + w, y0 + 11, taper=2)
    for x in range(x0, x0 + w):                              # ciemne wnetrze za owocami
        px(img, x, y0 + 3, STRAW[0])
    spec = {'apple': (APPLE, 2.6), 'pear': (PEAR, 2.5), 'plum': (PLUM, 2.2)}[kind]
    rmp, r = spec
    pts = []
    for row, (yy, n) in enumerate(((y0 + 1, 3), (y0 + 3, 4), (y0 - 1.5, 2))):
        span = w - 4
        for i in range(n):
            pts.append((x0 + 2 + span * (i + .5) / n + rnd.uniform(-.6, .6), yy + rnd.uniform(-.4, .4)))
    pts.sort(key=lambda p: p[1])
    for (fx, fy) in pts:
        if kind == 'pear':                                    # gruszka: dwie kulki i ogonek
            ball(img, fx, fy + 1.4, r * .85, rmp)
            ball(img, fx, fy - .8, r * .6, rmp)
        else:
            ball(img, fx, fy, r, rmp)
            if kind == 'apple':
                px(img, int(fx) + 1, int(fy) - 2, W_[3])
    for x in range(x0, x0 + w):                              # przedni rant
        t = int(2 * 3 / 7)
        px(img, x, y0 + 4, STRAW[5] if x < x0 + w - 3 else STRAW[3])
        px(img, x, y0 + 5, STRAW[4] if x < x0 + w - 3 else STRAW[2])


def sign_post(img, x, ytop, ybase, w=11, h=9):
    """Tabliczka z cena na kiju: ciemna 'kreda', rama z drewna. Zwraca prostokat tablicy (x0,y0,w,h)."""
    for y in range(ytop + h, ybase):
        px(img, x + w // 2, y, W_[3]); px(img, x + w // 2 + 1, y, W_[2])
    for yy in range(ytop, ytop + h):
        for xx in range(x, x + w):
            edge = yy in (ytop, ytop + h - 1) or xx in (x, x + w - 1)
            c = (W_[4] if yy == ytop or xx == x else W_[2]) if edge else dither_pick(SLATE, .55 - (yy - ytop) * .03, xx, yy, 1, 3)
            px(img, xx, yy, c)
    return (x + 1, ytop + 1, w - 2, h - 2)


TAGS = {}


def slate(img, x, y, w=15, h=8):
    """Oprawna tabliczka z kredowa tafla (15x8): drewniana rama, dwa gwozdzie, ciemna lupkowa tafla. Zwraca wnetrze (x,y,w,h)."""
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            edge = yy in (y, y + h - 1) or xx in (x, x + w - 1)
            if edge:
                c = W_[5] if yy == y else W_[1] if yy == y + h - 1 else W_[4] if xx == x else W_[2]
            else:
                c = dither_pick(SLATE, .5 - (yy - y) * .035, xx, yy, 1, 3)
            px(img, xx, yy, c)
    px(img, x + 1, y + 1, GD[3]); px(img, x + w - 2, y + 1, GD[2])     # gwozdzie w rogach
    return (x + 1, y + 1, w - 2, h - 2)


def st_fruit():
    """Stoisko z owocami: stol na kozlach, trzy kosze (jablka, gruszki, sliwki), skrzynka z jablkami, tabliczka z cena."""
    w, h = 64, 40
    img = canvas(w, h)
    _trestle(img, 2, 49, 17, h, front=8)
    for i, (kind, bx, bw) in enumerate((('apple', 4, 14), ('pear', 19, 14), ('plum', 34, 13))):
        _fruit_basket(img, bx, 8, bw, kind, i + 3)
    tag = sign_post(img, 49, 6, 26, 15, 8)                   # tabliczka z cena na kiju przy prawym koncu
    TAGS['st_fruit'] = tag
    # skrzynka z jablkami na ziemi przy stole
    for y in range(h - 9, h):
        for x in range(36, 54):
            if y < h - 7:
                c = W_[4]
            else:
                c = W_[3] if (x - 36) % 6 else W_[2]
            px(img, x, y, c)
    for i in range(5):
        ball(img, 38.5 + i * 3.2, h - 9.5, 1.9, APPLE)
    for x in range(36, 54):
        px(img, x, h - 7, W_[5] if x < 50 else W_[3]); px(img, x, h - 1, W_[1])
    outline(img, W_)
    return img, tag


def st_bread():
    """Regal piekarsko-nabialowy: bochenki, chleb w koszu, kola sera, maslo, sloiki konfitur i miodu."""
    w, h = 46, 66
    img = canvas(w, h)
    for y in range(4, h):                                    # deski tylne (ciemne)
        for x in range(3, w - 3):
            px(img, x, y, dither_pick(DARKW, .45 - (y * .004), x, y, 1, 3) if (x - 3) % 6 else DARKW[1])
    for x0 in (1, w - 5):                                    # slupki
        for y in range(2, h):
            for i, c in enumerate((W_[4], W_[3], W_[3], W_[2])):
                px(img, x0 + i, y, c)
    for x in range(0, w):                                    # daszek
        for y in range(2, 6):
            px(img, x, y, W_[5] if y == 2 else W_[4] if y == 3 else W_[3] if y == 4 else W_[1])
    shelves = (22, 36, 50)
    for sy in shelves:
        for x in range(3, w - 3):
            px(img, x, sy, W_[5] if x < w - 12 else W_[4])
            px(img, x, sy + 1, W_[3]); px(img, x, sy + 2, DARKW[1])
    # polka 1: bochenki z nacieciami + warkocz + bagiet
    for i, bx in enumerate((10, 21, 32)):
        ell(img, bx, 16, 5.2, 3.6, BREAD)
        for k in (-2, 0, 2):
            px(img, bx + k, 15, BREAD[1]); px(img, bx + k + 1, 16, BREAD[1])
    for i in range(3):                                       # bagiety w koszu z lewej
        px(img, 4 + i, 18 - i, BREAD[4]); px(img, 5 + i, 18 - i, BREAD[3])
    # polka 2: kola sera (z wycietym klinem) i maslo w plotnie
    ell(img, 12, 30, 7, 3.6, CHEESE)
    for i in range(4):
        px(img, 12 + i, 28 + i // 2, CHEESE[1]); px(img, 8 + i, 33, CHEESE[1])
    fill(img, 12, 29, 17, 32, 0)
    ell(img, 28, 31, 4.4, 3.2, CHEESE, 1, 4)
    fill(img, 33, 29, 38, 35, CREAM[3])                      # maslo w plotnie
    fill(img, 33, 29, 38, 31, CREAM[4])
    fill(img, 33, 33, 38, 34, CREAM[2])
    for x in range(33, 38):
        px(img, x, 32, ROPE[1] if x % 2 else CREAM[2])
    # polka 3: sloiki konfitur i miodu, plotno na wieczkach
    for i, (jx, col) in enumerate(((7, JAM), (15, JAM), (23, HONEY), (31, JAM), (39, HONEY))):
        fill(img, jx, 40, jx + 5, 50, col[2])
        fill(img, jx, 40, jx + 1, 50, col[3]); fill(img, jx + 4, 41, jx + 5, 50, col[1])
        fill(img, jx - 1, 38, jx + 6, 40, CREAM[3]); px(img, jx + 2, 37, CREAM[4])
        fill(img, jx - 1, 39, jx + 6, 40, CREAM[2])
        px(img, jx + 1, 42, GL[5]); px(img, jx + 1, 43, GL[4])
    # szafka pod polkami: drewniany front z tabliczka z cena
    for y in range(52, h - 1):
        for x in range(3, w - 3):
            c = W_[4] if y < 54 else (W_[3] if ((x - 3) // 8) % 2 else W_[2])
            if y == 52:
                c = W_[5]
            px(img, x, y, c)
    for x in range(3, w - 3):
        px(img, x, h - 1, W_[1])
    tx, ty, tw, th = slate(img, (w - 15) // 2, 55)
    img = np.ascontiguousarray(np.delete(img, range(6, 12), axis=0))   # puste pol nad bochenkami: nizszy regal, nie zaslania tablicy dnia
    TAGS['st_bread'] = (tx, ty - 6, tw, th)
    outline(img, W_)
    return img


def st_goods():
    """Beczka z pochodniami, skrzynia z belami sukna, worek z zwojami liny."""
    w, h = 54, 44
    img = canvas(w, h)
    # beczka z pochodniami (lewa)
    bx, by = 2, 14
    for y in range(by, h - 1):
        t = (y - by) / (h - 1 - by)
        half = 7.2 - abs(t - .45) * -1.4 + 0                 # brzuch beczki
        half = 6.2 + 1.2 * math.sin(math.pi * t)
        for x in range(int(bx + 8 - half), int(bx + 8 + half) + 1):
            tx = (x - (bx + 8 - half)) / (2 * half)
            c = dither_pick(W_, .8 - tx * .5, x, y, 1, 5)
            if abs(t - .2) < .04 or abs(t - .78) < .04:
                c = I[3] if tx < .6 else I[2]
            px(img, x, y, c)
    ell(img, bx + 8, by, 6.4, 2.4, DARKW, 1, 4)
    for i, (tx, ty, tl) in enumerate(((bx + 4, 1, 3), (bx + 8, -3, 0), (bx + 12, 2, 1))):
        y0 = max(0, by - 14 + ty)
        for y in range(y0 + 4, by + 1):
            px(img, tx, y, W_[4]); px(img, tx + 1, y, W_[2])
        fill(img, tx - 1, y0 + 2, tx + 3, y0 + 6, CREAM[2]); fill(img, tx - 1, y0 + 2, tx, y0 + 6, CREAM[3])   # glowa: szmata nasaczona smola
        fill(img, tx - 1, y0, tx + 3, y0 + 3, DARKW[2]); px(img, tx, y0 - 1, DARKW[1]); px(img, tx + 1, y0 - 1, DARKW[2])
        for yy in (y0 + 3, y0 + 5):
            fill(img, tx - 1, yy, tx + 3, yy + 1, ROPE[1])
    # skrzynia z belami (srodek)
    cx, cy = 22, 22
    for y in range(cy + 8, h):
        for x in range(cx, cx + 20):
            c = W_[4] if x < cx + 2 else W_[2] if x > cx + 17 else W_[3]
            if y == h - 1:
                c = W_[1]
            px(img, x, y, c)
    for x in range(cx, cx + 20):
        px(img, x, cy + 8, W_[5] if x < cx + 18 else W_[3]); px(img, x, cy + 9, W_[2])
    bolts = ((CLOTH_B, cx + 1, cy + 3, 18), (RED, cx + 2, cy - 2, 16), (CREAM, cx + 3, cy - 7, 14))
    for rmp, x0, y0, ln in bolts:
        for y in range(y0, y0 + 6):
            for x in range(x0, x0 + ln):
                t = (y - y0) / 5
                c = dither_pick(rmp, .95 - t * .85, x, y, 1, len(rmp) - 1)
                px(img, x, y, c)
        for y in range(y0, y0 + 6):                           # zwoj: spirala na czolowce
            px(img, x0 + ln - 1, y, rmp[1]); px(img, x0 + ln - 2, y, rmp[2])
        px(img, x0 + ln - 3, y0 + 2, rmp[1]); px(img, x0 + ln - 3, y0 + 3, rmp[1])
    # worek z lina (prawa)
    sx = 43
    for y in range(h - 14, h):
        t = (y - (h - 14)) / 13
        half = 3.4 + 3.4 * math.sin(min(1, t * 1.2) * math.pi / 1.6)
        for x in range(int(sx + 5 - half), int(sx + 5 + half) + 1):
            tx = (x - (sx + 5 - half)) / (2 * half)
            px(img, x, y, dither_pick(IN.P if False else ramp('#2e2026', '#4e3a34', '#74583e', '#987a50', '#b89c68', '#d4bc88'), .85 - tx * .5, x, y, 1, 5))
    ell(img, sx + 5, h - 15, 5, 2.4, ROPE, 0, 3)               # zwoj liny na worku
    ell(img, sx + 5, h - 15, 2.8, 1.2, DARKW, 1, 2)
    for k in range(3):
        px(img, sx + 1 + k * 3, h - 16 + (k % 2), ROPE[3])
    TAGS['st_goods'] = slate(img, cx + 2, cy + 12)
    outline(img, W_)
    return img


def st_clothes():
    """Wieszak z odzieza: koszula, skorznia, spodnie na kolkach; na polce buty i czapki."""
    w, h = 58, 58
    img = canvas(w, h)
    for x0 in (1, w - 5):                                    # slupki i stopy
        for y in range(6, h):
            for i, c in enumerate((W_[4], W_[3], W_[3], W_[2])):
                px(img, x0 + i, y, c)
        fill(img, x0 - 1, h - 3, x0 + 5, h - 1, W_[2])
    for x in range(0, w):                                    # belka gorna
        px(img, x, 6, W_[5] if x < w - 6 else W_[3]); px(img, x, 7, W_[4]); px(img, x, 8, W_[2]); px(img, x, 9, DARKW[1])
    # koszula (len) ze rekawami
    sx = 10
    for y in range(11, 31):
        t = (y - 11) / 19
        for x in range(sx, sx + 15):
            sleeve = y < 22 and (x < sx + 3 or x > sx + 11)
            body = sx + 3 <= x <= sx + 11
            if not (sleeve or body):
                continue
            if sleeve and y > 17 and (x in (sx + 2, sx + 12)):
                pass
            c = dither_pick(CREAM, .95 - (x - sx) / 15 * .55 - t * .15, x, y, 1, 4)
            if y == 11 + 3 and sx + 5 < x < sx + 9:
                c = CREAM[1]                                  # wyciecie przy szyi
            px(img, x, y, c)
    for y in range(18, 23):                                  # rekawy zwisaja skosem
        px(img, sx - 1 - (y - 18) // 3, y, CREAM[3]); px(img, sx + 15 + (y - 18) // 3, y, CREAM[2])
    # skorznia
    jx = 27
    for y in range(11, 36):
        for x in range(jx, jx + 13):
            if y < 17 and (jx + 4 < x < jx + 8):
                continue
            c = dither_pick(LEATHER, .9 - (x - jx) / 13 * .6 - (y - 11) / 25 * .2, x, y, 1, 4)
            px(img, x, y, c)
    for y in range(14, 33, 3):                               # sznurowanie
        px(img, jx + 6, y, GD[2]); px(img, jx + 5, y + 1, CREAM[3]); px(img, jx + 7, y + 1, CREAM[3])
    for y in range(11, 36):
        px(img, jx + 6, y, LEATHER[1])
    # spodnie
    tx = 43
    for y in range(11, 40):
        for x in range(tx, tx + 12):
            leg = x < tx + 5 or x >= tx + 7 if y > 21 else True
            if not leg:
                continue
            c = dither_pick(ramp('#2a2820', '#46422c', '#6a6240', '#8c8458', '#aca272'), .9 - (x - tx) / 12 * .55 - (y - 11) / 29 * .2, x, y, 1, 4)
            px(img, x, y, c)
    fill(img, tx, 11, tx + 12, 13, LEATHER[2])               # pas
    # polka z butami i czapkami
    for x in range(3, w - 3):
        px(img, x, 44, W_[5] if x < w - 12 else W_[4]); px(img, x, 45, W_[3]); px(img, x, 46, DARKW[1])
    for bx in (7, 17):                                       # buty
        fill(img, bx, 36, bx + 4, 44, LEATHER[3]); fill(img, bx, 36, bx + 1, 44, LEATHER[4])
        fill(img, bx, 41, bx + 9, 44, LEATHER[2]); fill(img, bx, 43, bx + 9, 44, LEATHER[1])
        px(img, bx + 8, 41, LEATHER[3])
    ell(img, 36, 41, 6, 3.2, LEATHER, 1, 4)                  # czapka skorzana
    fill(img, 30, 42, 43, 44, LEATHER[2])
    ell(img, 47, 41, 5, 3.4, I, 1, 4)                         # zelazny helm
    fill(img, 42, 42, 53, 44, I[2])
    # dolna polka: skrzynka z paskami
    for y in range(h - 12, h - 2):
        for x in range(8, 50):
            c = W_[3] if (x // 7) % 2 else W_[2]
            px(img, x, y, c if y > h - 11 else W_[4])
    for x in range(8, 50):
        px(img, x, h - 3, W_[1])
    TAGS['st_clothes'] = slate(img, (w - 15) // 2, h - 11)
    outline(img, W_)
    return img


def st_arms():
    """Stojak z bronia: tarcza, miecz, noz w pochwie; nizej gablotka z pierscieniami na czerwonej poduszce."""
    w, h = 48, 58
    img = canvas(w, h)
    for y in range(4, 40):                                   # sciana stojaka
        for x in range(3, w - 3):
            px(img, x, y, dither_pick(DARKW, .5 - y * .002, x, y, 1, 3) if (x - 3) % 5 else DARKW[1])
    for x0 in (1, w - 5):
        for y in range(2, h):
            for i, c in enumerate((W_[4], W_[3], W_[3], W_[2])):
                px(img, x0 + i, y, c)
    for x in range(0, w):
        for y in range(2, 5):
            px(img, x, y, W_[5] if y == 2 else W_[4] if y == 3 else W_[2])
    ball(img, 15, 20, 9, W_, 1, 5)                            # tarcza
    for y in range(11, 30):
        for x in range(5, 26):
            if abs(math.hypot(x + .5 - 15, y + .5 - 20) - 9) < .9:
                px(img, x, y, I[3] if x < 15 else I[2])
    ball(img, 15, 20, 3, I, 1, 4)
    px(img, 14, 19, I[4])
    for k in range(-6, 7, 3):
        px(img, 15 + k, 20, W_[1]) if abs(k) > 3 else None
    # miecz
    for y in range(8, 33):
        px(img, 33, y, I[4]); px(img, 34, y, I[3]); px(img, 35, y, I[2])
    px(img, 33, 7, I[4]); px(img, 34, 6, I[4])
    fill(img, 29, 33, 40, 35, GD[2]); fill(img, 29, 33, 40, 34, GD[3]); fill(img, 29, 35, 40, 36, GD[1])
    fill(img, 33, 36, 36, 42, LEATHER[2]); fill(img, 33, 36, 34, 42, LEATHER[3])
    for y in (37, 39, 41):
        px(img, 35, y, LEATHER[1])
    ell(img, 34.5, 43, 2.2, 1.8, GD, 1, 3)
    # noz w pochwie
    for y in range(12, 28):
        t = (y - 12) / 16
        px(img, 40, y, LEATHER[3]); px(img, 41, y, LEATHER[2]); px(img, 42, y, LEATHER[1])
    fill(img, 39, 10, 43, 13, GD[2]); fill(img, 40, 7, 42, 10, LEATHER[2])
    # gablotka z pierscieniami
    for y in range(41, h - 1):
        for x in range(4, w - 4):
            top = y < 47
            c = dither_pick(GL, .62 - (x - 4) / 40 * .3, x, y, 1, 3) if top else dither_pick(DARKW, .6 - (x - 4) / 40 * .2, x, y, 2, 5)
            if top and (x == 4 or x == w - 5 or y == 41):
                c = GL[4]
            px(img, x, y, c)
    fill(img, 6, 44, w - 6, 47, RED[3])                       # poduszka
    fill(img, 6, 44, w - 6, 45, RED[4])
    for rx in (12, 22, 32):
        ell(img, rx, 44, 2.6, 1.8, GD, 0, 3)
        px(img, rx, 44, RED[2]); px(img, rx + 1, 44, RED[2])
        px(img, rx - 1, 42, GD[3])
    fill(img, 5, h - 3, w - 5, h - 1, W_[2])
    for y in range(47, h - 1):
        px(img, w // 2, y, I[2])
    px(img, w // 2 + 1, 50, GD[3])                            # zamek
    TAGS['st_arms'] = slate(img, (w - 15) // 2, h - 10)
    outline(img, W_)
    return img


def kredens():
    """Wysoka szafka przy koncu lady (oddziela zaplecze). Slojki na gorze, zamykane drzwiczki z zelaznymi okuciami."""
    w, h = 22, 60
    img = canvas(w, h)
    for y in range(4, h):
        for x in range(1, w - 1):
            lx = x % 6
            c = dither_pick(DARKW, .62 - (x / w) * .22 - y * .003, x, y, 2, 5)
            if lx == 5:
                c = DARKW[1]
            px(img, x, y, c)
    for x in range(0, w):
        for y in range(0, 5):
            px(img, x, y, W_[5] if y == 0 else W_[4] if y < 3 else W_[2] if y == 3 else DARKW[1])
    for sy in (14, 26):                                       # otwarte polki ze sloikami
        for x in range(2, w - 2):
            px(img, x, sy, W_[4]); px(img, x, sy + 1, W_[2])
        for i, jx in enumerate((3, 10, 16)):
            if (i + sy) % 3 == 1:
                bottle(img, jx + 1, sy, 9, GL)
            else:
                jar(img, jx, sy, 6, (JAM, HONEY, JAM)[(i + sy) % 3])
    for x0 in (2, 11):                                        # drzwiczki
        fill(img, x0, 36, x0 + 9, h - 3, DARKW[3]); fill(img, x0, 36, x0 + 9, 37, W_[4]); fill(img, x0, 36, x0 + 1, h - 3, W_[4])
        fill(img, x0 + 2, 39, x0 + 7, h - 6, DARKW[2])
        px(img, x0 + 7, 48, GD[3]); px(img, x0 + 7, 49, GD[2])
    for y in (40, h - 7):
        fill(img, 2, y, w - 2, y + 1, I[3])
    fill(img, 0, h - 2, w, h, DARKW[1])
    outline(img, W_)
    return img


def counter(w=112, h=30):
    """Lada: blat widoczny z gory, front z deskami; na blacie waga szalkowa, ksiega z piorem, miseczka z monetami, dzwoneczek."""
    top = 7
    img = canvas(w, h)
    for y in range(h):
        for x in range(w):
            if y < top:
                t = x / w
                c = W_[5] if y == 1 and t < .8 else dither_pick(W_, .7 - t * .25 - y * .02, x, y, 3, 5)
                if y == 0:
                    c = W_[4]
                if y == top - 1:
                    c = W_[2]
            elif y == top:
                c = W_[1]
            else:
                lx = x % 8
                c = dither_pick(DARKW, .62 - (x / w) * .2 - (y - top) * .008, x, y, 2, 5)
                if lx == 7:
                    c = DARKW[1]
                if y in (top + 3, h - 4):
                    c = W_[3] if x % 2 else W_[2]
                if y >= h - 2:
                    c = DARKW[1]
            img[y, x] = c
    full = canvas(w, h + 16)
    full[16:] = img
    # waga szalkowa (lewa strona blatu): slupek, belka, dwie szalki na lancuszkach
    sx = 24
    for y in range(2, 20):
        px(full, sx, y, GD[2]); px(full, sx + 1, y, GD[1])
    fill(full, sx - 10, 4, sx + 12, 5, GD[3]); fill(full, sx - 10, 5, sx + 12, 6, GD[1]); ell(full, sx + .5, 3, 2, 1.6, GD, 1, 3)
    for px_, drop in ((sx - 9, 2), (sx + 11, 5)):
        for y in range(6, 10 + drop):
            px(full, px_, y, I[3] if y % 2 else I[2])
        ell(full, px_ + .5, 10 + drop + 1, 5.4, 1.8, GD, 1, 3)
    ball(full, sx + 9.5, 10 + 5 - 1, 2.6, APPLE) if False else None
    ell(full, sx + 11, 12, 3.4, 2.2, BREAD, 1, 4)               # bochenek na szalce
    fill(full, sx - 3, 15, sx + 5, 18, W_[3]); fill(full, sx - 3, 15, sx + 5, 16, W_[5]); fill(full, sx - 2, 17, sx + 5, 18, W_[1])
    # ksiega rachunkowa z piorem (srodek)
    bx = 58
    fill(full, bx, 10, bx + 14, 17, CREAM[3]); fill(full, bx, 10, bx + 14, 11, CREAM[4]); fill(full, bx + 7, 10, bx + 8, 17, CREAM[1])
    for k in range(3):
        fill(full, bx + 2, 12 + k * 2, bx + 6, 13 + k * 2, CREAM[1]); fill(full, bx + 9, 12 + k * 2, bx + 13, 13 + k * 2, CREAM[1])
    fill(full, bx - 1, 17, bx + 15, 18, RED[2])
    for i in range(7):                                        # pioro w kalamarzu
        px(full, bx + 16 + i // 2, 8 + i // 2 * 0 - i // 3, CREAM[4] if i % 2 else CREAM[3])
    fill(full, bx + 16, 13, bx + 19, 17, I[2]); fill(full, bx + 16, 13, bx + 17, 17, I[3])
    # miseczka z monetami i dzwoneczek (prawa strona)
    ell(full, 84, 15, 5.5, 2.4, GD, 0, 3)
    for k in range(5):
        px(full, 80 + k * 2, 13 + k % 2, GD[3])
    cx = 100
    ell(full, cx, 14, 2.8, 2.0, GD, 1, 3)
    fill(full, cx - 3, 15, cx + 4, 16, GD[1])
    px(full, cx, 10, GD[3]); px(full, cx, 11, GD[2]); fill(full, cx - 1, 12, cx + 2, 13, GD[2])
    # stos koszykow na koncu lady
    return outline(full, W_)


def shop_wall(w_tiles=16, lit=False):
    """Tylna sciana sklepu: okna, polki z towarem, tablica z okazjami (tekst rysuje gra), wiazki ziol i warkocze cebuli."""
    img = IN.back_wall(w_tiles, windows=(52, 140), shelves=(), board=None, sconces=(34, 118, 150, 240), lit=lit)
    # polki z towarem (A: lewa, B: za lada)
    for sx in (4, 168, 204):
        _wall_shelf(img, sx, 8, 32 if sx != 4 else 40, sx)
    # wiazki ziol i cebula na belce stropowej
    rnd = random.Random(11)
    for hx in (74, 132, 160, 202, 244, 20):
        _herb_bundle(img, hx, 4, rnd)
    for hx in (76, 162):
        _onion_string(img, hx, 4, rnd)
    # tablica z okazjami (kreda): rama, lupek, waga
    cb_x, cb_y = 78 + 12, 9
    chalkboard(img, 84, 9)
    return img


def chalkboard(img, x0, y0, w=44, h=20):
    for y in range(y0, y0 + h):
        for x in range(x0, x0 + w):
            edge = y in (y0, y0 + h - 1) or x in (x0, x0 + w - 1) or y in (y0 + 1, y0 + h - 2) or x in (x0 + 1, x0 + w - 2)
            if edge:
                c = W_[5] if (y == y0 or x == x0) else W_[2] if (y == y0 + 1 or x == x0 + 1) else W_[3] if (y == y0 + h - 2 or x == x0 + w - 2) else W_[1]
                if y in (y0 + 1, y0 + h - 2) or x in (x0 + 1, x0 + w - 2):
                    c = W_[4] if (y == y0 + 1 or x == x0 + 1) else W_[2]
            else:
                c = dither_pick(SLATE, .55 - (y - y0) * .01 + ((x * 7 + y * 3) % 5) * .012, x, y, 1, 3)
            px(img, x, y, c)
    for k in range(3):                                         # smugi po zmywaniu kredy
        for x in range(x0 + 4, x0 + w - 4, 2):
            if (x + k * 3) % 5 == 0:
                px(img, x, y0 + 5 + k * 5, SLATE[3])
    return (x0 + 3, y0 + 3, w - 6, h - 6)


def _wall_shelf(img, x0, y0, w, seed):
    """Dwie polki: slojki, butelki oleju, worki; kolory losowe, ale z rampy."""
    rnd = random.Random(seed)
    for k, yy in enumerate((y0 + 7, y0 + 18)):
        for x in range(x0, x0 + w):
            px(img, x, yy, W_[4]); px(img, x, yy + 1, W_[2]); px(img, x, yy + 2, DARKW[1])
        x = x0 + 2
        while x < x0 + w - 5:
            kind = rnd.random()
            if kind < .38:
                jar(img, x + 1, yy, rnd.choice((5, 6)), rnd.choice((JAM, HONEY, JAM, E['leaf'])))
                x += 9
            elif kind < .62:
                bottle(img, x + 1, yy, rnd.choice((8, 9)), rnd.choice((GL, E['leaf'], HONEY)))
                x += 6
            elif kind < .8:                                    # kolo sera
                ell(img, x + 4, yy - 2, 4.6, 2.6, CHEESE)
                x += 10
            else:                                              # mis z jajkami / orzechami
                ell(img, x + 4, yy - 1, 4.4, 1.8, STRAW, 1, 4)
                for k in range(3):
                    px(img, x + 2 + k * 2, yy - 3, CREAM[4]); px(img, x + 2 + k * 2, yy - 2, CREAM[3])
                x += 10
    for x in (x0 + 1, x0 + w - 2):
        for yy in (y0 + 7, y0 + 18):
            px(img, x, yy + 3, W_[2]); px(img, x, yy + 4, W_[1])


def _herb_bundle(img, x, y0, rnd):
    """Wiazka suszonych ziol zawieszona za lodyzki: lisciasta, kilka zoltawych kwiatow."""
    fill(img, x, y0, x + 1, y0 + 3, ROPE[2])
    for i in range(12):
        dy = 3 + i
        spread = 1.2 + i * .28
        for dx in (-2, -1, 0, 1, 2):
            xx = int(round(x + dx * spread * .75))
            r = rnd.random()
            if r < .62:
                px(img, xx, y0 + dy, E['leaf'][3 + (i + dx) % 3] if i < 10 else E['leaf'][2])
            elif r < .72 and i > 4:
                px(img, xx, y0 + dy, E['fl_y'][2])
    fill(img, x - 1, y0 + 3, x + 3, y0 + 4, ROPE[1])


def _onion_string(img, x, y0, rnd):
    for y in range(y0 + 1, y0 + 16):
        px(img, x, y, ROPE[1])
    for k, y in enumerate((y0 + 6, y0 + 10, y0 + 14)):
        for dx in (-2, 2):
            ball(img, x + dx * .8, y, 1.9, BREAD, 1, 4)


def _basket_top(img, bx, by, w=14, h=8, hang=False):
    """Kosz widziany z gory-przodu: ciemne wnetrze (elipsa), jasny rant, plecionka z przodu, ucho."""
    wicker(img, bx, by + 4, bx + w, by + h, taper=2)
    ell(img, bx + w / 2, by + 3, w / 2, 3, DARKW, 0, 2)
    for x in range(bx + 1, bx + w - 1):
        t = (x - bx - w / 2 + .5) / (w / 2)
        yy = by + 3 + int(round(2.2 * math.sqrt(max(0, 1 - t * t))))
        px(img, x, yy, STRAW[5] if x < bx + w - 4 else STRAW[3]); px(img, x, yy + 1, STRAW[4] if x < bx + w - 4 else STRAW[2])
        yb = by + 3 - int(round(2.2 * math.sqrt(max(0, 1 - t * t))))
        px(img, x, yb, STRAW[4])
    if hang:
        for i in range(9):
            a = math.pi * i / 8
            xx = int(round(bx + w / 2 + (w / 2 - 1) * math.cos(a)))
            yy = int(round(by + 2 - 8 * math.sin(a)))
            px(img, xx, yy, STRAW[5] if i < 4 else STRAW[3]); px(img, xx + 1, yy, STRAW[4] if i < 4 else STRAW[2])


def basket_stack():
    """Stos koszykow przy drzwiach (+ jeden z uchem na haku): tu gracz bierze koszyk (E)."""
    w, h = 28, 32
    img = canvas(w, h)
    _basket_top(img, 1, 22, 14, 9)                               # dol stosu
    _basket_top(img, 3, 16, 14, 9)
    _basket_top(img, 5, 10, 14, 9)
    _basket_top(img, 13, 22, 14, 9, hang=True)                   # koszyk z uchem obok
    return outline(img, STRAW)


def door_bell_img(frame=0):
    """Dzwonek nad drzwiami (6x9) - 3 pozycje wahadla; rysowany w grze w miejscu drzwi."""
    img = canvas(9, 10)
    cx = 4 + (-1, 0, 1)[frame] * 1
    fill(img, 4, 0, 5, 2, I[3])
    for y in range(2, 8):
        half = 1 + (y - 2) * .55
        for x in range(int(cx - half), int(cx + half) + 1):
            px(img, x, y, GD[3] if x < cx else GD[2] if x == cx else GD[1])
    fill(img, cx - 3, 7, cx + 4, 8, GD[2]); px(img, cx, 9, GD[1]); px(img, cx + 1, 9, GD[1])
    return outline(img, GD)


def preview(out):
    from PIL import Image
    items = [('fruit', st_fruit()[0]), ('bread', st_bread()), ('goods', st_goods()), ('clothes', st_clothes()),
             ('arms', st_arms()), ('kredens', kredens()), ('counter', counter()), ('baskets', basket_stack()),
             ('bfront', basket_front()), ('bback', basket_back()), ('bell', door_bell_img(1))]
    wall = shop_wall(16, False)
    W = max(wall.shape[1], 1) + 8
    sheet = np.zeros((48 + 4 + 70 + 70, 300, 4), np.uint8)
    sheet[..., :3] = (60, 70, 50); sheet[..., 3] = 255
    def paste(img, x, y):
        m = img[..., 3] > 0
        h, w = img.shape[:2]
        sheet[y:y + h, x:x + w][m] = img[m]
    paste(wall, 0, 0)
    x = 2; y = 56
    for name, im in items:
        if x + im.shape[1] > 298:
            x = 2; y += 72
        paste(im, x, y); x += im.shape[1] + 6
    Image.fromarray(sheet).resize((sheet.shape[1] * 4, sheet.shape[0] * 4), Image.NEAREST).save(out)


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '/tmp/shop_preview.png'
    preview(out)
    print('ok', out)
