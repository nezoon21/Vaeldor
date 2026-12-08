"""Wnetrze kuzni Brogana Tolka w Hollowmere: sciana, palenisko z zarem, kowadlo, miech, kadz do hartowania,
stojaki z bronia i zbroja, kamien szlifierski, lada, skrzynia z weglem (styl epic, STYLE.md).

Te same zasady co interior.py / shop_interior.py: swiatlo z lewej-gory, obrys z rampy, bez rzucanych cieni.
Klatki animowane wybiera gra (src/ui/forgefloor.js): palenisko 0-3 zar, 4-5 rozdmuchany; kowadlo 0 zimne, 1 z rozzarzona sztaba;
miech 0 otwarty, 1 polowa, 2 zamkniety; kamien 0-1. Podglad: python3 forge_interior.py [plik.png]
"""
import math
import random
import sys
import numpy as np
from epic import E, T
from lib import canvas, dither_pick, ramp
import buildings as B
import interior as IN
from shop_interior import px, fill, ball, ell, outline, W_, I, GD, DARKW, LEATHER

S_ = E['stone']
STEEL = ramp('#1c2030', '#3a4258', '#5e6a82', '#8c98b0', '#bcc6d8', '#e8eef8')
SOOT = ramp('#0a080e', '#16121a', '#241e28', '#362e38', '#4c4248', '#6a5e60')
EMBER = ramp('#2a0a08', '#5a1408', '#a02c10', '#d8541c', '#f08a2c')
COAL = ramp('#08060a', '#16101a', '#261c24', '#3c2e38', '#584a56')
HOT = ramp('#6a1a0a', '#b83a12', '#e8681c', '#ffa83a', '#ffd870', '#fff4b4')
WATER = ramp('#080e18', '#102030', '#1a3a50', '#2c5a70', '#4a8494')
RED2 = ramp('#2a0a14', '#601624', '#962a34', '#c04a44')
BRASS = GD
SPIDX = {tuple(c): i for i, c in enumerate(S_)}


def line(img, x0, y0, x1, y1, c, w=1):
    n = int(max(abs(x1 - x0), abs(y1 - y0)) * 2) + 1
    for k in range(n + 1):
        x = x0 + (x1 - x0) * k / n; y = y0 + (y1 - y0) * k / n
        for dx in range(w):
            px(img, int(round(x)) + dx, int(round(y)), c)


def light_lr(rmp, x, x0, x1, y, y0, y1, base=.55, lo=1, hi=None):
    """Kolor z rampy: jasniej z lewej-gory, ciemniej z prawej-dolu."""
    t = (x - x0) / max(1, x1 - x0); u = (y - y0) / max(1, y1 - y0)
    return dither_pick(rmp, base + .3 - t * .45 - u * .2, x, y, lo, hi)


