"""Pietro tawerny: zestaw sprite'ow dla dwoch koncepcji (A = korytarz z pokojami, B = poddasze).
Styl i paleta jak interior.py (STYLE.md). Podglad/makiety: upper_mock.py."""
import math
import random
import numpy as np
from epic import E, T
from lib import canvas, dither_pick, selective_outline, ramp
import buildings as B
import interior as IN

W_, S, P, I, GD, GL = E['wood'], E['stone'], E['plaster'], E['iron'], E['gold'], E['glass']
DARKW, CLOTH, CREAM = IN.DARKW, E['cloak'], B.CREAM
RED = E['roof']
GRN = E['leaf']
BLUEC = E['cloak'][:0] or ramp('#141a30', '#222c54', '#32448a', '#4a64b8', '#7c96dc')   # granat (kolderka)
STRAW = ramp('#4a3418', '#7a5a24', '#a8822f', '#cfa944', '#ecd278')
BRASS = GD


def px(img, x, y, c):
    if 0 <= y < img.shape[0] and 0 <= x < img.shape[1]:
        img[y, x] = c


def rect(img, x0, y0, x1, y1, c):
    B.rect(img, x0, y0, x1, y1, c)


def ol(img, rmp=W_):
    return IN.outline(img, rmp)


def vbox(img, x0, y0, x1, y1, rmp, top=2, seed=0, boards=0):
    """Bryla od frontu: jasna gorna krawedz, swiatlo z lewej, cien z prawej; boards = szerokosc deski (pionowe fugi)."""
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            ty, tx = y - y0, x - x0
            if ty < top:
                c = rmp[min(len(rmp) - 1, 5)]
            elif x == x0:
                c = rmp[4]
            elif x == x1:
                c = rmp[1]
            elif boards and tx % boards == 0:
                c = rmp[1]
            else:
                v = .66 - tx / max(1, x1 - x0) * .3 - ty / max(1, y1 - y0) * .16
                c = dither_pick(rmp, v, x, y, 2, 5)
            if y == y1:
                c = rmp[1]
            img[y, x] = c


def ellipse(img, cx, cy, rx, ry, fn):
    for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
        for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
            d = ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2
            if d <= 1:
                c = fn(x, y, d)
                if c is not None:
                    px(img, x, y, c)


def flame(img, x, y):
    px(img, x, y, GD[3]); px(img, x, y - 1, GD[3]); px(img, x, y - 2, GD[2]); px(img, x + 1, y, GD[2])


def candle(img, x, y, h=4, lit=True):
    for k in range(h):
        px(img, x, y - k, CREAM[4]); px(img, x + 1, y - k, CREAM[2])
    if lit:
        flame(img, x, y - h - 1)


DIG = {'1': '010 110 010 010 111', '2': '110 001 010 100 111', '3': '110 001 010 001 110', '4': '101 101 111 001 001',
       '5': '111 100 110 001 110', '6': '011 100 111 101 111'}


def digit(img, x, y, ch, c):
    for j, row in enumerate(DIG[ch].split()):
        for i, b in enumerate(row):
            if b == '1':
                px(img, x + i, y + j, c)


# ================================================================= wspolne sciany/kafelki

def part_front(seed=0, lit=False):
    """Kafelek przegrody od frontu (korytarz): okap z desek na gorze, tynk ze slupkami, boazeria."""
    img = canvas(T, T)
    for y in range(T):
        for x in range(T):
            if y < 3:
                c = W_[4] if y == 0 else W_[3] if y == 1 else W_[1]
            elif y < 9:
                c = P[max(0, [1, 2, 2, 1, 2, 2][y - 3] - 1)] if (x * 5 + y * 3 + seed) % 11 else P[1]
                c = P[2] if x < 8 else P[1]
                if y == 3:
                    c = P[0]
            elif y == 9:
                c = W_[4]
            elif y < 15:
                c = W_[2] if x % 6 != 5 else DARKW[2]
                if x % 6 == 0:
                    c = W_[3]
            else:
                c = W_[1]
            img[y, x] = c
    return img


def part_top(seed=0):
    """Gorna krawedz cienkiej przegrody: deski."""
    img = canvas(T, T)
    for y in range(T):
        for x in range(T):
            c = W_[4] if y in (0, 7) else W_[3]
            if x % 8 == 0 or y in (3, 11):
                c = W_[2]
            if y in (6, 15):
                c = W_[1]
            if y < 7 and (x * 3 + y + seed) % 11 == 0:
                c = W_[2]
            img[y, x] = c
    return img


def void_tile(seed=0):
    """Dol galerii: ciemna sala w dole, plamki swiec."""
    rnd = random.Random(seed)
    img = canvas(T, T)
    for y in range(T):
        for x in range(T):
            v = .2 + .35 * (y / T) + rnd.random() * .05
            img[y, x] = dither_pick(DARKW, v, x, y, 0, 3)
    for _ in range(2):
        x, y = rnd.randrange(2, 14), rnd.randrange(6, 15)
        img[y, x] = GD[1]
        if rnd.random() < .5:
            img[y - 1, x] = GD[2]
    return img


# ================================================================= ozdoby na scianach (rysowane na back_wall)

