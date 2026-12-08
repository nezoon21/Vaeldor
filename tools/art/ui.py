"""Grafika interfejsu w pixel arcie (te same rampy co swiat): ramki okien jako 9-slice dla CSS border-image.

Wyjscie: assets/ui/*.png (skalowane w CSS przez --px, image-rendering: pixelated).
  frame.png      32x32, slice 10: ciemne drewno, zlota listwa, okute narozniki z nitami
  frame_sm.png   18x18, slice 6: lzejsza ramka na male okienka (lokacja, podpowiedz)
  portrait.png   16x16, slice 5: zlota rama portretu
  parchment.png  32x32 kafel pergaminu (bezszwowy)
  seal.png       17x17 pieczec lakowa z korona (znak gry)
  pointer.png    11x7 sztylet-wskaznik wybranego tematu
  rule.png       48x7 ozdobny przerywnik ze zlotym rombem
  bar.png        12x8, slice 3: rama paska relacji
Uruchom: python3 ui.py (z export_game.py tez sie wykonuje).
"""
import os
import numpy as np
from PIL import Image
from lib import ramp, tile_noise, dither_pick
from epic import E

OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'ui')

WD = E['wood']                 # 6 tonow
GD = E['gold']                 # 4
IR = E['iron']
PARCH = ramp('#4a3220', '#7a5636', '#a6804f', '#c8a66e', '#dcc08a', '#ead3a2', '#f4e4bc')
WAX = ramp('#2a0a10', '#561420', '#8a2030', '#b83a3c', '#dc6a58')
INK = (20, 12, 14, 255)


def cv(w, h):
    return np.zeros((h, w, 4), np.uint8)


def put(img, x, y, c):
    if 0 <= x < img.shape[1] and 0 <= y < img.shape[0]:
        img[y, x] = c


def parchment_tile(n=32, seed=3):
    """Bezszwowy pergamin: miekka plamistosc + wlokna, tony 3..5."""
    t = tile_noise(n, n, seed, ((2, 1.0), (4, .6), (8, .35)))
    img = cv(n, n)
    for y in range(n):
        for x in range(n):
            v = .62 + (t[y, x] - .5) * .55
            img[y, x] = dither_pick(PARCH, v, x, y, 3, 5)
    rnd = np.random.default_rng(seed)
    for _ in range(10):                     # krotkie wlokna
        x, y = rnd.integers(0, n, 2)
        for k in range(rnd.integers(2, 4)):
            img[y % n, (x + k) % n] = PARCH[3]
    for _ in range(4):                      # drobne plamki
        x, y = rnd.integers(0, n, 2)
        img[y, x] = PARCH[2]
    return img


