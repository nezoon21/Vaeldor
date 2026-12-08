"""Brogan Tolk: animacje kuzni (nakladka na townsfolk.py, te same bryly 24x40, wszystko przodem 'down', bo stoi ZA kowadlem/kadzia/miechem/kamieniem).

  hammer   (down, 4)  kuje: mlot w prawej, szczypce z rozzarzona sztaba w lewej; unos, zamach, uderzenie, odskok
  bellows  (down, 4)  dmucha: obie rece na gornej desce miecha, pompuje (otwarty, polowa, zamkniety, polowa)
  quench   (down, 4)  hartuje: oburacz szczypce z rozzarzona klinga, unosi, zanurza, wyjmuje (zar gasnie)
  grind    (down, 3)  ostrzy: klinga pod katem do kamienia, drobne drgania
  inspect  (down, 3)  ogląda klinge pod swiatlo (przy ladzie, dla klienta)
Punkt efektu kazdej klatki (HANDS): hammer = punkt uderzenia mlota, quench = koniec szczypiec, grind = styk klingi z kamieniem,
bellows = srodek miecha, inspect = czubek klingi. Gra bierze stad miejsce iskier, pary i blasku (manifest npcs.smith.hands).
"""
import numpy as np
import hero as HR
from hero import Canvas, render
from lib import clean_spikes
import forge_interior as FI

HANDS = {}
STEEL, HOT, GD, W_, I = FI.STEEL, FI.HOT, FI.GD, FI.W_, FI.I


def _put(img, x, y, c):
    x, y = int(round(x)), int(round(y))
    if 0 <= x < img.shape[1] and 0 <= y < img.shape[0]:
        img[y, x] = c


def _line(img, x0, y0, x1, y1, cols):
    n = int(max(abs(x1 - x0), abs(y1 - y0)) * 2) + 1
    for k in range(n + 1):
        t = k / n
        _put(img, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, cols[0])
        if len(cols) > 1:
            _put(img, x0 + (x1 - x0) * t + 1, y0 + (y1 - y0) * t, cols[1])


def _hammer(img, hx, hy, ex, ey):
    """Mlot kowalski: drzewce z reki (hx,hy) do (ex,ey), na koncu stalowy bijak prostopadle do drzewca."""
    _line(img, hx - (ex - hx) * .25, hy - (ey - hy) * .25, ex, ey, (W_[4], W_[2]))
    dx, dy = ex - hx, ey - hy
    ln = max(.01, (dx * dx + dy * dy) ** .5)
    nx, ny = -dy / ln, dx / ln                                # prostopadle
    ux, uy = dx / ln, dy / ln
    for a in range(-3, 4):                                    # bijak 7 px szeroki, 4 px gruby
        for b in range(0, 4):
            c = STEEL[5] if (a < -1 and b == 0) else STEEL[3] if b < 3 else STEEL[1]
            if a > 1:
                c = STEEL[2] if b < 3 else STEEL[1]
            _put(img, ex + nx * a * .9 + ux * (b - 1), ey + ny * a * .9 + uy * (b - 1), c)


def _tongs(img, x0, y0, x1, y1, tip=None):
    """Szczypce od dloni do konca; opcjonalnie rozzarzony koniec (tip = rampa swiecenia 0..2)."""
    _line(img, x0, y0, x1, y1, (STEEL[3], STEEL[2]))
    _line(img, x0, y0 + 1, x1, y1 + 1, (STEEL[1],))
    if tip is not None:
        cols = (HOT[2], GD[2], GD[3])[tip]
        for k in range(5):
            t = k / 4
            _put(img, x1 + (x1 - x0) * .08 * k, y1 + (y1 - y0) * .08 * k - 1, cols)
            _put(img, x1 + (x1 - x0) * .08 * k, y1 + (y1 - y0) * .08 * k, GD[3] if tip == 2 else cols)


def _blade(img, x0, y0, x1, y1, glow=None):
    n = int(max(abs(x1 - x0), abs(y1 - y0)) * 2) + 1
    for k in range(n + 1):
        t = k / n
        x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
        for w, c in ((0, STEEL[5] if glow is None else GD[3]), (1, STEEL[3] if glow is None else GD[2]), (2, STEEL[1] if glow is None else HOT[2])):
            _put(img, x + w * .6, y + w * .35, c)


