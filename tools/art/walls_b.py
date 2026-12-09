"""Koncepcja B: "Gród z kamienia i drewna". Kamienny cokół, smołowana palisada, dachowana galeria strażnicza
(strażnik widoczny między słupami), wieża z kamiennym trzonem i drewnianą izbą, brama jak drewniana bramownica
z dachem. Światło z lewej-góry."""
import math
from wallkit import *

CL = E['cloak']
RF = R


def _roof(img, x0, y0, x1, y1, seed):
    """Dach z gontów (czerwony), dolna krawędź okapu z cieniem."""
    shingles(img, x0, y0, x1, y1 - 2, RF, seed, rowh=3, sw=4, light_x=(x0 + x1) // 2 - 4)
    for x in range(x0, x1):
        img[y1 - 2, x] = RF[1]
        img[y1 - 1, x] = RF[0]


def _post(img, x0, y0, y1, w=4):
    for y in range(y0, y1):
        for dx in range(w):
            img[y, x0 + dx] = W[4] if dx == 0 else (W[3] if dx < w - 1 else W[1])
        if y % 7 == 3:
            img[y, x0 + 1] = W[2]


def _logs(img, x0, y0, x1, y1, seed, per=16):
    """Pionowe, smołowane kłody (ciemniejsze niż palisada), po 8 px; opaski z żelaza w osobnym wywołaniu."""
    for x in range(x0, x1):
        xs = (x - x0) % per
        bi = xs // 8
        lx = xs % 8
        t = 2 + int(h2(seed, bi) * 2)
        for y in range(y0, y1):
            if lx == 0:
                c = W[0]
            elif lx == 1:
                c = W[min(5, t + 2)]
            elif lx == 2:
                c = W[t + 1]
            elif lx < 6:
                c = W[t] if h2(seed, x, y) > 0.18 else W[max(0, t - 1)]
            elif lx == 6:
                c = W[max(0, t - 1)]
            else:
                c = W[1]
            if bi == 0 and 3 <= lx <= 4 and (y + seed) % 13 in (0, 1):
                c = W[1]
            img[y, x] = c


def wall(var=0):
    """16x64 (stopy 8,64): dach okapowy, zadaszona galeria (deski z oknem-otworem), kłody, cokół z kamienia.
    Otwór x 3..12, wiersze 13..22 ma ciemne wnętrze: strażnik jest rysowany na wierzchu, przycięty do otworu.
    var: 0 gładki, 1 okiennica przy otworze, 2 sztandar, 3 mech + bluszcz, 4 uszkodzona."""
    img = canvas(16, 64)
    seed = 500 + var
    _roof(img, 0, 0, 16, 11, seed)
    planks_h(img, 0, 11, 16, 31, seed, ph=4)
    # rama otworu
    fill(img, 2, 12, 14, 13, W[5]); fill(img, 2, 13, 3, 24, W[4]); fill(img, 13, 13, 14, 24, W[1])
    fill(img, 3, 13, 13, 23, W[0]); fill(img, 3, 18, 13, 23, W[1])
    fill(img, 2, 23, 14, 25, W[5]); fill(img, 2, 25, 14, 26, W[1])
    # gzyms galerii (wysunięta podłoga z kroksztynami)
    for y in range(29, 33):
        for x in range(16):
            img[y, x] = W[5] if y == 29 else (W[3] if y == 30 else (W[2] if y == 31 else W[0]))
    for x in range(1, 16, 8):
        for k in range(3):
            px(img, x + k // 2, 32 + k, W[3]); px(img, x + 1 + k // 2, 32 + k, W[1])
    # kłody
    _logs(img, 0, 33, 16, 56, seed)
    for y in (38, 49):
        iron_band(img, 0, 16, y)
    ashlar(img, 0, 54, 16, 64, seed, per=16, ch=5, bw=8, tones=(2, 3, 3, 4))
    fill(img, 0, 63, 16, 64, S[0])
    for x in range(16):
        img[54, x] = S[5] if x % 4 else S[4]
    if var == 1:
        # okiennica odchylona w górę nad otworem
        fill(img, 3, 13, 13, 17, W[3]); fill(img, 3, 13, 13, 14, W[5]); fill(img, 3, 16, 13, 17, W[1])
        for x in range(4, 13, 3):
            px(img, x, 14, W[1]); px(img, x, 15, W[1])
    if var == 2:
        fill(img, 3, 26, 13, 28, W[3])
        for y in range(28, 46):
            for x in range(4, 12):
                tt = 3 if x < 6 else (2 if x < 10 else 1)
                img[y, x] = CL[tt] if (y + x) % 7 else CL[max(1, tt - 1)]
        for k in range(4):
            for x in range(4 + k, 12 - k):
                img[46 + k, x] = CL[2] if x < 8 else CL[1]
        for (dx, dy) in ((3, 0), (2, 1), (3, 1), (4, 1), (3, 2), (1, 2), (5, 2), (2, 3), (3, 3), (4, 3), (3, 4), (3, 5)):
            px(img, 4 + dx, 31 + dy, G[3] if dx < 4 else G[2])
    if var == 3:
        planks_h(img, 3, 13, 13, 23, seed + 5, ph=3, bright=-1)
        fill(img, 3, 13, 13, 14, W[1])
        moss(img, 0, 50, 16, 64, seed, 0.7)
        vines(img, 0, 16, 33, 14, seed)
        px(img, 14, 36, I[3]); px(img, 14, 37, I[4])
    if var == 4:
        for y in range(56, 62):
            if y % 2 == 0:
                for x in range(7, 10):
                    img[y, x] = S[1]
        moss(img, 0, 50, 16, 64, seed, 0.5)
        fill(img, 8, 3, 12, 6, 0)
        px(img, 7, 5, RF[0])
    outline(img, W[0], W[4])
    return img


def side(var=0):
    """16x28 (stopy 8,28): dach galerii oglądany z góry: dwie połacie z gontów, kalenica; dolny pas (16-27) to czoło."""
    img = canvas(16, 28)
    seed = 600 + var
    for y in range(0, 16):
        for x in range(1, 15):
            if x < 8:
                t = 4 if h2(seed, x // 2, y // 3) > 0.55 else 3
                c = RF[t] if (x + (y // 3) * 2) % 4 else RF[t - 1]
                if y % 3 == 2:
                    c = RF[2]
            else:
                t = 2 if h2(seed, x // 2, y // 3) > 0.5 else 1
                c = RF[t + 1] if (x + (y // 3) * 2) % 4 else RF[t]
                if y % 3 == 2:
                    c = RF[1]
            img[y, x] = c
        img[y, 7] = RF[5]
        img[y, 8] = RF[3]
        img[y, 1] = RF[5]
        img[y, 14] = RF[0]
    if var == 1:
        # komin z kapturem
        fill(img, 9, 4, 13, 10, S[3]); fill(img, 9, 4, 10, 10, S[4]); fill(img, 12, 4, 13, 10, S[1]); fill(img, 8, 3, 14, 5, S[5]); fill(img, 8, 5, 14, 6, S[1])
    if var == 0:
        # luk latarni dachowej
        fill(img, 3, 6, 6, 10, W[2]); fill(img, 3, 6, 6, 7, W[4]); fill(img, 4, 8, 5, 10, S[0])
    # czoło
    _logs(img, 1, 16, 15, 27, seed, per=14)
    fill(img, 1, 27, 15, 28, W[0])
    outline(img, W[0], RF[5])
    return img


def _spikes(img, x0, x1, ybase, hgt, seed):
    """Rząd zaostrzonych, smołowanych kłód (parapet), każda 4 px szeroka, różnej wysokości."""
    for i, xs in enumerate(range(x0, x1, 4)):
        top = ybase - hgt + int(h2(seed, i) * 4)
        for y in range(top, ybase):
            for dx in range(min(4, x1 - xs)):
                k = y - top
                if k < 4 and (dx < (3 - k) // 1 and dx < 2 - k // 2 + 0 or dx >= 4 - (3 - k) and k < 3 and dx > 1 + k // 2 + 0):
                    continue
                img[y, xs + dx] = W[4] if dx == 0 else (W[3] if dx == 1 else (W[2] if dx == 2 else W[1]))
        px(img, xs + 1, top, W[5])


def _turret_roof(img, cx, ytop, ybot, halfmax, seed):
    for y in range(ytop, ybot):
        k = (y - ytop) / max(1, ybot - ytop - 1)
        half = int(1 + k * halfmax)
        for x in range(cx - half, cx + half + 1):
            t = 4 if x < cx - 1 else (3 if x < cx + 2 else 2)
            c = RF[t] if (x + ((y - ytop) // 3) * 2) % 5 else RF[t - 1]
            if (y - ytop) % 3 == 2:
                c = RF[max(0, t - 2)]
            img[y, x] = c
    for x in range(cx - halfmax - 2, cx + halfmax + 3):
        px(img, x, ybot, RF[2] if x < cx else RF[1]); px(img, x, ybot + 1, RF[0])
    # żelazny szpic
    for y in range(max(0, ytop - 6), ytop + 1):
        px(img, cx, y, I[3]); px(img, cx + 1, y, I[1])
    px(img, cx, max(0, ytop - 7), G[3])


def _slit(img, sx, sy, hgt=11):
    fill(img, sx - 1, sy, sx + 3, sy + hgt, S[5]); fill(img, sx, sy + 1, sx + 2, sy + hgt - 1, S[0])
    fill(img, sx - 2, sy + hgt, sx + 4, sy + hgt + 1, S[4]); px(img, sx, sy + 3, S[2])


def _banner(img, bx, by, ln=28):
    fill(img, bx, by, bx + 8, by + 2, W[3]); fill(img, bx, by + 2, bx + 8, by + 3, W[1])
    for y in range(by + 3, by + 3 + ln):
        for x in range(bx, bx + 8):
            tt = 3 if x < bx + 2 else (2 if x < bx + 6 else 1)
            img[y, x] = CL[tt] if (y + x) % 7 else CL[max(1, tt - 1)]
    for k in range(4):
        for x in range(bx + k, bx + 8 - k):
            img[by + 3 + ln + k, x] = CL[2] if x < bx + 4 else CL[1]
    for (dx, dy) in ((3, 0), (2, 1), (3, 1), (4, 1), (3, 2), (1, 2), (5, 2), (2, 3), (3, 3), (4, 3), (3, 4), (3, 5)):
        px(img, bx + dx, by + 8 + dy, G[3] if dx < 4 else G[2])


def tower():
    """Wieża 48x112: wysoki kamienny trzon ze strzelnicami i przyporami, wysunięta drewniana korona (hurdycja)
    ze szpiczastym parapetem i otworami, wysoki stożkowy dach z żelaznym szpicem i proporcem."""
    img = canvas(48, 112)
    seed = 700
    # trzon kamienny
    ashlar(img, 5, 54, 43, 106, seed, per=38, ch=7, bw=9)
    # skarpa cokołu (szersza)
    for y in range(98, 112):
        for x in range(2, 46):
            img[y, x] = S[3] if y == 98 else (S[2] if h2(seed, x, y) > 0.3 else S[1])
        if y % 5 == 0:
            for x in range(2, 46):
                img[y, x] = S[1]
    ashlar(img, 2, 99, 46, 111, seed + 3, per=44, ch=6, bw=11, tones=(1, 2, 2, 3))
    fill(img, 2, 111, 46, 112, S[0])
    for x in range(2, 46):
        img[98, x] = S[4] if x % 4 else S[5]
    # przypory
    for bx in (5, 39):
        for y in range(60, 98):
            for dx in range(4):
                img[y, bx + dx] = S[4] if dx == 0 else (S[3] if dx < 3 else S[1])
        for k in range(3):
            fill(img, bx, 60 + k, bx + 4, 61 + k, S[5] if k == 0 else S[2])
    # strzelnice
    for sx, sy in ((14, 62), (32, 62), (23, 78)):
        _slit(img, sx, sy)
    # kamienne kroksztyny pod koroną
    for x in range(3, 45, 6):
        for k in range(5):
            fill(img, x, 54 + k, x + 3 - k // 2, 55 + k, S[4] if k == 0 else (S[2] if k < 3 else S[1]))
    # korona drewniana (hurdycja), wysunięta
    planks_h(img, 1, 38, 47, 54, seed + 1, ph=4)
    fill(img, 0, 37, 48, 38, W[5]); fill(img, 0, 38, 48, 39, W[1])
    fill(img, 0, 52, 48, 55, W[2]); fill(img, 0, 52, 48, 53, W[4]); fill(img, 0, 54, 48, 55, W[0])
    for ox in (6, 20, 34):
        fill(img, ox, 41, ox + 8, 50, W[0]); fill(img, ox + 1, 42, ox + 7, 49, W[1])
        fill(img, ox - 1, 40, ox + 9, 41, W[5]); fill(img, ox - 1, 50, ox + 9, 51, W[4])
    # jedno oświetlone okienko (emisyjne) w środku
    fill(img, 22, 43, 26, 48, G[1]); fill(img, 23, 44, 25, 47, G[2]); px(img, 24, 45, G[3])
    # szpiczasty parapet nad hurdycją
    _spikes(img, 1, 47, 38, 11, seed)
    # dach: stożek, wysoki
    _turret_roof(img, 24, 6, 27, 13, seed)
    # proporczyk
    for y in range(0, 5):
        px(img, 24, y, W[3])
    for y in range(0, 3):
        for x in range(25, 32 - y):
            px(img, x, y, CL[3] if y % 2 else CL[2])
    # drzwiczki
    fill(img, 20, 86, 28, 98, W[0]); planks_v(img, 21, 87, 27, 98, seed + 4, pw=3, bright=-1)
    for x in range(21, 27):
        px(img, x, 87, W[5])
    px(img, 25, 93, I[4])
    # sztandar
    moss(img, 5, 74, 43, 112, 8, 0.6)
    cracks(img, 8, 66, 40, 96, 4, 2)
    outline(img, W[0], W[4])
    return img


def gate(open_w=64):
    """Brama 128x112: dwa wysokie filary z kamienia, nad nimi wieżyczki z dachami stożkowymi i szpiczastym
    parapetem; nad przejściem wysunięta hurdycja z otworami dla strażników i tarczą z godłem; nadproże z belki."""
    w, h = 128, 112
    img = canvas(w, h)
    seed = 800
    TW = 32
    # parapet z kłód nad mostem
    _spikes(img, TW, w - TW, 36, 12, seed)
    # hurdycja nad przejściem
    planks_h(img, TW, 36, w - TW, 56, seed + 1, ph=4)
    fill(img, TW, 35, w - TW, 36, W[5])
    for ox in (TW + 5, TW + 41):
        fill(img, ox, 40, ox + 12, 51, W[0]); fill(img, ox + 1, 41, ox + 11, 50, W[1]); fill(img, ox + 1, 46, ox + 11, 50, W[0])
        fill(img, ox - 1, 39, ox + 13, 40, W[5]); fill(img, ox - 1, 51, ox + 13, 52, W[4])
    # tarcza z godłem w środku
    fill(img, 56, 38, 72, 52, W[0])
    for y in range(39, 51):
        for x in range(57, 71):
            k = (x - 57) / 13.0
            if y > 46 and abs(x - 63.5) > (50 - y) * 2.6:
                continue
            img[y, x] = CL[3] if k < 0.3 else (CL[2] if k < 0.75 else CL[1])
    for (dx, dy) in ((3, 0), (2, 1), (3, 1), (4, 1), (3, 2), (1, 2), (5, 2), (2, 3), (3, 3), (4, 3), (3, 4), (3, 5)):
        px(img, 60 + dx, 41 + dy, G[3] if dx < 4 else G[2])
    for x in range(TW, w - TW):
        img[52, x] = W[2]; img[53, x] = W[4]; img[54, x] = W[2]; img[55, x] = W[0]
    for x in range(TW + 2, w - TW, 8):
        for k in range(3):
            px(img, x + k // 2, 56 + k, W[3]); px(img, x + 1 + k // 2, 56 + k, W[1])
    # filary: kamień, strzelnice, korona drewniana
    for x0 in (0, w - TW):
        ashlar(img, x0 + 1, 52, x0 + TW - 1, 108, seed + x0, per=16, ch=7)
        for y in range(108, 112):
            for x in range(x0, x0 + TW):
                img[y, x] = S[3] if y == 108 else (S[2] if h2(seed, x, y) > 0.3 else S[1])
        fill(img, x0, 111, x0 + TW, 112, S[0])
        planks_h(img, x0, 34, x0 + TW, 52, seed + x0 + 1, ph=4)
        fill(img, x0 - 0, 33, x0 + TW, 34, W[5]); fill(img, x0, 52, x0 + TW, 55, W[2]); fill(img, x0, 52, x0 + TW, 53, W[4]); fill(img, x0, 54, x0 + TW, 55, W[0])
        fill(img, x0 + 10, 38, x0 + 22, 49, W[0]); fill(img, x0 + 11, 39, x0 + 21, 48, W[1]); fill(img, x0 + 9, 37, x0 + 23, 38, W[5]); fill(img, x0 + 9, 49, x0 + 23, 50, W[4])
        _spikes(img, x0, x0 + TW, 34, 10, seed + x0)
        _turret_roof(img, x0 + 16, 8, 26, 14, seed + x0)
        for sx in (x0 + 7, x0 + 22):
            _slit(img, sx, 66, 13)
        moss(img, x0 + 1, 70, x0 + TW - 1, 112, 3 + x0, 0.7)
        cracks(img, x0 + 4, 60, x0 + TW - 4, 100, 5 + x0, 1)
    # nadproże: belka
    for y in range(58, 68):
        for x in range(TW, w - TW):
            t = (y - 58) / 9
            img[y, x] = W[5] if t < 0.15 else (W[4] if t < 0.4 else (W[3] if t < 0.7 else W[2]))
            if y == 67:
                img[y, x] = W[1]
        if y % 4 == 0:
            for x in range(TW + 2, w - TW, 9):
                img[y, x] = W[1]
    for x in range(TW + 4, w - TW - 3, 8):
        px(img, x, 62, I[4]); px(img, x, 63, I[1])
    for k in range(10):
        for dx in range(3):
            px(img, TW + k + dx, 68 + k, W[3] if dx < 2 else W[2])
            px(img, w - TW - 1 - k - dx, 68 + k, W[2] if dx < 2 else W[1])
    for xx in (TW, w - TW - 4):
        iron_band(img, xx, xx + 4, 69)
    # sztandary na filarach
    for bx in (12, w - 20):
        _banner(img, bx, 90 - 20, 26)
    outline(img, W[0], W[4])
    return img


def doors_closed():
    """Wrota zamknięte (nakładka 128x112): deski w ramie, ryglowana belka, zawiasy, furtka ze świeczką."""
    w, h = 128, 112
    img = canvas(w, h)
    TW = 32
    planks_v(img, TW, 69, w - TW, 108, 41, pw=5)
    for x in range(TW, w - TW):
        px(img, x, 68, W[0]); px(img, x, 69, W[4])
    for y in range(69, 108):
        px(img, 63, y, W[0]); px(img, 64, y, W[1])
    for yb in (78, 92, 103):
        for x in range(TW, w - TW):
            if abs(x - 63.5) > 0.6:
                px(img, x, yb, I[3] if x < 64 else I[2]); px(img, x, yb + 1, I[1])
        for x in range(TW + 2, w - TW - 2, 6):
            px(img, x, yb, I[4])
    # rygiel na kłódce
    fill(img, 52, 86, 76, 90, W[4]); fill(img, 52, 90, 76, 91, W[1]); fill(img, 52, 86, 76, 87, W[5])
    fill(img, 61, 90, 67, 96, I[3]); fill(img, 62, 91, 66, 95, I[1]); px(img, 64, 93, G[2])
    # furtka
    fill(img, 40, 82, 50, 108, W[0]); planks_v(img, 41, 83, 49, 108, 43, pw=3, bright=-1)
    fill(img, 43, 87, 48, 92, I[1]); fill(img, 44, 88, 47, 91, G[1]); px(img, 45, 89, G[2])
    px(img, 48, 98, I[4])
    fill(img, TW, 108, w - TW, 112, S[3]); fill(img, TW, 108, w - TW, 109, S[5]); fill(img, TW, 111, w - TW, 112, S[1])
    outline(img, W[0], W[4])
    return img


def doors_open():
    """Wrota otwarte (nakładka): skrzydła przy filarach."""
    w, h = 128, 112
    img = canvas(w, h)
    TW = 32
    for side_ in (0, 1):
        x0 = TW if side_ == 0 else w - TW - 6
        for y in range(70, 109):
            for dx in range(6):
                img[y, x0 + dx] = W[5] if dx == 0 else (W[4] if dx < 3 else (W[3] if dx < 5 else W[2]))
        for yb in (76, 90, 101):
            for dx in range(6):
                px(img, x0 + dx, yb, I[3]); px(img, x0 + dx, yb + 1, I[1])
    fill(img, TW, 108, w - TW, 112, S[3]); fill(img, TW, 108, w - TW, 109, S[5]); fill(img, TW, 111, w - TW, 112, S[1])
    outline(img, W[0], W[5])
    return img


PIECES = {'b_wall0': lambda: wall(0), 'b_wall1': lambda: wall(1), 'b_wall2': lambda: wall(2), 'b_wall3': lambda: wall(3), 'b_wall4': lambda: wall(4),
          'b_side0': lambda: side(0), 'b_side1': lambda: side(1), 'b_tower': tower, 'b_gate': gate,
          'b_doors_closed': doors_closed, 'b_doors_open': doors_open}
