"""Wnetrze domu farmera Pella Marrowa w Hollowmere: sciana z narzedziami i tablica plonow, piec z garnkiem, warsztat,
lada targowa z nasionami, skrzynie z plonami (4 pory roku), spizarnia, lozko, pies, zasiek, maselnica (styl epic, STYLE.md).

Te same zasady co interior.py / shop_interior.py / forge_interior.py: swiatlo z lewej-gory, obrys z rampy, bez rzucanych cieni.
Klatki wybiera gra (src/ui/farmfloor.js): piec 0-3 (ogien + bable), skrzynie 0-3 = pora roku (wiosna, lato, jesien, zima),
lozko 0 puste, 1-2 spi (oddech), pies 0-1 (oddech). Podglad: python3 farm_interior.py [plik.png]
"""
import math
import random
import sys
import numpy as np
from epic import E, T
from lib import canvas, dither_pick, ramp
import buildings as B
import interior as IN
import shop_interior as SI
import forge_interior as FI
from shop_interior import fill, ball, ell, outline, W_, I, GD, GL, DARKW, STRAW, ROPE, BREAD, CHEESE, JAM, HONEY, CREAM, LEATHER, APPLE

def px(img, x, y, c):
    SI.px(img, int(round(x)), int(round(y)), c)


STEEL = FI.STEEL
BRICK = ramp('#1c0c10', '#3c1a1c', '#6a2c28', '#964a3a', '#bc7050', '#d8946a')
SOOT = FI.SOOT
EMBER = FI.EMBER
HOT = FI.HOT
POTATO = ramp('#2a1a10', '#5a3a1c', '#8a6232', '#b88a4c', '#d8b070')
CARROT = ramp('#3a1004', '#7a2a08', '#b8480e', '#e8721c', '#f8a050')
CABBAGE = ramp('#10240e', '#24501c', '#4a8030', '#80b050', '#b4d484')
ONION = ramp('#3a1a14', '#7a3a20', '#b0662c', '#d89a48', '#f0c878')
PUMPKIN = ramp('#3a1004', '#8a2c08', '#c8541a', '#ee8030', '#f8b058')
TURNIP = ramp('#2a1230', '#5a2a60', '#9a5a92', '#d0a0c0', '#f0dce0')
WHEAT = ramp('#3a2408', '#7a5416', '#b88a28', '#dcb040', '#f4d870')
RADISH = ramp('#3a0a1c', '#7a1a3a', '#b02c50', '#d8506c', '#f08a9a')
HAM = ramp('#3a0e14', '#6a2028', '#a03c40', '#cc6458', '#e89484')
QUILT_B = ramp('#10182a', '#1e2c4c', '#34487a', '#4c66a0', '#6c86bc')
QUILT_G = ramp('#142a1c', '#24502e', '#3c7a40', '#5c9a50')
QUILT_R = E['cloak']
GREY = ramp('#2a2828', '#58544e', '#8a867c', '#b0aa9a', '#d0c8b8')
DOGB = ramp('#1c120c', '#3c2614', '#6a4422', '#98683a', '#c08e56')
DOGW = ramp('#3a3030', '#76685c', '#b0a08c', '#dccdb6', '#f4ead8')


def line(img, x0, y0, x1, y1, c):
    n = int(max(abs(x1 - x0), abs(y1 - y0)) * 2) + 1
    for k in range(n + 1):
        px(img, int(round(x0 + (x1 - x0) * k / n)), int(round(y0 + (y1 - y0) * k / n)), c)


