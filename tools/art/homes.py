"""Wnętrza: chata leśnika Garrowa Fenna i strażnica Sery Valk (Hollowmere), styl jak dom Pella (farm_interior.py).

Zasady z STYLE.md: światło z lewej-góry, obrys z rampy, bez rzucanych cieni, ramp tylko z epic.E lub własne z przesunięciem barwy.
Klatki wybiera gra (src/ui/homefloor.js): palenisko/piec 0-3 (ogień), łóżka 0 puste, 1-2 śpi (oddech), kot 0-1.
Podgląd: python3 homes.py [forester|guard] plik.png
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
import farm_interior as FM
from shop_interior import fill, ball, ell, outline, W_, I, GD, GL, DARKW, STRAW, ROPE, CREAM, LEATHER, HONEY, JAM

px = FM.px
line = FM.line
STEEL = FI.STEEL
SOOT, EMBER, HOT = FI.SOOT, FI.EMBER, FI.HOT
GREY = FM.GREY
S_ = E['stone']
FUR = ramp('#1c120c', '#3c2614', '#5e3e22', '#845a34', '#a8804c')       # brązowe futro (niedźwiedź/jeleń)
WOLF = ramp('#1c1a20', '#3a383e', '#625e62', '#8c8884', '#b8b2a8', '#d8d2c6')   # wilcza skóra
BONE = ramp('#4a3c34', '#847460', '#b4a284', '#d8cba8', '#efe6c8')
FERN = ramp('#10240e', '#24501c', '#3c6c28', '#5c8c3a')
NAVY = ramp('#080c1e', '#10204a', '#1c3478', '#2c4c9a', '#4a6cba')
HAY = ramp('#3a2a10', '#7a5a1c', '#b08a30', '#d8b44c', '#f0d878')
IRON = ramp('#100e16', '#22202c', '#3e3c4e', '#605e72', '#8c8aa0')
TABBY = ramp('#1e1a1a', '#403834', '#6c5c4c', '#98826a', '#c4aa88')


def _remap(img, rmp, drop=1):
    """Przyciemnia piksele należące do rampy o `drop` stopni (okopcona podłoga)."""
    idx = {tuple(c): i for i, c in enumerate(rmp)}
    out = img.copy()
    for y in range(img.shape[0]):
        for x in range(img.shape[1]):
            i = idx.get(tuple(img[y, x]))
            if i is not None:
                out[y, x] = rmp[max(0, i - drop)]
    return out


# =========================================================== CHATA LEŚNIKA
def cabin_floor_tile(seed):
    """Ciemne, wydeptane deski z igliwiem i ziemią przyniesioną na butach."""
    img = _remap(IN.floor_tile(seed + 40), DARKW, 1)
    rnd = random.Random(1300 + seed)
    for _ in range(3):                                        # igły sosny
        x, y = rnd.randrange(1, 13), rnd.randrange(1, 15)
        px(img, x, y, FERN[1]); px(img, x + 1, y + 1, FERN[2])
    if seed % 2:                                              # grudka ziemi
        x, y = rnd.randrange(3, 12), rnd.randrange(3, 12)
        px(img, x, y, E['dirt'][1]); px(img, x + 1, y, E['dirt'][2])
    return img


def _antlers(img, cx, y0):
    """Trofeum: drewniana tarcza, czaszka jelenia, po trzy odnogi poroża z każdej strony."""
    for y in range(y0 + 10, y0 + 22):
        for x in range(cx - 7, cx + 8):
            d = ((x - cx) / 7.2) ** 2 + ((y - (y0 + 15)) / 6.2) ** 2
            if d <= 1:
                px(img, x, y, W_[4] if x < cx - 2 and y < y0 + 14 else W_[3] if d < .7 else W_[2])
    ell(img, cx, y0 + 15, 3.2, 4.6, BONE, 1, 4)
    px(img, cx - 1, y0 + 14, BONE[0]); px(img, cx + 1, y0 + 14, BONE[0]); px(img, cx, y0 + 18, BONE[1])
    for sgn in (-1, 1):
        px(img, cx + sgn * 2, y0 + 11, BONE[3])
        pts = [(cx + sgn * 2, y0 + 11), (cx + sgn * 5, y0 + 6), (cx + sgn * 6, y0 + 1), (cx + sgn * 9, y0 - 3)]
        for (a, b), (c, d) in zip(pts, pts[1:]):
            line(img, a, b, c, d, BONE[4] if sgn < 0 else BONE[3])
        line(img, cx + sgn * 5, y0 + 6, cx + sgn * 9, y0 + 5, BONE[3])
        line(img, cx + sgn * 6, y0 + 2, cx + sgn * 3, y0 - 2, BONE[3])
        px(img, cx + sgn * 9, y0 - 4, BONE[4]); px(img, cx + sgn * 9, y0 + 4, BONE[4]); px(img, cx + sgn * 3, y0 - 3, BONE[4])


def _bow(img, x, y0, h, sgn=1):
    """Łuk: wygięta łodyga drewna i cięciwa."""
    for k in range(h):
        bend = int(round(math.sin(k / (h - 1) * math.pi) * 3)) * sgn
        px(img, x + bend, y0 + k, STRAW[5] if k % 4 else STRAW[4]); px(img, x + bend + 1, y0 + k, STRAW[3]); px(img, x + bend + 2, y0 + k, STRAW[1])
    line(img, x, y0, x, y0 + h - 1, ROPE[2])
    px(img, x - 1, y0, I[3]); px(img, x - 1, y0 + h - 1, I[3])


def _quiver(img, x, y0):
    """Kołczan ze skóry z trzema lotkami (pióra) wystającymi z góry."""
    for yy in range(y0 + 4, y0 + 18):
        for xx in range(x, x + 6):
            c = LEATHER[4] if xx == x else LEATHER[3] if xx < x + 4 else LEATHER[1]
            if yy in (y0 + 8, y0 + 14):
                c = LEATHER[1] if xx > x else LEATHER[2]
            px(img, xx, yy, c)
    for k, (fx, fc) in enumerate(((x + 1, CREAM[4]), (x + 3, E['cloak'][3]), (x + 4, CREAM[3]))):
        for yy in range(y0, y0 + 5):
            px(img, fx, yy, fc if yy < y0 + 3 else W_[3])
        px(img, fx + 1 if k != 1 else fx - 1, y0 + 1, fc)


def _wall_map(img, x0, y0, w=30, h=22, pins=3, smudge=True):
    """Mapa okolicy na pergaminie: las, rzeka, trakt, wioska, czerwone pinezki; w rogu czarna plama (Szepczący Las)."""
    fill(img, x0, y0, x0 + w, y0 + h, CREAM[3])
    fill(img, x0, y0, x0 + w, y0 + 1, CREAM[4]); fill(img, x0, y0, x0 + 1, y0 + h, CREAM[4])
    fill(img, x0 + w - 1, y0, x0 + w, y0 + h, CREAM[1]); fill(img, x0, y0 + h - 1, x0 + w, y0 + h, CREAM[1])
    rnd = random.Random(w * 7 + h)
    for _ in range(26):                                       # lasy: ciemnozielone kępy
        px(img, x0 + 3 + rnd.randrange(w - 6), y0 + 3 + rnd.randrange(h - 8), FERN[2])
    for k in range(w - 6):                                    # rzeka: niebieska kreska z meandrem
        px(img, x0 + 3 + k, y0 + h - 7 + int(round(math.sin(k / 3.2) * 1.6)), GL[3])
    for k in range(h - 8):                                    # trakt
        px(img, x0 + w // 2 + int(round(math.sin(k / 2.3))), y0 + 3 + k, E['dirt'][3])
    fill(img, x0 + w // 2 - 1, y0 + h // 2, x0 + w // 2 + 2, y0 + h // 2 + 2, W_[2])
    if smudge:                                                # Szepczący Las: ciemna plama z fioletem
        for y in range(y0 + 3, y0 + 9):
            for x in range(x0 + 3, x0 + 12):
                if ((x - x0 - 7) / 5.0) ** 2 + ((y - y0 - 6) / 3.2) ** 2 <= 1:
                    px(img, x, y, ramp('#10081c', '#241438', '#3c2458')[(x + y) % 3])
    for k in range(pins):
        bx, by = x0 + 14 + (k * 5) % 12, y0 + 5 + (k * 7) % 9
        px(img, bx, by, E['cloak'][3]); px(img, bx, by - 1, E['cloak'][4] if len(E['cloak']) > 4 else E['cloak'][3])
    fill(img, x0 - 1, y0 - 1, x0 + 1, y0 + 1, I[3]); px(img, x0 + w - 1, y0, I[3])


def cabin_wall(lit=False):
    """Tylna ściana chaty (14 kafli): kamienna płyta komina nad kuchnią, dwa okna, poroże, mapa lasu, suszone zioła i grzyby na belce."""
    img = IN.back_wall(14, windows=(84, 186), shelves=(), board=None, sconces=(), lit=lit)
    rnd = random.Random(63)
    # płyta komina: kamień w kolorze okopconym, półka z naczyniami, zwężenie ku górze
    for y in range(5, 29):
        for x in range(14, 74):
            if abs(x - 44) > 30 - (28 - y) * .12 - (0 if y > 8 else 2):
                continue
            px(img, x, y, B.S[0])
    sub = canvas(60, 24)
    B.stone_wall(sub, 0, 0, 59, 23, 19, row_h=5)
    for y in range(24):
        for x in range(60):
            k = B.C2R.get(tuple(sub[y, x]))
            if k:
                r_, i_ = k
                img[5 + y, 14 + x] = r_[max(0, i_ - 3)]
    for x in range(12, 76):
        px(img, x, 25, W_[4]); px(img, x, 26, W_[3]); px(img, x, 27, W_[1])
    for sx, col in ((18, GL), (24, CREAM), (62, HONEY), (68, JAM)):
        for y in range(20, 25):
            for dx in range(4):
                px(img, sx + dx, y, col[3] if dx == 0 else col[2] if dx < 3 else col[1])
    _antlers(img, 112, 5)
    _wall_map(img, 130, 12, 30, 22)
    for hx in (22, 54, 104, 168, 214):
        SI._herb_bundle(img, hx, 4, rnd)
    for hx in (80, 150, 232):
        SI._onion_string(img, hx, 4, rnd)
    for hx in (10, 232):
        ell(img, hx, 9, 3, 4, FUR, 1, 4); px(img, hx, 4, ROPE[2]); px(img, hx, 5, ROPE[2])
    return img


def cabin_hearth(frame=0):
    """Kamienna kuchnia 52x56 (blat na wysokości dłoni jak u Pella, bo leśnik stoi za nią): kamienny blok z łukowym paleniskiem,
    żeliwny kocioł z gulaszem na blacie, miedziany czajnik, zając na żelaznym rożnie z boku; klatki ognia 0-3."""
    w, h = 52, 56
    img = canvas(w, h)
    ytop, yface = 28, 34
    for y in range(ytop, yface):                                  # blat: płyta z ciosu
        for x in range(1, w - 1):
            t = (x - 1) / (w - 2)
            px(img, x, y, B.S[5] if y == ytop else dither_pick(B.S, .62 - t * .3 - (y - ytop) * .04, x, y, 2, 5))
    sub = canvas(w, h - yface)
    B.stone_wall(sub, 1, 0, w - 2, h - yface - 1, 13, row_h=5)
    img[yface:] = np.where(sub[..., 3:4] > 0, sub, img[yface:])
    for x in range(1, w - 1):
        px(img, x, yface, B.S[1])
    fx0, fx1, fy0 = 10, 42, yface + 6                             # sklepione palenisko
    for y in range(fy0, h - 2):
        for x in range(fx0, fx1):
            r = (x - (fx0 + fx1) / 2) / ((fx1 - fx0) / 2)
            if y < fy0 + 5 and abs(r) > math.sqrt(max(0, 1 - ((fy0 + 5 - y) / 5) ** 2)):
                continue
            px(img, x, y, SOOT[1] if y < h - 6 else SOOT[0])
    for x in range(fx0 - 1, fx1 + 1):
        px(img, x, fy0 - 1, B.S[4]); px(img, x, fy0 - 2, B.S[3])
    for x in range(fx0 + 3, fx1 - 2):                              # jedna bryła ognia z językami: wysokość z sumy fal, faza zależy od klatki
        ph = frame * 1.57
        hh = 5.5 + 3.2 * math.sin(x * .85 + ph) + 2.4 * math.sin(x * 1.7 - ph * 1.3) + 2.2 * math.cos(x * .35 + ph)
        edge = min(x - (fx0 + 3), fx1 - 3 - x)
        hh = max(2, min(hh, 3 + edge * 1.4))
        for i in range(int(hh)):
            y = h - 4 - i
            tt = i / max(1, hh)
            cc = HOT[5] if tt < .25 and abs(x - 26) < 9 else HOT[4] if tt < .5 else HOT[3] if tt < .78 else HOT[2]
            px(img, x, y, cc)
    fill(img, fx0 + 2, h - 4, fx1 - 2, h - 2, EMBER[3])
    for k in range(5):
        px(img, fx0 + 3 + k * 6, h - 4, HOT[4])
    cx, gy = 20, ytop - 1                                         # kocioł
    ell(img, cx, gy - 5, 10, 8, I, 1, 4)
    fill(img, cx - 10, gy - 12, cx + 10, gy - 10, I[2])
    ell(img, cx, gy - 12, 10, 3.2, I, 1, 4)
    ell(img, cx, gy - 12.5, 8.2, 2.3, ramp('#2a0a08', '#5a2410', '#8a4a1c', '#b87a34', '#d8a04c'), 1, 3)
    for k, (bx_, by_) in enumerate(((cx - 4, -13), (cx + 3, -12), (cx - 1, -14))):
        if (frame + k) % 4 < 2:
            px(img, bx_, gy + by_, GD[3]); px(img, bx_ + 1, gy + by_, GD[2])
    for k in range(3):
        px(img, cx - 11, gy - 8 + k, I[4]); px(img, cx + 10, gy - 8 + k, I[2])
    kx = 38                                                       # miedziany czajnik
    ell(img, kx, gy - 3, 5, 4, ramp('#2a0e08', '#5a2410', '#9a4a1c', '#c8782c', '#e8a050'), 1, 4)
    fill(img, kx - 2, gy - 8, kx + 3, gy - 6, E['fl_y'][1]); px(img, kx, gy - 9, E['fl_y'][2])
    line(img, kx + 4, gy - 4, kx + 8, gy - 8, E['fl_y'][1])
    for yy in range(2, ytop):                                     # róż na lewym boku: rama z zającem
        px(img, 3, yy + 4, I[3]) if yy > 14 else None
    for k in range(10):
        px(img, 3 + k % 2, 17 + k, I[3]) if k < 11 else None
    ell(img, 3, 22, 2.4, 3.6, FUR, 1, 3)                          # zając
    px(img, 2, 18, FUR[4]); px(img, 3, 17, FUR[3])
    return outline(img, S_)


def cabin_bench(w=60, h=30):
    """Stół do łuków i sideł: półwykonany łuk w imadle, strzały z lotkami, szpula cięciwy, nóż, osełka, wióry."""
    top = 9
    img = canvas(w, h)
    for y in range(h):
        for x in range(1, w - 1):
            t = x / w
            if y < top:
                c = W_[5] if y == 1 and t < .8 else dither_pick(W_, .72 - t * .25 - y * .02, x, y, 3, 5)
                if y == 0: c = W_[4]
                if y == top - 1: c = W_[2]
            elif y == top:
                c = W_[1]
            else:
                c = dither_pick(W_, .58 - t * .22 - (y - top) * .006, x, y, 1, 4)
                if x in (1, w - 2): c = W_[3] if x == 1 else W_[1]
                if y >= h - 2: c = DARKW[1]
                if y == h - 8: c = W_[2]
            img[y, x] = c
    for x in range(3, w - 3, 5):                                # deski czoła
        for y in range(top + 1, h - 8):
            px(img, x, y, W_[1])
    fill(img, 4, h - 7, 22, h - 5, W_[3]); fill(img, 4, h - 7, 22, h - 6, W_[4])   # półka na dole z nożami i zwojem
    ell(img, 40, h - 4.5, 7, 2.2, ROPE, 1, 3)
    _quiver(img, 6, h - 22 + 6) if False else None
    fill(img, 4, 1, 10, 7, I[3]); fill(img, 4, 1, 10, 2, I[4]); fill(img, 8, 2, 10, 7, I[1])   # imadło
    for k in range(3):                                          # łuk w naprawie (drzewce na imadle)
        line(img, 8, 2 + k, 31, 4 + k, W_[4] if k == 0 else W_[3] if k == 1 else W_[2])
    for k in range(4):                                          # strzały z lotkami
        y0 = 3 + k
        line(img, 33, y0, 50, y0 + 1, STRAW[4] if k % 2 else STRAW[3])
        px(img, 33, y0, CREAM[4]); px(img, 34, y0 - 1 + (k % 2), CREAM[3]); px(img, 35, y0 - 1, E['cloak'][3] if k % 2 else CREAM[4])
        px(img, 51, y0 + 1, STEEL[4])
    ell(img, 54, 4.2, 3, 1.6, ramp('#2a2224', '#54484a', '#827270', '#b4a498'), 1, 3)   # osełka
    fill(img, 54, 1, 57, 3, STEEL[4]); px(img, 57, 2, STEEL[2])                           # nóż
    for k in range(8):                                          # wióry i pióra
        px(img, 14 + (k * 3) % 18, 6 + (k % 2), W_[5] if k % 2 else STRAW[5])
    return outline(img, W_)


def pelt_frame(w=38, h=52):
    """Rama do garbowania: dwa słupy, poprzeczki, wilcza skóra naciągnięta sznurami z kołeczków (łapy, ogon, ślad po strzale)."""
    img = canvas(w, h)
    for x0 in (2, w - 5):
        for y in range(h):
            for x in range(x0, x0 + 3):
                px(img, x, y, W_[4] if x == x0 else W_[3] if x == x0 + 1 else W_[1])
    for yy in (4, h - 8):
        for x in range(2, w - 2):
            px(img, x, yy, W_[4]); px(img, x, yy + 1, W_[2]); px(img, x, yy + 2, W_[1])
    cx = w // 2
    for y in range(8, h - 8):                                   # skóra: owal z łapami, jasny brzuch
        yy = (y - 8) / (h - 16)
        hw = 11 * math.sin(math.pi * (.08 + yy * .86)) ** .6 + (4 if (yy < .22 or .62 < yy < .8) else 0)
        for x in range(int(cx - hw), int(cx + hw) + 1):
            t = (x - (cx - hw)) / max(1, 2 * hw)
            L = .75 - t * .4 - yy * .1 + (hash((x, y)) % 3) * .05
            px(img, x, y, dither_pick(WOLF, L, x, y, 1, 5))
    for y in range(14, h - 16):                                 # jaśniejszy pas po środku (brzuch)
        for x in range(cx - 2, cx + 2):
            if (x + y) % 3: px(img, x, y, WOLF[4])
    for k, (a, b) in enumerate(((6, 12), (31, 12), (6, h - 14), (31, h - 14))):   # sznury do ramy
        line(img, a, b, 4 if a < cx else w - 5, 8 + k * 9 % 30 + 4, ROPE[2])
        px(img, a, b, ROPE[3])
    px(img, cx - 2, 12, E['cloak'][2]); px(img, cx - 2, 13, E['cloak'][1])    # dziura po strzale, krew
    for y in range(h - 14, h - 6):                              # ogon w dół
        for x in range(cx - 2, cx + 3):
            px(img, x, y, WOLF[2 + (x + y) % 2])
    return outline(img, W_)


def bow_rack(w=34, h=52):
    """Stojak: dwa łuki, dwie włócznie myśliwskie, róg i kołczan na drągu."""
    img = canvas(w, h)
    for y in range(2, h - 2):                                    # deska tła, żeby łuki było widać na ciemnej podłodze
        for x in range(4, w - 4):
            px(img, x, y, DARKW[2] if (x // 5) % 2 else DARKW[3])
    for x0 in (2, w - 6):
        for y in range(4, h):
            for x in range(x0, x0 + 4):
                px(img, x, y, W_[5] if x == x0 else W_[4] if x == x0 + 1 else W_[3] if x == x0 + 2 else W_[1])
    for yy in (14, 28):
        for x in range(1, w - 1):
            px(img, x, yy, W_[5]); px(img, x, yy + 1, W_[3]); px(img, x, yy + 2, W_[1])
    _bow(img, 9, 2, 30, 1); _bow(img, 16, 4, 26, -1)
    for sx in (22, 27):                                          # włócznie: grot + drzewce
        for y in range(8, h - 2):
            px(img, sx, y, STRAW[4]); px(img, sx + 1, y, STRAW[2])
        for j in range(5):
            wd = (0, 1, 1, 1, 0)[j]
            fill(img, sx - wd, 3 + j, sx + 2 + wd, 4 + j, STEEL[5] if j < 3 else STEEL[3])
    _quiver(img, 4, 31)
    # róg przy słupie
    for k in range(9):
        px(img, 28 - k // 2, 33 + k // 3 + (k // 5), BONE[4 - (k > 4)])
    return outline(img, W_)


def cabin_bed(frame=0, w=38, h=40):
    """Łóżko leśnika: drewniane wezgłowie, skórzana poduszka, narzuta ze skór (brąz i szarość) z jasną lamówką z futra;
    klatki 1-2: śpi w zielonym kapturze, zarost, oddech unosi narzutę."""
    img = IN.bed(w, h).copy()
    br = 0 if frame < 2 else 1
    for y in range(12, 19):                                     # tło pod poduszką: wełniany koc
        for x in range(2, w - 2):
            px(img, x, y, FERN[1] if (x + y) % 4 else FERN[2])
    rnd = random.Random(8)
    for y in range(19 - br, h - 6):                             # narzuta: dwie duże skóry, szew pośrodku
        for x in range(2, w - 2):
            rmp = FUR if x < w // 2 + 2 else ramp('#1c1a1c', '#3a3430', '#5e544a', '#80746a', '#a29684')
            v = .68 - (x - 2) / w * .22 - (y - 19) / 40 * .25 + (rnd.random() - .5) * .16
            c = dither_pick(rmp, v, x, y, 1, len(rmp) - 1)
            if y < 22 - br:
                c = rmp[-1] if (x + y) % 3 else rmp[-2]        # jasna lamówka (futro przy brzegu)
            if abs(x - (w // 2 + 2)) == 0:
                c = rmp[0]
            px(img, x, y, c)
    for y in range(12, 18):                                     # poduszka ze skóry
        for x in range(8, w - 8):
            if ((x + .5 - w / 2) / (w / 2 - 8)) ** 2 + ((y + .5 - 15) / 3.4) ** 2 <= 1:
                px(img, x, y, LEATHER[4] if x < w // 2 - 2 and y < 15 else LEATHER[3])
    if frame:
        skin = E['skin']
        for y in range(11 - br, 19 - br):
            for x in range(12, w - 12):
                d = ((x + .5 - w / 2) / 6.0) ** 2 + ((y + .5 - (15 - br)) / 4.4) ** 2
                if d <= 1:
                    L = -.4 * (x - w / 2) / 6 - .5 * (y - 15) / 4 + .4
                    px(img, x, y, dither_pick(skin, (L + .3) / 1.1, x, y, 1, 4))
        for x in range(11, w - 11):                             # zielony kaptur
            for y in range(8 - br, 14 - br):
                d = ((x + .5 - w / 2) / 7.2) ** 2 + ((y + .5 - (13 - br)) / 5.2) ** 2
                if d <= 1 and y < 13 - br:
                    px(img, x, y, FERN[2] if (x + y) % 3 else FERN[3])
        for x in range(15, w - 15):                             # zarost na brodzie
            px(img, x, 17 - br, FUR[2]); px(img, x + (x % 2), 18 - br, FUR[1])
        px(img, w // 2 - 2, 14 - br, E['hair'][0]); px(img, w // 2 + 1, 14 - br, E['hair'][0])
        px(img, w // 2, 16 - br, E['skin'][1])
    ell(img, w - 5, 3.6, 4.6, 1.6, BONE, 1, 4)                  # róg na słupku
    return outline(img, W_)


def cat_sleep(frame=0, w=22, h=13):
    """Kot Szuwar zwinięty w kłębek: pręgowany, biała pierś i czubek ogona, zamknięte oczy; klatka 1: wdech i ruch ucha."""
    img = canvas(w, h)
    br = frame % 2
    ell(img, 12, 7.4 - br * .3, 8.6, 4.4 + br * .5, TABBY, 1, 4)       # grzbiet
    for k in range(5):                                                  # pręgi
        line(img, 7 + k * 3, 3 + (k % 2), 8 + k * 3, 8, TABBY[1])
    ell(img, 5.5, 8.6, 3.8, 3.2, TABBY, 1, 4)                           # głowa
    ell(img, 4.2, 10.4, 2, 1.2, CREAM, 1, 4)                            # biały pyszczek
    px(img, 2 + br, 4, TABBY[3]); px(img, 3 + br, 5, TABBY[2]); px(img, 3, 4, TABBY[1])        # lewe ucho
    px(img, 7, 4, TABBY[3]); px(img, 8, 5, TABBY[2]); px(img, 6, 5, TABBY[1])                  # prawe ucho
    px(img, 3, 8, TABBY[0]); px(img, 4, 8, TABBY[0]); px(img, 6, 8, TABBY[0]); px(img, 7, 8, TABBY[0])   # zamknięte oczy
    px(img, 5, 9, E['skin'][3])
    for k in range(10):                                                 # ogon dookoła do pyszczka
        px(img, 19 - k, 11 + (k > 6), TABBY[2] if k < 8 else CREAM[4])
    px(img, 20, 10, TABBY[2]); px(img, 20, 9, TABBY[1])
    return outline(img, TABBY)


def trap_pile(w=32, h=18):
    """Dwa stalowe sidła szczękowe i zwój drutu z kołkami; jedno rozwarte."""
    img = canvas(w, h)
    for cx, op in ((9, True), (23, False)):
        ell(img, cx, 11, 7, 3.2, IRON, 1, 4)
        if op:
            for k in range(7):                                  # szczęki rozwarte
                px(img, cx - 6 + k, 8 - k % 2, STEEL[4]); px(img, cx + 6 - k, 8 - k % 2, STEEL[3])
            for k in range(-5, 6, 2):
                px(img, cx + k, 7, STEEL[5]); px(img, cx + k, 6, STEEL[2] if k % 4 else STEEL[3])
        else:
            line(img, cx - 6, 9, cx + 6, 9, STEEL[4])
            for k in range(-5, 6, 2):
                px(img, cx + k, 8, STEEL[5])
        line(img, cx + 7, 12, cx + 10, 15, I[3])                # łańcuch
    ell(img, 17, 14.5, 6, 2, ROPE, 1, 3)
    for k in range(3):
        px(img, 14 + k * 3, 13 - (k % 2), W_[4]); px(img, 14 + k * 3, 12 - (k % 2), W_[3])
    return outline(img, I)


def firewood(w=44, h=36):
    """Stos polan pod ścianą (okrągłe czoła ze słojami: kora, jasne drewno, rdzeń), obok pniak z wbitym toporem."""
    img = canvas(w, h)
    BARK = E['bark']
    def logend(cx, cy, r=3.6):
        for y in range(int(cy - r - 1), int(cy + r + 2)):
            for x in range(int(cx - r - 1), int(cx + r + 2)):
                d = math.hypot(x + .5 - cx, y + .5 - cy)
                if d <= r:
                    px(img, x, y, BARK[1] if d > r - .9 else BARK[2] if d > r - 1.9 else BARK[4] if d > 1.4 else STRAW[3])
                    if d <= r - .9 and (x - cx) < -.5 and (y - cy) < -.5 and d > r - 2:
                        px(img, x, y, BARK[4])
        px(img, int(cx), int(cy), STRAW[2])
    rows = ((3.6, 5, 17), (3.6, 4, 21), (3.6, 3, 25), (3.6, 2, 29))
    for r_, (rad, n, x0) in enumerate(rows):
        cy = h - 5 - r_ * 6.2
        for c in range(n):
            logend(x0 + c * 7.4 - r_ * 3.7 + 0, cy, rad)
    for yy in range(h - 8, h - 3):                               # pniak
        for xx in range(2, 15):
            px(img, xx, yy, BARK[2] if xx in (2, 14) else BARK[3] if xx < 8 else BARK[2])
    ell(img, 8.5, h - 8, 6.4, 2.6, STRAW, 1, 4)
    for k in range(5):
        px(img, 5 + k, h - 8, STRAW[2 - k % 2])
    line(img, 9, h - 9, 14, h - 22, W_[3]); line(img, 10, h - 9, 15, h - 22, W_[2])        # topór: trzonek
    fill(img, 12, h - 25, 20, h - 21, STEEL[3]); fill(img, 12, h - 25, 20, h - 24, STEEL[5]); fill(img, 18, h - 21, 21, h - 19, STEEL[2])
    return outline(img, BARK)


# =========================================================== STRAŻNICA
def guard_floor_tile(seed):
    """Duże płyty z ciosu 8x8 (każda inna), ze ścieżką wydeptaną wzdłuż środka; chłodny szary, wyraźnie jaśniejszy niż cegły ścian."""
    rnd = random.Random(2100 + seed)
    img = canvas(T, T)
    SL = ramp('#1e1c28', '#34323f', '#524f5c', '#716d78', '#938e96', '#b2acaf')
    for qy in range(2):
        for qx in range(2):
            tone = rnd.choice((2, 3, 3, 4))
            x0, y0 = qx * 8, qy * 8
            for y in range(8):
                for x in range(8):
                    v = .52 + (tone - 3) * .1 - (x + y) * .012 + ((x * 7 + y * 5 + seed) % 5) * .018
                    c = dither_pick(SL, v, x0 + x, y0 + y, 1, 4)
                    if y == 0: c = SL[min(5, tone + 1)]
                    if x == 0: c = SL[min(5, tone + 1)] if y else SL[5]
                    if y == 7 or x == 7: c = SL[0]
                    px(img, x0 + x, y0 + y, c)
    if seed % 2:                                                # pęknięcie
        x, y = rnd.randrange(2, 12), rnd.randrange(2, 12)
        for k in range(4):
            px(img, x + k, y + k // 2, SL[1])
    return img


def _poster(img, x, y, kind):
    """List gończy / ogłoszenie: pergamin, czerwona pieczęć i ciemna sylwetka (wilk, bandyta, kłusownik)."""
    fill(img, x, y, x + 12, y + 16, CREAM[3]); fill(img, x, y, x + 12, y + 1, CREAM[4]); fill(img, x + 11, y, x + 12, y + 16, CREAM[2])
    fill(img, x + 2, y + 2, x + 10, y + 3, CREAM[0])
    if kind == 'wolf':
        ell(img, x + 6, y + 8, 3.6, 2.4, WOLF, 1, 3); px(img, x + 9, y + 6, WOLF[2]); px(img, x + 9, y + 5, WOLF[1]); px(img, x + 10, y + 7, WOLF[0])
    else:
        ell(img, x + 6, y + 6, 2.4, 2.8, W_, 1, 3); fill(img, x + 3, y + 8, x + 9, y + 12, W_[1])
        if kind == 'bandit': fill(img, x + 3, y + 4, x + 9, y + 5, E['cloak'][2])
    fill(img, x + 3, y + 13, x + 9, y + 14, CREAM[1])
    px(img, x + 9, y + 14, E['cloak'][3]); px(img, x + 6, y, I[3]); px(img, x + 6, y + 1, I[1])


def guard_wall(lit=False):
    """Koszary: ściana na 22 kafle (powtórzone okno i sztandar po lewej)."""
    w = _guard_wall14(lit)
    return np.concatenate([w[:, :112], w[:, :64], w[:, 48:]], axis=1)


def _guard_wall14(lit=False):
    """Tylna ściana strażnicy (14 kafli): okna z kratą, sztandar, tablica listów gończych, mapa z pinezkami, tarcza ze skrzyżowanymi włóczniami, klucze."""
    img = IN.back_wall(14, windows=(16, 186), shelves=(), board=None, sconces=(), lit=lit)
    for wx in (16, 186):
        for k in range(5):                                       # kraty
            fill(img, wx + 1 + k * 3, 9, wx + 2 + k * 3, 23, STEEL[3]); px(img, wx + 1 + k * 3, 9, STEEL[5])
    # sztandar
    bx = 44
    fill(img, bx - 2, 5, bx + 14, 7, I[3]); fill(img, bx - 2, 5, bx + 14, 6, I[4])
    for y in range(7, 34):
        for x in range(bx, bx + 12):
            if y > 28 and abs(x - (bx + 5.5)) < (y - 28) * .9:
                continue
            c = dither_pick(NAVY, .85 - (x - bx) / 12 * .45 - (y - 7) * .004, x, y, 1, 4)
            if x in (bx, bx + 11) or y == 7: c = GD[1] if x < bx + 6 else GD[1]
            px(img, x, y, c)
    cx = bx + 6
    for k in range(-3, 4):
        px(img, cx + k, 14 - abs(k) // 2, CREAM[4] if k <= 0 else CREAM[3])
    fill(img, cx - 1, 14, cx + 1, 17, CREAM[3]); fill(img, cx, 19, cx + 1, 27, STEEL[4]); fill(img, cx - 2, 22, cx + 3, 23, GD[1])
    # tablica ogłoszeń: drewniana rama, trzy listy
    fill(img, 66, 7, 104, 33, DARKW[2])
    fill(img, 66, 7, 104, 8, W_[4]); fill(img, 66, 7, 67, 33, W_[4]); fill(img, 103, 7, 104, 33, W_[1]); fill(img, 66, 32, 104, 33, W_[1])
    for x, kind in ((69, 'bandit'), (82, 'wolf'), (93, 'poacher')):
        _poster(img, x, 11 + (kind == 'wolf') * 2, kind)
    _wall_map(img, 114, 11, 30, 22, pins=5)
    # tarcza i skrzyżowane włócznie
    cx, cy = 166, 22
    for sgn in (-1, 1):
        line(img, cx + sgn * 12, 8, cx - sgn * 12, 38, STRAW[3]); line(img, cx + sgn * 13, 8, cx - sgn * 13 + (1 if sgn < 0 else 0), 38, STRAW[2])
        for j in range(4):
            wd = (0, 1, 1, 0)[j]
            fill(img, cx + sgn * 12 - wd, 4 + j, cx + sgn * 12 + 2 + wd, 5 + j, STEEL[5] if j < 2 else STEEL[3])
    for y in range(cy - 9, cy + 10):
        for x in range(cx - 8, cx + 9):
            d = ((x - cx) / 8.2) ** 2 + ((y - cy) / 9.4) ** 2
            if d <= 1:
                t = (x - (cx - 8)) / 16
                c = dither_pick(NAVY, .85 - t * .5 - (y - cy + 9) * .01, x, y, 1, 4)
                if d > .78: c = STEEL[4] if t < .5 else STEEL[2]
                px(img, x, y, c)
    fill(img, cx - 1, cy - 1, cx + 2, cy + 2, STEEL[4]); px(img, cx - 1, cy - 1, STEEL[5])
    line(img, cx, cy - 7, cx, cy + 7, GD[1]); line(img, cx - 6, cy, cx + 6, cy, GD[1]) if False else None
    # klucze na haczykach (deska z gwoździami)
    fill(img, 206, 12, 224, 14, W_[3]); fill(img, 206, 12, 224, 12, W_[4])
    for k in range(4):
        hx = 208 + k * 4
        px(img, hx, 14, I[3]); line(img, hx, 15, hx, 22, STEEL[3 + k % 2]); ell(img, hx, 24, 1.6, 1.8, STEEL, 1, 4)
        fill(img, hx, 20, hx + 1 + k % 2, 20 + k % 2 + 1, STEEL[2])
    # zioła nad belką dla zapachu wnętrza: jedna wiązka (strażniczka lubi miętę)
    SI._herb_bundle(img, 240 - 4, 4, random.Random(7))
    return img


def guard_desk(w=72, h=36):
    """Biurko strażniczki: księga wart z piórem, świeca, kałamarz, stos raportów, laka i pieczęć, kubek."""
    top = 8
    img = canvas(w, h + 14)
    body = canvas(w, h)
    for y in range(h):
        for x in range(w):
            t = x / w
            if y < top:
                c = W_[5] if y == 1 and t < .8 else dither_pick(W_, .7 - t * .25 - y * .02, x, y, 3, 5)
                if y == 0: c = W_[4]
                if y == top - 1: c = W_[2]
            elif y == top:
                c = W_[1]
            else:
                c = dither_pick(W_, .55 - t * .22 - (y - top) * .006, x, y, 1, 4)
                if x in (0, w - 1): c = W_[1]
                if y >= h - 2: c = DARKW[1]
            body[y, x] = c
    for dx in (4, 40):                                           # szuflady z żelaznymi uchwytami
        fill(body, dx, top + 3, dx + 26, h - 5, DARKW[3]); fill(body, dx, top + 3, dx + 26, top + 4, W_[3]); fill(body, dx, top + 3, dx + 1, h - 5, W_[3])
        fill(body, dx + 10, top + 9, dx + 16, top + 11, I[3]); fill(body, dx + 10, top + 11, dx + 16, top + 12, I[1])
    fill(body, 30, top + 1, 36, h - 1, DARKW[2])
    img[14:] = body
    bx = 22                                                     # otwarta księga z kratą wpisów
    fill(img, bx, 10, bx + 18, 18, CREAM[3]); fill(img, bx, 10, bx + 18, 11, CREAM[4]); fill(img, bx + 9, 10, bx + 10, 18, CREAM[1])
    for k in range(4):
        fill(img, bx + 2, 12 + k * 2, bx + 8 - (k % 2), 13 + k * 2, CREAM[1]); fill(img, bx + 11, 12 + k * 2, bx + 16 - (k % 3), 13 + k * 2, CREAM[1])
    fill(img, bx - 1, 18, bx + 19, 19, E['cloak'][2])
    line(img, bx + 21, 9, bx + 24, 16, CREAM[4]); fill(img, bx + 21, 16, bx + 25, 18, I[2])
    fx = 6                                                      # świeca w lichtarzu (płomień = emisyjny)
    fill(img, fx, 8, fx + 3, 18, CREAM[4]); fill(img, fx, 8, fx, 18, CREAM[3]); fill(img, fx - 2, 18, fx + 5, 19, GD[2])
    fill(img, fx + 1, 5, fx + 2, 7, GD[3]); px(img, fx + 1, 4, GD[2])
    sx = 52
    for k in range(4):
        fill(img, sx, 16 - k * 2, sx + 12 + (k % 2), 17 - k * 2, CREAM[3 - k % 2]); fill(img, sx, 17 - k * 2, sx + 12 + (k % 2), 17 - k * 2, CREAM[1])
    fill(img, sx + 14, 12, sx + 17, 18, STEEL[2]); fill(img, sx + 14, 12, sx + 15, 18, STEEL[4])   # pieczęć/stempel
    ball(img, sx + 20, 17, 2.4, E['cloak'], 1, 3)                                                  # laka
    fill(img, 60, 12, 64, 18, W_[3]); fill(img, 60, 12, 61, 18, W_[5]); px(img, 64, 14, W_[2]); px(img, 65, 15, W_[2])   # kubek
    return outline(img, W_)


def guard_stove(frame=0, w=32, h=52):
    """Żeliwny piecyk z rurą, czajnikiem i garnkiem owsianki; drzwiczki z żarem (klatki 0-3)."""
    img = canvas(w, h)
    for y in range(0, 16):                                       # rura
        for x in range(21, 26):
            px(img, x, y, I[4] if x == 21 else I[3] if x < 24 else I[1])
    fill(img, 19, 14, 27, 16, I[2])
    ytop = 24
    for y in range(ytop, h):                                     # korpus
        for x in range(3, w - 3):
            t = (x - 3) / (w - 6)
            c = IRON[4] if x == 3 else dither_pick(IRON, .62 - t * .4 - (y - ytop) * .004, x, y, 1, 4)
            if y == ytop: c = IRON[4]
            if y >= h - 3: c = IRON[1] if y < h - 1 else IRON[0]
            px(img, x, y, c)
    for xx in (5, w - 7):                                        # nogi
        fill(img, xx, h - 3, xx + 2, h, IRON[2])
    fill(img, 8, ytop + 10, w - 8, ytop + 24, IRON[0])           # drzwiczki
    fill(img, 8, ytop + 10, w - 8, ytop + 11, IRON[3]); fill(img, 8, ytop + 10, 9, ytop + 24, IRON[3])
    flame = ((0, 2, 1), (2, 1, 0), (1, 0, 2), (0, 1, 2))[frame]
    for k, bx in enumerate((12, 16, 20)):                        # żar przez szczelinę
        fh = 4 + flame[k]
        for y in range(ytop + 22 - fh, ytop + 23):
            cc = HOT[5] if y > ytop + 20 else HOT[4] if y > ytop + 18 else HOT[3]
            fill(img, bx - 1, y, bx + 2, y + 1, cc)
    fill(img, 10, ytop + 23, w - 10, ytop + 24, EMBER[3])
    fill(img, 18, ytop + 15, 20, ytop + 17, GD[1])              # klamka
    for k in range(3):                                           # kratka wentylacyjna
        fill(img, 11 + k * 5, ytop + 4, 13 + k * 5, ytop + 7, IRON[0])
    # czajnik na blacie, garnek obok
    ell(img, 9, ytop - 3, 5.4, 4.2, I, 1, 4); fill(img, 6, ytop - 8, 11, ytop - 6, I[2]); px(img, 8, ytop - 9, GD[2])
    line(img, 14, ytop - 4, 18, ytop - 8, I[3])
    ell(img, 22, ytop - 3, 5, 3.6, I, 1, 4); ell(img, 22, ytop - 6.4, 4.6, 1.6, ramp('#3a2a14', '#7a5a2c', '#b08a4c', '#d4b070'), 1, 3)
    return outline(img, IRON)


def cell(w=52, h=64):
    """Cela z kratą: kamienne wnętrze, siennik ze słomy, wiadro, łańcuch przy ścianie; z przodu żelazne pręty i zamek."""
    img = canvas(w, h)
    for y in range(8, h):                                        # głębia celi
        for x in range(2, w - 2):
            c = dither_pick(B.S, .3 - (y - 8) * .002 + ((x * 3 + y) % 5) * .01, x, y, 0, 2)
            img[y, x] = c
    for y in range(h - 18, h - 6):                               # słoma na podłodze
        for x in range(4, w - 4):
            if (x * 5 + y * 3) % 7 < 5:
                px(img, x, y, HAY[2 + (x + y) % 2])
    ell(img, 14, h - 14, 8, 3, HAY, 1, 4)
    ell(img, 38, h - 12, 4.4, 3.2, I, 1, 3); fill(img, 34, h - 16, 43, h - 15, I[3])                # wiadro
    line(img, 40, 14, 42, 26, I[3]); line(img, 42, 26, 40, 32, I[2]); ell(img, 40, 33, 1.6, 1.4, STEEL, 1, 3)  # kajdany na ścianie
    for x0 in (1, w - 4):                                        # słupy
        fill(img, x0, 4, x0 + 3, h, I[3]); fill(img, x0, 4, x0 + 1, h, I[4]); fill(img, x0 + 2, 4, x0 + 3, h, I[1])
    for yy in (4, h - 8):                                        # poprzeczki
        fill(img, 0, yy, w, yy + 3, I[3]); fill(img, 0, yy, w, yy + 1, I[4]); fill(img, 0, yy + 2, w, yy + 3, I[1])
    for x in range(6, w - 5, 6):                                 # pręty
        fill(img, x, 7, x + 2, h - 8, STEEL[3]); fill(img, x, 7, x + 1, h - 8, STEEL[5]); px(img, x + 1, 7, STEEL[1])
    fill(img, w // 2 + 4, 32, w // 2 + 11, 40, I[2]); fill(img, w // 2 + 4, 32, w // 2 + 11, 33, I[4])   # zamek
    px(img, w // 2 + 7, 36, I[0]); px(img, w // 2 + 8, 36, I[0]); px(img, w // 2 + 7, 37, I[0])
    for x in range(3, w - 3):                                    # cień pod belką
        px(img, x, 9, B.S[0])
    return outline(img, I)


def bunk(frame=0, w=44, h=50):
    """Piętrowa prycza: góra z zwiniętym kocem i butami, dół z śpiącą strażniczką (granatowy koc, brązowy warkocz); klatki 1-2: oddech."""
    img = canvas(w, h)
    for x0 in (1, w - 4):                                        # słupy
        fill(img, x0, 0, x0 + 3, h, W_[3]); fill(img, x0, 0, x0 + 1, h, W_[4]); fill(img, x0 + 2, 0, x0 + 3, h, W_[1])
    br = 0 if frame < 2 else 1
    # piętro górne (puste): deski, koc zwinięty, buty
    fill(img, 3, 12, w - 3, 16, W_[3]); fill(img, 3, 12, w - 3, 13, W_[5]); fill(img, 3, 15, w - 3, 16, W_[1])
    for x in range(4, w - 4):
        for y in range(8, 12):
            px(img, x, y, HAY[3] if (x + y) % 3 else HAY[2])
    ell(img, 12, 9, 8, 2.8, NAVY, 1, 4)
    for k in range(2):
        fill(img, w - 14 + k * 5, 6, w - 11 + k * 5, 12, LEATHER[3]); fill(img, w - 14 + k * 5, 6, w - 13 + k * 5, 12, LEATHER[4]); fill(img, w - 14 + k * 5, 11, w - 10 + k * 5, 12, LEATHER[1])
    # piętro dolne
    fill(img, 3, 36, w - 3, 40, W_[3]); fill(img, 3, 36, w - 3, 37, W_[5]); fill(img, 3, 39, w - 3, 40, W_[1])
    for x in range(4, w - 4):
        for y in range(25, 36):
            px(img, x, y, HAY[3] if (x + y) % 5 else HAY[2])
    for y in range(26, 36):                                      # poduszka i koc
        for x in range(5, w - 5):
            px(img, x, y, CREAM[3] if y < 29 else NAVY[3] if x > 16 else CREAM[2])
    for y in range(29, 38):
        for x in range(5, w - 5):
            v = .8 - (x - 5) / w * .35 - (y - 29) * .02
            px(img, x, y, dither_pick(NAVY, v, x, y, 1, 4))
    for x in range(5, w - 5, 5):
        for y in range(30, 37):
            px(img, x, y, NAVY[1] if y % 2 else NAVY[2])
    if frame:
        skin = E['skin']
        for y in range(24 - br, 30):                             # głowa
            for x in range(8, 20):
                d = ((x + .5 - 14) / 5.6) ** 2 + ((y + .5 - (27 - br)) / 4.0) ** 2
                if d <= 1:
                    L = -.4 * (x - 14) / 5 - .5 * (y - 27) / 4 + .4
                    px(img, x, y, dither_pick(skin, (L + .3) / 1.1, x, y, 1, 4))
        for y in range(22 - br, 26):                             # włosy
            for x in range(7, 21):
                d = ((x + .5 - 14) / 6.2) ** 2 + ((y + .5 - (26 - br)) / 4.4) ** 2
                if d <= 1 and y < 26 - br + 1:
                    px(img, x, y, E['hair'][2 + (x + y) % 2])
        line(img, 20, 27 - br, 24, 30, E['hair'][3])             # warkocz na kocu
        px(img, 11, 27 - br, E['hair'][0]); px(img, 15, 27 - br, E['hair'][0])
        for y in range(29 - br, 32 - br):
            for x in range(7, w - 7):
                px(img, x, y, NAVY[4] if x < 22 else NAVY[3])
    for y in range(40, h - 2):                                   # szuflada pod pryczą (skrzynia na rzeczy)
        for x in range(4, w - 4):
            px(img, x, y, W_[1] if y == 40 else dither_pick(W_, .5 - (x / w) * .25, x, y, 1, 3))
    fill(img, 18, 44, 26, 46, GD[1]); fill(img, 18, 44, 26, 44, GD[2])
    return outline(img, W_)


def dummy(w=24, h=46):
    """Słomiany manekin treningowy na pniu: poszarpane cięcia, tarcza i drewniany miecz wbity w korpus."""
    img = canvas(w, h)
    for y in range(8, h - 4):                                    # pal
        fill(img, 10, y, 14, y + 1, W_[3]); px(img, 10, y, W_[4]); px(img, 13, y, W_[1])
    ell(img, 12, h - 4, 9, 3.2, E['bark'], 1, 4)
    fill(img, 4, 14, 20, 22, HAY[3]); fill(img, 2, 15, 22, 17, W_[3])                              # ramiona na belce
    ell(img, 12, 24, 7, 8, ramp('#3a2a10', '#7a5a2c', '#a8844c', '#c8a468'), 1, 3)                  # korpus: worek ze słomą
    for k in range(5):
        line(img, 6 + k * 3, 19, 5 + k * 3 + (k % 2), 30, HAY[2])
    ell(img, 12, 9, 4.4, 4.6, ramp('#3a2a10', '#7a5a2c', '#a8844c', '#c8a468'), 1, 3)             # głowa
    px(img, 10, 8, W_[0]); px(img, 14, 8, W_[0]); fill(img, 10, 11, 14, 12, W_[1])
    for k in range(3):                                           # cięcia
        line(img, 8 + k, 18 + k * 3, 17 - k, 20 + k * 3, W_[1])
    line(img, 15, 22, 19, 12, W_[4]); fill(img, 14, 22, 17, 24, GD[1])                               # miecz wbity
    return outline(img, W_)


# =========================================================== podgląd
def preview(which, out):
    from PIL import Image
    if which == 'forester':
        items = [('wall', cabin_wall()), ('wall_lit', cabin_wall(True))] + [(f'hearth{i}', cabin_hearth(i)) for i in range(4)] + [
            ('bench', cabin_bench()), ('pelt', pelt_frame()), ('rack', bow_rack())] + [(f'bed{i}', cabin_bed(i)) for i in range(3)] + [
            ('cat0', cat_sleep(0)), ('cat1', cat_sleep(1)), ('traps', trap_pile()), ('wood', firewood())]
        tiles = [cabin_floor_tile(s) for s in range(4)]
    else:
        items = [('wall', guard_wall()), ('wall_lit', guard_wall(True)), ('desk', guard_desk())] + [(f'stove{i}', guard_stove(i)) for i in range(4)] + [
            ('cell', cell())] + [(f'bunk{i}', bunk(i)) for i in range(3)] + [('dummy', dummy())]
        tiles = [guard_floor_tile(s) for s in range(4)]
    Wd = 520
    sheet = np.zeros((900, Wd, 4), np.uint8)
    for k in range(Wd // 16 + 1):
        for j in range(900 // 16 + 1):
            t = tiles[(k + j) % 4]
            sheet[j * 16:(j + 1) * 16, k * 16:(k + 1) * 16] = t[:min(16, 900 - j * 16), :min(16, Wd - k * 16)]
    x, y, rowh = 4, 4, 0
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
    preview(sys.argv[1] if len(sys.argv) > 1 else 'forester', sys.argv[2] if len(sys.argv) > 2 else '/tmp/homes_preview.png')
