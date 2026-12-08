"""Palisada Hollowmere: kloda (front), kloda boczna, brama, wieza narozna.
Swiatlo z lewej-gory, rampa 'bark'/'wood' z epic.E, obrys selektywny. Zwracaja RGBA (h, w, 4)."""
import random
import numpy as np
from epic import E
from lib import canvas, selective_outline

B = E['bark']
W = E['wood']
I = E['iron']
G = E['gold']


def _log(img, x0, w, top, bottom, seed):
    """Pionowa kloda: lewy jasny pas, srodek, ciemna prawa strona, spiczasta glowa."""
    rnd = random.Random(seed)
    for y in range(top, bottom):
        for dx in range(w):
            x = x0 + dx
            t = dx / max(1, w - 1)
            # spiczasty czubek: pierwsze 4 wiersze zwezaja sie
            k = y - top
            if k < 6:
                cut = max(0, (5 - k) * w // 12 + (1 if k < 3 else 0))
                lo, hi = cut, w - 1 - cut
                if dx < lo or dx > hi:
                    continue
            if t < 0.22:
                c = W[4] if (y + dx) % 5 else W[3]
            elif t < 0.62:
                c = W[3] if (y // 3 + dx) % 4 else W[2]
            elif t < 0.85:
                c = W[2]
            else:
                c = W[1]
            if rnd.random() < 0.04:
                c = W[1]
            img[y, x] = c
    # ciemne pekniecie wzdluz drewna
    for y in range(top + 8, bottom - 4, 9):
        img[y, x0 + w // 2] = W[1]
        img[y + 1, x0 + w // 2] = W[1]


def _outline(img):
    mask = img[..., 3] > 0
    selective_outline(img, mask, W[0], W[3])


def wall_front():
    """16x56: dwie kloce obok siebie, lekko nierowne, dwie opaski z zelaza/liny."""
    img = canvas(16, 56)
    _log(img, 0, 8, 9, 56, 1)
    _log(img, 8, 8, 5, 56, 2)
    # poprzeczki (zelazne opaski) na wysokosci 28 i 44
    for y in (26, 42):
        for x in range(16):
            img[y, x] = I[3] if x % 8 < 5 else I[2]
            img[y + 1, x] = I[1]
    _outline(img)
    return img


def wall_side(var=0):
    """16x56: pojedyncza kloda 10 px (sciana biegnaca w glab), kolejne kloce nachodza na siebie."""
    img = canvas(16, 56)
    top = (6, 11, 4, 9)[var % 4]
    _log(img, 3, 10, top, 56, 10 + var)
    for y in (26, 42):
        for x in range(3, 13):
            img[y, x] = I[3] if x < 8 else I[2]
        for x in range(3, 13):
            img[y + 1, x] = I[1]
    _outline(img)
    return img


def wall_end():
    """Slupek koncowy 16x64: wyzszy, ze zlotym czubkiem-ostrzem."""
    img = canvas(16, 64)
    _log(img, 2, 12, 2, 64, 33)
    for y in (24, 40):
        for x in range(2, 14):
            img[y, x] = I[3] if x < 8 else I[2]
            img[y + 1, x] = I[1]
    _outline(img)
    return img


def gate(open_w=64):
    """Brama: dwa slupy (24 px) z dachem, belka nad przejsciem, otwarte skrzydla przy slupach, pochodnie.
    Rozmiar (open_w + 48) x 96. Przejscie na dole wolne; belka na wysokosci 18-30 (nad glowa gracza)."""
    w = open_w + 48
    h = 96
    img = canvas(w, h)
    for px in (0, w - 24):
        _log(img, px + 2, 20, 14, 96, 50 + px)
        for y in (36, 56, 76):
            for x in range(px + 2, px + 22):
                img[y, x] = I[3] if x < px + 12 else I[2]
                img[y + 1, x] = I[1]
        # daszek (dwuspadowy)
        for k in range(8):
            for x in range(px + 2 - 2 + k // 2, px + 22 + 2 - k // 2):
                img[14 - k + 6, x] = (E['roof'][4] if x < px + 12 else E['roof'][3]) if k % 3 else E['roof'][2]
    # belka nad przejsciem
    for y in range(20, 34):
        for x in range(20, w - 20):
            t = (y - 20) / 13
            img[y, x] = W[4] if t < 0.2 else (W[3] if t < 0.55 else (W[2] if t < 0.85 else W[1]))
        if y % 5 == 0:
            for x in range(20, w - 20, 7):
                img[y, x] = W[1]
    # krzyzulec podpierajacy
    for k in range(10):
        img[34 + k, 22 + k] = W[2]
        img[34 + k, 23 + k] = W[3]
        img[34 + k, w - 23 - k] = W[2]
        img[34 + k, w - 24 - k] = W[3]
    # pochodnie: zelazny uchwyt + (plomien dodaje silnik: kolory gold[2],[3])
    for px in (26, w - 27):
        for y in range(48, 56):
            img[y, px] = I[2]
        img[44, px - 1] = G[2]; img[44, px] = G[3]; img[44, px + 1] = G[2]
        img[43, px] = G[3]; img[42, px] = G[2]
    # otwarte skrzydla (deski) przy slupach, wchodza lekko w przejscie
    for side in (0, 1):
        x0 = 24 if side == 0 else w - 24 - 5
        for y in range(40, 96):
            for dx in range(5):
                x = x0 + dx
                img[y, x] = W[3] if dx < 2 else (W[2] if dx < 4 else W[1])
            if y % 14 == 5:
                for dx in range(5):
                    img[y, x0 + dx] = I[2]
    _outline(img)
    return img


def post():
    """Slup bramy 24x96: kloda z daszkiem i uchwytem pochodni od strony przejscia (prawa krawedz = lewy slup)."""
    img = gate()[:, :24].copy()
    return img


def post_right():
    return gate()[:, -24:].copy()


def beam(open_w=64):
    """Belka bramy (nad przejsciem) z krzyzulcami, 96 px wysokosci jak slupy, przezroczysta u dolu."""
    full = gate(open_w)
    return full[:, 24:full.shape[1] - 24].copy()


def tower():
    """Wieza narozna 40x96: kamienna-drewniana podstawa, platforma, dach, flaga."""
    img = canvas(40, 96)
    # slupy
    for px in (4, 28):
        _log(img, px, 8, 40, 96, 70 + px)
    # platforma i balustrada
    for y in range(44, 54):
        for x in range(0, 40):
            t = (y - 44) / 9
            img[y, x] = W[4] if t < 0.2 else (W[3] if t < 0.6 else W[2])
    for x in range(0, 40, 6):
        for y in range(34, 44):
            img[y, x] = W[3]
            img[y, x + 1] = W[1]
    for x in range(0, 40):
        img[34, x] = W[4]
        img[35, x] = W[2]
    # dach
    for k in range(26):
        half = 20 - k * 20 // 26
        for x in range(max(0, 20 - half - 2), min(40, 20 + half + 2)):
            c = E['roof'][5] if (x < 18 and k % 2 == 0) else (E['roof'][4] if x < 22 else E['roof'][3])
            if (x + k) % 6 == 0:
                c = E['roof'][2]
            img[26 - k + 8, x] = c
    # drag z flaga
    for y in range(0, 10):
        img[y, 20] = W[1]
    for y in range(1, 5):
        for x in range(21, 29 - y):
            img[y, x] = E['roof'][3] if y % 2 else E['roof'][4]
    _outline(img)
    return img


ALL = {'pal_postL': post, 'pal_postR': post_right, 'pal_beam': beam, 'pal_front': wall_front, 'pal_end': wall_end, 'pal_tower': tower, 'pal_gate': gate,
       'pal_side0': lambda: wall_side(0), 'pal_side1': lambda: wall_side(1),
       'pal_side2': lambda: wall_side(2), 'pal_side3': lambda: wall_side(3)}

if __name__ == '__main__':
    from PIL import Image
    out = '/private/tmp/claude-501/s/816821991018/scratchpad/pal_preview.png'
    sheet = Image.new('RGBA', (360, 110), (80, 120, 70, 255))
    x = 4
    for nm, fn in ALL.items():
        im = Image.fromarray(fn())
        sheet.alpha_composite(im, (x, 4))
        x += im.width + 6
    sheet.resize((sheet.width * 3, sheet.height * 3), Image.NEAREST).save(out)
    print(out)