def picture(img, x, y, w, h, kind):
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            img[yy, xx] = GD[1] if xx in (x, x + w - 1) or yy in (y, y + h - 1) else DARKW[1]
    for xx in range(x + 1, x + w - 1):
        img[y, xx] = GD[2]
    ix0, iy0, ix1, iy1 = x + 2, y + 2, x + w - 3, y + h - 3
    for yy in range(iy0, iy1 + 1):
        for xx in range(ix0, ix1 + 1):
            t = (yy - iy0) / max(1, iy1 - iy0)
            if kind == 'land':
                img[yy, xx] = dither_pick(GL, .85 - t * .5, xx, yy, 1, 4) if t < .55 else dither_pick(GRN, .5 - (t - .5) * .5, xx, yy, 1, 4)
                if t > .3 and abs(xx - (ix0 + (ix1 - ix0) * .35)) < (t - .25) * 9:
                    img[yy, xx] = S[3] if xx < ix0 + (ix1 - ix0) * .35 else S[1]
            elif kind == 'port':
                img[yy, xx] = DARKW[2]
                cx = (ix0 + ix1) / 2
                if ((xx - cx) / 3.2) ** 2 + ((yy - iy0 - 3) / 3.6) ** 2 <= 1:
                    img[yy, xx] = E['skin'][3] if xx < cx else E['skin'][2]
                elif yy > iy0 + 6 and abs(xx - cx) < 5 - (yy - iy0 - 6) * .1:
                    img[yy, xx] = CLOTH[2] if xx < cx else CLOTH[1]
            elif kind == 'map':
                img[yy, xx] = CREAM[3] if (xx + yy) % 5 else CREAM[2]
                if (xx * 7 + yy * 3) % 13 == 0:
                    img[yy, xx] = W_[3]
    if kind == 'map':
        for k in range(min(iy1 - iy0, ix1 - ix0) - 2):
            px(img, ix0 + 1 + k, iy0 + 1 + (k * 3 // 4), RED[3])


def hook_rack(img, x, y, items=('cloak', 'hat')):
    for xx in range(x, x + 22):
        img[y, xx] = W_[4]; img[y + 1, xx] = W_[2]
    for i, it in enumerate(items):
        hx = x + 4 + i * 9
        px(img, hx, y + 2, I[3]); px(img, hx, y + 3, I[2])
        if it == 'cloak':
            for yy in range(y + 3, y + 15):
                for xx in range(hx - 3, hx + 4):
                    if abs(xx - hx) <= 2 + (yy - y) // 8:
                        img[yy, xx] = CLOTH[2] if xx < hx else CLOTH[1]
            for yy in range(y + 3, y + 13):
                px(img, hx - 2, yy, CLOTH[3])
        else:
            for xx in range(hx - 3, hx + 4):
                px(img, xx, y + 4, W_[1]); px(img, xx, y + 3, W_[2])
            for yy in range(y + 1, y + 3):
                for xx in range(hx - 1, hx + 2):
                    px(img, xx, yy, W_[3])


def curtains(img, x0, w, y0=7, h=15, c=RED):
    """Zaslony po bokach okna (wiazane)."""
    for side, x in ((0, x0 - 5), (1, x0 + w + 1)):
        for yy in range(y0, y0 + h):
            for k in range(4):
                xx = x + k
                narrow = 1 if yy > y0 + 8 else 0
                if narrow and (k == (0 if side else 3)):
                    continue
                img[yy, xx] = c[4] if k == (0 if not side else 3) else c[3] if k % 2 == 0 else c[2]
        for xx in range(x - 1, x + 5):
            px(img, xx, y0 - 1, GD[2])
    for xx in range(x0 - 6, x0 + w + 6):
        px(img, xx, y0 - 2, I[3] if xx % 3 else I[2])


def wall_face(w_tiles, windows=(), sconces=(), pics=(), hooks=(), curt=(), lit=False, post_ends=True):
    """Tylna sciana pokoju/korytarza (3 kafelki wysokosci). Kolejnosc: baza -> okna -> ozdoby."""
    img = IN.back_wall(w_tiles, windows=windows, sconces=sconces, lit=lit)
    for wx in curt:
        curtains(img, wx, 16)
    for (x, y, pw, ph, kind) in pics:
        picture(img, x, y, pw, ph, kind)
    for x in hooks:
        hook_rack(img, x, 12)
    return img


# ================================================================= meble A (hotel)

def wardrobe(w=26, h=48):
    img = canvas(w, h)
    vbox(img, 1, 6, w - 2, h - 5, DARKW if False else W_, top=0, boards=0)
    for x in range(0, w):                                    # gzyms
        for y in range(0, 6):
            img[y, x] = W_[5] if y == 0 else W_[4] if y < 3 else W_[2] if y < 5 else W_[1]
    for dx in (1, w // 2 + 1):                               # drzwi z wpustem
        x0, x1 = dx + 2, dx + w // 2 - 4
        for y in range(10, h - 9):
            for x in range(x0, x1):
                edge = x in (x0, x1 - 1) or y in (10, h - 10)
                img[y, x] = W_[1] if edge else W_[3] if x < x0 + 2 else dither_pick(W_, .5 - (x - x0) * .02, x, y, 2, 4)
        for y in range(12, 15):
            for x in range(x0 + 3, x1 - 3):
                img[y, x] = W_[4] if y == 12 else W_[2]      # plycina (zdobienie)
    for y in range(h // 2 - 2, h // 2 + 4):
        px(img, w // 2 - 2, y, BRASS[2]); px(img, w // 2 + 1, y, BRASS[2])
    px(img, w // 2 - 2, h // 2 - 2, BRASS[3]); px(img, w // 2 + 1, h // 2 - 2, BRASS[3])
    for y in range(h - 4, h):
        for x in (2, 3, w - 4, w - 3):
            img[y, x] = W_[2] if x < w // 2 else W_[1]
    for x in range(1, w - 1):
        img[h - 5, x] = W_[1]
    return ol(img)


def washstand(w=28, h=40):
    img = canvas(w, h)
    # lustro na tylnej listwie
    ellipse(img, w / 2 - 1, 7, 7, 8, lambda x, y, d: GD[2] if d > .72 else dither_pick(GL, .9 - (x + y) % 9 * .05, x, y, 2, 5))
    px(img, 9, 4, GL[5]); px(img, 10, 5, GL[5]); px(img, 9, 5, GL[4])
    # blat i szafka
    vbox(img, 1, 22, w - 2, 33, W_, top=3)
    for x in range(1, w - 1):
        img[22, x] = W_[5]
    for dx in (3, 15):
        for y in range(26, 32):
            for x in range(dx, dx + 9):
                img[y, x] = W_[1] if x in (dx, dx + 8) or y in (26, 31) else W_[3]
        px(img, dx + 4, 29, BRASS[3])
    for y in range(34, h):
        for x in (2, 3, w - 4, w - 3):
            img[y, x] = W_[2] if x < w // 2 else W_[1]
    # miska i dzban
    ellipse(img, 8, 20, 7, 3, lambda x, y, d: CREAM[4] if d > .6 and x < 8 else CREAM[3] if d > .6 else GL[2] if d > .2 else GL[3])
    for y in range(12, 22):
        for x in range(17, 24):
            dx = (x - 20) / 3.5
            if abs(dx) <= 1 - (y < 14) * .5:
                img[y, x] = CREAM[4] if x < 19 else CREAM[2] if x < 22 else CREAM[1]
    px(img, 24, 15, CREAM[2]); px(img, 24, 16, CREAM[2]); px(img, 25, 17, CREAM[1])
    for y in range(11, 13):
        for x in range(18, 23):
            img[y, x] = GL[1]
    # recznik na boku
    for y in range(23, 33):
        px(img, w - 1, y, RED[3] if y % 3 else CREAM[3]); px(img, w - 2, y, RED[2])
    return ol(img)


def desk(w=36, h=34, candle_lit=True):
    img = canvas(w, h)
    for y in range(6, 16):                                   # blat z gory
        for x in range(0, w):
            t = (y - 6) / 10
            img[y, x] = dither_pick(W_, .8 - t * .25, x, y, 2, 5) if x > 0 else W_[5]
    for x in range(0, w):
        img[6, x] = W_[5]; img[15, x] = W_[1]
    for y in range(16, h - 2):
        for x in range(2, w - 2):
            img[y, x] = W_[3] if x < 4 else W_[1] if x > w - 5 else dither_pick(W_, .5 - (y - 16) * .01, x, y, 2, 4)
    for dx in (5, w // 2 + 2):
        for y in range(18, 26):
            for x in range(dx, dx + 11):
                img[y, x] = W_[1] if x in (dx, dx + 10) or y in (18, 25) else W_[2]
        for x in range(dx + 4, dx + 7):
            img[22, x] = BRASS[3]
    for y in range(h - 4, h):
        for x in (3, 4, w - 5, w - 4):
            img[y, x] = W_[2] if x < w // 2 else W_[1]
    # ksiega, papiery, kalamarz, piorko
    for y in range(8, 13):
        for x in range(6, 18):
            img[y, x] = CREAM[4] if x < 12 else CREAM[3]
        img[y, 12] = CREAM[1]
    for k in range(3):
        for x in range(8, 16):
            if x != 12 and (x + k) % 3:
                px(img, x, 9 + k, W_[2])
    for y in range(9, 12):
        for x in range(21, 28):
            img[y, x] = CREAM[3] if (x + y) % 2 else CREAM[4]
    px(img, 22, 10, RED[3]); px(img, 23, 10, RED[3])                  # pieczec
    for y in range(7, 10):
        for x in range(29, 32):
            img[y, x] = I[1] if x > 29 else I[3]
    for k in range(7):
        px(img, 30 + k // 2, 8 - k // 2 - 1 + (0 if k < 4 else 0), CREAM[4])
    px(img, 31, 6, CREAM[4]); px(img, 32, 5, CREAM[3]); px(img, 33, 4, CREAM[3])
    candle(img, 3, 8, 4, candle_lit)
    for x in range(1, 6):
        px(img, x, 9, I[2]); px(img, x, 10, I[1])
    return ol(img)


def canopy_bed(w=46, h=66):
    img = canvas(w, h)
    for y in range(0, 5):                                    # baldachim (rama)
        for x in range(0, w):
            img[y, x] = W_[5] if y == 0 else W_[4] if y < 3 else W_[2]
    for x0 in (0, w - 4):                                    # slupki
        for y in range(0, h - 3):
            for x in range(x0, x0 + 4):
                img[y, x] = W_[4] if x == x0 else W_[1] if x == x0 + 3 else W_[3]
        for y in range(4, 7):
            for x in range(x0, x0 + 4):
                img[y, x] = BRASS[2] if x < x0 + 2 else BRASS[1]
    for y in range(5, 36):                                   # zaslony (zlozenia)
        for k, x0 in enumerate((4, w - 12)):
            d = 7 - (0 if y < 20 else (y - 20) // 3)
            for x in range(x0, x0 + max(1, d)):
                fold = (x + y // 7) % 3
                img[y, x] = RED[4] if fold == 0 else RED[3] if fold == 1 else RED[2]
        if y == 20:
            for x in range(4, 8):
                img[y, x] = GD[2]
            for x in range(w - 12, w - 8):
                img[y, x] = GD[2]
    for x in range(4, w - 4):                                # falbana u gory
        for y in range(5, 9):
            img[y, x] = RED[3] if (x + y) % 4 else RED[2]
            if y == 8:
                img[y, x] = RED[1] if x % 3 else RED[3]
    for y in range(10, 21):                                  # wezglowie
        for x in range(4, w - 4):
            img[y, x] = W_[3] if x % 6 else W_[2]
            if y == 10:
                img[y, x] = W_[4]
    for y in range(18, 25):                                  # poduszki
        for k, x0 in enumerate((8, 25)):
            for x in range(x0, x0 + 14):
                dd = ((x - x0 - 6.5) / 7) ** 2 + ((y - 21) / 3.6) ** 2
                if dd <= 1:
                    img[y, x] = CREAM[4] if x < x0 + 6 and y < 21 else CREAM[3] if dd < .8 else CREAM[2]
    for y in range(25, h - 8):                               # koldra
        for x in range(4, w - 4):
            v = .74 - (x - 4) / w * .3 - (y - 25) / 60 * .2
            img[y, x] = dither_pick(RED, v, x, y, 1, 5)
            if y == 25:
                img[y, x] = RED[5]
            if 26 <= y <= 28 or (h - 14) <= y <= (h - 12):
                img[y, x] = GD[2] if x < w // 2 else GD[1]
            elif (x + y) % 9 == 0 and y % 2:
                img[y, x] = GD[1]
    for y in range(h - 8, h - 4):
        for x in range(4, w - 4):
            img[y, x] = W_[3] if y == h - 8 else W_[2]
    for y in range(h - 4, h):
        for x in (1, 2, w - 3, w - 2):
            img[y, x] = W_[2] if x < w // 2 else W_[1]
    return ol(img)


def standing_clock(w=18, h=52):
    img = canvas(w, h)
    for y in range(0, h):
        for x in range(0, w):
            if y < 5 and 3 <= x <= w - 4:
                img[y, x] = W_[4] if y < 2 else W_[2]
            elif y < 9:
                img[y, x] = W_[3] if x > 1 and x < w - 2 else W_[2]
            elif y < 33 and 3 <= x <= w - 4:
                img[y, x] = W_[4] if x == 3 else W_[1] if x == w - 4 else W_[3]
            elif y >= 33 and 1 <= x <= w - 2:
                img[y, x] = W_[4] if x == 1 else W_[1] if x == w - 2 else W_[2]
    ellipse(img, 8.5, 14, 5.2, 5.2, lambda x, y, d: CREAM[4] if d < .75 else BRASS[2])
    for (dx, dy) in ((0, -4), (4, 0), (0, 4), (-4, 0)):
        px(img, int(8.5) + dx, 14 + dy, I[1])
    for k in range(4):
        px(img, 9, 14 - k, I[0])
    for k in range(3):
        px(img, 9 + k, 14, I[0])
    for y in range(22, 31):                                   # szyba skrzyni, wahadlo
        for x in range(6, w - 6):
            img[y, x] = DARKW[0] if y > 22 else W_[1]
    ellipse(img, 8.5, 27.5, 2.2, 2.2, lambda x, y, d: BRASS[3] if d < .5 else BRASS[2])
    for y in range(22, 26):
        px(img, 8, y, BRASS[1])
    for y in range(h - 5, h):
        for x in (2, 3, w - 4, w - 3):
            img[y, x] = W_[2] if x < w // 2 else W_[1]
    return ol(img)


def candelabra(frame=0, w=18, h=40):
    """Swiecznik stojacy, 3 ramiona, emisyjne plomienie."""
    img = canvas(w, h)
    cx = w // 2
    for y in range(12, h - 4):
        img[y, cx] = I[3]; img[y, cx + 1] = I[1]
    for y in range(h - 4, h):
        for x in range(cx - 5 + (h - 1 - y), cx + 7 - (h - 1 - y)):
            img[y, x] = I[3] if x <= cx else I[2]
    for x in range(cx - 6, cx + 8):
        img[12 - (1 if abs(x - cx) > 3 else 0), x] = I[2]
    for dx in (-6, 1, 7):
        x = cx + dx
        for y in range(9, 13):
            px(img, x, y, I[3] if y == 12 else I[2])
        candle(img, x, 8, 3, True)
        if frame % 2:
            px(img, x + 1, 2, GD[2])
    return ol(img, I)


def doorway(w=32, h=34, num='1', ajar=True):
    """Przejscie w przegrodzie (2 kafelki szerokosci): futryna, nadproze z mosieznym numerem, uchylone skrzydlo, prog.
    Stopy: dol obrazka = dol kafelka przegrody."""
    img = canvas(w, h)
    for x0 in (0, w - 5):                                    # futryna
        for y in range(2, h):
            for x in range(x0, x0 + 5):
                img[y, x] = W_[4] if x == x0 else W_[1] if x == x0 + 4 else W_[3]
    for y in range(0, 9):                                    # nadproze
        for x in range(0, w):
            img[y, x] = W_[5] if y == 0 else W_[4] if y < 3 else W_[2] if y < 8 else W_[1]
    for x in range(w // 2 - 4, w // 2 + 4):                   # plakietka z numerem
        for y in range(1, 8):
            img[y, x] = BRASS[3] if y == 1 or x == w // 2 - 4 else BRASS[1] if y == 7 or x == w // 2 + 3 else BRASS[2]
    digit(img, w // 2 - 1, 2, num, I[0])
    if ajar:                                                 # skrzydlo drzwi uchylone w glab pokoju
        for y in range(8, h - 3):
            for x in range(6, 11):
                t = (y - 8) / (h - 11)
                if abs(x - (8 + (1 if t > .5 else 0))) <= 1 + (t > .5):
                    img[y, x] = W_[3] if x < 8 else W_[2] if x < 9 else W_[1]
        px(img, 10, h // 2, BRASS[3]); px(img, 10, h // 2 + 1, BRASS[2])
        for y in range(7, 12):
            px(img, 8, y, I[2])                              # zawias
    for x in range(5, w - 5):                                # prog
        px(img, x, h - 2, BRASS[2] if x % 2 else BRASS[1]); px(img, x, h - 1, W_[1])
    return ol(img)


def runner(w=128, h=16):
    img = canvas(w, h)
    for y in range(h):
        for x in range(w):
            edge = y in (0, h - 1) or (x < 2 or x >= w - 2) and False
            if y in (0, h - 1):
                c = RED[1]
            elif y in (1, h - 2):
                c = GD[2]
            elif y in (2, h - 3):
                c = RED[2]
            else:
                c = RED[3] if (x // 4 + y // 4) % 2 else RED[2]
                d = abs((x % 8) - 4) + abs(y - h // 2)
                if d <= 2:
                    c = GD[2] if d < 2 else GD[1]
                if (x % 8, y) in ((0, h // 2), (7, h // 2)):
                    c = RED[4]
            img[y, x] = c
    for y in range(h):                                       # frędzle po bokach
        for x in (0, w - 1):
            if y % 2 == 0:
                img[y, x] = CREAM[3]
    return img


def stair_hole(w=48, h=44):
    """Otwor schodow w dol: poreczo z trzech stron, stopnie schodza w ciemnosc."""
    img = canvas(w, h)
    for y in range(8, h - 4):                                # otwor
        for x in range(4, w - 4):
            img[y, x] = DARKW[0]
    n = 5
    for k in range(n):                                       # stopnie w dol (od gory)
        y0 = 12 + k * 5
        for y in range(y0, y0 + 5):
            for x in range(8 + k * 2, w - 8 - k * 2):
                if y == y0:
                    img[y, x] = W_[4] if k < 3 else W_[2]
                elif y == y0 + 1:
                    img[y, x] = W_[2] if k < 3 else W_[1]
                else:
                    img[y, x] = dither_pick(DARKW, .5 - k * .1, x, y, 0, 4)
    for y in range(8, 10):
        for x in range(4, w - 4):
            img[y, x] = W_[1]
    for xp in (3, 15, 27, 39) if False else (2, w // 2 - 2, w - 6):   # slupki balustrady
        for y in range(0, 14):
            for x in range(xp, xp + 4):
                if abs(x - xp - 1.5) <= 1.5 - (0.9 if y in (4, 5, 6) else 0) + (0.5 if y in (0, 1, 12, 13) else 0):
                    img[y, x] = W_[4] if x == xp else W_[1] if x == xp + 3 else W_[3]
    for x in range(1, w - 1):
        for y, c in ((1, W_[5]), (2, W_[4]), (3, W_[2])):
            img[y, x] = c
    for y in range(0, h - 4):                                # boczne poreczo (z lewej, z prawej)
        pass
    for x in range(0, 4):
        for y in range(3, h - 2):
            img[y, x] = W_[4] if x == 0 else W_[3] if x < 3 else W_[1]
    for x in range(w - 4, w):
        for y in range(3, h - 2):
            img[y, x] = W_[3] if x < w - 2 else W_[1]
    return ol(img)


def balustrade(w=96, h=24):
    img = canvas(w, h)
    for x in range(w):
        for y, c in ((2, W_[5]), (3, W_[4]), (4, W_[3]), (5, W_[1]), (h - 4, W_[3]), (h - 3, W_[2]), (h - 2, W_[1])):
            img[y, x] = c
    for xp in range(2, w - 3, 8):
        for y in range(6, h - 4):
            r = 2.1 - .9 * math.sin((y - 6) / (h - 10) * math.pi * 2) ** 2 * (1 if y > 7 else 0)
            for x in range(xp, xp + 5):
                if abs(x - xp - 2) <= r:
                    img[y, x] = W_[4] if x <= xp + 1 else W_[2] if x == xp + 2 else W_[1]
    for xp in range(0, w, w - 4):
        for y in range(0, h):
            for x in range(xp, xp + 4):
                img[y, x] = W_[4] if x == xp else W_[1] if x == xp + 3 else W_[3]
    return ol(img)


# ================================================================= meble B (poddasze)

def roof_face(w_tiles, dormers=(), lit=False, rafter_gap=40):
    """Tylna sciana poddasza: skos dachu (krokwie, gonty od spodu, platwie), kolankowa boazeria u dolu, lukarny."""
    W, H = w_tiles * T, 3 * T
    img = canvas(W, H)
    rnd = random.Random(7)
    for y in range(0, H):
        for x in range(W):
            if y < 30:
                # spod gontow: ciemne deski z szczelinami swiatla dnia
                row = y // 4
                seg = (x + row * 9) // 11
                c = DARKW[2] if (x + row * 9) % 11 else DARKW[0]
                v = .38 + ((seg * 5 + row * 3) % 7) * .03 - y * .004
                c = dither_pick(DARKW, v, x, y, 0, 4)
                if y % 4 == 3:
                    c = DARKW[0]
                if (x + row * 9) % 11 == 0:
                    c = DARKW[1]
                if not lit and y % 4 == 3 and (x * 7 + row * 5) % 61 == 0:
                    c = GL[4] if y < 24 else c                      # szpara swiatla przez dach
                img[y, x] = c
            else:
                lx = x % 6
                if y == 30:
                    c = W_[4]
                elif y == 31:
                    c = W_[1]
                elif y >= H - 2:
                    c = DARKW[1] if y == H - 1 else W_[2]
                elif lx == 5:
                    c = DARKW[2]
                else:
                    c = dither_pick(W_, .5 - lx * .04 - (y - 32) * .012, x, y, 1, 4)
                img[y, x] = c
    for y in range(0, 6):                                    # kalenica / platew gorna
        for x in range(W):
            img[y, x] = W_[4] if y == 0 else W_[3] if y < 4 else W_[1]
    for x in range(0, W, rafter_gap):                         # krokwie
        for y in range(4, 31):
            for dx in range(5):
                xx = x + dx
                if xx < W:
                    img[y, xx] = W_[4] if dx == 0 else W_[1] if dx == 4 else W_[3] if dx != 3 else W_[2]
    for y in (16, 17, 18):                                    # platew srodkowa
        for x in range(W):
            img[y, x] = W_[4] if y == 16 else W_[3] if y == 17 else W_[1]
    for dx0 in range(0, W, rafter_gap):                       # podpory
        for k in range(8):
            px(img, dx0 + 5 + k, 18 + k, W_[3]); px(img, dx0 + 6 + k, 18 + k, W_[2])
    for wx in dormers:                                       # lukarna: ramka wcieta w skos
        for y in range(6, 29):
            for x in range(wx - 3, wx + 19):
                img[y, x] = DARKW[0] if y < 8 or x in (wx - 3, wx + 18) else W_[1]
        B.window(img, wx, 9, 14, 15, lit, warm_day=False, shutters=False, box=False, panes=(2, 2))
        for x in range(wx - 4, wx + 20):
            px(img, x, 8, W_[4]); px(img, x, 7, W_[2])
        for y in range(24, 30):
            for x in range(wx - 4, wx + 20):
                img[y, x] = W_[3] if y < 26 else W_[2] if y < 28 else W_[1]
    return img


def bunk(w=38, h=58):
    """Lozko pietrowe: dwa poslania ze slomy z kocami, drabinka, dwie belki."""
    img = canvas(w, h)
    for x0 in (0, w - 4):
        for y in range(0, h - 2):
            for x in range(x0, x0 + 4):
                img[y, x] = W_[4] if x == x0 else W_[1] if x == x0 + 3 else W_[3]
    for (y0, cl) in ((4, BLUEC), (28, GRN)):
        for y in range(y0 + 8, y0 + 17):                       # poslanie
            for x in range(4, w - 4):
                img[y, x] = STRAW[3] if y < y0 + 10 else dither_pick(STRAW, .55 - (y - y0 - 10) * .05, x, y, 0, 4)
        for y in range(y0 + 9, y0 + 15):                      # koc
            for x in range(8, w - 4):
                v = .72 - (x - 8) / w * .3
                img[y, x] = dither_pick(cl, v, x, y, 1, 4)
                if y == y0 + 9:
                    img[y, x] = cl[4]
        for y in range(y0 + 9, y0 + 14):                      # poduszka
            for x in range(5, 12):
                img[y, x] = CREAM[4] if y < y0 + 11 else CREAM[3]
        for x in range(4, w - 4):                             # belka burty
            img[y0 + 17, x] = W_[3]; img[y0 + 18, x] = W_[1]
            img[y0 + 7, x] = W_[2]
    for k in range(6):                                       # drabinka z boku
        for x in range(w - 9, w - 4):
            px(img, x, 18 + k * 6 if False else 24 + k * 5, W_[4])
    return ol(img)


def cot(w=34, h=20):
    img = canvas(w, h)
    for y in range(h - 8, h):
        for x in range(0, w):
            img[y, x] = W_[2] if y == h - 8 else W_[1] if y == h - 1 else W_[3]
    for y in range(2, h - 8):
        for x in range(1, w - 1):
            if y < 4:
                img[y, x] = STRAW[4] if x % 3 else STRAW[3]
            else:
                img[y, x] = dither_pick(STRAW, .65 - (y - 4) * .06, x, y, 0, 4)
    for y in range(3, h - 9):
        for x in range(9, w - 2):
            img[y, x] = dither_pick(GRN, .75 - (x - 9) / w * .25, x, y, 1, 4)
            if y == 3:
                img[y, x] = GRN[4]
    for y in range(2, 8):
        for x in range(3, 9):
            img[y, x] = CREAM[4] if y < 5 else CREAM[3]
    return ol(img)


def hanging_rack(w=44, h=40):
    """Suszarnia pod dachem: belka z szynkami, kielbasami i peczkami ziol."""
    img = canvas(w, h)
    for x in range(w):
        img[0, x] = W_[4]; img[1, x] = W_[3]; img[2, x] = W_[1]
    rnd = random.Random(3)
    for i, x in enumerate(range(5, w - 4, 8)):
        kind = i % 3
        for y in range(3, 8):
            px(img, x, y, I[2])
        if kind == 0:                                        # szynka
            ellipse(img, x, 17, 5, 8, lambda X, Y, d: RED[4] if d < .35 and X < x else RED[3] if d < .8 else RED[2])
            for y in range(7, 11):
                px(img, x, y, CREAM[2])
        elif kind == 1:                                      # peczek ziol
            for y in range(8, 24):
                half = 1 + (y - 8) // 3
                for xx in range(x - half, x + half + 1):
                    img[y, xx] = GRN[4] if xx < x - half + 1 else GRN[3] if (xx + y) % 2 else GRN[2]
            px(img, x, 9, GD[2]); px(img, x, 8, GD[2])
        else:                                                # kielbasy
            for k in range(3):
                for y in range(8 + k * 7, 14 + k * 7):
                    px(img, x - 1, y, RED[3]); px(img, x, y, RED[2]); px(img, x + 1, y, RED[1])
                px(img, x, 14 + k * 7, CREAM[2])
    return ol(img)


def folding_screen(w=40, h=40):
    img = canvas(w, h)
    for k in range(3):
        x0 = k * 13
        for y in range(4, h - 2):
            for x in range(x0, x0 + 13):
                if x in (x0, x0 + 12) or y in (4, h - 3):
                    img[y, x] = W_[4] if x == x0 else W_[1]
                else:
                    v = .62 - (x - x0) * .02 + (k % 2) * .1
                    img[y, x] = dither_pick(RED, v, x, y, 1, 4) if k != 1 else dither_pick(CREAM, .6 - (x - x0) * .03, x, y, 1, 4)
        for y in range(4 + 3 * (k % 2), h - 3):
            if (y - 4) % 7 == 0 and k != 1:
                for x in range(x0 + 2, x0 + 11):
                    px(img, x, y, GD[2])
        if k == 1:                                          # haft kwiatowy
            for (x, y, c) in ((x0 + 6, 14, E['fl_r'][2]), (x0 + 4, 18, E['fl_y'][2]), (x0 + 8, 20, E['fl_r'][2])):
                px(img, x, y, c); px(img, x + 1, y + 1, GRN[3])
            for y in range(20, 30):
                px(img, x0 + 6, y, GRN[3])
    return ol(img)


def crate_stack(w=34, h=36):
    img = canvas(w, h)
    for (x0, y0, ww, hh) in ((0, 14, 20, 20), (20, 20, 14, 14), (3, 0, 14, 14)):
        for y in range(y0, y0 + hh):
            for x in range(x0, x0 + ww):
                edge = x in (x0, x0 + ww - 1) or y in (y0, y0 + hh - 1)
                diag = abs((x - x0) - (y - y0)) < 1
                img[y, x] = W_[1] if edge else W_[4] if y == y0 + 1 else W_[3] if diag else dither_pick(W_, .55 - (x - x0) * .01, x, y, 2, 4)
    return ol(img)


def sack_pile(w=26, h=22):
    img = canvas(w, h)
    for (cx, cy, rx, ry) in ((8, 14, 7.5, 7), (19, 15, 7, 6), (13, 7, 6, 6)):
        ellipse(img, cx, cy, rx, ry, lambda x, y, d: CREAM[4] if d < .2 and x < cx else CREAM[3] if d < .6 else CREAM[2] if d < .88 else CREAM[1])
        for k in range(3):
            px(img, int(cx - 1 + k), int(cy - ry), W_[2])
    return ol(img, CREAM)


def tankard_shrine(w=30, h=38):
    """Polka z polamanym kuflem (relikwia tawerny): kufel z peknieciem, swiece, wstazka, tabliczka."""
    img = canvas(w, h)
    for y in range(26, 32):                                  # polka
        for x in range(0, w):
            img[y, x] = W_[5] if y == 26 else W_[3] if y < 29 else W_[1]
    for x0 in (3, w - 7):                                    # wsporniki
        for k in range(6):
            px(img, x0 + k // 2, 32 + k, W_[2]); px(img, x0 + 1 + k // 2, 32 + k, W_[1])
    # kufel: korpus + peknieta krawedz
    for y in range(14, 26):
        for x in range(10, 20):
            t = (x - 10) / 9
            c = W_[5] if t < .15 else W_[4] if t < .4 else W_[3] if t < .75 else W_[2]
            if y in (14, 15):
                c = CREAM[4] if x not in (13, 14, 15) else CREAM[2]
            img[y, x] = c
    for y in range(16, 24):
        px(img, 20, y, W_[2]); px(img, 21, y if y in (16, 23) else 99, W_[2])
        if y in (17, 22):
            px(img, 21, y, W_[1])
        if 17 < y < 22:
            px(img, 22, y, W_[1])
    for (x, y) in ((13, 14), (14, 15), (14, 16), (13, 17), (14, 18), (15, 19), (15, 20)):      # peknięcie
        px(img, x, y, DARKW[0])
    for x in range(13, 16):                                  # wyszczerbiona krawedz
        px(img, x, 14, 0 if False else DARKW[1]) if x == 14 else None
    for x0 in (3, w - 6):                                    # swiece
        candle(img, x0, 25, 6, True)
        for x in range(x0 - 1, x0 + 3):
            px(img, x, 25, I[2])
    for y in range(19, 24):                                  # wstazka z lat
        px(img, 11, y, RED[3])
    for y in range(26, 29):
        for x in range(10, 20):
            pass
    for x in range(8, 22):                                   # tabliczka z napisem (kreski)
        for y in range(33, 37):
            img[y, x] = BRASS[2] if y in (33, 36) else BRASS[1]
    for x in range(10, 20, 2):
        px(img, x, 34, I[0]); px(img, x + 1, 35, I[0])
    return ol(img)


def bed_big(w=44, h=40):
    """Duze lozko wlasciciela: toczone slupki, patchworkowa kolderka."""
    img = IN.bed(w, h)
    for y in range(18, h - 8):                               # patchwork nad kolderka
        for x in range(2, w - 2):
            sq = ((x - 2) // 6 + (y - 18) // 6) % 3
            if (x - 2) % 6 and (y - 18) % 6:
                img[y, x] = [GRN[3], BLUEC[3], RED[3]][sq] if (x + y) % 5 else [GRN[2], BLUEC[2], RED[2]][sq]
            else:
                img[y, x] = CREAM[2]
    return ol(img)


def ladder(w=14, h=54):
    img = canvas(w, h)
    for x0 in (1, w - 4):
        for y in range(0, h):
            for x in range(x0, x0 + 3):
                img[y, x] = W_[4] if x == x0 else W_[1] if x == x0 + 2 else W_[3]
    for y in range(5, h - 3, 8):
        for x in range(1, w - 1):
            img[y, x] = W_[5] if x == 1 else W_[3]; img[y + 1, x] = W_[1]
    return ol(img)


def spinning_wheel(w=26, h=30):
    img = canvas(w, h)
    cx, cy = 9, 14
    ellipse(img, cx, cy, 9, 9, lambda x, y, d: W_[4] if d > .66 and x < cx else W_[2] if d > .66 else None)
    for a in range(0, 360, 45):
        for r in range(2, 8):
            px(img, int(cx + r * math.cos(math.radians(a))), int(cy + r * math.sin(math.radians(a))), W_[3])
    ellipse(img, cx, cy, 1.6, 1.6, lambda x, y, d: BRASS[2])
    for y in range(24, h):
        for x in range(1, 25):
            if y < 27 or x in (3, 4, 20, 21):
                img[y, x] = W_[3] if y < 27 else W_[1]
    for x in range(16, 24):
        for y in range(10, 20):
            if y - 10 > (x - 16) * 0.5 - 1:
                img[y, x] = W_[3] if y < 13 else W_[2]
    for y in range(7, 14):
        px(img, 22, y, CREAM[3]); px(img, 23, y, CREAM[4])
    return ol(img)


def lantern_floor(frame=0, w=14, h=18):
    """Latarnia na podlodze (poddasze): szklo i swiatlo."""
    img = canvas(w, h)
    for y in range(2, h - 2):
        for x in range(2, w - 2):
            edge = x in (2, w - 3) or y in (2, h - 3)
            img[y, x] = I[2] if edge else GD[3] if (y > 7 and 4 < x < 9) else GD[2]
    for x in range(1, w - 1):
        img[1, x] = I[3]; img[h - 2, x] = I[2]
    for x in range(4, 10):
        px(img, x, 0, I[3])
    for x in range(w // 2 - 2, w // 2 + 2):
        px(img, x, 0, I[2])
    return ol(img, I)


def clothesline(w=70, h=44):
    """Sznur z praniem miedzy dwoma slupkami: koszule, sciereczka, skarpety."""
    img = canvas(w, h)
    for x0 in (0, w - 4):
        for y in range(4, h):
            for x in range(x0, x0 + 4):
                img[y, x] = W_[4] if x == x0 else W_[1] if x == x0 + 3 else W_[3]
    for x in range(4, w - 4):
        img[7 + int(2.5 * math.sin((x - 4) / (w - 8) * math.pi)), x] = CREAM[2]
    def shirt(x0, c):
        for y in range(9, 28):
            for x in range(x0, x0 + 12):
                if y < 14 or 3 <= x - x0 <= 8 or (y < 20 and (x - x0 < 3 or x - x0 > 8)):
                    img[y, x] = c[4] if x == x0 or y == 9 else c[3] if x < x0 + 6 else c[2]
        for k in range(3):
            px(img, x0 + 5 + k, 9 + k, c[1])
    shirt(8, CREAM); shirt(38, BLUEC)
    for y in range(9, 21):
        for x in range(24, 34):
            img[y, x] = RED[3] if x < 29 else RED[2]
    return ol(img)


# ================================================================= hol pietra (wersja wybrana: pokoje ukryte za drzwiami)

def ceil_tile(seed=0):
    """Gorna strona zamknietego bloku pokoi (strop/dach od gory): ciemne deski z belkami co 16 px."""
    img = canvas(T, T)
    for y in range(T):
        for x in range(T):
            c = dither_pick(DARKW, .42 + ((x + seed * 5) // 8 % 2) * .06 - y * .004, x, y, 1, 4)
            if y % 5 == 4:
                c = DARKW[1]
            if (x + y // 5 * 7 + seed * 3) % 11 == 0:
                c = DARKW[1]
            if x == 0 or y == 0:
                c = DARKW[4] if (x == 0 and y > 0) or (y == 0 and x > 0) else DARKW[5]
            if x == 15 or y == 15:
                c = DARKW[0]
            img[y, x] = c
    return img


def door_side(num='1', w=20, h=40):
    """Drzwi pokoju w scianie bloku (frontem do holu): futryna, deski z okuciem, klamka, mosiezna tabliczka z numerem."""
    img = canvas(w, h)
    for y in range(7, h):
        for x in range(w):
            if x < 3 or x > w - 4:
                c = W_[4] if x == 0 else W_[1] if x == w - 1 else W_[3]
            elif y < 9:
                c = W_[2]
            else:
                lx = (x - 3) % 4
                c = W_[3] if lx else W_[1]
                if lx == 1:
                    c = W_[4]
            img[y, x] = c
    for y in range(0, 8):                                    # nadproze
        for x in range(w):
            img[y, x] = W_[5] if y == 0 else W_[4] if y < 3 else W_[2] if y < 7 else W_[1]
    for x in range(w // 2 - 4, w // 2 + 4):
        for y in range(1, 7):
            img[y, x] = BRASS[3] if y == 1 or x == w // 2 - 4 else BRASS[1] if y == 6 or x == w // 2 + 3 else BRASS[2]
    digit(img, w // 2 - 1, 1, num, I[0])
    for y in (14, h - 9):                                    # okucia
        for x in range(3, w - 3):
            img[y, x] = I[2]
        px(img, 4, y - 1, I[3]); px(img, w - 6, y - 1, I[3])
    for y in range(h // 2 - 1, h // 2 + 3):                  # klamka i szyldzik
        px(img, w - 6, y, BRASS[3]); px(img, w - 5, y, BRASS[2])
    px(img, w - 6, h // 2 + 3, I[1])
    for x in range(3, w - 3):
        px(img, x, h - 1, W_[1]); px(img, x, h - 2, BRASS[1])   # prog
    return ol(img)


def bookcase(w=38, h=58):
    """Regal z ksiazkami: grzbiety w roznych kolorach, wypchane skrzynki, czaszka-przycisk, globus na szczycie."""
    img = canvas(w, h)
    rnd = random.Random(w)
    vbox(img, 0, 6, w - 1, h - 3, W_, top=0)
    for x in range(0, w):                                    # gzyms
        for y in range(0, 6):
            img[y, x] = W_[5] if y == 0 else W_[4] if y < 3 else W_[2] if y < 5 else W_[1]
    cols = [RED, BLUEC, GRN, STRAW, E['leather'], CREAM]
    for k, y0 in enumerate((9, 24, 39)):
        for y in range(y0, y0 + 13):
            for x in range(2, w - 2):
                img[y, x] = DARKW[0]
        x = 3
        while x < w - 5:
            bw = rnd.choice((2, 3, 3, 4)); bh = rnd.choice((8, 9, 10, 11, 12)) if k != 1 else rnd.choice((7, 9, 11))
            c = rnd.choice(cols)
            lean = rnd.random() < .06
            for xx in range(x, min(w - 3, x + bw)):
                for yy in range(y0 + 13 - bh, y0 + 13):
                    img[yy, xx] = c[4] if xx == x else c[1] if xx == x + bw - 1 else c[3] if (yy + k) % 7 else c[2]
                px(img, xx, y0 + 13 - bh + 2, GD[2]); px(img, xx, y0 + 13 - 3, GD[1])
            x += bw + (0 if rnd.random() < .85 else 2)
        for x in range(1, w - 1):                              # deska polki
            img[y0 + 13, x] = W_[4]; img[y0 + 14, x] = W_[1]
    return ol(img)


def armchair(w=28, h=32):
    """Fotel od frontu: wysokie oparcie z guzikami, poduszka, podlokietniki, nozki."""
    img = canvas(w, h)
    for y in range(0, 20):                                   # oparcie
        for x in range(3, w - 3):
            inside = ((x - w / 2) / (w / 2 - 3)) ** 2 + ((y - 14) / 14) ** 2
            if y > 8 or inside <= 1:
                img[y, x] = dither_pick(GRN, .78 - (x - 3) / w * .35 - y * .004, x, y, 1, 4)
    for (bx, by) in ((9, 8), (14, 8), (19, 8), (11, 13), (17, 13)):
        px(img, bx, by, GD[3]); px(img, bx, by + 1, GRN[1])
    for y in range(17, 25):                                  # siedzisko
        for x in range(6, w - 6):
            img[y, x] = GRN[4] if y == 17 else dither_pick(GRN, .8 - (y - 17) * .07, x, y, 1, 5)
    for x0 in (0, w - 6):                                    # podlokietniki
        for y in range(14, 27):
            for x in range(x0, x0 + 6):
                inside = (y > 15 or (x - x0 > 1 and x - x0 < 5))
                if inside:
                    img[y, x] = GRN[4] if x == x0 else GRN[1] if x == x0 + 5 else GRN[3] if y < 18 else GRN[2]
    for y in range(26, h):
        for x in (3, 4, w - 5, w - 4):
            img[y, x] = W_[3] if x < w // 2 else W_[1]
    for x in range(6, w - 6):
        img[25, x] = GRN[1]
    return ol(img, GRN)


def big_rug(w=128, h=72):
    """Duzy dywan: czerwien i granat, wzor rombow, zlote obramowanie i fredzle."""
    img = canvas(w, h)
    for y in range(h):
        for x in range(w):
            ex = min(x, w - 1 - x); ey = min(y, h - 1 - y); e = min(ex, ey)
            if e == 0:
                c = RED[1]
            elif e == 1:
                c = GD[2]
            elif e in (2, 3):
                c = BLUEC[2] if (x // 3 + y // 3) % 2 else BLUEC[1]
            elif e == 4:
                c = GD[1]
            elif e == 5:
                c = RED[1]
            else:
                d = abs(((x - 6) % 16) - 8) + abs(((y - 6) % 16) - 8)
                c = RED[3] if d > 7 else GD[2] if d < 3 else RED[2] if d < 6 else BLUEC[2]
                cx, cy = w / 2, h / 2
                if abs(x - cx) + abs(y - cy) * 1.7 < 18:
                    c = BLUEC[3] if (abs(x - cx) + abs(y - cy) * 1.7) % 6 < 3 else GD[2]
                if abs(x - cx) + abs(y - cy) * 1.7 < 5:
                    c = GD[3]
            img[y, x] = c
    for y in range(h):
        if y % 2 == 0:
            img[y, 0] = CREAM[3]; img[y, w - 1] = CREAM[3]
    return img


def plant_pot(w=18, h=30):
    img = canvas(w, h)
    for y in range(18, h):                                   # donica
        for x in range(3, w - 3):
            inset = (y - 18) // 4
            if 3 + inset <= x < w - 3 - inset:
                img[y, x] = RED[4] if x < 6 else RED[3] if x < 11 else RED[1]
    for x in range(2, w - 2):
        img[18, x] = RED[5]; img[19, x] = RED[2]
    rnd = random.Random(5)
    for k in range(18):
        a = -2.4 + k * .27
        for r in range(2, 14):
            x, y = int(w / 2 + r * math.cos(a) * .9), int(17 - r * abs(math.sin(a)) * 1.05)
            if 0 <= x < w and y >= 0:
                img[y, x] = GRN[4] if (r + k) % 3 == 0 else GRN[3] if r > 5 else GRN[2]
                if r > 9 and k % 4 == 0:
                    px(img, x + 1, y, GRN[3])
    px(img, 8, 6, E['fl_r'][2]); px(img, 12, 8, E['fl_y'][2])
    return ol(img, GRN)
