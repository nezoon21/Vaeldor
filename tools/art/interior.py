"""Wnetrze tawerny 'Pod Zlamanym Kuflem': kafelki podlogi i murow + meble (styl epic, STYLE.md).

Widok 3/4: tylna sciana widoczna od frontu (3 kafelki wysokosci), boczne i dolna sciana jako
gorne krawedzie murow (kafelek 'wall'), podloga z desek. Emisyjne piksele (ogien, swiece, okna)
w kolorach E['gold'][2]/[3], tak jak na zewnatrz.

Funkcje zwracaja RGBA uint8 (h, w, 4). Podglad: python3 interior.py [plik.png]
"""
import math
import random
import sys
import numpy as np
from epic import E, T
from lib import canvas, dither_pick, tile_noise, selective_outline, clean_spikes, ramp, BAYER4
import buildings as B

W_, S, P, I, GD, GL = E['wood'], E['stone'], E['plaster'], E['iron'], E['gold'], E['glass']
DARKW = ramp('#120a10', '#1e1218', '#2e1a1e', '#442824', '#5c382c', '#764a36')   # stare, okopcone deski
CLOTH = E['cloak']
PIDX = {tuple(c): i for i, c in enumerate(P)}
EMBER = ramp('#2a0e0c', '#5a1a10', '#9a3416')


def px(img, x, y, c):
    if 0 <= y < img.shape[0] and 0 <= x < img.shape[1]:
        img[y, x] = c


def outline(img, rmp):
    m = img[:, :, 3] > 0
    selective_outline(img, m, rmp[0], rmp[1])
    return img


# ---------------------------------------------------------------- kafelki

def floor_tile(seed):
    """Deski podlogi 16x16, okresowe (bez szwow): 4 deski po 4 px. Laczenia tylko na 2 deskach
    na kafelek (reszta biegnie dalej), wiec deski sa dlugie, a nie ceglane. Faktura: slojowanie."""
    rnd = random.Random(seed)
    img = canvas(T, T)
    joints = {r: rnd.randrange(16) for r in rnd.sample(range(4), 2)}
    tone = [rnd.choice((.42, .5, .58)) for _ in range(4)]
    for y in range(T):
        row, ly = y // 4, y % 4
        grain = [(x * 3 + row * 11 + seed * 5) % 9 for x in range(T)]
        for x in range(T):
            v = tone[row] - .04 * ly
            if ly == 3:
                c = DARKW[1]                      # szczelina miedzy deskami
            elif joints.get(row) == x:
                c = DARKW[1]                      # koniec deski
            elif ly == 0:
                c = DARKW[4] if v > .45 else DARKW[3]
            else:
                c = DARKW[4] if v > .55 else DARKW[3]
                if ly == 1 + (row + seed) % 2 and grain[x] in (0, 1, 2, 3):
                    c = DARKW[2] if c == DARKW[3] else DARKW[3]   # slojowanie (kreski wzdluz deski)
            img[y, x] = c
    for row, j in joints.items():
        px(img, (j + 1) % 16, row * 4 + 1, I[2])   # gwozdz przy koncu deski
    return img


def wall_tile(seed=0):
    """Gorna krawedz muru (widok z gory): kamien z ciemna fuga, jasniejszy brzeg od swiatla."""
    img = canvas(T, T)
    B.stone_wall(img, 0, 0, T - 1, T - 1, seed + 3, row_h=4)
    for x in range(T):
        for y in range(T):
            k = B.C2R.get(tuple(img[y, x]))
            if k:
                r, i = k
                img[y, x] = r[max(0, i - 2)]      # okopcony, ciemniejszy od zewnetrznego muru
    return img


# ---------------------------------------------------------------- tylna sciana

