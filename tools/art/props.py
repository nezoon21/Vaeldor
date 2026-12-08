"""Vaeldor: rekwizyty (agent B). Plot, beczki, skrzynie, studnia, latarnia, drogowskaz, woz.

Wszystkie funkcje zwracaja numpy (h, w, 4) uint8, tlo przezroczyste, bez wypalonych cieni rzucanych.
Kotwica: srodek dolnej krawedzi = styk z ziemia (plot: kafelek 16x16, slupek przy lewej krawedzi).
"""
import math
import random
import numpy as np
from lib import canvas, dither_pick, tile_noise, selective_outline, ramp
from epic import E
from nature import outline, alpha, reflect_rim, HAY

W, I, S, GD, RF, D, P = E['wood'], E['iron'], E['stone'], E['gold'], E['roof'], E['dirt'], E['plaster']
BURLAP = ramp('#2e2026', '#4e3a34', '#74583e', '#987a50', '#b89c68', '#d4bc88')
ROPE = ramp('#3a2a24', '#7a6248', '#b09a70', '#d4c49a')


# ---------------------------------------------------------------- plot (16 px, laczy sie bez szwu)

def _post(img, x0, y0, y1):
    """Slupek 4 px: zaokraglony wierzch, ciemniejszy prawy bok."""
    for y in range(y0, y1 + 1):
        for i, c in enumerate((W[4], W[4], W[3], W[2])):
            if y == y0 and i in (0, 3):
                continue
            img[y, x0 + i] = c
    img[y0, x0 + 1] = W[5]; img[y0 + 1, x0] = W[5]
    for y in range(y0 + 3, y1, 5):           # sloje
        img[y, x0 + 2] = W[2]
    img[y1 - 1, x0 + 1] = W[3]


def _rail(img, x0, x1, y0):
    """Zerdz 3 px: jasny wierzch, srodek, ciemny spod."""
    for x in range(x0, x1 + 1):
        img[y0, x] = W[4]
        img[y0 + 1, x] = W[3] if (x * 7) % 9 else W[2]
        img[y0 + 2, x] = W[2]


def fence_h():
    """Plot poziomy 16x16: slupek przy lewej krawedzi (x 0-3), dwie zerdzie do prawej krawedzi."""
    img = canvas(16, 16)
    _rail(img, 0, 15, 5)
    _rail(img, 0, 15, 10)
    _post(img, 0, 2, 15)
    outline(img, alpha(img), W[0], W[1], wrap_x=True)
    # gwozdzie
    for y in (6, 11):
        img[y, 2] = I[3]
    return img


def _side_rails(img, y0=0, y1=15):
    """Dwie zerdzie widziane z boku: pasy 2 px (x 4-5 i 7-8) z ciemna krawedzia, bez przerw."""
    for y in range(y0, y1 + 1):
        img[y, 4] = W[4]; img[y, 5] = W[3]; img[y, 6] = W[0]
        img[y, 7] = W[4]; img[y, 8] = W[2]; img[y, 9] = W[0]
        if y % 7 == 3:
            img[y, 5] = W[2]
        if y % 7 == 5:
            img[y, 8] = W[1]


def fence_v():
    """Plot pionowy 16x16: dwie ciagle zerdzie z boku (x 4-9) i slupek co 16 px (x 0-3)."""
    img = canvas(16, 16)
    _post(img, 0, 2, 15)
    outline(img, alpha(img), W[0], W[1])
    _side_rails(img)
    img[3, 3] = W[0]
    for y in (6, 11):                          # gwozdzie na zerdziach przy slupku
        img[y, 4] = I[4]; img[y, 7] = I[3]
    return img


def fence_corner(east=False):
    """Naroznik 16x16: slupek + zerdzie pionowe w dol (do fence_v ponizej).
    Ciag poziomy z lewej konczy sie na nim sam; east=True dodaje zerdzie w prawo (naroznik lewy-gorny)."""
    img = fence_h() if east else fence_post()
    _side_rails(img, 6, 15)
    for y in (6, 11):
        img[y, 4] = I[4]; img[y, 7] = I[3]
    return img


