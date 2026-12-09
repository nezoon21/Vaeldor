"""Koncepcja A: "Starozytny kamienny mur". Ciosowy kamien z mchem i bluszczem, blanki, machikuly, brama z lukiem,
opuszczana krata, dwuskrzydlowe wrota (otwarte i zamkniete). Swiatlo z lewej-gory."""
import math
from wallkit import *

CL = E['cloak']


def _merlon(img, x0, x1, y0, y1, seed):
    """Blanka: gorna scianka jasna (2 wiersze), front z ciosow."""
    for y in range(y0, y1):
        for x in range(x0, x1):
            if y < y0 + 2:
                img[y, x] = S[6] if (x == x0 or y == y0) else S[5]
            else:
                lx = x - x0
                t = 4 if lx < 2 else (3 if lx < x1 - x0 - 2 else 2)
                img[y, x] = S[t] if h2(seed, x, y) > 0.25 else S[max(1, t - 1)]
        px(img, x1 - 1, y0 + 2, S[2])
    # spoina w polowie
    for x in range(x0 + 1, x1 - 1):
        px(img, x, y0 + (y1 - y0) // 2 + 1, S[2])


def _floor_strip(img, x0, x1, y0, y1, seed):
    for y in range(y0, y1):
        for x in range(x0, x1):
            n = h2(seed, x, y)
            img[y, x] = S[4] if n > 0.3 else S[3]
        if y == y0:
            for x in range(x0, x1):
                img[y, x] = S[5]


def _cornice(img, x0, x1, y, seed, per=16):
    """Gzyms z kroksztynami (3 wiersze + kroksztyny)."""
    for x in range(x0, x1):
        img[y, x] = S[6] if x % per < 3 else S[5]
        img[y + 1, x] = S[4]
        img[y + 2, x] = S[1]
    for x in range(x0, x1):
        if (x % 8) in (2, 3, 4, 5) and (x % 8) != 6:
            d = 0 if (x % 8) in (3, 4) else 1
            img[y + 3, x] = S[2]
            if d == 0:
                img[y + 4, x] = S[1]
                img[y + 5, x] = S[0]
            else:
                img[y + 4, x] = S[0] if x % 8 == 5 else S[2]


def wall(var=0):
    """16x56 (stopy 8,56): blanki, gzyms z kroksztynami, mur z ciosow, cokol. var: 0 gladki, 1 mech, 2 bluszcz,
    3 strzelnica, 4 zniszczona blanka z pęknięciem."""
    img = canvas(16, 56)
    seed = 100 + var
    _floor_strip(img, 0, 4, 6, 10, seed)
    _floor_strip(img, 12, 16, 6, 10, seed)
    top = 0 if var != 4 else 3
    _merlon(img, 4, 12, top, 10, seed)
    if var == 4:
        # skruszona blanka: ukosne wyłamanie przy prawej krawędzi
        for y in range(top, top + 3):
            for x in range(9 + (y - top), 12):
                img[y, x] = 0
        px(img, 9, top + 3, S[1])
    ashlar(img, 0, 13, 16, 52, seed)
    _cornice(img, 0, 16, 10, seed)
    # cokol
    for y in range(52, 56):
        for x in range(16):
            img[y, x] = S[3] if y == 52 else (S[2] if h2(seed, x, y) > 0.3 else S[1])
    fill(img, 0, 55, 16, 56, S[0])
    if var == 1:
        moss(img, 0, 22, 16, 56, seed, 0.8)
    if var == 2:
        moss(img, 0, 30, 16, 56, seed, 0.45)
        vines(img, 0, 16, 14, 30, seed)
    if var == 3:
        fill(img, 6, 24, 10, 38, S[5]); fill(img, 7, 25, 9, 37, S[0])
        fill(img, 5, 38, 11, 39, S[4]); px(img, 8, 30, S[1]); px(img, 7, 30, S[1])
        px(img, 8, 25, S[2])
        moss(img, 0, 40, 16, 56, seed, 0.4)
    if var in (0, 4):
        cracks(img, 1, 18, 15, 50, seed, 1)
        moss(img, 0, 42, 16, 56, seed, 0.3)
    outline(img)
    return img


def side(var=0):
    """16x28 (stopy 8,28): wierzch muru biegnacego N-S: chodnik, blanki naprzemiennie z dwoch stron; dolny pas
    (wiersze 16-27) to czolo muru, widoczne tylko na koncu odcinka."""
    img = canvas(16, 28)
    seed = 200 + var
    for y in range(0, 16):
        for x in range(1, 15):
            img[y, x] = S[3]
    # chodnik
    for y in range(0, 16):
        for x in range(5, 11):
            n = h2(seed, x, y)
            img[y, x] = S[4] if n > 0.25 else S[3]
        if y % 8 == 0:
            for x in range(5, 11):
                img[y, x] = S[2]
    for y in range(0, 16, 1):
        px(img, 5, y, S[5]); px(img, 10, y, S[2])
    # blanki: lewa strona w rzedach 0-6, prawa w 8-14
    for x0, x1, y0, y1 in ((1, 5, 0, 7), (11, 15, 8, 15)):
        for y in range(y0, y1):
            for x in range(x0, x1):
                img[y, x] = S[6] if (y == y0 or x == x0) and x0 == 1 else (S[5] if y == y0 else (S[4] if x == x0 else S[3]))
        for y in range(y0 + 1, y1):
            px(img, x1 - 1, y, S[2])
    # brzegi bez blanek: gzyms
    for y in range(0, 16):
        if not (0 <= y < 7):
            px(img, 1, y, S[4]); px(img, 2, y, S[3]); px(img, 3, y, S[3]); px(img, 4, y, S[2])
        if not (8 <= y < 15):
            px(img, 14, y, S[1]); px(img, 13, y, S[2]); px(img, 12, y, S[3]); px(img, 11, y, S[3])
    if var == 1:
        moss(img, 1, 0, 15, 16, seed, 0.55, bottom=False)
    # czolo
    ashlar(img, 1, 16, 15, 27, seed, per=14, ch=5, bw=7)
    fill(img, 1, 27, 15, 28, S[0])
    outline(img)
    return img


def tower():
    """Wieza 44x104 (stopy 22,104): blanki, machikuly, mur z ciosow z mchem, dwie strzelnice, sztandar."""
    img = canvas(44, 104)
    seed = 300
    # blanki
    for x0 in (2, 13, 24, 35):
        _merlon(img, x0, x0 + 8, 6, 17, seed + x0)
    for x in range(1, 43):
        for y in range(15, 17):
            pass
    # podest/spoiny miedzy blankami
    for x in range(1, 43):
        px(img, x, 15, S[3]); px(img, x, 16, S[2])
    # korpus
    ashlar(img, 4, 28, 40, 98, seed, per=36, ch=7, bw=9, mask=None)
    # przewieszka z machikulami
    for y in range(17, 28):
        for x in range(1, 43):
            k = y - 17
            if k < 3:
                img[y, x] = S[5] if k == 0 else (S[4] if k == 1 else S[3])
            else:
                u = (x - 1) % 8
                if k < 9 and u in (2, 3, 4):
                    img[y, x] = S[0] if k > 4 else S[1]
                elif k < 9:
                    img[y, x] = S[4] if u < 2 else (S[3] if u < 6 else S[2])
                else:
                    img[y, x] = S[2] if k == 9 else S[1]
        px(img, 1, y, S[5])
    # cokol
    for y in range(98, 104):
        for x in range(2, 42):
            img[y, x] = S[3] if y == 98 else (S[2] if h2(seed, x, y) > 0.3 else S[1])
    fill(img, 2, 103, 42, 104, S[0])
    moss(img, 4, 62, 40, 104, 7, 0.85)
    cracks(img, 6, 34, 38, 90, 9, 2)
    # strzelnice
    for sx, sy in ((11, 44), (31, 44), (21, 70)):
        fill(img, sx - 1, sy, sx + 3, sy + 12, S[5]); fill(img, sx, sy + 1, sx + 2, sy + 11, S[0])
        fill(img, sx - 2, sy + 12, sx + 4, sy + 13, S[4]); px(img, sx, sy + 4, S[2])
    # sztandar
    fill(img, 18, 29, 26, 31, W[3]); fill(img, 18, 31, 26, 32, W[1])
    for y in range(32, 62):
        for x in range(18, 26):
            tt = 3 if x < 20 else (2 if x < 24 else 1)
            img[y, x] = CL[tt] if (y + x) % 7 else CL[max(1, tt - 1)]
    for k in range(4):
        for x in range(18 + k, 26 - k):
            img[62 + k, x] = CL[2] if x < 22 else CL[1]
    # godlo: zloty dab
    for (dx, dy) in ((3, 0), (2, 1), (3, 1), (4, 1), (3, 2), (1, 2), (5, 2), (2, 3), (3, 3), (4, 3), (3, 4), (3, 5)):
        px(img, 18 + dx, 38 + dy, G[3] if dx < 4 else G[2])
    # maszt z proporczykiem
    for y in range(0, 7):
        px(img, 21, y, W[3]); px(img, 22, y, W[1])
    for y in range(1, 4):
        for x in range(23, 31 - y):
            px(img, x, y, CL[3] if y % 2 else CL[2])
    outline(img)
    return img


def gate(open_w=64):
    """Brama 128x112 (stopy 64,112): dwie wieze, nad przejsciem most z blankami i luk z podniesiona krata.
    Przejscie wolne (x 32..95), dolna czesc przezroczysta."""
    w, h = 128, 112
    img = canvas(w, h)
    seed = 400
    TW = 32
    for x0 in (0, w - TW):
        for mx in (x0 + 1, x0 + 17):
            _merlon(img, mx, mx + 8 + (1 if mx > x0 + 5 else 0), 6, 17, seed + mx)
    for x in range(0, w):
        in_t = x < TW or x >= w - TW
        if in_t:
            px(img, x, 15, S[3]); px(img, x, 16, S[2])
    # korpus wiez
    for x0 in (0, w - TW):
        ashlar(img, x0, 28, x0 + TW, 108, seed + x0, per=16)
        for y in range(17, 28):
            for x in range(x0, x0 + TW):
                k = y - 17
                u = x % 8
                if k < 3:
                    img[y, x] = (S[5], S[4], S[3])[k]
                elif k < 9 and u in (2, 3, 4):
                    img[y, x] = S[0] if k > 4 else S[1]
                elif k < 9:
                    img[y, x] = S[4] if u < 2 else (S[3] if u < 6 else S[2])
                else:
                    img[y, x] = S[2] if k == 9 else S[1]
        for y in range(108, 112):
            for x in range(x0, x0 + TW):
                img[y, x] = S[3] if y == 108 else (S[2] if h2(seed, x, y) > 0.3 else S[1])
        fill(img, x0, 111, x0 + TW, 112, S[0])
    # most nad przejsciem
    for mx in range(TW + 4, w - TW - 8, 12):
        _merlon(img, mx, mx + 8, 24, 34, seed + mx)
    for x in range(TW, w - TW):
        px(img, x, 33, S[3]); px(img, x, 34, S[2])
    for x in range(TW, w - TW):
        _ = 0
    ashlar(img, TW, 41, w - TW, 64, seed + 7, per=16)
    for y in range(34, 41):
        for x in range(TW, w - TW):
            k = y - 34
            u = x % 8
            if k < 3:
                img[y, x] = (S[5], S[4], S[3])[k]
            elif k < 6 and u in (2, 3, 4):
                img[y, x] = S[0] if k > 3 else S[1]
            elif k < 6:
                img[y, x] = S[4] if u < 2 else (S[3] if u < 6 else S[2])
            else:
                img[y, x] = S[2]
    # luk: otwor
    cx, spring, rise = 64, 66, 24
    def arch_top(x):
        t = (x - cx + 0.5) / 32.0
        return spring - int(rise * math.sqrt(max(0.0, 1 - t * t)))
    for x in range(TW, w - TW):
        yt = arch_top(x)
        for y in range(yt, 112):
            img[y, x] = 0
        # wnetrze tunelu: ciemne
        for y in range(yt, spring + 8):
            dd = (y - spring)
            if dd < 0:
                img[y, x] = S[0] if ((x + y) % 2 == 0 or y < yt + 6) else S[1]
            elif dd < 8:
                if (x + y) % (2 + dd // 3) == 0:
                    img[y, x] = S[0]
    # wieniec klińców
    for x in range(TW, w - TW):
        yt = arch_top(x)
        for k in range(1, 5):
            y = yt - k
            ang = math.atan2(spring - y, x - cx)
            seg = int(ang * 7.0)
            if k == 4:
                c = S[1]
            else:
                c = S[5] if (x < cx and k < 3) else (S[4] if x < cx else S[3])
                if (seg % 2) == 0:
                    c = S[min(6, S.index(c) + 0)] if False else c
                if int(ang * 14) % 2 == 0 and k == 2:
                    c = S[2]
            img[y, x] = c
    # opuszczana krata (podniesiona): ostre groty pod lukiem
    for x in range(TW + 3, w - TW - 3, 6):
        yt = arch_top(x) + 1
        for y in range(yt, yt + 8):
            px(img, x, y, I[3] if y < yt + 7 else I[4])
            px(img, x + 1, y, I[1])
        px(img, x, yt + 8, I[4])
    for x in range(TW + 3, w - TW - 3):
        yt = arch_top(x) + 4
        px(img, x, yt, I[2] if x % 2 else I[3])
    # klucz zwornikowy
    fill(img, 61, arch_top(64) - 8, 67, arch_top(64) - 1, S[5]); fill(img, 62, arch_top(64) - 7, 66, arch_top(64) - 2, S[3])
    px(img, 64, arch_top(64) - 5, G[2]); px(img, 64, arch_top(64) - 4, G[3])
    # slady czasu
    for x0 in (0, w - TW):
        moss(img, x0, 66, x0 + TW, 112, 11 + x0, 0.7)
        cracks(img, x0 + 3, 36, x0 + TW - 3, 90, 13 + x0, 2)
    moss(img, TW, 44, w - TW, 64, 21, 0.3)
    # strzelnice
    for sx in (10, 24, w - 13, w - 27):
        fill(img, sx - 1, 52, sx + 3, 64, S[5]); fill(img, sx, 53, sx + 2, 63, S[0]); fill(img, sx - 2, 64, sx + 4, 65, S[4])
    # sztandary na wiezach
    for bx in (10, w - 18):
        fill(img, bx, 66, bx + 8, 68, W[3]); fill(img, bx, 68, bx + 8, 69, W[1])
        for y in range(69, 98):
            for x in range(bx, bx + 8):
                tt = 3 if x < bx + 2 else (2 if x < bx + 6 else 1)
                img[y, x] = CL[tt] if (y + x) % 7 else CL[max(1, tt - 1)]
        for k in range(4):
            for x in range(bx + k, bx + 8 - k):
                img[98 + k, x] = CL[2] if x < bx + 4 else CL[1]
        for (dx, dy) in ((3, 0), (2, 1), (3, 1), (4, 1), (3, 2), (1, 2), (5, 2), (2, 3), (3, 3), (4, 3), (3, 4), (3, 5)):
            px(img, bx + dx, 74 + dy, G[3] if dx < 4 else G[2])
    outline(img)
    return img


def doors_closed():
    """Wrota zamkniete 128x112 (nakladka): luk wypelniony deskami, zelazne okucia, kolatki, furtka."""
    w, h = 128, 112
    img = canvas(w, h)
    TW, cx, spring, rise = 32, 64, 66, 24
    def arch_top(x):
        t = (x - cx + 0.5) / 32.0
        return spring - int(rise * math.sqrt(max(0.0, 1 - t * t)))
    for x in range(TW, w - TW):
        yt = arch_top(x) + 1
        half = x < cx
        for y in range(yt, 110):
            bi = (x - TW) // 6
            lx = (x - TW) % 6
            t = 3 + int(h2(5, bi) * 2) - 1
            if lx == 0:
                c = W[max(0, t - 2)]
            elif lx == 1:
                c = W[min(5, t + 1)]
            elif lx == 5:
                c = W[max(0, t - 1)]
            else:
                c = W[t] if h2(6, x, y) > 0.2 else W[max(0, t - 1)]
            img[y, x] = c
    # spoina srodkowa
    for y in range(arch_top(63) + 1, 110):
        px(img, 63, y, W[0]); px(img, 64, y, W[1])
    # zelazne pasy z zawiasami
    for yb in (76, 90, 102):
        for x in range(TW + 1, w - TW - 1):
            if abs(x - 63.5) > 0.6:
                px(img, x, yb, I[3] if x < cx else I[2]); px(img, x, yb + 1, I[2] if x < cx else I[1]); px(img, x, yb + 2, I[1])
        for x in range(TW + 3, w - TW - 3, 5):
            px(img, x, yb, I[4])
        # lisc zawiasu
        for x in (TW + 1, w - TW - 2):
            px(img, x, yb - 1, I[3]); px(img, x, yb + 3, I[2])
    # kołatki
    for kx in (58, 69):
        fill(img, kx, 82, kx + 3, 85, I[3]); px(img, kx + 1, 83, W[1]); px(img, kx, 82, I[4])
        px(img, kx + 1, 85, I[2])
    # furtka w lewym skrzydle
    for y in range(80, 109):
        for x in range(40, 51):
            if y in (80, 108) or x in (40, 50):
                img[y, x] = W[0]
    fill(img, 43, 84, 48, 88, I[1]); fill(img, 44, 85, 47, 87, G[1]); px(img, 45, 86, G[2])
    px(img, 48, 98, I[4]); px(img, 48, 99, I[3])
    # prog
    fill(img, TW, 109, w - TW, 112, S[3]); fill(img, TW, 109, w - TW, 110, S[5]); fill(img, TW, 111, w - TW, 112, S[1])
    outline(img, W[0], W[4])
    return img


def doors_open():
    """Wrota otwarte 128x112 (nakladka): skrzydla odchylone przy filarach, widoczne wąskie."""
    w, h = 128, 112
    img = canvas(w, h)
    TW, cx, spring, rise = 32, 64, 66, 24
    for side_ in (0, 1):
        x0 = TW if side_ == 0 else w - TW - 6
        for y in range(68, 111):
            bleed = (y - 68) // 14      # skrzydlo wystaje w dol (blizej widza)
            for dx in range(6):
                x = x0 + dx
                img[y, x] = W[4] if dx < 2 else (W[3] if dx < 4 else W[2])
                if dx == 0:
                    img[y, x] = W[5]
        for yb in (74, 88, 100):
            for dx in range(6):
                px(img, x0 + dx, yb, I[3]); px(img, x0 + dx, yb + 1, I[1])
        px(img, x0 + 2, 90, I[4])
    fill(img, TW, 109, w - TW, 112, S[3]); fill(img, TW, 109, w - TW, 110, S[5]); fill(img, TW, 111, w - TW, 112, S[1])
    outline(img, W[0], W[5])
    return img


PIECES = {'a_wall0': lambda: wall(0), 'a_wall1': lambda: wall(1), 'a_wall2': lambda: wall(2), 'a_wall3': lambda: wall(3), 'a_wall4': lambda: wall(4),
          'a_side0': lambda: side(0), 'a_side1': lambda: side(1), 'a_tower': tower, 'a_gate': gate,
          'a_doors_closed': doors_closed, 'a_doors_open': doors_open}
