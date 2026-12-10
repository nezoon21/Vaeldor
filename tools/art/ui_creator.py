"""Karty boczne kreatora postaci: dwie koncepcje (10.12.2026), wybór ?karty=1|2.
  1 „Tablica Zasłony”: ciemny łupek w kutej żelaznej ramie, złote narożniki z fioletowym kamieniem Zasłony, chłodna poświata od środka.
  2 „Księga wędrowca”: pergaminowa karta w oprawie z ciemnej skóry z przeszyciem i mosiężnymi okuciami narożników, zakładka-wstążka.
Wyjście: assets/ui/cr_frame1.png (9-slice, slice 12), cr_slate.png (kafel tła 32x32), cr_frame2.png (9-slice, slice 14),
cr_ribbon.png (wstążka 9x26), cr_gem.png (romb 9x9 na próbki), cr_pip.png (segment paska 4x6: 4 stany w poziomie).
Światło z lewej-góry, obrys z ramp (bez czerni), paleta z epic.E + własne rampy z przesunięciem barwy.
"""
import os
import numpy as np
from PIL import Image
from epic import E

OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'ui')
IRON = [(14, 12, 22), (30, 28, 44), (52, 52, 72), (84, 86, 108), (128, 132, 156)]
GOLD = [(48, 26, 16), (122, 74, 26), (186, 124, 40), (228, 176, 72), (250, 226, 150)]   # rampa złota (E['gold'] + jasny blik)
VOID = [(26, 12, 40), (60, 30, 96), (112, 70, 190), (176, 132, 255), (232, 210, 255)]
SLATE = [(12, 10, 18), (18, 15, 26), (24, 20, 34), (31, 26, 43)]
LEATH = [(16, 9, 10), (34, 18, 16), (58, 32, 24), (86, 50, 34), (120, 76, 50)]
BRASS = [(40, 26, 14), (92, 62, 24), (150, 108, 40), (200, 158, 70), (236, 206, 120)]
RIB = [(40, 8, 18), (84, 16, 30), (128, 30, 42), (170, 54, 58)]


def c4(c):
    return tuple(c[:3]) + (255,)