def fence_post(north=False):
    """Slupek 16x16 konczacy ciag (ta sama pozycja co w fence_h/fence_v).
    north=True: zerdzie z fence_v powyzej dochodza do slupka (koniec ciagu pionowego)."""
    img = canvas(16, 16)
    _post(img, 0, 2, 15)
    outline(img, alpha(img), W[0], W[1])
    if north:
        _side_rails(img, 0, 11)
        img[12, 4] = W[1]; img[12, 7] = W[1]
        for y in (6, 11):
            img[y, 4] = I[4]; img[y, 7] = I[3]
    return img


# ---------------------------------------------------------------- beczka, skrzynia, worek

def _barrel_body(img, ox, oy, w=14, h=18):
    cx = ox + w / 2
    top_ry = 2.5
    body = np.zeros(img.shape[:2], bool)
    for y in range(oy + 2, oy + h):
        t = (y - oy - 2) / (h - 3)
        hw = w / 2 - .5 + math.sin(t * math.pi) * .8 - .8
        for x in range(ox, ox + w):
            u = (x + .5 - cx) / hw
            if abs(u) <= 1:
                # dolna krawedz zaokraglona (elipsa)
                if y > oy + h - 3 and abs(u) > .85:
                    continue
                body[y, x] = True
                v = .78 - .6 * (u + 1) / 2 + .1 * (1 - abs(u))
                c = dither_pick(W, v, x, y, 1, 5)
                if int((x - ox) * 1.0) % 3 == 0 and abs(u) < .9:
                    c = W[2] if u < 0 else W[1]
                img[y, x] = c
    # obrecze
    for yy in (oy + 5, oy + h - 5):
        for x in range(ox, ox + w):
            if body[yy, x]:
                u = (x + .5 - cx) / (w / 2)
                img[yy, x] = I[4] if u < -.3 else I[3] if u < .4 else I[2]
                img[yy + 1, x] = I[1]
    # wieko (elipsa)
    lid = np.zeros(img.shape[:2], bool)
    for y in range(oy, oy + 6):
        for x in range(ox, ox + w):
            dx, dy = (x + .5 - cx) / (w / 2 - 1.2), (y + .5 - (oy + 3)) / top_ry
            if dx * dx + dy * dy <= 1:
                lid[y, x] = True
                img[y, x] = W[5] if (x - ox) % 4 != 1 else W[3]
                if dx * dx + dy * dy > .55:
                    img[y, x] = W[3] if dy < 0 else W[2]
    for x in range(ox, ox + w):  # krawedz wieka
        for y in range(oy + 6, oy, -1):
            if lid[y, x]:
                if body[y + 1, x]:
                    img[y + 1, x] = I[2]
                break
    return body | lid


def barrel():
    """Beczka 14x18."""
    img = canvas(14, 18)
    m = _barrel_body(img, 0, 0)
    reflect_rim(img, m, W[2])
    selective_outline(img, m, W[0], W[1])
    return img


def crate():
    """Skrzynia 16x17: wierzch z deskami, front z rama i zastrzalem."""
    w, h = 16, 17
    img = canvas(w, h)
    # wierzch
    for y in range(0, 5):
        for x in range(w):
            c = W[5] if y < 2 else W[4]
            if y in (1, 3) and x % 5 == 2:
                c = W[3]
            img[y, x] = c
    for x in range(w):
        img[4, x] = W[3]
    # front
    for y in range(5, h):
        for x in range(w):
            frame = x < 2 or x > w - 3 or y < 7 or y > h - 3
            if frame:
                c = W[4] if x < 2 else W[2] if x > w - 3 else W[3]
                if y > h - 3:
                    c = W[2]
            else:
                c = W[3] if (y - 7) % 4 else W[1]
            img[y, x] = c
    # zastrzal (ukos)
    for i in range(w - 4):
        y = h - 3 - int(i * (h - 10) / (w - 5))
        x = 2 + i
        if 7 <= y < h - 2:
            img[y, x] = W[4]; img[y + 1, x] = W[2]
    # gwozdzie
    for x, y in ((1, 6), (w - 2, 6), (1, h - 2), (w - 2, h - 2)):
        img[y, x] = I[3]
    m = alpha(img)
    selective_outline(img, m, W[0], W[1])
    return img