def _body(TF, s, anim, i):
    c = Canvas()
    b = 0
    kw, hand, prop = {}, (12, 30), None
    if anim == 'hammer':
        up = ((19.8, 11.6, 21.8, 16.0), (20.4, 19.0, 22.2, 21.8), (18.8, 24.0, 21.8, 23.2), (19.6, 18.4, 22.0, 20.6))[i]
        ends = ((20.6, 3.0), (17.6, 25.2), (17.9, 31.0), (20.4, 11.8))[i]
        kw = dict(rhand=up, lhand=(8.4, 26.8, 4.6, 23.6), rag=False)
        b = (0, 0, 1, 0)[i]
        hand = ends
        prop = ('hammer', up[0], up[1], ends[0], ends[1])
    elif anim == 'bellows':
        hy = (22.0, 26.0, 31.0, 26.0)[i]
        ey = hy - 4.4
        kw = dict(rhand=(16.4, hy, 19.8, ey), lhand=(8.0, hy, 4.4, ey), rag=False)
        b = (0, 0, 1, 0)[i]
        hand = (12.2, hy)
    elif anim == 'quench':
        hy, ty = ((24.2, 29.2), (27.6, 34.0), (30.0, 38.0), (25.0, 30.0))[i]
        kw = dict(rhand=(14.2, hy, 19.2, hy - 3.4), lhand=(9.6, hy + .6, 4.6, hy - 3.0), rag=False)
        hand = (12.0, ty)
        prop = ('quench', 9.6, hy + .6, 12.4, ty, i)
    elif anim == 'grind':
        j = (0, -.9, .6)[i]
        kw = dict(rhand=(15.6, 25.2 + j, 19.8, 22.4), lhand=(8.4, 24.6 - j, 4.6, 22.2), rag=False)
        hand = (14.6, 27.4 + j)
        prop = ('grind', 8.0, 25.0 - j, 19.5, 27.6 + j)
    elif anim == 'inspect':
        j = (0, -.8, 0)[i]
        kw = dict(rhand=(19.0, 14.4 + j, 21.8, 18.6), lhand=(8.2, 26.8, 4.6, 23.4), rag=False)
        hand = (22.6, 2.0 + j)
        prop = ('inspect', 19.0, 14.4 + j, 22.8 + (0 if i != 1 else .6), 2.0 + j)
        b = (0, 0, 0)[i]
    TF.body_front(c, s, b, False, None, (0, 0), **kw)
    img = render(c)
    clean_spikes(img)
    return img, hand, prop


def _prop(img, prop):
    kind = prop[0]
    if kind == 'hammer':
        _, hx, hy, ex, ey = prop
        _hammer(img, hx, hy, ex, ey)
    elif kind == 'quench':
        _, hx, hy, ex, ey, i = prop
        tip = (2, 1, 0, 0)[i]
        _tongs(img, hx, hy, ex, min(ey, 36), tip=tip if i < 2 else None)
        if i == 3:
            _line(img, ex - .5, ey - 1, ex + 2.5, ey + 2, (STEEL[2], STEEL[1]))
    elif kind == 'grind':
        _, x0, y0, x1, y1 = prop
        _blade(img, x0 - 1, y0 + 1.5, x1 + 2, y1 + 1.2)
        for k in range(3):                                    # rekojesc w lewej rece
            _put(img, x0 - 2 + k * .5, y0 + 1.2, W_[3]); _put(img, x0 - 2 + k * .5, y0 + 2.2, W_[1])
    elif kind == 'inspect':
        _, hx, hy, ex, ey = prop
        _blade(img, hx - .6, hy - 1.0, ex, ey)
        for k in range(-2, 4):                                # jelec
            _put(img, hx - 1.5 + k, hy - .6, GD[2])


FRAMES = (('hammer', 4), ('bellows', 4), ('quench', 4), ('grind', 3), ('inspect', 3))


def frames(s):
    """Doklada klatki kuzni do slownika klatek Brogana; wymaga ustawionych HR.MAT (robi to townsfolk.frames)."""
    import townsfolk as TF
    out = {}
    for anim, n in FRAMES:
        fr, hs = [], []
        for i in range(n):
            img, hand, prop = _body(TF, s, anim, i)
            if prop:
                _prop(img, prop)
            fr.append(img); hs.append([round(float(hand[0]), 2), round(float(hand[1]), 2)])
        out[('down', anim)] = fr
        HANDS[('down', anim)] = hs
    return out


if __name__ == '__main__':
    import sys
    from PIL import Image
    import townsfolk as TF
    fr = TF.frames('smith')
    keys = [('down', 'idle'), ('down', 'wipe')] + [('down', a) for a, _ in FRAMES]
    cols = sum(len(fr[k]) for k in keys)
    img = np.zeros((HR.H + 4, (HR.W + 4) * cols, 4), np.uint8)
    img[..., :3] = (44, 30, 32); img[..., 3] = 255
    i = 0
    for k in keys:
        for j, f in enumerate(fr[k]):
            m = f[..., 3] > 0
            img[2:2 + HR.H, 2 + i * (HR.W + 4):2 + i * (HR.W + 4) + HR.W][m] = f[m]
            if k in HANDS:
                hx, hy = HANDS[k][j]
                if 0 <= int(hy) < HR.H:
                    img[2 + int(hy), 2 + i * (HR.W + 4) + min(HR.W - 1, int(hx))] = (255, 0, 255, 255)
            i += 1
    out = sys.argv[1] if len(sys.argv) > 1 else '/tmp/brogan_preview.png'
    Image.fromarray(img).resize((img.shape[1] * 6, img.shape[0] * 6), Image.NEAREST).save(out)
    print('ok', out)