def back_wall(w_tiles, windows=(), shelves=(), board=None, sconces=(), lit=False):
    """Tylna sciana 3 kafelki: belka stropowa, tynk z belkami szachulca, boazeria z desek.
    windows/shelves/sconces: x w pikselach; board: x tablicy ogloszen."""
    W, H = w_tiles * T, 3 * T
    img = canvas(W, H)
    B.plaster(img, 0, 5, W - 1, 28, 31)
    for y in range(5, 29):                            # wnetrze okopcone: tynk o 2 stopnie ciemniejszy
        for x in range(W):
            c = tuple(img[y, x])
            if c in PIDX:
                img[y, x] = P[max(0, PIDX[c] - 2)]
    B.shade(img, 0, 5, W - 1, 12, 1, fade='down')     # cien pod stropem
    B.beam(img, 0, 0, W - 1, 4)
    for x in range(0, W, 64):
        B.beam(img, x, 5, x + 3, 28)
    # boazeria: pionowe deski
    for y in range(29, H):
        for x in range(W):
            lx = x % 6
            if y == 29:
                c = W_[4]
            elif y == 30:
                c = W_[1]
            elif y >= H - 2:
                c = DARKW[1] if y == H - 1 else W_[2]
            elif lx == 5:
                c = DARKW[2]
            else:
                c = dither_pick(W_, .55 - lx * .05 - (y - 31) * .012, x, y, 2, 4)
            img[y, x] = c
    for wx in windows:
        B.window(img, wx, 9, 16, 14, lit, warm_day=False, shutters=False, box=False, panes=(2, 2))
    for sx in shelves:
        shelf(img, sx, 8)
    if board is not None:
        notice_board(img, board, 8)
    for cx in sconces:
        sconce(img, cx, 12)
    return img


def shelf(img, x0, y0, w=40):
    """Dwie polki z butelkami i kuflami."""
    rnd = random.Random(x0)
    for k, yy in enumerate((y0 + 7, y0 + 16)):
        for x in range(x0, x0 + w):
            img[yy, x] = W_[4]
            img[yy + 1, x] = W_[2]
            img[yy + 2, x] = DARKW[1]
        x = x0 + 2
        while x < x0 + w - 3:
            kind = rnd.random()
            if kind < .55:       # butelka
                col = rnd.choice((GL, E['leaf'], CLOTH, E['fl_y']))
                h = rnd.choice((5, 6, 7))
                for y in range(yy - h, yy):
                    for dx in (0, 1, 2):
                        neck = y < yy - h + 2
                        if neck and dx != 1:
                            continue
                        img[y, x + dx] = col[2] if dx == 0 else col[1] if dx == 2 else col[3]
                px(img, x + 1, yy - h - 1, W_[3])
                x += 4
            elif kind < .8:      # kufel
                for y in range(yy - 4, yy):
                    for dx in range(4):
                        img[y, x + dx] = W_[4] if dx == 0 else W_[3] if dx < 3 else W_[2]
                    img[yy - 3, x] = I[3]; img[yy - 3, x + 3] = I[2]
                px(img, x + 4, yy - 3, W_[2]); px(img, x + 4, yy - 2, W_[2])
                x += 6
            else:
                x += 3
    # wsporniki
    for x in (x0 + 2, x0 + w - 3):
        for yy in (y0 + 8, y0 + 17):
            px(img, x, yy + 2, W_[2]); px(img, x, yy + 3, W_[1])