def sack():
    """Worek 13x15 (juta), zawiazany sznurkiem."""
    w, h = 13, 15
    img = canvas(w, h)
    m = np.zeros((h, w), bool)
    for y in range(h):
        for x in range(w):
            if y < 4:
                # ucho worka nad wiazaniem
                ok = abs(x + .5 - 6.5) <= 1.5 + (3 - y) * .8 and y >= 0
            else:
                t = (y - 4) / (h - 5)
                hw = 2.5 + 3.8 * math.sin(min(1.0, t * 1.4) * math.pi / 2) - (1.5 if t > .9 else 0)
                ok = abs(x + .5 - 6.5) <= hw
            if ok:
                m[y, x] = True
                u = (x + .5 - 6.5) / 6
                v = .8 - .55 * (u + 1) / 2 - .15 * (y / h)
                img[y, x] = dither_pick(BURLAP, v, x, y, 1, 5)
    # faldy
    for y, x in ((8, 4), (9, 4), (10, 8), (11, 8), (12, 8)):
        img[y, x] = BURLAP[2]
    # sznurek
    for x in range(4, 9):
        img[4, x] = ROPE[3] if x < 6 else ROPE[2]
    img[5, 8] = ROPE[2]; img[6, 9] = ROPE[1]
    reflect_rim(img, m, BURLAP[2])
    selective_outline(img, m, BURLAP[0], BURLAP[1])
    return img


def _barrel_end(img, cx, cy, r, body_up=6):
    """Lezaca beczka dnem do widza: grzbiet (z gory) + dno z klepkami."""
    h, w = img.shape[:2]
    m = np.zeros((h, w), bool)
    # grzbiet beczki uciekajacy w glab
    for y in range(int(cy - r - body_up), int(cy) + 1):
        for x in range(int(cx - r), int(cx + r) + 1):
            u = (x + .5 - cx) / r
            if abs(u) <= 1 and y >= cy - body_up - r * math.sqrt(max(0, 1 - u * u)) * .55:
                m[y, x] = True
                c = dither_pick(W, .85 - .7 * (u + 1) / 2, x, y, 1, 5)
                if (x - int(cx - r)) % 3 == 0:
                    c = W[2]
                img[y, x] = c
    hy = int(cy - body_up * .5 - r * .3)
    for x in range(int(cx - r), int(cx + r) + 1):
        if m[hy, x]:
            img[hy, x] = I[3] if x < cx else I[2]
    # dno
    for y in range(int(cy - r) - 1, int(cy + r) + 2):
        for x in range(int(cx - r) - 1, int(cx + r) + 2):
            dx, dy = x + .5 - cx, y + .5 - cy
            d = math.sqrt(dx * dx + dy * dy) / r
            if d <= 1 and 0 <= x < w and 0 <= y < h:
                m[y, x] = True
                if d > .8:
                    lam = -(dx * .6 + dy * .8) / r
                    img[y, x] = I[3] if lam > .25 else I[2] if lam > -.3 else I[1]
                else:
                    c = W[4] if (x - int(cx - r)) % 3 else W[3]
                    if dx + dy > r * .2:
                        c = W[3] if c == W[4] else W[2]
                    img[y, x] = c
    img[int(cy), int(cx)] = W[1]; img[int(cy), int(cx) + 1] = W[2]
    return m


def barrel_stack():
    """Piramida z 3 lezacych beczek 28x26."""
    w, h = 28, 26
    img = canvas(w, h)
    m = _barrel_end(img, 14, 11, 6, 5)
    m |= _barrel_end(img, 7, 19, 6, 5)
    m |= _barrel_end(img, 21, 19, 6, 5)
    # podkladki pod dolnymi beczkami (klin)
    for x in (2, 3, 24, 25):
        img[h - 1, x] = W[2]; m[h - 1, x] = True
    selective_outline(img, m, W[0], W[1])
    return img


