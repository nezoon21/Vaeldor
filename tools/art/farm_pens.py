"""Zagrody Hollowmere (styl A, 9.12.2026): stajnia, kurnik, chlewik, koryto, bela siana.
Research (wyniki wyszukiwania: LPC Farm, Cozy Farm, Petixel Farmlands, Farm Buildings Pack 16x16): kurnik to mala chata
na palach z rampa i okragłym wlazem, stajnia to dluga niska budowla z drzwiami dzielonymi i lukiem na siano, chlewik to niska
wiata otwarta od frontu z bloto i korytem. Rysunek wlasny, rampy z epic.E, swiatlo z lewej-gory.
Podglad: python3 farm_pens.py [plik.png]"""
import sys
import numpy as np
from lib import canvas, selective_outline, ramp
from propkit import *
from wallkit import shingles, planks_v, planks_h, S, W, I, R
from nature import HAY

DIRT = E['dirt']
MUD = ramp('#1e1418', '#33221e', '#4e362a', '#6a4a36', '#876248')


def _roof(img, x0, x1, y0, y1, inset, seed, rmp=R):
    """Dach dwuspadowy widziany z frontu: trapez (wezszy u gory), gonty."""
    tmp = canvas(img.shape[1], img.shape[0])
    shingles(tmp, x0, y0, x1, y1, rmp, seed, rowh=3, sw=4, light_x=(x0 + x1) // 2)
    n = y1 - y0
    for y in range(y0, y1):
        ins = int(round((y1 - 1 - y) / max(1, n - 1) * inset))
        for x in range(x0 + ins, x1 - ins):
            img[y, x] = tmp[y, x]
    # krawedz okapu (cien pod dachem na scianie)
    for x in range(x0, x1):
        img[y1, x] = W[0]
    # kalenica
    for x in range(x0 + inset, x1 - inset):
        img[y0, x] = rmp[min(len(rmp) - 1, 5)]


def stable():
    w, h = 76, 56
    img = canvas(w, h)
    y_roof0, y_roof1 = 2, 26
    wall0 = y_roof1 + 1
    planks_v(img, 4, wall0, w - 4, h - 4, 21, pw=4)
    # cien pod okapem
    for x in range(4, w - 4):
        for k, y in enumerate((wall0, wall0 + 1, wall0 + 2)):
            img[y, x] = W[(1, 2, 3)[k]] if k < 2 else img[y, x]
    # slupy
    for x0 in (4, 36, 70):
        vshade(img, x0, x0 + 4, wall0, h - 4, W, 2, 5)
    # fundament kamienny
    for x in range(3, w - 3):
        for y in range(h - 5, h - 1):
            img[y, x] = S[3 if (x // 4 + y) % 2 else 2] if y < h - 2 else S[1]
    # dwa boksy: lewy otwarty (ciemne wnętrze z sianem), prawy z drzwiami dzielonymi
    for (bx0, bx1, openbox) in ((9, 33, True), (41, 67, False)):
        fill(img, bx0, wall0 + 6, bx1, h - 5, W[0])
        for y in range(wall0 + 6, h - 5):                          # głębia: gradient
            for x in range(bx0, bx1):
                img[y, x] = W[0] if (x + y) % 3 else E['wood'][1]
        fill(img, bx0 - 1, wall0 + 5, bx1 + 1, wall0 + 6, W[4])    # nadproże
        fill(img, bx0 - 1, wall0 + 6, bx0, h - 5, W[2]); fill(img, bx1, wall0 + 6, bx1 + 1, h - 5, W[1])
        if openbox:
            for x in range(bx0 + 2, bx1 - 4):                      # siano na podłodze
                for y in range(h - 9, h - 5):
                    img[y, x] = HAY[2 + ((x + y) % 3 == 0)]
            for k in range(6):
                px(img, bx0 + 4 + k * 3, h - 10 - (k % 2), HAY[4])
            for y in range(wall0 + 8, wall0 + 13):                 # żłób na ścianie
                px(img, bx0 + 3, y, W[2])
            fill(img, bx0 + 3, wall0 + 12, bx0 + 11, wall0 + 14, W[3]); fill(img, bx0 + 3, wall0 + 14, bx0 + 11, wall0 + 15, W[1])
        else:
            # górna część drzwi otwarta (ciemna), dolna zamknięta deskami
            mid = wall0 + 17
            planks_v(img, bx0, mid, bx1, h - 5, 33, pw=4, bright=1)
            fill(img, bx0, mid, bx1, mid + 1, W[5]); fill(img, bx0, mid + 5, bx1, mid + 6, W[1])
            for x in range(bx0 + 1, bx1 - 1):                      # zastrzał (X)
                t = (x - bx0) / (bx1 - bx0 - 2)
                px(img, x, int(mid + 3 + t * (h - 9 - mid - 3)), W[1])
            fill(img, bx0 + 1, mid - 1, bx0 + 4, mid, I[3])        # zasuwa
            px(img, bx1 - 4, mid + 3, I[4])
    # luk na siano w szczycie (nad środkiem), z haczykiem
    fill(img, 33, wall0 - 1, 43, wall0 + 4, W[0])
    for x in range(34, 42): px(img, x, wall0 + 3, HAY[3 + (x % 2)])
    for x in range(34, 42): px(img, x, wall0 + 2, HAY[2])
    _roof(img, 0, w, y_roof0, y_roof1, 10, 5)
    # snop siana wystający z lukui na belce
    fill(img, 36, wall0 - 2, 40, wall0 - 1, W[4])
    finish(img, W[0], W[4])
    return img


def coop():
    w, h = 32, 30
    img = canvas(w, h)
    # nogi (słupki)
    for x0 in (4, 24):
        vshade(img, x0, x0 + 3, 22, 29, W, 2, 5)
    # budka
    planks_v(img, 4, 11, 28, 22, 8, pw=3)
    vshade(img, 4, 7, 11, 22, W, 3, 5)
    fill(img, 4, 21, 28, 22, W[1])
    # okrągły właz
    disc(img, 16, 17, 3.4, 3.4, lambda x, y, dx, dy: W[0] if dx * dx + dy * dy < .55 else W[4])
    # rampka: pochyła deska z poprzeczkami
    for y in range(22, 29):
        x = 13 + int((y - 22) * 1.15)
        fill(img, x, y, x + 4, y + 1, W[3]); px(img, x, y, W[5]); px(img, x + 3, y, W[1])
        if (y - 22) % 2 == 0: fill(img, x + 1, y, x + 3, y + 1, W[1])
    _roof(img, 1, w - 1, 2, 12, 5, 9)
    # nest box z boku (po prawej) z deseczką
    fill(img, 26, 14, 31, 22, W[2]); fill(img, 26, 14, 31, 15, W[4]); fill(img, 27, 16, 30, 21, W[0])
    for x in range(27, 30): px(img, x, 20, HAY[3])
    finish(img, W[0], W[4])
    return img


def sty():
    w, h = 44, 28
    img = canvas(w, h)
    # błoto z przodu (owal)
    disc(img, 22, 23, 21, 4.6, lambda x, y, dx, dy: MUD[2 + int((x * 3 + y) % 4 == 0) - int(dy > .4)])
    for (x, y) in ((8, 22), (14, 25), (30, 24), (36, 22), (24, 21)):
        px(img, x, y, MUD[4])
    # wiata: tylna ściana ciemna, boki, dach pochyły
    fill(img, 5, 9, 39, 21, W[0])
    for x in range(6, 38):
        for y in range(11, 21):
            img[y, x] = W[0] if (x + y) % 4 else E['wood'][1]
    vshade(img, 4, 8, 8, 22, W, 2, 5); vshade(img, 36, 40, 8, 22, W, 2, 5)
    planks_v(img, 8, 17, 36, 22, 14, pw=4)               # niska ścianka przednia z deseczek (otwór nad nią)
    fill(img, 8, 17, 36, 18, W[5])
    for x in range(10, 34):                               # słoma w środku
        px(img, x, 15, HAY[2 + (x % 3 == 0)])
    _roof(img, 0, w, 1, 11, 6, 17)
    finish(img, W[0], W[4])
    return img


def trough(water=True):
    w, h = 22, 10
    img = canvas(w, h)
    # korpus: kłoda wydrążona, widok 3/4
    for y in range(3, 9):
        for x in range(1, w - 1):
            t = 4 if y < 5 else 3 if y < 7 else 1
            img[y, x] = W[t] if (x + y) % 5 else W[t - 1]
    fill(img, 1, 3, w - 1, 4, W[5])
    inner = WATER if water else HAY
    for x in range(3, w - 3):
        img[4, x] = inner[1]
        img[5, x] = inner[3 if water else 3] if (x % 2 or not water) else inner[4]
    for x in (3, w - 4):
        vshade(img, x, x + 2, 8, 10, W, 1, 3)
    finish(img, W[0], W[4])
    return img


def bale():
    w, h = 16, 13
    img = canvas(w, h)
    # prostopadłościan: front + góra
    fill(img, 1, 5, w - 1, h - 1, HAY[3])
    for y in range(5, h - 1):
        for x in range(1, w - 1):
            if (x * 3 + y * 5) % 7 == 0: img[y, x] = HAY[4]
            elif (x + y * 2) % 6 == 0: img[y, x] = HAY[2]
    fill(img, 1, 1, w - 1, 5, HAY[4])
    for x in range(1, w - 1):
        if x % 2: img[2, x] = HAY[5]
        if x % 3 == 0: img[3, x] = HAY[3]
    fill(img, 1, h - 3, w - 1, h - 1, HAY[1]); fill(img, w - 3, 5, w - 1, h - 1, HAY[2])
    for x in (5, 10):                                       # sznurek
        fill(img, x, 1, x + 1, h - 1, ROPE[2])
    finish(img, HAY[0], HAY[5])
    return img


SPRITES = {'stable': stable, 'coop': coop, 'sty': sty, 'trough': trough, 'bale': bale}

if __name__ == '__main__':
    import animals_core as AC
    out = sys.argv[1] if len(sys.argv) > 1 else 'farm_pens_preview.png'
    AC.sheet_preview([[f() for f in SPRITES.values()]], out, scale=6)
