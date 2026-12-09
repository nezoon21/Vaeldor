"""Wspolne narzedzia do murow i bram Hollowmere (koncepcje A i B): kamien ciosowy, gonty, deski, mech,
oraz zestawy oswietlenia (pochodnie, kosze ogniowe, latarnie) w wielu wariantach.
Swiatlo z lewej-gory, rampy z epic.E, obrys selektywny. Wszystko RGBA (h, w, 4)."""
import math
import random
import numpy as np
from epic import E
from lib import canvas, selective_outline, ramp

S, W, I, G, R, L = E['stone'], E['wood'], E['iron'], E['gold'], E['roof'], E['leaf']
SL = ramp('#171a2c', '#262b46', '#39426a', '#4f5c8a', '#6c7bab', '#93a2cc')      # lupek (ciemny granat)
FLAME = ramp('#c8502a', '#f08a30', '#f6d466', '#fff2b0')


def h2(*a):
    v = 0
    for x in a:
        v = (v * 2654435761 + int(x) * 40503 + 12345) & 0xFFFFFFFF
        v ^= v >> 15
    return v / 4294967295.0


def fill(img, x0, y0, x1, y1, c):
    """Wypelnia [x0,x1) x [y0,y1)."""
    H, Wd = img.shape[:2]
    for y in range(max(0, y0), min(H, y1)):
        for x in range(max(0, x0), min(Wd, x1)):
            img[y, x] = c


def px(img, x, y, c):
    H, Wd = img.shape[:2]
    if 0 <= x < Wd and 0 <= y < H:
        img[y, x] = c