# ---------------------------------------------------------------- studnia

def _well_body():
    """Cembrowina, slupki, walek, wiadro (bez dachu) 34x46."""
    w, h = 34, 46
    img = canvas(w, h)
    cx, rcy, orx, ory, irx, iry = 17, 30, 15, 5.5, 11.5, 3.6
    mask = np.zeros((h, w), bool)
    # sciana (cylinder) z kamieni
    for y in range(rcy, h):
        for x in range(w):
            dx = (x + .5 - cx) / orx
            if abs(dx) > 1:
                continue
            ybot = 39 + 5.5 * math.sqrt(1 - dx * dx)
            if y > ybot:
                continue
            mask[y, x] = True
            row = int((y - rcy - 2 * math.sqrt(1 - dx * dx)) // 3)
            ry = int(y - rcy - 2 * math.sqrt(1 - dx * dx)) % 3
            ang = math.asin(max(-1, min(1, dx)))
            bx = int((ang * 6 + row * 1.5) // 1.6)
            v = .72 - .55 * (dx + 1) / 2 + ((bx * 7 + row * 3) % 3 - 1) * .08
            c = dither_pick(S, v, x, y, 2, 5)
            if ry == 2 or (ang * 6 + row * 1.5) % 1.6 < .35:
                c = S[1]
            elif ry == 0 and dx < .3:
                c = S[min(6, S.index(c) + 1)] if c in S else c
            img[y, x] = c
    # wieniec (gorny pierscien)
    for y in range(int(rcy - ory) - 1, int(rcy + ory) + 2):
        for x in range(w):
            dx, dy = (x + .5 - cx) / orx, (y + .5 - rcy) / ory
            if dx * dx + dy * dy <= 1:
                mask[y, x] = True
                ix, iy = (x + .5 - cx) / irx, (y + .5 - rcy) / iry
                if ix * ix + iy * iy <= 1:
                    # woda: ciemna, z odblaskiem nieba
                    dd = ix * ix + iy * iy
                    c = E['glass'][0] if iy < -.3 or dd > .75 else E['glass'][1]
                    if -.5 < ix < .1 and abs(iy - .2) < .25:
                        c = E['glass'][3]
                    img[y, x] = c
                else:
                    seg = int((math.atan2(dy, dx) + math.pi) / (2 * math.pi) * 14)
                    c = S[5] if dy < .2 and dx < .2 else S[4]
                    if dy > .4:
                        c = S[3]
                    if (math.atan2(dy, dx) + math.pi) / (2 * math.pi) * 14 % 1 < .14:
                        c = S[2]
                    img[y, x] = c
    # wewnetrzna krawedz wienca: cien od tylnej sciany
    for y in range(h):
        for x in range(w):
            ix, iy = (x + .5 - cx) / irx, (y + .5 - rcy) / iry
            if ix * ix + iy * iy <= 1 and iy < 0:
                ix2, iy2 = ix, (y - .5 - rcy) / iry
                if ix2 * ix2 + iy2 * iy2 > 1:
                    img[y, x] = S[1]
    # slupki
    for px in (2, 29):
        for y in range(8, int(rcy) + 2):
            img[y, px] = W[4]; img[y, px + 1] = W[3]; img[y, px + 2] = W[1]
            mask[y, px:px + 3] = True
        for y in range(11, int(rcy), 6):
            img[y, px + 1] = W[2]
    # walek z korba
    for x in range(5, 29):
        img[13, x] = W[4]; img[14, x] = W[3]; img[15, x] = W[1]
        mask[13:16, x] = True
    for x in range(8, 27, 3):
        img[14, x] = ROPE[2]
    for y in range(12, 18):
        img[y, 32] = I[3] if y < 15 else I[2]; mask[y, 32] = True
    img[17, 33] = I[2]; mask[17, 33] = True
    # lina i wiadro
    for y in range(16, 22):
        img[y, 17] = ROPE[3] if y % 2 else ROPE[2]; mask[y, 17] = True
    for y in range(22, 28):
        for x in range(14, 21):
            if y == 27 and x in (14, 20):
                continue
            t = (x - 14) / 6
            c = W[4] if t < .3 else W[3] if t < .7 else W[2]
            if y in (23, 26):
                c = I[3] if t < .5 else I[2]
            img[y, x] = c; mask[y, x] = True
    for x in range(15, 20):
        img[21, x] = I[2]; mask[21, x] = True
    img[22, 14] = W[1]; img[22, 20] = W[1]
    reflect_rim(img, mask, S[2], (.25, .8))
    selective_outline(img, mask, S[0], S[1])
    return img


def well():
    """Kamienna studnia 34x52 z dwuspadowym daszkiem (szczyt od frontu)."""
    w, h = 34, 52
    img = canvas(w, h)
    body = _well_body()
    img[6:6 + body.shape[0]] = body
    roof = np.zeros((h, w), bool)
    apex = 17.0
    for x in range(w):
        u = abs(x + .5 - apex) / apex
        left = x + .5 < apex
        ye = 9 * u
        for y in range(h):
            dv = y - ye
            if dv < 0 or y > 18:
                continue
            if dv < 8:                                   # gonty
                row, ry = int(dv) // 3, int(dv) % 3
                v = (.78 - .28 * dv / 8) if left else (.44 - .2 * dv / 8)
                c = dither_pick(RF, v, x, y, 2, 6)
                if ry == 2:
                    c = RF[1] if not left else RF[2]
                elif (x + 2 * row) % 4 == 0:
                    c = RF[2] if left else RF[1]
                if abs(x + .5 - apex) < 1.5 and dv < 2:  # kalenica
                    c = RF[5] if left else RF[4]
            elif dv < 10:                                # deski szczytowe
                c = (W[4] if dv < 9 else W[2]) if left else (W[3] if dv < 9 else W[1])
            elif y <= 16:                                # szczyt: deski w cieniu
                c = W[1] if x % 3 == 0 else W[2]
                if dv < 11:
                    c = W[0]
            else:                                        # belka pozioma
                if not (1 <= x <= 32):
                    continue
                c = W[4] if y == 17 else W[1]
            img[y, x] = c
            roof[y, x] = True
    # okienko wentylacyjne w szczycie
    for x, y in ((16, 12), (17, 12), (16, 13), (17, 13), (16, 14), (17, 14)):
        img[y, x] = W[0]
    img[11, 16] = W[1]; img[11, 17] = W[1]
    # mech na polaci
    for x, y in ((6, 9), (7, 9), (7, 8), (25, 11), (26, 11)):
        img[y, x] = E['leaf'][5] if y == 8 else E['leaf'][4]
    # obrys dachu
    for y in range(h):
        for x in range(w):
            if not roof[y, x]:
                continue
            up = y == 0 or not roof[y - 1, x]
            side = x == 0 or x == w - 1 or not roof[y, x - 1] or (x + 1 < w and not roof[y, x + 1])
            down = y + 1 < h and not roof[y + 1, x] and not img[y + 1, x, 3]
            if up:
                img[y, x] = RF[1] if x + .5 < apex else RF[0]
            elif side or down:
                img[y, x] = W[1] if x + .5 < apex else W[0]
    return img


# ---------------------------------------------------------------- latarnia uliczna (animowana)

FLAME = [
    # klatki: piksele rdzenia plomienia (GD[3]) wewnatrz szybki; reszta szybki GD[2]
    [(6, 9), (7, 9), (6, 10), (7, 10), (6, 8), (7, 8), (6, 7)],
    [(6, 9), (7, 9), (6, 10), (7, 10), (6, 8), (7, 8), (7, 7)],
    [(6, 9), (7, 9), (6, 10), (7, 10), (6, 8), (7, 8), (6, 7), (6, 6)],
]


def lamp_post(frame=0):
    """Latarnia 14x42; frame 0-2 zmienia 1-2 piksele plomienia (wariant C, bez stroboskopu)."""
    w, h = 14, 42
    img = canvas(w, h)
    # cokol: dwa stopnie
    for y in range(37, 42):
        for x in range(1, 13):
            t = (x - 1) / 11
            img[y, x] = S[5] if y == 37 else (S[4] if t < .3 else S[3] if t < .7 else S[2])
    for y in range(33, 37):
        for x in range(3, 11):
            t = (x - 3) / 7
            img[y, x] = S[5] if y == 33 else (S[4] if t < .3 else S[3] if t < .7 else S[2])
    for x in range(1, 13):
        img[41, x] = S[1]
    # slup
    for y in range(15, 33):
        img[y, 5] = I[3]; img[y, 6] = I[4] if y % 6 else I[3]; img[y, 7] = I[2]
    for y in (28, 29):           # pierscien ozdobny
        for x in range(4, 9):
            img[y, x] = I[4] if x <= 5 else I[3] if x == 6 else I[2]
    for x in range(4, 10):      # rozszerzenie pod latarnia
        img[15, x] = I[3] if x < 7 else I[2]
    for x in range(5, 9):
        img[16, x] = I[3] if x < 7 else I[2]
    # latarnia: daszek-piramida z kulka
    img[0, 6] = I[4]; img[0, 7] = I[3]
    img[1, 6] = I[3]; img[1, 7] = I[2]
    for y, (x0, x1) in ((2, (5, 8)), (3, (4, 9)), (4, (2, 11))):
        for x in range(x0, x1 + 1):
            img[y, x] = I[4] if x < (x0 + x1) / 2 - 1 else I[3] if x <= (x0 + x1) / 2 else I[2]
    # rama i szybki
    for y in range(5, 13):
        for x in range(3, 11):
            if x in (3, 10):
                img[y, x] = I[3] if x == 3 else I[1]
            else:
                img[y, x] = GD[2]
    for x in range(4, 10):
        img[5, x] = GD[1]            # okopcony gorny brzeg szybki
        img[6, x] = GD[1] if x in (4, 9) else GD[2]
    for y in range(5, 13):
        img[y, 9] = GD[1]
    for y in range(5, 13):
        img[y, 4] = GD[1] if y < 7 else GD[2]
    for x, y in FLAME[frame % 3]:
        img[y, x] = GD[3]
    img[11, 6] = I[1]; img[11, 7] = I[1]           # knot
    for x in range(2, 12):
        img[13, x] = I[3] if x < 7 else I[2]
    for x in range(4, 10):
        img[14, x] = I[2] if x < 7 else I[1]
    m = alpha(img)
    selective_outline(img, m, I[0], I[1])
    # obrys cokolu w rampie kamienia
    for y in range(33, 42):
        for x in range(w):
            if m[y, x] and (x + 1 >= w or not m[y, x + 1] or y == 41):
                img[y, x] = S[0]
            elif m[y, x] and (not m[y, x - 1] or not m[y - 1, x]):
                img[y, x] = S[1] if y not in (33, 37) else S[5]
    return img


# ---------------------------------------------------------------- drogowskaz

def signpost():
    """Drogowskaz 24x30: slup z dwiema strzalami."""
    w, h = 24, 30
    img = canvas(w, h)
    # slup
    for y in range(3, h):
        img[y, 10] = W[4]; img[y, 11] = W[3]; img[y, 12] = W[2]
    img[2, 11] = W[4]; img[2, 10] = W[4]; img[2, 12] = W[3]
    img[1, 11] = W[5]
    for y in range(h - 2, h):
        img[y, 9] = W[3]; img[y, 13] = W[1]

    def board(x0, x1, y0, left):
        bh = 5
        for y in range(y0, y0 + bh):
            for x in range(x0, x1 + 1):
                d = (x - x0) if left else (x1 - x)
                yy = y - y0
                if d < 2 and abs(yy - 2) > d:
                    continue
                c = W[5] if yy == 0 else W[4] if yy < 3 else W[3]
                if yy == bh - 1:
                    c = W[2]
                img[y, x] = c
        # wyryte znaki
        xs = range(x0 + 4, x1 - 3) if left else range(x0 + 3, x1 - 4)
        for x in xs:
            if x % 3 != 0:
                img[y0 + 2, x] = W[1]
        # gwozdz
        img[y0 + 2, 11] = I[3]

    board(1, 15, 6, True)
    board(7, 22, 13, False)
    m = alpha(img)
    selective_outline(img, m, W[0], W[1])
    return img


# ---------------------------------------------------------------- woz z sianem

def cart():
    """Drewniany woz z sianem 46x32 (z boku, dyszel w prawo)."""
    w, h = 46, 32
    img = canvas(w, h)
    rnd = random.Random(12)
    # dyszel (za kolem, przed skrzynia po prawej)
    for i in range(10):
        x, y = 36 + i, 19 + int(i * .9)
        for k in (0, 1):
            if y + k < h:
                img[y + k, x] = W[4] if k == 0 else W[2]
    # noga podporowa z tylu
    for y in range(21, h):
        img[y, 5] = W[3]; img[y, 6] = W[2]
    # siano: kepy (jak korona drzewa) w rampie siana, potem zdzbla
    from epic import blobs_v1
    hb = [(9, 9, 5.5), (16, 7, 6.5), (24, 6.5, 6.5), (31, 8, 6), (36, 11, 4), (12, 12, 4), (21, 11, 5), (28, 12, 4.5)]
    himg, hay = blobs_v1(w, h, hb, HAY, 7, 1, 5, .35)
    hay[13:, :] = False
    for _ in range(40):
        x, y = rnd.randrange(4, 38), rnd.randrange(1, 12)
        if hay[y, x] and y + 2 < h and hay[y + 2, x + 1] and hay[y + 1, x]:
            lit = x < 22
            himg[y, x] = HAY[5] if lit else HAY[4]
            himg[y + 1, x] = HAY[4] if lit else HAY[3]
            himg[y + 2, x + 1] = HAY[1]
    img[hay] = himg[hay]
    # skrzynia
    for y in range(13, 23):
        for x in range(3, 39):
            pl = (y - 13) // 3
            ry = (y - 13) % 3
            c = W[4] if ry == 0 else W[3]
            if ry == 2 or y == 22:
                c = W[2]
            if x in (3, 4) or x in (37, 38) or x in (20, 21):
                c = W[4] if x in (3, 20, 37) else W[2]
            img[y, x] = c
    for x in range(2, 40):
        img[12, x] = W[5] if x < 30 else W[4]
    for x, ln in ((8, 2), (13, 3), (19, 2), (26, 3), (32, 2), (35, 1)):
        for k in range(ln):
            img[12 + k, x] = HAY[4] if k == 0 else HAY[3]
    # kolo
    cx, cy, r = 15.5, 23.5, 8.4
    for y in range(int(cy - r) - 1, h):
        for x in range(int(cx - r) - 1, int(cx + r) + 2):
            dx, dy = x + .5 - cx, y + .5 - cy
            d = math.sqrt(dx * dx + dy * dy)
            if d <= r:
                lam = -(dx * .6 + dy * .8) / max(d, .1)
                if d > r - 1.2:
                    img[y, x] = I[3] if lam > .3 else I[2] if lam > -.4 else I[1]
                elif d > r - 2.6:
                    img[y, x] = W[4] if lam > .3 else W[3] if lam > -.4 else W[2]
                elif d < 1.6:
                    img[y, x] = I[3] if lam > 0 else I[2]
                else:
                    a = math.atan2(dy, dx)
                    sp = (a / (math.pi / 3)) % 1
                    if sp < .22 or sp > .9:
                        img[y, x] = W[4] if lam > 0 else W[3]
                    elif img[y, x, 3]:
                        img[y, x] = W[1]
    m = alpha(img)
    selective_outline(img, m, W[0], W[1])
    # obrys siana w rampie siana
    for y in range(h):
        for x in range(w):
            if hay[y, x] and m[y, x] and (not m[y - 1, x] or not m[y, x - 1] or not m[y, x + 1]):
                img[y, x] = HAY[1] if x < 21 else HAY[0]
    return img