# ---------------------------------------------------------------- sciana
def forge_wall(lit=False):
    """Tylna sciana 16 kafelkow: okopcony kamien, belka, szyna na narzedzia, podkowy, okno, tablica zamowien, fartuch."""
    W, H = 16 * T, 3 * T
    img = IN.back_wall(16, windows=(), shelves=(), board=None, sconces=(), lit=lit)
    B.stone_wall(img, 0, 5, W - 1, 28, 23, row_h=5)
    for y in range(5, 29):                                   # sadza: kamien ciemniejszy, wyzej jeszcze bardziej
        for x in range(W):
            c = tuple(img[y, x])
            if c in SPIDX:
                img[y, x] = S_[max(0, SPIDX[c] - (3 if y < 14 else 2))]
    B.shade(img, 0, 5, W - 1, 14, 1, fade='down')
    B.beam(img, 0, 0, W - 1, 4)
    for x in range(0, W, 64):
        B.beam(img, x, 5, x + 3, 28)
    B.window(img, 36, 9, 16, 14, lit, warm_day=False, shutters=False, box=False, panes=(2, 2))
    # szyna z narzedziami
    rx0, rx1, ry = 62, 134, 11
    for x in range(rx0, rx1):
        px(img, x, ry, W_[4]); px(img, x, ry + 1, W_[2]); px(img, x, ry + 2, DARKW[1])
    for tx, kind in ((68, 'hammer'), (80, 'tongs'), (92, 'tongs2'), (104, 'chisel'), (114, 'hammer2'), (125, 'file')):
        for k in range(3):
            px(img, tx, ry + 3 + k, I[2])
        y0 = ry + 6
        if kind in ('hammer', 'hammer2'):
            hw = 6 if kind == 'hammer' else 5
            for y in range(y0, y0 + 11):
                px(img, tx, y, W_[3]); px(img, tx + 1, y, W_[2])
            fill(img, tx - hw // 2 + 1, y0 + 9, tx - hw // 2 + 1 + hw, y0 + 13, STEEL[3])
            fill(img, tx - hw // 2 + 1, y0 + 9, tx - hw // 2 + 1 + hw, y0 + 10, STEEL[5])
            fill(img, tx - hw // 2 + 1, y0 + 12, tx - hw // 2 + 1 + hw, y0 + 13, STEEL[1])
        elif kind in ('tongs', 'tongs2'):
            sp = 3 if kind == 'tongs' else 5
            for y in range(y0, y0 + 16):
                t = (y - y0) / 15
                dx = int(t * t * sp)
                px(img, tx - dx, y, STEEL[4 if y % 4 else 3]); px(img, tx + 1 + dx, y, STEEL[2])
            px(img, tx, y0 + 3, STEEL[5]); px(img, tx + 1, y0 + 3, STEEL[1])
        elif kind == 'chisel':
            for y in range(y0, y0 + 13):
                px(img, tx, y, STEEL[4]); px(img, tx + 1, y, STEEL[2])
            fill(img, tx - 1, y0, tx + 3, y0 + 2, STEEL[3])
        else:
            for y in range(y0 + 2, y0 + 12):
                px(img, tx, y, STEEL[3]); px(img, tx + 1, y, STEEL[1] if y % 2 else STEEL[2])
            fill(img, tx - 1, y0, tx + 3, y0 + 3, W_[3]); fill(img, tx - 1, y0, tx + 3, y0 + 1, W_[5])
    # podkowy na gwozdziach
    for hx in (16, 66, 142, 148):
        for t in range(-5, 6):
            a = math.radians(t * 22)
            px(img, hx + int(round(4.4 * math.sin(a))), 12 + int(round(4.4 * math.cos(a))), STEEL[3] if t < 1 else STEEL[2])
        px(img, hx, 8, STEEL[5])
    # tablica zamowien (rama + kolki; metki dorysowuje gra); x w ramce = x pokoju - 16
    bx, by, bw, bh = 150, 8, 44, 19
    for y in range(by, by + bh):
        for x in range(bx, bx + bw):
            edge = y in (by, by + bh - 1) or x in (bx, bx + bw - 1)
            edge2 = y in (by + 1, by + bh - 2) or x in (bx + 1, bx + bw - 2)
            if edge:
                c = W_[5] if (y == by or x == bx) else W_[1]
            elif edge2:
                c = W_[3] if (y == by + 1 or x == bx + 1) else W_[2]
            else:
                c = dither_pick(DARKW, .55 - (y - by) * .01 + ((x * 7 + y * 5) % 4) * .02, x, y, 2, 4)
                if (x - bx) % 9 == 5 and y > by + 4:
                    c = DARKW[1]
            px(img, x, y, c)
    for kx in range(bx + 5, bx + bw - 3, 9):
        for ky in (by + 5, by + 13):
            px(img, kx, ky, I[4]); px(img, kx + 1, ky, I[2])
    # fartuch z grubej skory
    ax = 244
    for y in range(10, 24):
        for x in range(ax - 6, ax + 6):
            px(img, x, y, dither_pick(LEATHER, .6 - (x - ax) * .03 - (y - 10) * .012, x, y, 1, 4))
    fill(img, ax - 6, 10, ax + 6, 11, LEATHER[4])
    for x in range(ax - 6, ax + 6):
        px(img, x, 23, LEATHER[1])
    px(img, ax, 9, I[4]); px(img, ax - 1, 9, I[3])
    for yy in (14, 17, 20):
        for xx in range(ax - 4, ax + 5, 2):
            px(img, xx, yy, LEATHER[1])
    return img


# ---------------------------------------------------------------- palenisko
def hearth(frame=0):
    """Palenisko 64x80: okap z kominem w scianie, zloze zaru z plomieniami (klatki 0-3), rozdmuchane (4-5), dysza od miecha po prawej."""
    w, h = 64, 80
    img = canvas(w, h)
    bright = frame >= 4
    rnd = random.Random(frame * 13 + 7)
    B.stone_wall(img, 18, 0, 45, 22, 31, row_h=5)
    hood = canvas(w, h)
    B.stone_wall(hood, 0, 22, 63, 45, 41, row_h=5)
    for y in range(22, 46):                                  # okap zwezajacy sie ku gorze, kamienne ciosy
        t = (y - 22) / 23
        x0, x1 = int(18 - t * 17), int(45 + t * 17)
        for x in range(x0, x1 + 1):
            c = tuple(hood[y, x])
            i = SPIDX.get(c, 3)
            img[y, x] = S_[max(1, min(5, i - (1 if x > 34 else 0)))]
    for xs in (22, 40):                                      # zelazne obreczki okapu
        for y in range(23, 45):
            t = (y - 22) / 23
            xx = int(xs - (xs - 32) * 0 + (-1 if xs < 32 else 1) * t * 15 + (3 if xs < 32 else -3) * (1 - t))
            px(img, xx, y, I[3]); px(img, xx + 1, y, I[2])
    for x in range(1, 63):                                   # zelazna listwa okapu
        px(img, x, 45, I[4] if x < 30 else I[3]); px(img, x, 46, I[2]); px(img, x, 47, I[1])
    for x in range(4, 62, 8):
        px(img, x, 46, STEEL[5] if x < 30 else STEEL[3])
    B.stone_wall(img, 2, 49, 61, h - 1, 17, row_h=5)         # korpus
    for y in range(49, h):
        for x in range(2, 62):
            c = tuple(img[y, x])
            if c in SPIDX and x > 36:
                img[y, x] = S_[max(0, SPIDX[c] - 1)]
    # zloze zaru
    bx0, bx1, by0, by1 = 6, 56, 49, 61
    for y in range(by0 - 3, by1):
        for x in range(bx0 - 1, bx1 + 1):
            px(img, x, y, COAL[1] if y < by0 else COAL[0])
    for y in range(by0, by1):
        for x in range(bx0, bx1):
            dx = (x - 30) / 25; dy = (y - 55) / 6
            r = math.sqrt(dx * dx + dy * dy)
            noise = (x * 5 + y * 11 + frame * 3) % 7
            if r > 1.0:
                c = COAL[2 + (x + y) % 2]
            else:
                v = (1 - r) * (1.25 if bright else .95) + (noise - 3) * .06
                if v > .75 + (0 if bright else .12):
                    c = GD[3]
                elif v > .5:
                    c = GD[2]
                elif v > .3:
                    c = EMBER[4]
                elif v > .12:
                    c = EMBER[3]
                else:
                    c = EMBER[2] if noise < 4 else COAL[4]
            px(img, x, y, c)
    for k in range(10):                                      # bryly wegla na zarze
        cx = rnd.randrange(bx0 + 3, bx1 - 3); cy = rnd.randrange(by0 + 1, by1 - 1)
        for dx, dy, c in ((0, 0, COAL[3]), (1, 0, COAL[2]), (0, 1, COAL[1]), (-1, 0, EMBER[4]), (1, 1, COAL[0])):
            if (cx + dx - 30) ** 2 / 625 + (cy + dy - 55) ** 2 / 36 < 1.1:
                px(img, cx + dx, cy + dy, c)
    ntongue = 9 if bright else 6                             # plomienie
    for k in range(ntongue):
        fx = 10 + k * (44 / max(1, ntongue - 1)) + rnd.uniform(-2, 2)
        hgt = (11 + rnd.randrange(0, 7)) * (1.5 if bright else 1)
        sway = rnd.uniform(-1.6, 1.6)
        for i in range(int(hgt)):
            y = int(56 - i)
            t = i / hgt
            half = max(0, (3.0 if bright else 2.4) * (1 - t ** 1.3))
            cxx = fx + sway * t * 2.4
            for x in range(int(cxx - half), int(cxx + half) + 1):
                core = abs(x - cxx) < half * .5 and t < .62
                c = GD[3] if core else (GD[2] if t < .78 else EMBER[4])
                if bright and core and t < .35:
                    c = HOT[5]
                px(img, x, y, c)
    for _ in range(5 if bright else 3):
        px(img, rnd.randrange(14, 50), rnd.randrange(30, 48), GD[3])
    ax0, ax1, ay0, ay1 = 12, 40, 66, h - 2                   # popielnik
    for y in range(ay0, ay1 + 1):
        for x in range(ax0, ax1 + 1):
            ar = ((x - 26) / 14) ** 2 + (max(0, ay0 + 4 - y) / 5) ** 2
            if y < ay0 + 4 and ar > 1:
                continue
            c = EMBER[0] if y < ay1 - 4 else EMBER[1]
            if y >= ay1 - 2:
                c = EMBER[3] if (x + frame) % 3 else GD[2]
            px(img, x, y, c)
    for x in range(ax0 + 3, ax1, 4):
        for y in range(ay0 + 1, ay1 - 2):
            px(img, x, y, I[2] if y % 3 else I[3])
    for x in range(0, 9):                                    # dysza od miecha: rura z lewej, kolanko w gore do zloza
        for y, c in ((70, STEEL[4]), (71, STEEL[3]), (72, STEEL[1])):
            px(img, x, y, c)
    for y in range(57, 73):
        px(img, 7, y, STEEL[4]); px(img, 8, y, STEEL[3]); px(img, 9, y, STEEL[1])
    fill(img, 3, 68, 5, 75, I[3]); fill(img, 3, 68, 4, 75, I[4])
    fill(img, 6, 56, 11, 59, STEEL[3]); fill(img, 6, 56, 11, 57, STEEL[5])
    return outline(img, S_)


# ---------------------------------------------------------------- kowadlo, kadz, miech, kamien
def anvil(hot=False):
    """Kowadlo na pniu 32x30: rog z lewej, twarz z prawej; klatka 1: rozzarzona sztaba na twarzy (swiecaca)."""
    w, h = 32, 30
    img = canvas(w, h)
    for y in range(17, 30):                                  # pien
        t = (y - 17) / 12
        x0, x1 = int(8 - t), int(24 + t)
        for x in range(x0, x1 + 1):
            c = light_lr(W_, x, x0, x1, y, 17, 30, .5, 1, 4)
            if (x * 3 + y // 3 * 7) % 11 == 0:
                c = W_[2]
            if y in (22, 27):
                c = I[3] if x < 15 else I[2]
            px(img, x, y, c)
    for x in range(8, 25):
        px(img, x, 17, W_[5] if x < 16 else W_[3])
    fill(img, 9, 15, 23, 18, STEEL[2]); fill(img, 9, 15, 23, 16, STEEL[4])
    fill(img, 12, 10, 21, 15, STEEL[2]); fill(img, 12, 10, 14, 15, STEEL[3]); fill(img, 20, 10, 21, 15, STEEL[1])
    fill(img, 5, 6, 29, 10, STEEL[3]); fill(img, 5, 6, 29, 7, STEEL[5]); fill(img, 5, 9, 29, 10, STEEL[1])
    px(img, 26, 8, STEEL[1]); px(img, 27, 8, STEEL[1])
    for i in range(0, 6):                                    # rog: zwezajacy sie szpic
        y0 = 6 + (1 if i < 2 else 0); y1 = 10 - (1 if i < 3 else 0)
        fill(img, i, y0, i + 1, y1, STEEL[4] if i % 2 == 0 else STEEL[3])
    px(img, 1, 6, STEEL[5]); px(img, 2, 6, STEEL[5])
    for x in range(12, 22):
        px(img, x, 14, STEEL[1])
    if hot:
        for x in range(10, 22):
            c = HOT[5] if 3 < x - 10 < 7 else GD[3] if (x - 10) < 8 else GD[2]
            px(img, x, 5, c); px(img, x, 4, GD[2] if x % 2 else EMBER[4]); px(img, x, 6, GD[3])
        for sx, sy in ((8, 3), (23, 4), (15, 2), (19, 1)):
            px(img, sx, sy, GD[3])
    return outline(img, I)


def tub():
    """Kadz do hartowania 28x28: beczka z zelaznymi obreczami, ciemna woda z odbiciem zaru."""
    w, h = 28, 28
    img = canvas(w, h)
    cx = 14
    for y in range(8, 28):
        half = 11 + (y - 8) / 19 * 1.2
        for x in range(int(cx - half), int(cx + half) + 1):
            c = light_lr(W_, x, cx - half, cx + half, y, 8, 28, .55, 1, 5)
            if int(x - (cx - half)) % 5 == 4:
                c = DARKW[2]
            if y in (12, 13, 23, 24):
                c = (I[4] if x < cx else I[2]) if y in (12, 23) else I[1]
            px(img, x, y, c)
    ell(img, cx, 9, 12.4, 5.0, W_, 2, 5)
    for y in range(4, 14):
        for x in range(1, 28):
            dx, dy = (x + .5 - cx) / 10.6, (y + .5 - 9) / 3.6
            if dx * dx + dy * dy <= 1:
                c = dither_pick(WATER, .3 + .08 * math.sin(x * .9 + y) - dy * .08, x, y, 0, 3)
                if dx > .35 and dy < .2 and (x + y) % 2 == 0:
                    c = EMBER[2]
                px(img, x, y, c)
    for k in range(6):
        px(img, 6 + k * 3, 7 + (k * 5) % 3, WATER[4])
    return outline(img, W_)


def bellows(frame=0):
    """Miech 36x44 na kozlach: deska dolna, gorna na zawiasie (0 otwarty, 1 polowa, 2 zamkniety), skorzane faldy, dysza po lewej."""
    w, h = 36, 44
    img = canvas(w, h)
    free = (14, 8, 0)[frame]
    by, hx, ex = 34, 6, 32
    for x0 in (7, 26):
        fill(img, x0, by + 5, x0 + 4, h, W_[2]); fill(img, x0, by + 5, x0 + 1, h, W_[4])
    fill(img, 5, by + 7, 31, by + 9, W_[1]); fill(img, 5, by + 7, 31, by + 8, W_[3])
    fill(img, 4, by, 33, by + 5, W_[3]); fill(img, 4, by, 33, by + 1, W_[5]); fill(img, 4, by + 4, 33, by + 5, W_[1])
    for x in range(hx, ex):                                  # skorzane faldy
        ytop = by - free * (x - hx) / (ex - hx)
        for y in range(int(ytop), by):
            c = light_lr(LEATHER, x, hx, ex, y, 0, by, .7, 2, 4)
            ph = (x - hx) % 6
            if ph == 0:
                c = LEATHER[0]
            elif ph == 1:
                c = LEATHER[1]
            elif ph == 2 and y > ytop + 1:
                c = LEATHER[4]
            px(img, x, y, c)
    for x in range(hx - 2, ex + 3):                          # gorna deska
        ytop = int(round(by - free * (x - hx) / (ex - hx))) - 4
        for k, c in enumerate((W_[5], W_[4], W_[3], W_[1])):
            px(img, x, ytop + k, c)
    for x in (hx + 2, 18, ex - 2):
        px(img, x, int(round(by - free * (x - hx) / (ex - hx))) - 3, STEEL[5])
    for y in (by - 3, by - 2, by - 1):                       # dysza
        for x in range(0, hx + 2):
            px(img, x, y, STEEL[4] if y == by - 3 else STEEL[3] if y == by - 2 else STEEL[1])
    fill(img, hx + 1, by - 6, hx + 3, by, I[3])
    return outline(img, W_)


def grindstone(frame=0):
    """Kamien szlifierski 32x34: drewniana rama z korytem, kolo z kamienia, korba po prawej."""
    w, h = 32, 34
    img = canvas(w, h)
    for x0 in (5, 23):
        fill(img, x0, 22, x0 + 4, h, W_[2]); fill(img, x0, 22, x0 + 1, h, W_[4])
    fill(img, 4, 26, 28, 30, W_[3]); fill(img, 4, 26, 28, 27, W_[5]); fill(img, 4, 29, 28, 30, W_[1])
    for x in range(7, 26):
        px(img, x, 27, WATER[3]); px(img, x, 28, WATER[2])
    cx, cy, r = 16, 16, 10.5
    for y in range(int(cy - r) - 1, int(cy + r) + 2):
        for x in range(int(cx - r) - 1, int(cx + r) + 2):
            d = math.hypot(x + .5 - cx, y + .5 - cy)
            if d > r:
                continue
            L = -.5 * (x + .5 - cx) / r - .6 * (y + .5 - cy) / r + .5
            c = dither_pick(S_, .2 + L * .5, x, y, 1, 4)
            if d < 2.6:
                c = I[3] if d > 1.2 else I[4]
            elif (x * 5 + y * 3) % 7 == 0:
                c = S_[max(2, SPIDX.get(tuple(c), 3) - 1)]
            px(img, x, y, c)
    a = math.radians(frame * 30 + 15)
    for k in range(4, 10):
        px(img, int(cx + k * math.cos(a)), int(cy + k * math.sin(a)), S_[1])
    line(img, 27, 16, 30, 16, I[3])
    line(img, 30, 16, 30, 10 + frame * 3, I[3])
    fill(img, 29, 8 + frame * 3, 32, 11 + frame * 3, W_[4])
    return outline(img, W_)


# ---------------------------------------------------------------- stojaki
def _sword(img, x, ytop, ybot, kind=0):
    wd = 3 if kind != 2 else 4
    for y in range(ytop, ybot):
        for dx in range(wd):
            px(img, x + dx - 1, y, STEEL[5] if dx == 0 else STEEL[3] if dx < wd - 1 else STEEL[2])
    px(img, x, ytop - 1, STEEL[5]); px(img, x + 1, ytop - 1, STEEL[3])
    fill(img, x - 3, ybot, x + 5, ybot + 2, BRASS[2]); fill(img, x - 3, ybot, x + 5, ybot + 1, BRASS[3])
    for y in range(ybot + 2, ybot + 7):
        px(img, x, y, LEATHER[3]); px(img, x + 1, y, LEATHER[2])
    ball(img, x + 1, ybot + 8, 1.7, BRASS, 1, 3)


def _axe(img, x, ytop, ybot):
    for y in range(ytop, ybot):
        px(img, x, y, W_[4]); px(img, x + 1, y, W_[2])
    for k in range(8):
        wd = int(5 * math.sin(math.pi * (k + .5) / 8)) + 1
        for dx in range(wd):
            px(img, x - dx, ytop + 1 + k, STEEL[5] if dx == wd - 1 else STEEL[3])


def weapon_rack(w=44, h=48):
    """Stojak 44x48 na miecze i topor: dwa slupki, dwie poprzeczki, 4 bronie."""
    img = canvas(w, h)
    for x0 in (2, w - 6):
        fill(img, x0, 4, x0 + 4, h, W_[3]); fill(img, x0, 4, x0 + 1, h, W_[5]); fill(img, x0 + 3, 4, x0 + 4, h, W_[1])
        fill(img, x0 - 1, 2, x0 + 5, 5, W_[4])
    for y0 in (12, 30):
        fill(img, 2, y0, w - 2, y0 + 3, W_[2]); fill(img, 2, y0, w - 2, y0 + 1, W_[5]); fill(img, 2, y0 + 2, w - 2, y0 + 3, W_[1])
    for sx, kind in ((9, 0), (16, 2), (23, 0), (30, 1)):
        if kind == 1:
            _axe(img, sx + 1, 3, 30)
        else:
            _sword(img, sx, 3, 28, kind)
    fill(img, 3, h - 5, w - 3, h - 2, W_[1])
    return outline(img, W_)


def pole_rack(w=44, h=56):
    """Stojak z drzewcowymi i tarczami: trzy drzewca z grotami, dwie tarcze okragle."""
    img = canvas(w, h)
    for x0 in (2, w - 6):
        fill(img, x0, 14, x0 + 4, h, W_[3]); fill(img, x0, 14, x0 + 1, h, W_[5]); fill(img, x0 + 3, 14, x0 + 4, h, W_[1])
    for y0 in (22, 34):
        fill(img, 2, y0, w - 2, y0 + 3, W_[2]); fill(img, 2, y0, w - 2, y0 + 1, W_[5]); fill(img, 2, y0 + 2, w - 2, y0 + 3, W_[1])
    for sx, ht in ((11, 0), (22, 4), (33, 0)):
        for y in range(ht + 8, h - 3):
            px(img, sx, y, W_[4]); px(img, sx + 1, y, W_[2])
        for k in range(9):
            wd = max(1, int(3.2 * math.sin(math.pi * (k + 1) / 10)) + 1)
            for dx in range(-wd + 1, wd + 1):
                px(img, sx + dx, ht + 8 - k, STEEL[5] if dx < 0 else STEEL[3] if dx == 0 else STEEL[2])
        fill(img, sx - 1, ht + 9, sx + 3, ht + 10, BRASS[2])
    for sx in (15, 31):
        ball(img, sx, 41, 7.2, W_, 2, 5)
        for a in range(0, 360, 6):
            px(img, int(sx + 7.0 * math.cos(math.radians(a))), int(41 + 7.0 * math.sin(math.radians(a))), STEEL[3] if a < 200 else STEEL[2])
        ball(img, sx, 41, 2.0, STEEL, 2, 5)
        for k in (-5, 5):
            px(img, sx + k, 41, STEEL[1]); px(img, sx, 41 + k, STEEL[1])
    fill(img, 3, h - 5, w - 3, h - 2, W_[1])
    return outline(img, W_)


def armor_stand(w=30, h=56):
    """Manekin 30x56 z kolczuga, napiersnikiem i helmem."""
    img = canvas(w, h)
    cx = 15
    fill(img, cx - 1, 24, cx + 1, h - 4, W_[3]); fill(img, cx - 1, 24, cx, h - 4, W_[5])
    fill(img, cx - 9, h - 4, cx + 10, h - 1, W_[2]); fill(img, cx - 9, h - 4, cx + 10, h - 3, W_[4])
    fill(img, 2, 15, w - 2, 18, W_[3]); fill(img, 2, 15, w - 2, 16, W_[5])
    for y in range(17, 44):
        t = (y - 17) / 27
        half = int(9 - abs(t - .1) * 2 + (0 if y < 38 else -2))
        ex = 4 if y < 26 else 0
        for x in range(cx - half - ex, cx + half + 1 + ex):
            v = .62 - (x - cx) * .02 - t * .25
            px(img, x, y, dither_pick(STEEL, v + (.08 if (x + y) % 2 == 0 else -.04), x, y, 1, 4))
    for x in range(cx - 4, cx + 5):
        px(img, x, 17, COAL[1]); px(img, x, 18, COAL[1] if abs(x - cx) < 3 else STEEL[2])
    fill(img, cx - 8, 36, cx + 9, 38, LEATHER[3]); fill(img, cx - 8, 36, cx + 9, 37, LEATHER[4])
    px(img, cx, 37, BRASS[3]); px(img, cx + 1, 37, BRASS[2])
    for y in range(26, 36):
        for x in range(cx - 5, cx + 6):
            px(img, x, y, light_lr(STEEL, x, cx - 5, cx + 5, y, 26, 36, .6, 1, 5))
        px(img, cx, y, STEEL[1])
    px(img, cx - 3, 28, STEEL[5]); px(img, cx + 3, 28, STEEL[3])
    for y in range(2, 15):                                   # helm
        t = (y - 2) / 12
        half = int(5.6 * math.sin(math.pi * min(1, (t + .12) * .95)) + 1)
        for x in range(cx - half, cx + half + 1):
            px(img, x, y, light_lr(STEEL, x, cx - half, cx + half, y, 2, 15, .62, 1, 5))
    for y in range(7, 12):
        px(img, cx - 1, y, COAL[0])
        if y < 10:
            px(img, cx, y, COAL[0])
    fill(img, cx - 5, 6, cx + 6, 7, COAL[1])
    px(img, cx, 1, RED2[3]); px(img, cx, 0, RED2[2]); px(img, cx + 1, 1, RED2[1])
    return outline(img, STEEL)


# ---------------------------------------------------------------- lada i drobiazgi
def counter(w=96, h=30):
    """Lada 96x48: blat z zelaznymi klamrami; na blacie sztaby, szczypce z mlotkiem, ksiega zamowien z piorem, nozyk w trakcie wykanczania."""
    top = 9
    base = canvas(w, h)
    for y in range(h):
        for x in range(w):
            if y < top:
                t = x / w
                c = W_[5] if y == 1 and t < .8 else dither_pick(W_, .7 - t * .25 - y * .02, x, y, 3, 5)
                if y == 0:
                    c = W_[4]
                if y == top - 1:
                    c = W_[2]
                if y in (3, 4) and x % 24 in (3, 4):
                    c = I[3]
            elif y == top:
                c = W_[1]
            else:
                c = dither_pick(DARKW, .6 - (x / w) * .2 - (y - top) * .008, x, y, 2, 5)
                if x % 8 == 7:
                    c = DARKW[1]
                if y in (top + 3, h - 5):
                    c = I[3] if x % 2 else I[2]
                if y >= h - 2:
                    c = DARKW[1]
            base[y, x] = c
    full = canvas(w, h + 18)
    full[18:] = base
    for x, y in ((6, 14), (8, 11), (11, 14)):
        fill(full, x, y, x + 12, y + 3, STEEL[3]); fill(full, x, y, x + 12, y + 1, STEEL[5]); fill(full, x, y + 2, x + 12, y + 3, STEEL[1])
    line(full, 28, 22, 46, 16, STEEL[3], 1); line(full, 28, 17, 46, 22, STEEL[4], 1)
    fill(full, 36, 18, 38, 21, I[4])
    line(full, 50, 24, 62, 16, W_[4], 2)
    fill(full, 60, 12, 67, 17, STEEL[3]); fill(full, 60, 12, 67, 13, STEEL[5]); fill(full, 60, 16, 67, 17, STEEL[1])
    bx = 70
    fill(full, bx, 15, bx + 13, 24, LEATHER[3]); fill(full, bx, 15, bx + 13, 16, LEATHER[4])
    fill(full, bx + 1, 17, bx + 12, 23, B.CREAM[3]); fill(full, bx + 6, 17, bx + 7, 23, B.CREAM[1])
    for k in range(3):
        fill(full, bx + 2, 18 + k * 2, bx + 5, 19 + k * 2, B.CREAM[1]); fill(full, bx + 8, 18 + k * 2, bx + 11, 19 + k * 2, B.CREAM[1])
    for i in range(7):
        px(full, bx + 14 + i // 2, 13 + (6 - i) // 3, B.CREAM[4] if i % 2 else B.CREAM[3])
    fill(full, bx + 14, 19, bx + 17, 24, I[2]); fill(full, bx + 14, 19, bx + 15, 24, I[3])
    fill(full, 85, 20, 95, 22, STEEL[4]); fill(full, 85, 20, 95, 21, STEEL[5]); fill(full, 85, 22, 91, 23, STEEL[2])
    return outline(full, W_)


def coal_bin(w=30, h=24):
    """Skrzynia z weglem 30x24: drewniana, pelna czarnych bryl z polyskiem."""
    img = canvas(w, h)
    rnd = random.Random(3)
    for y in range(8, h):
        for x in range(1, w - 1):
            c = light_lr(W_, x, 1, w - 2, y, 8, h, .5, 1, 4)
            if x in (3, 4) or x in (w - 5, w - 4):
                c = DARKW[2]
            if y in (11, h - 4):
                c = DARKW[1]
            px(img, x, y, c)
    for x in range(1, w - 1):
        px(img, x, 8, W_[5] if x < w // 2 else W_[3])
    for k in range(40):
        cx = rnd.randrange(3, w - 4); cy = rnd.randrange(1, 9)
        sz = rnd.choice((2, 3, 3, 4))
        for dy in range(sz):
            for dx in range(sz + (1 if k % 2 else 0)):
                px(img, cx + dx, cy + dy, COAL[3] if dy == 0 and dx < sz - 1 else COAL[1] if dy == sz - 1 or dx == sz - 1 else COAL[2])
        px(img, cx, cy, COAL[4])
    return outline(img, W_)


def ingots(w=26, h=16):
    """Stos sztab zelaza 26x16 (piramida 4+3+2)."""
    img = canvas(w, h)
    for n, y in ((4, 12), (3, 8), (2, 4)):
        x0 = (w - (n * 6 + 1)) // 2
        for i in range(n):
            x = x0 + i * 6
            fill(img, x, y, x + 6, y + 4, STEEL[2]); fill(img, x, y, x + 6, y + 1, STEEL[4])
            fill(img, x, y + 3, x + 6, y + 4, STEEL[1]); fill(img, x + 5, y, x + 6, y + 4, STEEL[2])
    return outline(img, STEEL)


def soot_patch(w=44, h=18):
    """Plamy sadzy i okalin pod kowadlem (plaski dekor, alfa 0/255)."""
    img = canvas(w, h)
    for y in range(h):
        for x in range(w):
            d = ((x - w / 2) / (w / 2)) ** 2 + ((y - h / 2) / (h / 2)) ** 2
            if d < 1 and ((x * 7 + y * 13) % 5) / 5 + d < .95:
                img[y, x] = SOOT[1 if d > .5 else 0]
    rnd = random.Random(9)
    for _ in range(16):
        x = rnd.randrange(6, w - 6); y = rnd.randrange(4, h - 4)
        img[y, x] = EMBER[2] if rnd.random() < .35 else SOOT[3]
    return img


def forge_floor_tile(seed):
    """Plyty podlogi 16x16 (okopcony kamien): dwa rzedy ciosow przesuniete, ciemne fugi, plamy sadzy."""
    rnd = random.Random(seed * 3 + 1)
    img = canvas(T, T)
    cut = rnd.choice((5, 7, 9))
    for y in range(T):
        for x in range(T):
            row = 0 if y <= cut else 1
            sh = 0 if row == 0 else 4
            cell = ((x + sh) % T) // 8
            top = 0 if row == 0 else cut + 1
            base = 1 + (cell + row + seed) % 2
            c = S_[base]
            if y in (cut, T - 1) or (x + sh) % 8 == 7:
                c = S_[0]
            elif y == top:
                c = S_[base + 1]
            elif (x * 5 + y * 3 + seed * 7) % 11 == 0:
                c = S_[max(0, base - 1)]
            if (x * 3 + y * 5 + seed) % 17 == 0:
                c = SOOT[2]
            img[y, x] = c
    return img


# ---------------------------------------------------------------- podglad
def preview(out):
    from PIL import Image
    items = [('hearth0', hearth(0)), ('hearth4', hearth(4)), ('anvil', anvil(False)), ('anvil_h', anvil(True)), ('tub', tub()),
             ('bell0', bellows(0)), ('bell1', bellows(1)), ('bell2', bellows(2)), ('grind0', grindstone(0)), ('grind1', grindstone(1)),
             ('wrack', weapon_rack()), ('prack', pole_rack()), ('armor', armor_stand()), ('coal', coal_bin()), ('ingots', ingots()),
             ('counter', counter())]
    wall = forge_wall(True)
    sheet = np.zeros((48 + 4 + 84 * 3, 300, 4), np.uint8)
    sheet[..., :3] = (60, 70, 50); sheet[..., 3] = 255

    def paste(img, x, y):
        m = img[..., 3] > 0
        h, w = img.shape[:2]
        sheet[y:y + h, x:x + w][m] = img[m]
    paste(wall[:, :300], 0, 0)
    x, y = 2, 54
    for name, im in items:
        if x + im.shape[1] > 298:
            x = 2; y += 84
        if y + im.shape[0] > sheet.shape[0]:
            break
        paste(im, x, y); x += im.shape[1] + 4
    Image.fromarray(sheet).resize((sheet.shape[1] * 4, sheet.shape[0] * 4), Image.NEAREST).save(out)


if __name__ == '__main__':
    preview(sys.argv[1] if len(sys.argv) > 1 else '/tmp/forge_preview.png')
    print('ok')