def ashlar(img, x0, y0, x1, y1, seed, per=16, ch=7, bw=8, tones=(2, 3, 3, 4), mask=None):
    """Kamien ciosowy: warstwy po ch wierszy, bloki po bw px, co druga warstwa przesunieta. Okresowy co `per` px.
    Swiatlo: jasny gorny wiersz i lewa kolumna bloku, ciemna prawa i dolna. `mask(x,y)` zawęża obszar."""
    nb = max(1, per // bw)
    for y in range(y0, y1):
        c = (y - y0) // ch
        r = (y - y0) % ch
        off = (c % 2) * (bw // 2) + int(h2(seed, c) * 3) * 0
        for x in range(x0, x1):
            if mask and not mask(x, y):
                continue
            xs = (x - x0 + off) % per
            bi = xs // bw
            lx = xs % bw
            hh = h2(seed, c, bi)
            t = tones[int(hh * len(tones)) % len(tones)]
            if r == ch - 1:
                col = S[1]
            elif lx == 0:
                col = S[1]
            elif r == 0:
                col = S[min(6, t + 1)]
            elif lx == 1:
                col = S[min(6, t + 1)] if r < ch - 2 else S[t]
            elif lx == bw - 1 or r == ch - 2:
                col = S[max(1, t - 1)]
            else:
                n = h2(seed, x, y)
                col = S[t] if n > 0.22 else S[max(1, t - 1)]
                if n > 0.93:
                    col = S[min(6, t + 1)]
                # lekki gradient: gorna polowa bloku jasniejsza
                if r < ch // 3 and n > 0.5:
                    col = S[min(6, t + 1)]
            img[y, x] = col


def moss(img, x0, y0, x1, y1, seed, amount=0.5, bottom=True, per=16):
    """Mech/porosty na kamieniu: plamy w odcieniach lisci, gesciej u dolu."""
    for y in range(y0, y1):
        for x in range(x0, x1):
            if img[y, x, 3] == 0:
                continue
            xx = x % per
            v = (math.sin(xx * 0.9 + seed) + math.sin(y * 0.7 + seed * 2) + math.sin((xx + y) * 0.45 + seed * 3)) / 3 * 0.5 + 0.5
            k = (y - y0) / max(1, (y1 - y0 - 1))
            w = v * (0.45 + 0.9 * k if bottom else 1.0) * amount * 2
            if w > 0.82 and h2(seed, x, y) > 0.28:
                lum = int(img[y, x, :3].astype(int).sum() / 3)
                i = 1 if lum < 70 else (2 if lum < 110 else (3 if lum < 150 else 4))
                img[y, x] = L[i]


def vines(img, x0, x1, ytop, length, seed, per=16):
    """Pedy bluszczu zwisajace od ytop w dol (liscie)."""
    for x in range(x0, x1):
        if x % 3 == 1 and h2(seed, x % per) > 0.35:
            ln = int(length * (0.3 + h2(seed + 1, x % per) * 0.7))
            for k in range(ln):
                y = ytop + k
                if 0 <= y < img.shape[0]:
                    c = L[2 + (1 if (k + x) % 3 == 0 else 0)] if k < ln - 1 else L[4]
                    img[y, x] = c
                    if k % 4 == 2 and 0 <= x + 1 < img.shape[1]:
                        img[y, x + 1] = L[3]


def cracks(img, x0, y0, x1, y1, seed, n=2):
    rnd = random.Random(seed)
    for _ in range(n):
        x, y = rnd.randrange(x0, x1), rnd.randrange(y0, y1 - 8)
        for k in range(rnd.randint(5, 9)):
            if img[y, x, 3]:
                img[y, x] = S[0]
            y += 1
            x += rnd.choice((-1, 0, 0, 1))
            x = max(x0, min(x1 - 1, x))


def shingles(img, x0, y0, x1, y1, rmp, seed, rowh=3, sw=4, light_x=None):
    """Gonty/lupek z przesunietymi rzedami; lewa czesc jasniejsza (swiatlo z lewej)."""
    for y in range(y0, y1):
        r = (y - y0) // rowh
        ry = (y - y0) % rowh
        off = (r % 2) * (sw // 2)
        for x in range(x0, x1):
            xs = (x - x0 + off) % sw
            bi = (x - x0 + off) // sw
            t = 3 + int(h2(seed, r, bi) * 2.3) - 1
            if light_x is not None and x < light_x:
                t += 1
            t = max(1, min(len(rmp) - 1, t))
            if ry == rowh - 1:
                c = rmp[max(0, t - 2)]
            elif xs == sw - 1:
                c = rmp[max(0, t - 1)]
            elif ry == 0:
                c = rmp[min(len(rmp) - 1, t + 1)]
            else:
                c = rmp[t]
            img[y, x] = c


def planks_v(img, x0, y0, x1, y1, seed, pw=4, bright=0):
    for x in range(x0, x1):
        bi = (x - x0) // pw
        lx = (x - x0) % pw
        t = 3 + int(h2(seed, bi) * 2) - 1 + bright
        for y in range(y0, y1):
            if lx == 0:
                c = W[max(0, t - 2)]
            elif lx == 1:
                c = W[min(5, t + 1)]
            elif lx == pw - 1:
                c = W[max(0, t - 1)]
            else:
                c = W[t] if h2(seed, x, y) > 0.2 else W[max(0, t - 1)]
            if h2(seed, bi, y // 11) > 0.93 and (y % 11) < 2 and 1 < lx < pw - 1:
                c = W[max(0, t - 2)]
            img[y, x] = c


def planks_h(img, x0, y0, x1, y1, seed, ph=4, bright=0):
    for y in range(y0, y1):
        bi = (y - y0) // ph
        ly = (y - y0) % ph
        t = 3 + int(h2(seed, bi) * 2) - 1 + bright
        for x in range(x0, x1):
            if ly == 0:
                c = W[min(5, t + 1)]
            elif ly == ph - 1:
                c = W[max(0, t - 2)]
            else:
                c = W[t] if h2(seed, x, y) > 0.2 else W[max(0, t - 1)]
            img[y, x] = c


def iron_band(img, x0, x1, y, hh=2):
    for dy in range(hh):
        for x in range(x0, x1):
            img[y + dy, x] = I[3] if dy == 0 else I[1]
    for x in range(x0 + 1, x1, 4):
        img[y, x] = I[4]


def outline(img, dark=None, light=None):
    mask = img[..., 3] > 0
    selective_outline(img, mask, dark if dark is not None else S[0], light if light is not None else S[4])


def paste_(dst, src, ox, oy):
    """Nakladanie z maska alfa 0/255."""
    sh, sw = src.shape[:2]
    H, Wd = dst.shape[:2]
    for y in range(sh):
        for x in range(sw):
            if src[y, x, 3] and 0 <= oy + y < H and 0 <= ox + x < Wd:
                dst[oy + y, ox + x] = src[y, x]


# ----------------------------------------------------------------------------- oswietlenie (warianty)
def flame(img, cx, by, frame=0, size=1):
    """Plomien (kolory gold[2],[3] = emisyjne dla silnika) z podstawa w (cx, by); frame 0..2."""
    gs = [G[2], G[3]]
    shapes = [[(0, 0), (-1, 0), (1, 0), (0, -1), (-1, -1), (0, -2), (0, -3)],
              [(0, 0), (-1, 0), (1, 0), (0, -1), (1, -1), (0, -2), (1, -3), (0, -3)],
              [(0, 0), (-1, 0), (1, 0), (0, -1), (-1, -1), (-1, -2), (0, -2), (0, -3)]][frame % 3]
    for dx, dy in shapes:
        c = gs[1] if dy >= -1 and abs(dx) == 0 else gs[0]
        px(img, cx + dx, by + dy, c)
    px(img, cx, by - 4 - (frame % 2), gs[0])
    px(img, cx, by + 1, FLAME[3] if False else G[3])


def wall_torch(frame=0):
    """Pochodnia w zelaznym uchwycie na scianie (10x22): drewniany trzon owiniety szmata, plomien."""
    img = canvas(10, 22)
    for y in range(11, 21):
        px(img, 4, y, W[3]); px(img, 5, y, W[2])
    for y in range(9, 13):
        px(img, 3, y, W[1] if y % 2 else W[2]); px(img, 4, y, W[3]); px(img, 5, y, W[2]); px(img, 6, y, W[1])
    for x in range(2, 8):
        px(img, x, 16, I[3] if x < 5 else I[2]); px(img, x, 17, I[1])
    px(img, 2, 15, I[2]); px(img, 7, 15, I[2])
    flame(img, 4, 8, frame)
    outline(img, W[0], W[4])
    return img


def brazier(frame=0):
    """Kosz ogniowy na kamiennym cokole (20x30): zelazna misa z zarem i plomieniem."""
    img = canvas(20, 30)
    # cokol
    for y in range(18, 30):
        for x in range(6, 14):
            t = (x - 6) / 7
            img[y, x] = S[4] if t < 0.2 else (S[3] if t < 0.6 else S[2])
        if y % 4 == 0:
            fill(img, 6, y, 14, y + 1, S[1])
    fill(img, 4, 26, 16, 30, S[3]); fill(img, 4, 29, 16, 30, S[1]); fill(img, 4, 26, 16, 27, S[5])
    # misa
    for k in range(8):
        for x in range(3 + k // 3, 17 - k // 3):
            y = 12 + k
            img[y, x] = I[4] if x < 7 else (I[3] if x < 12 else I[2])
    fill(img, 3, 12, 17, 13, I[4])
    fill(img, 5, 19, 15, 20, I[1])
    # zar w misie + paleniska
    for x in range(5, 15):
        px(img, x, 13, G[1] if (x + frame) % 3 else G[2])
    flame(img, 10, 12, frame)
    px(img, 7, 10, G[2]); px(img, 13, 9 - frame % 2, G[2])
    flame(img, 7, 12, frame + 1)
    flame(img, 13, 12, frame + 2)
    outline(img, S[0], S[5])
    return img


def hang_lantern(frame=0):
    """Latarnia wiszaca (12x22): lancuch, zelazna klatka, szyba z plomieniem."""
    img = canvas(12, 22)
    for y in range(0, 5):
        px(img, 6, y, I[3] if y % 2 else I[2])
    fill(img, 3, 5, 9, 6, I[3])
    fill(img, 3, 6, 9, 17, I[2])
    fill(img, 4, 7, 8, 16, G[1])
    fill(img, 4, 8, 8, 15, G[2])
    for y in range(9, 14):
        px(img, 5, y, G[3]); px(img, 6, y, G[3] if frame % 3 != 1 else G[2])
    px(img, 6, 8, G[3])
    fill(img, 4, 17, 8, 19, I[2]); px(img, 6, 20, I[2])
    for y in range(6, 17):
        px(img, 3, y, I[3]); px(img, 8, y, I[1])
    for x in range(2, 10):
        px(img, x, 4, I[3] if x < 6 else I[2])
    outline(img, I[0], I[4])
    return img


def post_lantern(frame=0):
    """Latarnia na slupie (14x44): zelazny slup z wysiegnikiem, szklana lampa."""
    img = canvas(14, 44)
    for y in range(18, 44):
        px(img, 6, y, I[3]); px(img, 7, y, I[2]); px(img, 8, y, I[1])
    fill(img, 4, 40, 11, 44, I[2]); fill(img, 5, 38, 10, 40, I[3])
    fill(img, 3, 6, 11, 8, I[3])
    fill(img, 4, 8, 10, 17, G[1])
    fill(img, 5, 9, 9, 16, G[2])
    for y in range(10, 15):
        px(img, 6, y, G[3]); px(img, 7, y, G[3] if frame != 1 else G[2])
    fill(img, 4, 17, 10, 19, I[2])
    for y in range(8, 17):
        px(img, 4, y, I[3]); px(img, 10, y, I[1])
    for k in range(3):
        px(img, 5 + k, 5 - k // 2, I[3]); px(img, 8 - k, 5 - k // 2, I[2])
    px(img, 7, 3, I[3]); px(img, 7, 4, I[2])
    outline(img, I[0], I[4])
    return img


def pitch_pot(frame=0):
    """Drewniany slup ze smolna misa (16x34): ciemna sadza, plomien."""
    img = canvas(16, 34)
    for y in range(14, 34):
        for x in range(6, 10):
            img[y, x] = W[4] if x == 6 else (W[3] if x == 7 else (W[2] if x == 8 else W[1]))
    for x in range(5, 11):
        px(img, x, 28, I[3]); px(img, x, 29, I[1])
    for k in range(5):
        for x in range(3 + k // 2, 13 - k // 2):
            y = 9 + k
            img[y, x] = I[3] if x < 7 else (I[2] if x < 10 else I[1])
    fill(img, 3, 9, 13, 10, I[4])
    for x in range(4, 12):
        px(img, x, 8, S[0])
    flame(img, 8, 8, frame)
    outline(img, W[0], W[4])
    return img


LIGHT_SET = {'wall_torch': wall_torch, 'brazier': brazier, 'hang_lantern': hang_lantern,
             'post_lantern': post_lantern, 'pitch_pot': pitch_pot}