def frame(size=32, sl=10, small=False):
    """Ramka: obrys, drewno (2-3 px), zlota listwa, ciemna fuga, przypalony brzeg pergaminu."""
    img = cv(size, size)
    n = size
    t = tile_noise(n, n, 7, ((2, 1.0), (4, .5)))
    wood_w = 2 if small else (3 if size < 32 else 4)
    for y in range(n):
        for x in range(n):
            d = min(x, y, n - 1 - x, n - 1 - y)      # odleglosc od krawedzi
            if d == 0:
                c = INK
            elif d <= wood_w:
                # drewno: slojowanie wzdluz krawedzi, swiatlo z lewej-gory
                along = x if min(y, n - 1 - y) < min(x, n - 1 - x) else y
                lit = (y < n / 2 and min(y, n - 1 - y) <= min(x, n - 1 - x)) or (x < n / 2 and min(x, n - 1 - x) < min(y, n - 1 - y))
                v = (.5 if lit else .28) + (t[y, x] - .5) * .3 + (.12 if d == 1 else 0) - (.1 if d == wood_w else 0)
                if (along * 3 + d * 5) % 11 == 0:
                    v -= .25                               # sloj
                c = dither_pick(WD, v, x, y, 0, 4)
            elif d == wood_w + 1:
                c = GD[3] if (x + y) % 2 == 0 and (x < n / 2 or y < n / 2) else GD[2]
            elif d == wood_w + 2:
                c = INK if not small else WD[1]
            elif d == wood_w + 3:
                c = PARCH[1]                               # przypalony brzeg
            else:
                c = PARCH[2] if d == wood_w + 4 else (0, 0, 0, 0)
            img[y, x] = c
    # okute narozniki: zelazny kątownik z nitami i zlotym rombem
    k = 5 if small else (6 if size < 32 else 8)
    for (cx, cy, sx, sy) in ((0, 0, 1, 1), (n - 1, 0, -1, 1), (0, n - 1, 1, -1), (n - 1, n - 1, -1, -1)):
        for i in range(k):
            for j in range(k):
                if i < 3 or j < 3:                         # ramiona katownika
                    if i + j < k + 1:
                        x, y = cx + sx * i, cy + sy * j
                        edge = i == 0 or j == 0 or (i >= 3 and j == 2) or (j >= 3 and i == 2) or i + j == k
                        lit = (sx > 0 and i < 2) or (sy > 0 and j < 2)
                        put(img, x, y, INK if edge else (IR[3] if lit else IR[2]))
        for (i, j) in ((1, k - 3), (k - 3, 1)):            # nity
            put(img, cx + sx * i, cy + sy * j, IR[4] if len(IR) > 4 else IR[3])
        if not small:                                      # zloty romb w rogu
            ox, oy = cx + sx * 4, cy + sy * 4
            for (dx, dy, c) in ((0, -1, GD[3]), (-1, 0, GD[3]), (0, 0, GD[2]), (1, 0, GD[1]), (0, 1, GD[1])):
                put(img, ox + dx, oy + dy, c)
            for (dx, dy) in ((0, -2), (-2, 0), (2, 0), (0, 2), (-1, -1), (1, -1), (-1, 1), (1, 1)):
                put(img, ox + dx, oy + dy, INK)
    return img


def portrait_frame():
    n = 16
    img = cv(n, n)
    for y in range(n):
        for x in range(n):
            d = min(x, y, n - 1 - x, n - 1 - y)
            lit = x <= y and x + y < n - 1 or (y < x and x + y < n - 1)
            if d == 0:
                c = INK
            elif d == 1:
                c = GD[3] if (x < n / 2 and y < n / 2) else GD[2]
            elif d == 2:
                c = GD[1]
            elif d == 3:
                c = INK
            else:
                c = (0, 0, 0, 0)
            img[y, x] = c
    for (x, y) in ((1, 1), (n - 2, 1), (1, n - 2), (n - 2, n - 2)):
        img[y, x] = GD[3]
    return img


def seal_old():
    n = 21
    img = cv(n, n)
    c0 = 10
    for y in range(n):
        for x in range(n):
            dx, dy = x - c0, y - c0
            r = (dx * dx + dy * dy) ** .5
            wob = 9.0 + .8 * np.sin(np.arctan2(dy, dx) * 6 + .4)
            if r <= wob:
                lit = -(dx * .55 + dy * .75) / 9
                v = .55 + lit * .7 - (.25 if r > wob - 1.3 else 0) + (.15 if 6.2 < r < 7.2 else 0)
                img[y, x] = dither_pick(WAX, v, x, y, 1, 4)
            elif r <= wob + 1:
                img[y, x] = INK
    # wypukla litera V (znak „Vaeldor”) z cieniem po prawej-dole
    crown = ['xx.....xx', '.xx...xx.', '.xx...xx.', '..xx.xx..', '..xx.xx..', '...xxx...', '....x....']
    cm = np.zeros((n, n), bool)
    for j, row in enumerate(crown):
        for i, ch in enumerate(row):
            if ch == 'x':
                cm[6 + j, 6 + i] = True
    for y in range(n):
        for x in range(n):
            if cm[y, x]:                 # wypukla litera: jasna gora-lewo, reszta srednia
                img[y, x] = GD[3] if (not cm[y - 1, x] or not cm[y, x - 1]) else GD[2]
            elif cm[y - 1, x] or cm[y, x - 1]:
                img[y, x] = WAX[0]            # cien pod litera
    return img


def seal():
    from seal2 import seal as s2
    return s2('B', False)


def seal_hover():
    from seal2 import seal as s2
    return s2('B', True)