# ---------------------------------------------------------------- podloga
def farm_floor_tile(seed):
    """Wytarte deski z okruchami slomy i bladymi plamami od butow (ubity, biedniejszy niz w tawernie)."""
    img = IN.floor_tile(seed).copy()
    rnd = random.Random(900 + seed)
    if seed % 2 == 0:                                           # pojedyncze, przyciemnione wiechcie slomy
        x, y = rnd.randrange(2, 11), rnd.randrange(2, 14)
        for k in range(3):
            px(img, x + k, y + (k // 2), STRAW[2])
    return img


# ---------------------------------------------------------------- narzedzia na scianie
def _tool(img, x, y0, kind):
    """Narzedzie wiszace na szynie: trzonek (drewno) i stalowy lb. y0 = pod szyna."""
    L = 15 if kind in ('scythe', 'pitchfork', 'rake', 'hoe') else 8
    for yy in range(y0, y0 + L):
        px(img, x, yy, STRAW[4]); px(img, x + 1, yy, STRAW[2])
    yb = y0 + L
    if kind == 'rake':
        fill(img, x - 4, yb - 1, x + 6, yb + 1, STEEL[3]); fill(img, x - 4, yb - 1, x + 6, yb, STEEL[5])
        for k in (-4, -2, 0, 2, 4):
            px(img, x + k + (1 if k >= 0 else 0), yb + 1, STEEL[2]); px(img, x + k + (1 if k >= 0 else 0), yb + 2, STEEL[1])
    elif kind == 'hoe':
        fill(img, x - 1, yb - 1, x + 6, yb + 1, STEEL[3]); fill(img, x - 1, yb - 1, x + 6, yb, STEEL[5])
        fill(img, x + 3, yb + 1, x + 6, yb + 4, STEEL[2]); fill(img, x + 3, yb + 1, x + 4, yb + 3, STEEL[4])
    elif kind == 'pitchfork':
        fill(img, x - 2, yb - 1, x + 4, yb, STEEL[3])
        for k in (-2, 1, 3):
            for yy in range(yb, yb + 7):
                px(img, x + k, yy, STEEL[4] if k == -2 else STEEL[2])
    elif kind == 'scythe':
        for k in range(14):                                         # dlugie ostrze lukiem w prawo
            px(img, x + 1 + k, y0 - 1 - int(round(math.sin(k / 13 * math.pi * .5) * 2)) + (k // 7), STEEL[5 if k < 6 else 4])
            px(img, x + 1 + k, y0 + (k // 7), STEEL[2])
        fill(img, x - 1, y0 + 6, x + 3, y0 + 7, I[3])               # uchwyt
    elif kind == 'sickle':
        for k in range(9):
            a = k / 8 * math.pi * 1.25
            px(img, x - 3 + int(round(math.cos(a) * 4.5)), y0 + 2 + int(round(math.sin(a) * 4.5)), STEEL[5 if k < 4 else 3])
            px(img, x - 3 + int(round(math.cos(a) * 3.5)), y0 + 2 + int(round(math.sin(a) * 3.5)), STEEL[2])


def _tally_board(img, x0, y0, w=30, h=20):
    fill(img, x0, y0, x0 + w, y0 + h, DARKW[2])
    fill(img, x0, y0, x0 + w, y0 + 1, W_[4]); fill(img, x0, y0, x0 + 1, y0 + h, W_[4])
    fill(img, x0 + w - 1, y0, x0 + w, y0 + h, W_[1]); fill(img, x0, y0 + h - 1, x0 + w, y0 + h, W_[1])
    for k in range(5):                                          # grupy kresek po 4 + przekreslenie, kreda
        gx, gy = x0 + 4 + (k % 3) * 8, y0 + 4 + (k // 3) * 7
        n = 4 if k < 4 else 2
        for j in range(n):
            fill(img, gx + j * 1 + (j // 1) * 1, gy, gx + j * 2 + 1, gy + 5, CREAM[3] if (j + k) % 2 else CREAM[4])
        if n == 4:
            line(img, gx - 1, gy + 4, gx + 8, gy + 1, CREAM[4])
    # snop zboza w prawym gornym rogu
    for yy in range(y0 + 3, y0 + 10):
        px(img, x0 + w - 6, yy, WHEAT[3])
    for k in range(-2, 3):
        px(img, x0 + w - 6 + k, y0 + 4 + abs(k) // 2, WHEAT[4]); px(img, x0 + w - 6 + k, y0 + 3, WHEAT[2])
    fill(img, x0 + w - 8, y0 + 8, x0 + w - 3, y0 + 9, ROPE[3])


def _ham(img, x, y0):
    ham = ramp('#2a0c10', '#5a2224', '#8a3c34', '#b45c48')
    line(img, x, y0, x, y0 + 4, ROPE[2]); px(img, x - 1, y0 + 4, ROPE[2]); px(img, x + 1, y0 + 4, ROPE[2])
    ell(img, x + .5, y0 + 10, 3.8, 5.6, ham, 0, 3)
    for k in range(-6, 8, 3):                                  # siatka sznurka
        line(img, x - 3, y0 + 8 + k // 2, x + 4, y0 + 12 + k // 2, ROPE[1])
    fill(img, x - 1, y0 + 15, x + 2, y0 + 17, CREAM[3]); px(img, x, y0 + 17, CREAM[1])


def _farm_shelf(img, x0, y0, w, seed):
    """Polka ze sloikami (konfitury, miod), kolem sera i misa z jajkami."""
    rnd = random.Random(seed)
    for x in range(x0, x0 + w):
        px(img, x, y0, W_[4]); px(img, x, y0 + 1, W_[2]); px(img, x, y0 + 2, DARKW[1])
    for xx in (x0 + 1, x0 + w - 2):
        px(img, xx, y0 + 3, W_[2]); px(img, xx, y0 + 4, W_[1])
    x = x0 + 2
    while x < x0 + w - 6:
        k = rnd.random()
        if k < .5:
            SI.jar(img, x + 1, y0, rnd.choice((5, 6)), rnd.choice((JAM, HONEY, E['leaf'], JAM)))
            x += 9
        elif k < .75:
            ell(img, x + 4, y0 - 2, 4.6, 2.6, CHEESE)
            x += 10
        else:
            ell(img, x + 4, y0 - 1, 4.4, 1.8, STRAW, 1, 4)
            for j in range(3):
                px(img, x + 2 + j * 2, y0 - 3, CREAM[4]); px(img, x + 2 + j * 2, y0 - 2, CREAM[3])
            x += 10


def farm_wall(lit=False):
    """Tylna sciana (16 kafelkow): 2 okna, polka ze sloikami, szyna z narzedziami, tablica plonow, wiazki ziol, cebula i szynka na belce."""
    img = IN.back_wall(16, windows=(30, 208), shelves=(), board=None, sconces=(), lit=lit)
    rnd = random.Random(21)
    _farm_shelf(img, 58, 16, 36, 4)
    _farm_shelf(img, 58, 27, 36, 9)
    # szyna z narzedziami
    rx0, rx1, ry = 106, 166, 10
    for x in range(rx0, rx1):
        px(img, x, ry, W_[4]); px(img, x, ry + 1, W_[2]); px(img, x, ry + 2, DARKW[1])
    for tx, kind in ((112, 'scythe'), (124, 'rake'), (136, 'hoe'), (148, 'pitchfork'), (159, 'sickle')):
        for k in range(3):
            px(img, tx, ry + 3 + k, I[2])
        _tool(img, tx, ry + 4, kind)
    _tally_board(img, 172, 12)
    # belka: ziola, cebula, szynka
    for hx in (14, 52, 168, 214):
        SI._herb_bundle(img, hx, 4, rnd)
    for hx in (104, 236):
        SI._onion_string(img, hx, 4, rnd)
    for k in range(4):                                         # warkocz czosnku
        SI.fill(img, 250 - 1, 4, 250, 8 + k * 3, ROPE[2])
    for yy in (9, 12, 15, 18):
        ball(img, 251 - (yy // 3 % 2) * 2, yy, 1.7, CREAM, 1, 4)
    for hx in (98, 226):                                       # szynki w siatce
        _ham(img, hx, 4)
    return img


# ---------------------------------------------------------------- piec z garnkiem
def farm_stove(frame=0):
    """Piec kuchenny z ceglanym paleniskiem, zeliwnym garnkiem (gulasz), czajnikiem i rura do sciany. Klatki 0-3: ogien i bable."""
    w, h = 44, 66
    img = canvas(w, h)
    x0, x1 = 3, 41
    ytop, yface = 42, 48                                       # blat (gora) i front
    # rura do sufitu
    for y in range(0, ytop - 8):
        for x in range(30, 37):
            c = I[4] if x == 30 else I[3] if x < 33 else I[2] if x < 36 else I[1]
            if y % 9 == 0:
                c = I[4] if x < 33 else I[3]
            px(img, x, y, c)
    fill(img, 28, ytop - 12, 38, ytop - 9, I[2]); fill(img, 28, ytop - 12, 38, ytop - 11, I[4])
    # blat (widok z gory) i front z cegiel
    for y in range(ytop, yface):
        for x in range(x0, x1):
            t = (x - x0) / (x1 - x0)
            px(img, x, y, I[4] if y == ytop else dither_pick(I, .5 - t * .3 - (y - ytop) * .03, x, y, 1, 4))
    for y in range(yface, h):
        for x in range(x0, x1):
            row = (y - yface) // 4
            off = 4 if row % 2 else 0
            edge = (y - yface) % 4 == 3 or (x - x0 + off) % 8 == 7
            t = (x - x0) / (x1 - x0)
            c = BRICK[1] if edge else dither_pick(BRICK, .78 - t * .4 - (y - yface) * .004 + (hash((x, y)) % 3) * .02, x, y, 2, 5)
            if x == x0:
                c = BRICK[5]
            elif x == x1 - 1:
                c = BRICK[1]
            if y >= h - 2:
                c = BRICK[0] if y == h - 1 else BRICK[1]
            px(img, x, y, c)
    # sklepione palenisko
    fx0, fx1, fy0 = 11, 33, yface + 5
    for y in range(fy0, h - 2):
        for x in range(fx0, fx1):
            r = (x - (fx0 + fx1) / 2) / ((fx1 - fx0) / 2)
            if y < fy0 + 4 and abs(r) > math.sqrt(max(0, 1 - ((fy0 + 4 - y) / 4) ** 2)):
                continue
            px(img, x, y, SOOT[1] if y < h - 5 else SOOT[0])
    for x in range(fx0 - 1, fx1 + 1):                            # luk z cegiel nad paleniskiem
        px(img, x, fy0 - 1, BRICK[4]); px(img, x, fy0 - 2, BRICK[3])
    # ogien: 4 klatki
    flame = ((0, 2, 1), (2, 1, 0), (1, 0, 2), (0, 1, 2))[frame]
    for k, bx in enumerate((15, 21, 27)):
        fh = 5 + flame[k]
        for y in range(h - 4 - fh, h - 3):
            t = (h - 3 - y) / fh
            cc = HOT[5] if t < .22 else HOT[4] if t < .45 else HOT[3] if t < .7 else HOT[2]
            for x in range(bx - 1, bx + 2):
                if abs(x - bx) + (1 - t) * 1.4 <= 1.4:
                    px(img, x, y, cc)
    fill(img, fx0 + 2, h - 4, fx1 - 2, h - 2, EMBER[3])
    for k in range(5):
        px(img, fx0 + 3 + k * 4, h - 4, HOT[4])
    # garnek: korpus, rant, gulasz z babelkiem
    cx, gy = 18, ytop - 1
    ell(img, cx, gy - 5, 10, 8, I, 1, 4)
    fill(img, cx - 10, gy - 12, cx + 10, gy - 10, I[2])
    ell(img, cx, gy - 12, 10, 3.2, I, 1, 4)
    ell(img, cx, gy - 12.5, 8.2, 2.3, ramp('#2a0a08', '#5a2410', '#8a4a1c', '#b87a34', '#d8a04c'), 1, 3)
    for k, (bx_, by_) in enumerate(((cx - 4, -13), (cx + 3, -12), (cx - 1, -14))):
        if (frame + k) % 4 < 2:
            px(img, bx_, gy + by_, E['gold'][3]); px(img, bx_ + 1, gy + by_, E['gold'][2])
    for k in range(3):                                           # uszy garnka
        px(img, cx - 11, gy - 8 + k, I[4]); px(img, cx + 10, gy - 8 + k, I[2])
    # czajnik na prawym rogu blatu
    kx = 34
    ell(img, kx, gy - 3, 5, 4, I, 1, 4)
    fill(img, kx - 2, gy - 8, kx + 3, gy - 6, I[2]); px(img, kx, gy - 9, GD[3])
    line(img, kx + 4, gy - 4, kx + 8, gy - 8, I[3])
    for k in range(5):
        px(img, kx - 3 + k, gy - 9 - (k in (0, 4)), W_[3])
    return outline(img, I)


# ---------------------------------------------------------------- warsztat
def farm_bench(w=52, h=28):
    """Stol warsztatowy z szufladami: imadlo, motyka w naprawie, osełka, mlotek, wiorki na blacie; z przodu 2 szuflady i polka."""
    top = 9
    img = canvas(w, h)
    for y in range(h):
        for x in range(1, w - 1):
            t = x / w
            if y < top:
                c = W_[5] if y == 1 and t < .8 else dither_pick(W_, .74 - t * .25 - y * .02, x, y, 3, 5)
                if y == 0: c = W_[4]
                if y == top - 1: c = W_[2]
            elif y == top:
                c = W_[1]
            else:
                c = dither_pick(W_, .6 - t * .22 - (y - top) * .006, x, y, 1, 4)
                if x in (1, w - 2): c = W_[3] if x == 1 else W_[1]
                if y >= h - 2: c = DARKW[1]
                if y == h - 7 or y == top + 1: c = W_[2]
            img[y, x] = c
    for k, dx in enumerate((6, 29)):                             # dwie szuflady z uchwytami
        fill(img, dx, top + 3, dx + 16, h - 9, DARKW[3]); fill(img, dx, top + 3, dx + 16, top + 4, W_[3])
        fill(img, dx, h - 10, dx + 16, h - 9, DARKW[1]); fill(img, dx, top + 3, dx + 1, h - 9, W_[3])
        fill(img, dx + 6, top + 7, dx + 10, top + 8, GD[3]); fill(img, dx + 6, top + 8, dx + 10, top + 9, GD[1])
    for k in range(5):                                           # polka na dole: trzonki i zwoj liny
        pass
    fill(img, 4, h - 6, 14, h - 5, W_[3]); fill(img, 4, h - 6, 10, h - 4, STEEL[3])
    ell(img, 40, h - 5, 6, 2.2, ROPE, 1, 3)
    # imadlo (lewy brzeg), wiorki, osełka, motyka w naprawie
    fill(img, 4, 1, 10, 7, I[3]); fill(img, 4, 1, 10, 2, I[4]); fill(img, 8, 2, 10, 7, I[1]); fill(img, 2, 3, 4, 4, I[2])
    fill(img, 5, 7, 9, 9, I[2])
    ell(img, 42, 4.4, 4, 1.6, ramp('#2a2224', '#54484a', '#827270', '#b4a498'), 1, 3)
    for k in range(7):
        px(img, 20 + (k * 3) % 11, 5 + (k % 2), W_[5] if k % 2 else STRAW[5])
    for xx in range(14, 36):
        px(img, xx, 3, W_[4]); px(img, xx, 4, W_[3]); px(img, xx, 5, W_[2])
    fill(img, 34, 1, 40, 4, STEEL[3]); fill(img, 34, 1, 40, 2, STEEL[5]); fill(img, 38, 4, 41, 7, STEEL[2])
    fill(img, 44, 3, 50, 4, W_[3]); fill(img, 46, 0, 49, 5, STEEL[3]); fill(img, 46, 0, 47, 5, STEEL[5])
    return outline(img, W_)


# ---------------------------------------------------------------- lada targowa
def farm_counter(w=96, h=30):
    """Lada: surowe deski z przodu (krzyzowe rygle); na blacie ksiega plonow z piorem, waga, miska jajek, tacka z paczuszkami nasion."""
    top = 7
    img = canvas(w, h)
    for y in range(h):
        for x in range(w):
            t = x / w
            if y < top:
                c = W_[5] if y == 1 and t < .8 else dither_pick(W_, .72 - t * .25 - y * .02, x, y, 3, 5)
                if y == 0: c = W_[4]
                if y == top - 1: c = W_[2]
            elif y == top:
                c = W_[1]
            else:
                c = dither_pick(W_, .6 - t * .22 - (y - top) * .006, x, y, 1, 4)
                if x % 9 == 8: c = DARKW[2]
                if y in (top + 3, h - 5): c = W_[3] if x % 2 else W_[2]
                if y >= h - 2: c = DARKW[1]
            img[y, x] = c
    mid = w // 2
    for k in range(16):                                           # krzyz na przodzie (rygiel)
        px(img, mid - 14 + k * 2, top + 5 + int(k * .9), W_[2]); px(img, mid + 14 - k * 2, top + 5 + int(k * .9), W_[2])
        px(img, mid - 13 + k * 2, top + 5 + int(k * .9), W_[1]); px(img, mid + 15 - k * 2, top + 5 + int(k * .9), W_[1])
    full = canvas(w, h + 16)
    full[16:] = img
    # ksiega plonow z piorem (srodek)
    bx = 30
    fill(full, bx, 10, bx + 14, 17, CREAM[3]); fill(full, bx, 10, bx + 14, 11, CREAM[4]); fill(full, bx + 7, 10, bx + 8, 17, CREAM[1])
    for k in range(3):
        fill(full, bx + 2, 12 + k * 2, bx + 6, 13 + k * 2, CREAM[1]); fill(full, bx + 9, 12 + k * 2, bx + 13, 13 + k * 2, CREAM[1])
    fill(full, bx - 1, 17, bx + 15, 18, E['cloak'][2])
    line(full, bx + 17, 8, bx + 19, 14, CREAM[4])
    fill(full, bx + 16, 14, bx + 20, 17, I[2]); fill(full, bx + 16, 14, bx + 17, 17, I[3])
    # waga (lewa)
    sx = 14
    for y in range(4, 19):
        px(full, sx, y, GD[2]); px(full, sx + 1, y, GD[1])
    fill(full, sx - 8, 5, sx + 10, 6, GD[3]); ell(full, sx + .5, 4, 2, 1.6, GD, 1, 3)
    for px_, drop in ((sx - 7, 2), (sx + 9, 4)):
        for y in range(6, 10 + drop):
            px(full, px_, y, I[3] if y % 2 else I[2])
        ell(full, px_ + .5, 10 + drop + 1, 4.4, 1.6, GD, 1, 3)
    ball(full, sx + 9.5, 11 + 4, 2.4, ONION, 1, 4)
    fill(full, sx - 3, 15, sx + 5, 18, W_[3]); fill(full, sx - 3, 15, sx + 5, 16, W_[5])
    # miska jajek (prawa)
    ell(full, 66, 15, 7, 2.8, STRAW, 1, 4)
    for k in range(5):
        ball(full, 62.5 + k * 2.2, 13.2 - (k % 2) * .8, 1.7, CREAM, 1, 4)
    ell(full, 66, 15.6, 7, 1.6, STRAW, 1, 3)
    # tacka z paczuszkami nasion (nasiona: pszenica, rzepa, marchew, kapusta)
    tx = 78
    fill(full, tx, 13, tx + 14, 18, W_[3]); fill(full, tx, 13, tx + 14, 14, W_[5]); fill(full, tx, 17, tx + 14, 18, W_[1])
    for k, rmp in enumerate((WHEAT, TURNIP, CARROT, CABBAGE)):
        fill(full, tx + 1 + k * 3, 9, tx + 3 + k * 3, 14, CREAM[3 - (k % 2)])
        fill(full, tx + 1 + k * 3, 9, tx + 3 + k * 3, 11, rmp[3]); px(full, tx + 1 + k * 3, 10, rmp[4])
    return outline(full, W_)


# ---------------------------------------------------------------- skrzynie z plonami (4 pory roku)
def _crate_body(w, h):
    img = canvas(w, h)
    return img


def harvest_crate(season, w=26, h=26):
    """Skrzynia na plony: pora roku zmienia zawartosc. 0 wiosna (rzodkiewki, szczypior, jajka), 1 lato (marchew, cebula),
    2 jesien (dynie, kapusta), 3 zima (rzepa, ziemniaki w slomie)."""
    img = canvas(w, h)
    rnd = random.Random(40 + season)
    yb = 9                                                         # gorna krawedz frontu
    for y in range(yb, h):                                         # front: deski + okucia
        for x in range(1, w - 1):
            c = dither_pick(W_, .66 - (x / w) * .24 - (y - yb) * .01, x, y, 2, 4)
            if (y - yb) % 5 == 4:
                c = DARKW[2]
            if x in (3, w - 4):
                c = W_[1] if y % 3 else W_[4]
            if y == yb:
                c = W_[5]
            if y >= h - 1:
                c = DARKW[1]
            px(img, x, y, c)
    fill(img, 1, yb - 1, w - 1, yb, W_[4])
    # zawartosc (rysowana PRZED przodem, ale wystaje ponad rant)
    top = canvas(w, 14)
    if season == 0:
        for x in range(2, w - 2):
            for y in range(7, 13):
                px(top, x, y, E['leaf'][2])
        for k in range(8):                                         # szczypior / mlode zielone
            xx = 3 + k * 3
            line(top, xx, 11, xx + rnd.choice((-1, 0, 1)), 3 + (k % 3), E['leaf'][4 + (k % 2)])
            line(top, xx + 1, 11, xx + 2, 4 + (k % 2), E['leaf'][3])
        for k in range(4):
            ball(top, 5 + k * 5.4, 10.2, 2.6, RADISH, 1, 4)
            px(top, 5 + k * 5.4, 12, CREAM[4])
    elif season == 1:
        for x in range(2, w - 2):
            for y in range(8, 13):
                px(top, x, y, E['leaf'][2])
        for k in range(6):
            xx = 4 + k * 3.6
            for yy in range(2, 8):                                 # zielone naci
                px(top, int(xx + (yy % 2)), yy, E['leaf'][3 + (k % 2)]); px(top, int(xx - 1 - (yy % 2)), yy + 1, E['leaf'][2])
            for yy in range(7, 13):                                # marchwie
                tt = (yy - 7) / 6
                for dx in range(-1, 2 if tt < .55 else 1):
                    px(top, int(xx) + dx, yy, CARROT[4 if dx < 0 else 3 if dx == 0 else 2])
        for k in range(3):
            ball(top, 6 + k * 7, 11.4, 2.7, ONION, 1, 4)
    elif season == 2:
        ball(top, 8, 7.4, 5.2, PUMPKIN, 1, 4)
        for k in range(3):
            line(top, 5 + k * 3, 3, 5 + k * 3, 10, PUMPKIN[1])
        px(top, 8, 1, E['leaf'][3]); px(top, 8, 2, E['leaf'][2]); px(top, 7, 1, E['leaf'][4])
        ball(top, 19, 8.6, 4.4, PUMPKIN, 1, 4)
        for k in range(2):
            line(top, 17 + k * 2, 5, 17 + k * 2, 11, PUMPKIN[1])
        ball(top, 13, 10.4, 3.4, CABBAGE, 1, 4)
        line(top, 11, 9, 15, 10, CABBAGE[1])
    else:
        for x in range(2, w - 2):
            for y in range(9, 13):
                px(top, x, y, STRAW[3])
        for k in range(4):
            ball(top, 5 + k * 5.2, 9.2 - (k % 2) * .8, 3.0, TURNIP, 1, 4)
            fill(top, int(5 + k * 5.2) - 1, int(10 - (k % 2)), int(5 + k * 5.2) + 1, int(11 - (k % 2)), TURNIP[3])
        for k in range(3):
            ell(top, 7 + k * 6, 11.4, 2.7, 2.0, POTATO, 1, 3)
        for k in range(6):
            line(top, 3 + k * 4, 12, 5 + k * 4, 9 + (k % 2), STRAW[4])
    full = canvas(w, h + 9)
    full[9:] = img
    # zawartosc nad frontem (top: 14 wierszy; dolna jego czesc zachodzi na rant)
    for y in range(14):
        for x in range(w):
            if top[y, x, 3] and y + 5 < full.shape[0]:
                full[y + 5, x] = top[y, x]
    # przod skrzyni zakrywa dol zawartosci
    for y in range(yb + 9 - 1, h + 9):
        for x in range(1, w - 1):
            if img[y - 9, x, 3]:
                full[y, x] = img[y - 9, x]
    return outline(full, W_)


# ---------------------------------------------------------------- spizarnia
def pantry(w=36, h=62):
    """Wysoka szafa-spizarnia: 3 otwarte polki (sloiki, ser, chleb, dzbany), sznur kielbas i szynka na gorze, firanka na dole."""
    img = canvas(w, h)
    for y in range(h):
        for x in range(w):
            c = dither_pick(W_, .62 - (x / w) * .3 - y * .002, x, y, 1, 4)
            if x < 3:
                c = W_[4] if x == 0 else W_[3]
            elif x >= w - 3:
                c = W_[1] if x == w - 1 else W_[2]
            if y < 3:
                c = W_[5] if y == 0 else W_[4]
            if y >= h - 2:
                c = DARKW[1]
            px(img, x, y, c)
    # wneki
    ys = (6, 22, 38)
    for k, y0 in enumerate(ys):
        hh = 13 if k < 2 else 13
        fill(img, 4, y0, w - 4, y0 + hh, DARKW[0])
        fill(img, 4, y0, w - 4, y0 + 2, DARKW[1])
        fill(img, 4, y0 + hh, w - 4, y0 + hh + 2, W_[3]); fill(img, 4, y0 + hh, w - 4, y0 + hh + 1, W_[5])
    # zawartosc
    yb0, yb1, yb2 = ys[0] + 13, ys[1] + 13, ys[2] + 13
    ell(img, 11, yb0 - 2, 5, 3, CHEESE, 1, 4); fill(img, 8, yb0 - 3, 12, yb0 - 2, CHEESE[4])
    SI.jar(img, 20, yb0, 7, JAM); SI.jar(img, 27, yb0, 6, HONEY)
    ell(img, 11, yb1 - 3, 4.4, 3, BREAD, 1, 4); ell(img, 19, yb1 - 2, 3.6, 2.4, BREAD, 1, 4)
    for k in range(3):
        ball(img, 25 + k * 2, yb1 - 2, 1.8, CREAM, 1, 4)
    ell(img, 10, yb2 - 4, 4, 4, ramp('#2a1810', '#5a3a24', '#8a5c34', '#b8844c'), 1, 3)         # dzban
    fill(img, 8, yb2 - 9, 13, yb2 - 7, ramp('#2a1810', '#5a3a24', '#8a5c34', '#b8844c')[2])
    SI.jar(img, 19, yb2, 8, E['leaf']); SI.jar(img, 26, yb2, 6, JAM)
    # sznur kielbas i szynka przy gorze (wiszace z frontu)
    for hx in (8, 15, 22, 29):
        line(img, hx, 3, hx, 6, ROPE[2])
    for hx in (10, 24):
        ell(img, hx, 8, 3, 5, HAM, 1, 4)
    # firanka na dole
    for y in range(h - 14, h - 2):
        for x in range(4, w - 4):
            fo = int(1.4 * math.sin((x - 4) * .9))
            c = dither_pick(E['cloak'], .65 - (x / w) * .25 + (fo * .1), x, y, 1, 4)
            if y == h - 14:
                c = ROPE[3]
            px(img, x, y, c)
    return outline(img, W_)


# ---------------------------------------------------------------- lozko (puste / spi)
def farm_bed(frame=0, w=36, h=40):
    """Lozko farmera z patchworkowa kolderka. 0 puste, 1-2 spi: siwa glowa z zarostem na poduszce, kolderka unosi sie przy oddechu."""
    img = IN.bed(w, h).copy()
    rnd = random.Random(3)
    cols = [QUILT_B, QUILT_R, QUILT_G, B.CREAM]
    br = 0 if frame < 2 else 1                                  # oddech
    for y in range(18, h - 8):
        for x in range(2, w - 2):
            blk = ((x - 2) // 6 + ((y - 18) // 6) * 2) % 4
            rmp = cols[blk]
            v = .72 - (x - 2) / w * .3 - (y - 18) / 40 * .25
            c = dither_pick(rmp, v, x, y, 1, len(rmp) - 1)
            if y == 18:
                c = rmp[-1]
            if (x - 2) % 6 == 5 or (y - 18) % 6 == 5:
                c = rmp[0] if v < .5 else rmp[1]
            img[y, x] = c
    if frame:
        for y in range(11 - br, 18):                          # glowa na poduszce (przez krawedz poduszki)
            for x in range(11, w - 12):
                d = ((x + .5 - w / 2) / 6.6) ** 2 + ((y + .5 - 14.4) / 4.4) ** 2
                if d <= 1:
                    L = -.4 * (x - w / 2) / 6 - .5 * (y - 14.4) / 4 + .4
                    img[y, x] = dither_pick(ramp('#4a2630', '#7d3f3c', '#b5674f', '#dc9470', '#f2c098'), (L + .3) / 1.1, x, y, 1, 4)
        for x in range(12, w - 12):                           # siwe wlosy/czapka od brwi w gore
            for y in range(10 - br, 13):
                d = ((x + .5 - w / 2) / 6.8) ** 2 + ((y + .5 - 13.4) / 4.8) ** 2
                if d <= 1 and y < 13:
                    img[y, x] = GREY[3] if (x + y) % 3 else GREY[2]
        for x in range(14, w - 14):                           # zarost
            px(img, x, 17, GREY[2]); px(img, x + 1, 18, GREY[1])
        px(img, w // 2 - 2, 14, GREY[0]); px(img, w // 2 + 1, 14, GREY[0])      # zamkniete oczy
        # kolderka pod broda, ramie
        for y in range(18 - br, 21 - br):
            for x in range(4, w - 4):
                px(img, x, y, QUILT_B[4] if x < w // 2 else QUILT_B[3])
    # kapelusz na slupku
    ell(img, w - 4.5, 4, 5, 1.8, ramp('#3a2a14', '#6a4c20', '#a07a30', '#c8a448', '#e4c868'), 1, 4)
    fill(img, w - 8, 2, w - 3, 4, ramp('#3a2a14', '#6a4c20', '#a07a30', '#c8a448', '#e4c868')[3])
    return outline(img, W_)


# ---------------------------------------------------------------- pies, zasiek, worki, maselnica
def dog_sleep(frame=0, w=30, h=15):
    """Pies Bruk zwiniety przy piecu: bury, jasna pierś i lapy, glowa na lapach; 2 klatki oddechu."""
    img = canvas(w, h)
    br = frame % 2
    ell(img, 14, 9.2 - br * .4, 11.5, 5.4 + br * .5, DOGB, 1, 4)
    ell(img, 9, 8.6, 5.2, 3.6, DOGW, 1, 4)
    ell(img, 23.5, 9.6, 4.6, 3.8, DOGB, 1, 4)                                       # glowa
    ell(img, 26.5, 11, 3.2, 2.0, DOGW, 1, 4)                                          # pysk
    px(img, 29, 10, DOGB[0]); px(img, 28, 10, DOGB[0])                                # nos
    fill(img, 23, 8, 26, 9, DOGB[0])                                                  # zamkniete oko
    ell(img, 21.5, 6.2, 2.2, 2.8, DOGB, 0, 3)                                         # ucho
    for k in range(5):                                                                # ogon
        px(img, 2 + k, 11 + (k // 3), DOGB[3 - (k // 3)]); px(img, 2 + k, 12 + (k // 3), DOGB[1])
    fill(img, 14, 12, 22, 14, DOGW[2]); fill(img, 15, 12, 21, 13, DOGW[4])           # lapy
    return outline(img, DOGB)


def grain_bin(w=36, h=30):
    """Zasiek na zboze: drewniana skrzynia z klapa, widoczne ziarno pszenicy, drewniana lopatka."""
    img = canvas(w, h)
    for y in range(8, h):
        for x in range(1, w - 1):
            c = dither_pick(W_, .62 - (x / w) * .3 - (y - 8) * .006, x, y, 2, 4)
            if (y - 8) % 7 == 6: c = DARKW[2]
            if x in (3, w - 4): c = W_[1] if y % 3 else W_[4]
            if y == 8: c = W_[5]
            if y >= h - 1: c = DARKW[1]
            px(img, x, y, c)
    for y in range(1, 9):                                    # ziarno z gory
        for x in range(2, w - 2):
            t = (x - 2) / (w - 4)
            hh = 4 + int(2.6 * math.sin(t * math.pi))
            if y >= 8 - hh:
                px(img, x, y, dither_pick(WHEAT, .66 - t * .3 - (y - 2) * .03 + (hash((x, y)) % 4) * .03, x, y, 1, 4))
    for k in range(4):
        line(img, 4 + k * 8, 2, 5 + k * 8, 6, WHEAT[4])
    line(img, 25, 3, 31, 0, W_[3]); line(img, 26, 3, 32, 0, W_[2]); fill(img, 22, 2, 26, 4, W_[4])      # lopatka
    return outline(img, W_)


def seed_sacks(w=44, h=22):
    """Cztery otwarte worki z nasionami (pszenica, rzepa, marchew, kapusta), zawiniete brzegi, wiazane sznurkiem."""
    img = canvas(w, h)
    for i, (rmp, dots) in enumerate(((WHEAT, WHEAT[4]), (TURNIP, TURNIP[4]), (CARROT, CARROT[4]), (CABBAGE, CABBAGE[4]))):
        x0 = 1 + i * 11
        for y in range(6, h):
            for x in range(x0, x0 + 10):
                t = (x - x0) / 10
                c = dither_pick(STRAW, .66 - t * .3 - (y - 6) * .004, x, y, 1, 4)
                if (x - x0 + y // 3) % 4 == 0:
                    c = STRAW[2]
                if y >= h - 1: c = STRAW[0]
                px(img, x, y, c)
        for x in range(x0 + 1, x0 + 9):                      # nasiona wystaja ze srodka
            hh = 4 - abs(x - (x0 + 4.5)) * .5
            for yy in range(int(6 - hh), 7):
                px(img, x, yy, rmp[3 if (x + yy) % 3 else 4])
        fill(img, x0, 5, x0 + 10, 7, STRAW[4]); fill(img, x0, 5, x0 + 10, 6, STRAW[5])
        px(img, x0 + 2, 3, dots); px(img, x0 + 6, 2, dots)
    return outline(img, STRAW)


def churn(w=30, h=36):
    """Maselnica (wysoka beczulka z tloczkiem) i wiadro z woda; po bokach okute obreczami."""
    img = canvas(w, h)
    for y in range(8, h):                                    # maselnica
        half = 7 - (y - 8) * 0.05
        for x in range(int(9 - half), int(9 + half) + 1):
            t = (x - (9 - half)) / (2 * half)
            c = dither_pick(W_, .74 - t * .45, x, y, 1, 4)
            if (y - 8) in (4, 5, 22, 23):
                c = I[3] if t < .5 else I[1]
            if x == int(9 - half): c = W_[5]
            px(img, x, y, c)
    ell(img, 9, 8, 7, 2.4, W_, 1, 4)
    ell(img, 9, 7.6, 5, 1.4, CREAM, 1, 4)
    for y in range(0, 9):                                    # tloczek
        px(img, 9, y, W_[4]); px(img, 10, y, W_[2])
    fill(img, 7, 0, 13, 2, W_[3]); fill(img, 7, 0, 13, 1, W_[5])
    # wiadro z woda (prawa)
    wx = 21
    for y in range(20, h):
        half = 5 - (y - 20) * .08
        for x in range(int(wx - half), int(wx + half) + 1):
            t = (x - (wx - half)) / (2 * half)
            c = dither_pick(W_, .72 - t * .42, x, y, 1, 4)
            if y in (23, h - 3): c = I[3] if t < .5 else I[1]
            px(img, x, y, c)
    ell(img, wx, 20, 5, 1.8, ramp('#080e18', '#102030', '#1a3a50', '#2c5a70', '#4a8494'), 1, 4)
    line(img, wx - 5, 20, wx - 3, 14, I[3]); line(img, wx + 5, 20, wx + 3, 14, I[2]); line(img, wx - 3, 14, wx + 3, 14, I[4])
    return outline(img, W_)


# ---------------------------------------------------------------- podglad
def preview(out):
    from PIL import Image
    items = [('wall', farm_wall(False)), ('wall_lit', farm_wall(True))]
    items += [(f'stove{i}', farm_stove(i)) for i in range(4)]
    items += [('bench', farm_bench()), ('counter', farm_counter())]
    items += [(f'crate{s}', harvest_crate(s)) for s in range(4)]
    items += [('pantry', pantry())] + [(f'bed{i}', farm_bed(i)) for i in range(3)]
    items += [('dog0', dog_sleep(0)), ('dog1', dog_sleep(1)), ('bin', grain_bin()), ('seeds', seed_sacks()), ('churn', churn())]
    Wd = 520
    x = y = 4; rowh = 0
    sheet = np.zeros((900, Wd, 4), np.uint8)
    sheet[..., :3] = (58, 40, 40); sheet[..., 3] = 255
    for k in range(Wd // 16 + 1):
        for j in range(900 // 16 + 1):
            t = farm_floor_tile((k + j) % 4)
            sheet[j * 16:(j + 1) * 16, k * 16:(k + 1) * 16] = t[:min(16, 900 - j * 16), :min(16, Wd - k * 16)]
    for name, im in items:
        h, w = im.shape[:2]
        if x + w + 4 > Wd:
            x = 4; y += rowh + 6; rowh = 0
        m = im[..., 3] > 0
        sheet[y:y + h, x:x + w][m] = im[m]
        x += w + 6; rowh = max(rowh, h)
    sheet = sheet[:y + rowh + 6]
    Image.fromarray(sheet).resize((sheet.shape[1] * 3, sheet.shape[0] * 3), Image.NEAREST).save(out)
    print('ok', out)


if __name__ == '__main__':
    preview(sys.argv[1] if len(sys.argv) > 1 else '/tmp/farm_preview.png')