def notice_board(img, x0, y0, w=24, h=18):
    """Tablica ogloszen (zlecenia, ogloszenia serwera)."""
    for y in range(y0, y0 + h):
        for x in range(x0, x0 + w):
            edge = x in (x0, x0 + w - 1) or y in (y0, y0 + h - 1)
            img[y, x] = (W_[4] if (x == x0 or y == y0) else W_[1]) if edge else dither_pick(E['dirt'], .5, x, y, 2, 4)
    rnd = random.Random(5)
    for (nx, ny, nw, nh) in ((2, 2, 7, 6), (11, 3, 6, 8), (3, 10, 8, 6), (15, 11, 6, 5)):
        for y in range(y0 + ny, y0 + ny + nh):
            for x in range(x0 + nx, x0 + nx + nw):
                c = B.CREAM[4] if (x - x0 - nx) < nw - 1 else B.CREAM[2]
                if (y - y0 - ny) % 2 == 1 and 0 < x - x0 - nx < nw - 2 and rnd.random() < .7:
                    c = B.CREAM[1]
                img[y, x] = c
        px(img, x0 + nx + nw // 2, y0 + ny, CLOTH[3])   # pinezka


def sconce(img, cx, y0):
    """Kinkiet ze swieca (emisyjny plomien)."""
    for y in range(y0 + 4, y0 + 9):
        img[y, cx] = I[3]; img[y, cx + 1] = I[1]
    for x in range(cx - 2, cx + 4):
        img[y0 + 8, x] = I[2]
    img[y0 + 2, cx] = B.CREAM[4]; img[y0 + 3, cx] = B.CREAM[3]
    img[y0 + 2, cx + 1] = B.CREAM[3]; img[y0 + 3, cx + 1] = B.CREAM[2]
    img[y0, cx] = GD[3]; img[y0 + 1, cx] = GD[3]; img[y0 + 1, cx + 1] = GD[2]
    img[y0 - 1, cx] = GD[2]


# ---------------------------------------------------------------- meble

def fireplace(frame=0):
    """Kominek 48x56: kamienny portal, okap, palenisko z ogniem (3 klatki, wariant C)."""
    w, h = 48, 56
    img = canvas(w, h)
    B.stone_wall(img, 6, 0, 41, 20, 11, row_h=5)          # komin w scianie
    B.shade(img, 6, 0, 41, 20, 1)
    B.stone_wall(img, 0, 20, 47, h - 1, 7, row_h=5)        # portal
    for x in range(0, 48):                                  # gzyms
        for y in (20, 21, 22):
            img[y, x] = W_[4] if y == 20 else W_[3] if y == 21 else W_[1]
    # otwor paleniska
    ox0, ox1, oy0, oy1 = 9, 38, 28, h - 3
    for y in range(oy0, oy1 + 1):
        for x in range(ox0, ox1 + 1):
            ar = ((x - (ox0 + ox1) / 2) / ((ox1 - ox0) / 2)) ** 2 + ((y - oy0 - 6) / 6) ** 2
            if y < oy0 + 6 and ar > 1:
                continue
            img[y, x] = E['iron'][0] if y < oy1 - 6 else EMBER[1]
    rnd = random.Random(frame * 17 + 3)
    # zar
    for x in range(ox0 + 2, ox1 - 1):
        for y in range(oy1 - 3, oy1 + 1):
            img[y, x] = EMBER[2] if (x + y + frame) % 3 else GD[2]
    # polana
    for y in range(oy1 - 5, oy1 - 2):
        for x in range(ox0 + 4, ox1 - 3):
            img[y, x] = W_[3] if y == oy1 - 5 else W_[1]
    # plomienie: kilka jezorow, czubki zmieniaja sie miedzy klatkami
    for k, fx in enumerate(range(ox0 + 6, ox1 - 4, 5)):
        hgt = 9 + (k * 5 + frame * 3) % 6
        sway = ((k + frame) % 3) - 1
        for i in range(hgt):
            y = oy1 - 5 - i
            half = max(0, 2.6 * (1 - i / hgt))
            cxx = fx + sway * (i / hgt) * 1.5
            for x in range(int(cxx - half), int(cxx + half) + 1):
                if ox0 < x < ox1:
                    core = abs(x - cxx) < half * .5 and i < hgt * .7
                    img[y, x] = GD[3] if core else GD[2]
    # iskry
    for _ in range(3):
        px(img, rnd.randrange(ox0 + 4, ox1 - 4), rnd.randrange(oy0 + 2, oy0 + 10), GD[3])
    # ruszt
    for x in range(ox0 + 2, ox1 - 1, 3):
        img[oy1 - 1, x] = I[2]
    # kociolek na haku z lewej, garnki na gzymsie
    for y in range(12, 20):
        px(img, 4, y, I[2])
    B.barrel(img, 30, 11, 6, 9) if False else None
    for x, col in ((10, GL), (16, B.CREAM)):
        for y in range(15, 20):
            for dx in range(4):
                img[y, x + dx] = col[3] if dx == 0 else col[2] if dx < 3 else col[1]
    return outline(img, S)


def bar_counter(w=96, h=30, lit=False):
    """Lada: blat widoczny z gory (7 px), front z pionowych desek, kufle na blacie."""
    img = canvas(w, h)
    top = 7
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
    full = canvas(w, h + 5)                     # miejsce na kufle stojace na blacie
    full[5:] = img
    rnd = random.Random(2)
    for x in range(8, w - 10, 17):              # kufle z piana
        kx = x + rnd.randint(0, 4)
        for y in range(1, 9):
            for dx in range(4):
                full[y, kx + dx] = W_[5] if dx == 0 else W_[4] if dx < 3 else W_[3]
            full[4, kx + dx] = I[3] if dx < 2 else I[2]
        full[1, kx + 1] = B.CREAM[4]; full[1, kx + 2] = B.CREAM[3]; full[0, kx + 1] = B.CREAM[3]
        full[4, kx + 4] = W_[2]; full[5, kx + 4] = W_[2]; full[6, kx + 4] = W_[2]
    return outline(full, W_)


def round_table(seed=0):
    """Okragly stol 32x24 ze swieca (emisyjna) i kuflem."""
    w, h = 32, 24
    img = canvas(w, h)
    cx, cy, rx, ry = 15.5, 7.5, 14.5, 6.5
    for y in range(h):
        for x in range(w):
            dx, dy = (x + .5 - cx) / rx, (y + .5 - cy) / ry
            d = dx * dx + dy * dy
            if d <= 1:
                v = .75 - (dx + 1) * .18 - (dy + 1) * .1
                img[y, x] = dither_pick(W_, v, x, y, 2, 5)
                if d > .82:
                    img[y, x] = W_[3] if dy < 0 else W_[2]
            elif y > cy and abs(x + .5 - cx) < rx * math.sqrt(max(0, 1 - ((y - 2.5 - cy) / ry) ** 2)) and y < cy + ry + 3:
                img[y, x] = W_[2] if x < cx else W_[1]      # grubosc blatu
            elif cy + ry + 2 < y < h - 1 and abs(x + .5 - cx) < 2.5:
                img[y, x] = W_[3] if x < cx else W_[1]      # noga
            elif y >= h - 2 and abs(x + .5 - cx) < 6:
                img[y, x] = W_[2] if y == h - 2 else W_[1]  # stopa
    # swieca
    sx = 12 + seed % 3
    for y in range(3, 8):
        img[y, sx] = B.CREAM[4]; img[y, sx + 1] = B.CREAM[2]
    img[8, sx - 1] = I[2]; img[8, sx] = I[3]; img[8, sx + 1] = I[3]; img[8, sx + 2] = I[1]
    img[1, sx] = GD[3]; img[2, sx] = GD[3]; img[2, sx + 1] = GD[2]; img[0, sx] = GD[2]
    # kufel
    kx = 19 - seed % 2 * 2
    for y in range(4, 9):
        for dx in range(4):
            img[y, kx + dx] = W_[5] if dx == 0 else W_[4] if dx < 3 else W_[3]
    img[4, kx + 1] = B.CREAM[4]
    img[6, kx + 4] = W_[2]; img[7, kx + 4] = W_[2]
    return outline(img, W_)


def stool():
    w, h = 12, 13
    img = canvas(w, h)
    for y in range(h):
        for x in range(w):
            if y < 4:
                d = ((x + .5 - 6) / 5.5) ** 2 + ((y + .5 - 2) / 2) ** 2
                if d <= 1:
                    img[y, x] = W_[4] if x < 6 else W_[3]
            elif y == 4 and 1 <= x <= 10:
                img[y, x] = W_[2]
            elif x in (2, 9) or (x in (5, 6) and y < h - 1):
                img[y, x] = W_[3] if x < 6 else W_[1]
    return outline(img, W_)


def bench(w=40):
    h = 14
    img = canvas(w, h)
    for y in range(h):
        for x in range(w):
            if y < 4:
                img[y, x] = W_[4] if y < 2 and x < w * .8 else W_[3]
            elif y == 4:
                img[y, x] = W_[1]
            elif x in (3, 4, w - 5, w - 4):
                img[y, x] = W_[3] if x in (3, w - 5) else W_[1]
            elif y == 8 and 3 <= x <= w - 4:
                img[y, x] = W_[2]
    return outline(img, W_)


def rug(w=64, h=40):
    """Dywan (plaski): czerwien peleryny ze zlotym szlakiem, przetarty."""
    img = canvas(w, h)
    rnd = random.Random(4)
    for y in range(h):
        for x in range(w):
            bx = min(x, w - 1 - x, y, h - 1 - y)
            if bx == 0:
                c = CLOTH[1]
            elif bx in (2, 3):
                c = GD[1] if (x + y) % 4 else GD[0]
            elif bx < 2:
                c = CLOTH[2]
            else:
                # romby
                u = abs((x - w / 2) / 10) % 2 + abs((y - h / 2) / 7) % 2
                c = CLOTH[3] if u < .9 else CLOTH[2]
                if abs(u - 1) < .12:
                    c = GD[1]
            if rnd.random() < .04 and bx > 3:
                c = CLOTH[1]
            img[y, x] = c
    # fredzle
    for x in range(1, w - 1, 2):
        img[0, x] = 0; img[h - 1, x] = 0
    return img


def door_mat():
    """Wycieraczka przy wyjsciu (plaska), 32x10."""
    w, h = 32, 10
    img = canvas(w, h)
    for y in range(h):
        for x in range(w):
            c = E['dirt'][3] if (x // 2 + y) % 2 else E['dirt'][2]
            if x in (0, w - 1) or y in (0, h - 1):
                c = E['dirt'][1]
            img[y, x] = c
    return img


def keg_rack():
    """Stojak z trzema beczkami na boku za lada (48x30), czopy z mosiadzu."""
    w, h = 48, 30
    img = canvas(w, h)
    for y in range(h - 6, h):
        for x in range(w):
            img[y, x] = W_[3] if y == h - 6 else W_[2] if x % 12 else W_[1]
    for k in range(3):
        cx, cy, r = 8 + k * 16, 13, 7.5
        for y in range(h - 6):
            for x in range(w):
                dx, dy = (x + .5 - cx) / r, (y + .5 - cy) / r
                d = dx * dx + dy * dy
                if d <= 1:
                    v = .7 - (dx + dy) * .25
                    c = dither_pick(W_, v, x, y, 2, 5)
                    if .55 < d < .7 or .2 < d < .27:
                        c = I[2] if dx + dy < 0 else I[1]
                    img[y, x] = c
        img[13, int(cx)] = GD[2]; img[14, int(cx)] = GD[1]; img[15, int(cx)] = I[1]
    return outline(img, W_)


# ---------------------------------------------------------------- pokoj goscinny

def bed(w=36, h=40):
    """Lozko od frontu: wezglowie (gora), poduszka, kolderka, nogi."""
    img = canvas(w, h)
    for y in range(h):
        for x in range(w):
            if y < 9 and 1 <= x <= w - 2:
                img[y, x] = W_[4] if y < 2 else W_[3] if x % 6 else W_[2]
            elif 9 <= y < 12 and 1 <= x <= w - 2:
                img[y, x] = W_[2] if y == 9 else W_[1]
            elif 12 <= y < h - 4 and 2 <= x <= w - 3:
                img[y, x] = B.CREAM[3] if y < 17 else B.CREAM[2]
            elif y >= h - 6 and x in (2, 3, w - 4, w - 3):
                img[y, x] = W_[3] if x < w // 2 else W_[1]
    for y in range(12, 18):
        for x in range(5, w - 5):
            d = ((x + .5 - w / 2) / (w / 2 - 5)) ** 2 + ((y + .5 - 15) / 3.2) ** 2
            if d <= 1:
                img[y, x] = B.CREAM[4] if x < w // 2 - 2 and y < 15 else B.CREAM[3]
    for y in range(18, h - 6):
        for x in range(2, w - 2):
            v = .72 - (x - 2) / w * .3 - (y - 18) / 40 * .25
            c = dither_pick(CLOTH, v, x, y, 2, 4)
            if y == 18:
                c = CLOTH[4]
            elif y >= h - 8:
                c = CLOTH[1] if y == h - 7 else CLOTH[2]
            elif (x + (y // 6) * 3) % 9 == 0 and 21 < y < h - 9:
                c = CLOTH[3]
            img[y, x] = c
    for y in range(h - 6, h - 4):
        for x in range(1, w - 1):
            img[y, x] = W_[3] if y == h - 6 else W_[2]
    return outline(img, W_)


def chest(w=24, h=18):
    """Skrzynia podrozna: drewno, zelazne pasy, zlota klamra."""
    img = canvas(w, h)
    for y in range(2, h):
        for x in range(w):
            if y < 7:
                if y == 2 and (x < 3 or x > w - 4):
                    continue
                img[y, x] = W_[4] if y < 4 else W_[3]
            elif y == 7:
                img[y, x] = I[2]
            else:
                img[y, x] = dither_pick(W_, .6 - x * .012, x, y, 2, 5) if y < h - 1 else W_[1]
    for bx in (3, w - 5):
        for y in range(2, h):
            img[y, bx] = I[2]; img[y, bx + 1] = I[1]
    for y in range(6, 11):
        for x in range(w // 2 - 2, w // 2 + 2):
            img[y, x] = GD[2] if y < 9 else GD[1]
    img[8, w // 2 - 1] = I[0]; img[8, w // 2] = I[0]
    return outline(img, W_)


def stairs(w=40, h=56):
    """Schody na pietro: stopnie, balustrada po prawej, ciemny otwor u gory."""
    img = canvas(w, h)
    steps = 7
    sh = (h - 14) // steps
    for k in range(steps):
        x0 = 2 + k * 2
        y0 = 6 + k * sh
        for y in range(y0, min(h - 2, y0 + sh + 2)):
            for x in range(x0, w - 6):
                if y == y0:
                    c = W_[5]
                elif y < y0 + 2:
                    c = W_[4]
                else:
                    c = W_[2] if (x + k) % 7 else W_[1]
                img[y, x] = c
    for y in range(2, 12):
        for x in range(3, 18):
            if img[y, x][3] == 0:
                img[y, x] = DARKW[0] if y > 3 else DARKW[1]
    for y in range(4, h - 2):
        img[y, w - 5] = W_[3]; img[y, w - 4] = W_[2]; img[y, w - 3] = W_[1]
    for i in range(0, w - 8):
        yy = 6 + int(i * (h - 20) / (w - 8))
        img[yy, 3 + i] = W_[4]; img[yy + 1, 3 + i] = W_[2]
    return outline(img, W_)


# ---------------------------------------------------------------- podglad

if __name__ == '__main__':
    from lib import paste, save
    out = sys.argv[1] if len(sys.argv) > 1 else 'interior_preview.png'
    Wt, Ht = 18, 12
    sc = canvas(Wt * T, Ht * T)
    fl = [floor_tile(s) for s in range(4)]
    wl = wall_tile()
    for ty in range(Ht):
        for tx in range(Wt):
            sc[ty * T:(ty + 1) * T, tx * T:(tx + 1) * T] = wl if tx in (0, Wt - 1) or ty == Ht - 1 else fl[(tx * 7 + ty * 13) % 4]
    paste(sc, back_wall(Wt - 2, windows=(150, 200), shelves=(20,), board=96, sconces=(70, 130, 240), lit=True), T, 0)
    paste(sc, fireplace(0), 11 * T, 3 * T - 56 + 8)
    paste(sc, keg_rack(), 2 * T, 3 * T - 6)
    paste(sc, bar_counter(), 2 * T, 4 * T + 6)
    paste(sc, rug(), 7 * T, 6 * T)
    for (x, y) in ((5 * T, 8 * T), (12 * T, 7 * T)):
        paste(sc, round_table(x), x, y)
        paste(sc, stool(), x - 8, y + 6); paste(sc, stool(), x + 28, y + 6)
    paste(sc, bench(), 13 * T, 10 * T)
    paste(sc, door_mat(), 8 * T, 11 * T - 4)
    import hero
    paste(sc, hero.frames()[('down', 'idle')][0], 9 * T, 6 * T)
    save(sc, out, 3)
    print('ok')