def pointer():
    rows = ['..oo.......',
            '.oGgoo.....',
            'oGgsSSSSo..',
            'oggsSSSSSSo',
            'oGgsddddo..',
            '.oGgoo.....',
            '..oo.......']
    pal = {'o': INK, 'G': GD[3], 'g': GD[2], 's': GD[1], 'S': IR[3], 'd': IR[1]}
    img = cv(11, 7)
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if ch in pal:
                img[y, x] = pal[ch]
    return img


def rule():
    w, h = 48, 7
    img = cv(w, h)
    for x in range(w):
        img[3, x] = GD[2] if x % 2 else GD[1]
        img[4, x] = WD[1]
    m = w // 2
    for dy in range(-3, 4):
        half = 3 - abs(dy)
        for dx in range(-half, half + 1):
            edge = abs(dx) == half
            img[3 + dy, m + dx] = INK if edge else (GD[3] if dx + dy < 0 else GD[2])
    for s in (-1, 1):
        img[3, m + s * 5] = GD[3]; img[2, m + s * 6] = GD[2]; img[4, m + s * 6] = GD[2]
    return img


def bar():
    w, h = 12, 8
    img = cv(w, h)
    for y in range(h):
        for x in range(w):
            d = min(x, y, w - 1 - x, h - 1 - y)
            img[y, x] = INK if d == 0 else (GD[2] if d == 1 and y < h / 2 else GD[1] if d == 1 else (0, 0, 0, 0))
    return img


SYS = [(6, 10, 24, 255), (14, 30, 58, 255), (28, 80, 110, 255), (60, 170, 200, 255), (140, 236, 246, 255), (230, 255, 255, 255)]


def frame_sys(n=24):
    """Okno Systemu „Vaeldor Online”: chlodne szklo, swiecaca cyjanowa linia, runy w rogach.
    Srodek przezroczysty (tlo i rozmycie daje CSS), 9-slice 8."""
    img = cv(n, n)
    for y in range(n):
        for x in range(n):
            d = min(x, y, n - 1 - x, n - 1 - y)
            along = x if min(y, n - 1 - y) < min(x, n - 1 - x) else y
            if d == 0:
                c = SYS[0]
            elif d == 1:
                c = SYS[2] if along % 4 else SYS[3]          # przerywana poswiata
            elif d == 2:
                c = SYS[4] if along % 8 else SYS[5]          # glowna linia z iskrami co 8 px
            elif d == 3:
                c = SYS[1]
            else:
                c = (12, 20, 44, 0)
            img[y, x] = c
    # runy w rogach: romb z kropka, swiecacy
    for (cx, cy) in ((4, 4), (n - 5, 4), (4, n - 5), (n - 5, n - 5)):
        for (dx, dy) in ((0, -2), (-2, 0), (2, 0), (0, 2), (-1, -1), (1, -1), (-1, 1), (1, 1)):
            put(img, cx + dx, cy + dy, SYS[4])
        put(img, cx, cy, SYS[5])
        for (dx, dy) in ((0, -1), (-1, 0), (1, 0), (0, 1)):
            put(img, cx + dx, cy + dy, SYS[1])
    return img


def build():
    os.makedirs(OUT, exist_ok=True)
    out = {
        'frame': frame(), 'frame_md': frame(24, 8), 'frame_sm': frame(18, 6, small=True), 'frame_sys': frame_sys(),
        'portrait': portrait_frame(),
        'parchment': parchment_tile(), 'seal': seal(), 'seal_hover': seal_hover(), 'pointer': pointer(), 'rule': rule(), 'bar': bar(),
    }
    for k, img in out.items():
        Image.fromarray(np.ascontiguousarray(img)).save(os.path.join(OUT, f'{k}.png'))
    return out


if __name__ == '__main__':
    out = build()
    # podglad x6
    W = sum(i.shape[1] + 4 for i in out.values())
    prev = np.zeros((40, W, 4), np.uint8); prev[..., :3] = (30, 24, 32); prev[..., 3] = 255
    x = 2
    for i in out.values():
        m = i[..., 3] > 0
        prev[2:2 + i.shape[0], x:x + i.shape[1]][m] = i[m]
        x += i.shape[1] + 4
    Image.fromarray(prev).resize((W * 6, 240), Image.NEAREST).save('/private/tmp/claude-501/s/657265252232/scratchpad/ui_prev.png')
    print('ok', list(out))