def frame1():
    """48x48: zewn. żelazo 3 px (faza: jasna lewa-góra), złota nić 1 px, ciemny łupek w środku (przezroczysty), narożniki 12x12."""
    S = 48
    im = np.zeros((S, S, 4), np.uint8)

    def put(x, y, c):
        if 0 <= x < S and 0 <= y < S:
            im[y, x] = c4(c)
    for y in range(S):
        for x in range(S):
            d = min(x, y, S - 1 - x, S - 1 - y)
            lit = (x <= y and x < S // 2) or (y < x and y < S // 2)          # lewa/górna krawędź oświetlona
            if d == 0:
                put(x, y, IRON[0])
            elif d == 1:
                put(x, y, IRON[3] if lit else IRON[1])
            elif d == 2:
                put(x, y, IRON[2] if lit else IRON[1])
                if (x + y) % 7 == 0:
                    put(x, y, IRON[1])                                         # młotkowanie: kilka ciemnych plamek
            elif d == 3:
                put(x, y, GOLD[3] if lit else GOLD[1])
            elif d == 4:
                put(x, y, SLATE[0])
            elif d == 5:
                put(x, y, VOID[0] if (x + y) % 2 else SLATE[1])               # chłodna poświata przy brzegu (dithering)
    # narożniki: kuta zbrojona blacha 12x12 z romboidalnym kamieniem Zasłony i nitami
    for cx, cy, fx, fy in ((0, 0, 1, 1), (S - 1, 0, -1, 1), (0, S - 1, 1, -1), (S - 1, S - 1, -1, -1)):
        for j in range(11):
            for i in range(11):
                if i + j > 13:
                    continue
                x, y = cx + fx * i, cy + fy * j
                edge = i == 0 or j == 0 or i + j == 13
                lit = (fx > 0 and i < 2) or (fy > 0 and j < 2)
                put(x, y, IRON[0] if edge else (IRON[3] if lit else IRON[2]) if i + j < 11 else GOLD[2] if lit else GOLD[1])
        for i in range(1, 10):      # złota listwa po przekątnej
            x, y = cx + fx * i, cy + fy * (10 - i)
            put(x, y, GOLD[3] if fx > 0 or fy > 0 else GOLD[2])
        gx, gy = cx + fx * 4, cy + fy * 4    # kamień: romb 5x5
        for dj in range(-2, 3):
            for di in range(-2, 3):
                if abs(di) + abs(dj) <= 2:
                    k = 4 if (di, dj) == (-1, -1) else 3 if di + dj < 0 else 2 if abs(di) + abs(dj) < 2 else 1
                    put(gx + di, gy + dj, VOID[k])
        for (i, j) in ((8, 2), (2, 8)):      # nity
            x, y = cx + fx * i, cy + fy * j
            put(x, y, GOLD[4]); put(x + fx, y + fy, GOLD[1])
    # środek ramki pośrodku boków: mała złota klamra
    for (x0, y0, w, h) in ((S // 2 - 3, 0, 6, 5), (S // 2 - 3, S - 5, 6, 5), (0, S // 2 - 3, 5, 6), (S - 5, S // 2 - 3, 5, 6)):
        for y in range(y0, y0 + h):
            for x in range(x0, x0 + w):
                edge = x in (x0, x0 + w - 1) or y in (y0, y0 + h - 1)
                put(x, y, GOLD[0] if edge else GOLD[3] if (x - x0) + (y - y0) < 4 else GOLD[2])
    Image.fromarray(im).save(os.path.join(OUT, 'cr_frame1.png'))


def slate():
    """Łupek 32x32: ciemne warstwy z delikatnymi żyłkami (dither), bez szumu pojedynczych pikseli na całości."""
    rng = np.random.default_rng(7)
    im = np.zeros((32, 32, 4), np.uint8)
    for y in range(32):
        for x in range(32):
            v = .5 + .25 * np.sin((x * .35 + y * .9)) + .15 * np.sin(x * 1.3 - y * .4)
            k = 1 if v < .45 else 2 if v < .85 else 3
            if (x * 3 + y * 5) % 11 == 0 and k > 1:
                k -= 1
            im[y, x] = c4(SLATE[k])
    for _ in range(3):          # żyłki
        x, y = rng.integers(0, 32, 2)
        for t in range(14):
            im[y % 32, x % 32] = c4(SLATE[3] if t % 3 else VOID[0])
            x += 1; y += int(rng.integers(0, 2))
    Image.fromarray(im).save(os.path.join(OUT, 'cr_slate.png'))


def frame2():
    """56x56: oprawa ze skóry (4 px), przeszycie przerywane, pergamin od 7 px (przezroczysty środek), mosiężne okucia narożników 14x14."""
    S = 56
    im = np.zeros((S, S, 4), np.uint8)

    def put(x, y, c):
        if 0 <= x < S and 0 <= y < S:
            im[y, x] = c4(c)
    for y in range(S):
        for x in range(S):
            d = min(x, y, S - 1 - x, S - 1 - y)
            lit = (x <= y and x < S // 2) or (y < x and y < S // 2)
            if d == 0:
                put(x, y, LEATH[0])
            elif d <= 4:
                base = LEATH[3] if (lit and d == 1) else LEATH[2] if d < 4 else LEATH[1]
                if d == 2 and ((x + y) // 2) % 2 == 0 and 8 < x < S - 9 or d == 2 and ((x + y) // 2) % 2 == 0 and 8 < y < S - 9:
                    base = (196, 170, 120)                                         # przeszycie lnianą nicią
                put(x, y, base)
            elif d == 5:
                put(x, y, LEATH[0])
            elif d == 6:
                put(x, y, (120, 92, 60))                                           # cień brzegu pergaminu
    for cx, cy, fx, fy in ((0, 0, 1, 1), (S - 1, 0, -1, 1), (0, S - 1, 1, -1), (S - 1, S - 1, -1, -1)):
        for j in range(13):
            for i in range(13):
                if i > 12 - j // 3 and j > 2 or j > 12 - i // 3 and i > 2:
                    continue
                if i > 3 and j > 3 and i + j > 9:
                    continue                                                       # okucie w kształcie litery L z wcięciem
                x, y = cx + fx * i, cy + fy * j
                edge = i == 0 or j == 0 or (i > 3 and j == 3) or (j > 3 and i == 3)
                lit = (fx > 0 and i < 2) or (fy > 0 and j < 2)
                put(x, y, BRASS[0] if edge else BRASS[4] if lit and (i + j) < 6 else BRASS[3] if lit else BRASS[2])
        for (i, j) in ((1, 9), (9, 1), (2, 2)):
            x, y = cx + fx * i, cy + fy * j
            put(x, y, BRASS[4]); put(x + fx, y + fy, BRASS[1])
    Image.fromarray(im).save(os.path.join(OUT, 'cr_frame2.png'))


def ribbon():
    im = np.zeros((26, 9, 4), np.uint8)
    for y in range(26):
        for x in range(9):
            if y > 21 and abs(x - 4) < (y - 21):
                continue                                                           # wcięcie jaskółczego ogona
            k = 3 if x < 2 else 2 if x < 6 else 1
            if x in (0, 8):
                k = 0
            if y % 5 == 4 and 0 < x < 8:
                k = max(0, k - 1)                                                  # fałdy
            im[y, x] = c4(RIB[k])
    Image.fromarray(im).save(os.path.join(OUT, 'cr_ribbon.png'))


def gem():
    im = np.zeros((9, 9, 4), np.uint8)
    for y in range(9):
        for x in range(9):
            d = abs(x - 4) + abs(y - 4)
            if d > 4:
                continue
            im[y, x] = c4(GOLD[0]) if d == 4 else (255, 255, 255, 0)
    Image.fromarray(im).save(os.path.join(OUT, 'cr_gem.png'))


def pip():
    """Segmenty paska atrybutu 4x6, w poziomie 4 stany: pusty, baza, rasa (fiolet), premia broni (złoto)."""
    im = np.zeros((6, 16, 4), np.uint8)
    for s, R in enumerate(((SLATE[2], SLATE[1], SLATE[0]), (IRON[4], IRON[3], IRON[1]), (VOID[4], VOID[3], VOID[1]), (GOLD[4], GOLD[3], GOLD[1]))):
        for y in range(6):
            for x in range(4):
                edge = x in (0, 3) or y in (0, 5)
                im[y, s * 4 + x] = c4(R[2] if edge else R[0] if y == 1 else R[1])
    Image.fromarray(im).save(os.path.join(OUT, 'cr_pip.png'))


if __name__ == '__main__':
    frame1(); slate(); frame2(); ribbon(); gem(); pip()
    print('ok')
