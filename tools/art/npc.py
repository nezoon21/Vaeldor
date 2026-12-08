"""NPC 24x40 z tych samych bryl co bohater (hero.py): karczmarz z tawerny 'Pod Zlamanym Kuflem'.

ZALOZENIE (dokument swiata nie podaje wygladu ani imienia): Odo Brannick, krepy mezczyzna po
piecdziesiatce, lysina z siwym wiankiem wlosow, gesta szpakowata broda, lniana koszula z podwinietymi
rekawami, zielona kamizelka, fartuch w plamach, scierka w dloni.

Uzycie: from npc import innkeeper_frames -> {(kierunek, animacja): [klatki]}
Animacje: idle (2) we wszystkich kierunkach, wipe (4, tylko 'down': przeciera lade).
Podglad: python3 npc.py [plik.png]
"""
import sys
import numpy as np
import hero as HR
from hero import Canvas, ellipsoid, capsule, poly, rect, folds, leg_down, render, PX, PY, W, H
from lib import ramp, clean_spikes

HR.MAT.update({
    'beard': (ramp('#1e1618', '#3e3434', '#645852', '#8c8076', '#b2a89a', '#d2cabc'), 1, 5),
    'shirt': (ramp('#2e2630', '#5a4c4c', '#8a7a6c', '#b4a68e', '#d6ccb2'), 1, 4),
    'vest':  (ramp('#0e1612', '#1a2a20', '#2a402e', '#3e5a3c', '#5a784a'), 1, 4),
    'apron': (ramp('#30262a', '#54443e', '#7a6652', '#9e8a6a', '#bca886'), 1, 4),
    'rag':   (ramp('#3a2a2a', '#6a4e40', '#a07c5c', '#c8a67e'), 1, 3),
})

FOOT = HR.FOOT


def _stains(c, ys, xs, b):
    for (x, y) in ((10, 28), (14, 31), (9, 32)):
        if c.mat[y + (b if y < 30 else 0), x] == 'apron':
            c.val[y + (b if y < 30 else 0), x] *= .45


def head_front(c, b, back):
    P = lambda x, y, mat, v: (c.mat.__setitem__((y + b, x), mat), c.val.__setitem__((y + b, x), v))
    if not back:
        m, v = ellipsoid(12, 10.4 + b, 5.0, 5.3)
        c.draw(m, 'skin', v + .1, 8)
        # siwy wianek wlosow nad uszami
        for sx in (7.0, 17.0):
            m, v = ellipsoid(sx, 10.5 + b, 1.6, 2.6)
            c.draw(m, 'beard', v + .1, 8.5)
        # krzaczaste brwi
        for x, val in ((9, .55), (10, .4), (13, .4), (14, .3)):
            P(x, 9, 'beard', val)
        P(10, 11, 'hair', 0); P(13, 11, 'hair', 0)       # oczy
        P(11, 12, 'skin', .95); P(12, 12, 'skin', .1)     # nos
        P(12, 11, 'skin', .55)
        P(8, 11, 'skin', 1.0)                             # rumiany policzek po stronie swiatla
        # broda: gesta, opada na piers
        m, v = ellipsoid(12, 15.0 + b, 4.3, 3.4)
        bm = m & (PY > 12.6 + b)
        c.draw(bm, 'beard', folds(v, 2.0, .14, .3) + .05, 9)
        # wasy
        for x, val in ((9, .5), (10, .6), (11, .7), (13, .5), (14, .35)):
            P(x, 13, 'beard', val)
        P(12, 13, 'beard', .3)
        P(12, 14, 'skin', .2)                             # usta w brodzie
    else:
        m, v = ellipsoid(12, 10.0 + b, 5.2, 5.4)
        c.draw(m, 'skin', v, 13)
        wm = m & (PY > 9.5 + b)
        c.draw(wm, 'beard', folds(v, 2.2, .15) + .05, 13.2)
        for sx in (6.8, 17.2):
            m, v = ellipsoid(sx, 14.0 + b, 1.3, 1.4)
            c.draw(m, 'beard', v - .1, 12.9)


def body_front(c, b, back=False, wipe=None):
    """Widok z przodu/tylu. wipe = indeks klatki przecierania lady (tylko z przodu) albo None."""
    for i, lx in enumerate((7.6, 12.4)):
        leg_down(c, lx, 0, 1 + i * .01)
    # tulow: koszula pod kamizelka, brzuch
    m, v = rect(6.2, 16 + b, 17.8, 28.5 + b)
    c.draw(m, 'vest', folds(v, 5, .04), 3)
    if not back:
        m, v = poly([(9.6, 16 + b), (14.4, 16 + b), (12.6, 22 + b), (11.4, 22 + b)])
        c.draw(m, 'shirt', v + .1, 3.1)
        for y in (19, 21):                                  # guziki kamizelki
            c.mat[y + b, 10] = 'gold'; c.val[y + b, 10] = .5
        # fartuch od pasa z brzuchem
        m, v = ellipsoid(12, 27.2 + b, 5.6, 4.4)
        c.draw(m, 'apron', v, 3.4)
        m, v = poly([(7.6, 24.2 + b), (16.4, 24.2 + b), (16.8, 34), (7.2, 34)])
        c.draw(m, 'apron', folds(v, 4.2, .08) - .05, 3.3)
        m, v = rect(6.4, 23.4 + b, 17.6, 24.6 + b)        # troki fartucha
        c.draw(m, 'belt', v, 3.6)
        _stains(c, None, None, b)
    else:
        m, v = rect(6.2, 22.4 + b, 17.8, 23.6 + b)
        c.draw(m, 'apron', v - .1, 3.6)
        m, v = rect(11, 23 + b, 13, 26 + b)                 # kokarda trokow
        c.draw(m, 'apron', v, 3.7)
    # rece: rekaw koszuli do lokcia, przedramie gole
    for sx, sgn in ((5.8, -1), (18.2, 1)):
        ex, ey = sx + sgn * .4, 22.5 + b
        hx, hy = sx + sgn * .2, 27.2 + b
        if wipe is not None and sgn == 1:                   # prawa reka przeciera lade
            hx = (15.5, 12.5, 9.5, 12.5)[wipe]
            hy = 27.6 + b
            ex, ey = 18.0, 23 + b
        zc = 9 if back else 4
        m, v = capsule(sx, 18 + b, ex, ey, 2.1, 1.9)
        c.draw(m, 'shirt', v, zc)
        m, v = capsule(ex, ey, hx, hy - 1.2, 1.7, 1.5)
        c.draw(m, 'skin', v - .05, zc + .05 if wipe is None or sgn == -1 else 5)
        m, v = ellipsoid(hx, hy, 1.6, 1.5)
        c.draw(m, 'skin', v, zc + .1 if wipe is None or sgn == -1 else 5.1)
        if wipe is not None and sgn == 1:
            m, v = ellipsoid(hx - .2, hy + 1.3, 2.4, 1.2)
            c.draw(m, 'rag', v, 5.2)
        elif sgn == -1 and not back:
            # scierka przewieszona przez lewe przedramie
            m, v = rect(sx - 1.6, 23.5 + b, sx + 1.4, 27 + b)
            c.draw(m, 'rag', v, 4.3)
    # szyja (pod broda)
    m, v = rect(10, 13 + b, 14, 17 + b)
    c.draw(m, 'skin', v - .3, 2.5 if not back else 7)
    head_front(c, b, back)


def body_side(c, b):
    """Widok z prawego boku (stanie)."""
    for i, lx in enumerate((9.2, 11.2)):
        m, v = rect(lx, 26, lx + 3.6, 37)
        c.draw(m, 'pants', v, 1 + i * .1, .1 if i == 0 else 0)
        m, v = rect(lx - .2, 35.6, lx + 4.6, 40)
        c.draw(m, 'boot', v, 1.05 + i * .1)
    m, v = rect(7.6, 16 + b, 15.6, 28.5 + b)
    c.draw(m, 'vest', v, 3)
    m, v = ellipsoid(14.4, 26.4 + b, 4.0, 4.4)            # brzuch z fartuchem
    c.draw(m, 'apron', v, 3.5)
    m, v = poly([(13, 24.4 + b), (17.8, 25 + b), (16.6, 34), (12.6, 34)])
    c.draw(m, 'apron', folds(v, 3.6, .08), 3.4)
    m, v = rect(7.6, 23.4 + b, 17, 24.6 + b)
    c.draw(m, 'belt', v, 3.6)
    # reka
    m, v = capsule(11.4, 18 + b, 11.8, 22.5 + b, 2.1, 1.9)
    c.draw(m, 'shirt', v, 6)
    m, v = capsule(11.8, 22.5 + b, 12.6, 26.2 + b, 1.7, 1.5)
    c.draw(m, 'skin', v, 6.05)
    m, v = ellipsoid(12.8, 27.2 + b, 1.5, 1.5)
    c.draw(m, 'skin', v, 6.1)
    m, v = rect(10.0, 22.5 + b, 12.6, 26 + b)
    c.draw(m, 'rag', v, 6.2)
    m, v = rect(10, 13 + b, 14, 17 + b)
    c.draw(m, 'skin', v - .3, 2.5)
    # glowa z profilu
    m, v = ellipsoid(12.2, 10.4 + b, 4.8, 5.2)
    c.draw(m, 'skin', v + .1, 8)
    m, v = ellipsoid(9.0, 12.2 + b, 1.5, 2.0)
    c.draw(m, 'beard', v + .1, 8.4)          # wianek z tylu glowy
    c.mat[11 + b, 12] = 'skin'; c.val[11 + b, 12] = .3     # ucho
    c.mat[11 + b, 13] = 'skin'; c.val[11 + b, 13] = .7
    m, v = ellipsoid(15.4, 15.2 + b, 2.4, 3.2)            # broda z przodu
    c.draw(m & (PY > 12.4 + b), 'beard', folds(v, 2, .14) + .05, 9)
    P = lambda x, y, mat, val: (c.mat.__setitem__((y + b, x), mat), c.val.__setitem__((y + b, x), val))
    P(15, 9, 'beard', .5); P(16, 9, 'beard', .35)          # brew
    P(15, 11, 'hair', 0)                                   # oko
    P(17, 12, 'skin', .7); P(17, 11, 'skin', .8)           # nos
    P(15, 13, 'beard', .6); P(16, 13, 'beard', .5)         # was


def pose(direction, anim, i):
    c = Canvas()
    b = i % 2 if anim == 'idle' else (1 if i % 2 else 0)
    if direction in ('down', 'up'):
        body_front(c, b if anim == 'idle' else 0, direction == 'up', i if anim == 'wipe' else None)
    else:
        body_side(c, b)
    img = render(c)
    clean_spikes(img)          # pojedyncze piksele obrysu przy lokciu
    return img


ANIMS = {'idle': 2, 'wipe': 4}


def innkeeper_frames():
    out = {}
    for d in ('down', 'up', 'right'):
        out[(d, 'idle')] = [pose(d, 'idle', i) for i in range(2)]
    out[('down', 'wipe')] = [pose('down', 'wipe', i) for i in range(4)]
    out[('left', 'idle')] = [np.ascontiguousarray(f[:, ::-1]) for f in out[('right', 'idle')]]
    return out


if __name__ == '__main__':
    from PIL import Image
    fr = innkeeper_frames()
    keys = [('down', 'idle'), ('down', 'wipe'), ('right', 'idle'), ('left', 'idle'), ('up', 'idle')]
    row = [f for k in keys for f in fr[k]]
    img = np.zeros((H + 4, (W + 4) * len(row), 4), np.uint8)
    img[..., :3] = (44, 30, 32); img[..., 3] = 255
    for i, f in enumerate(row):
        m = f[..., 3] > 0
        img[2:2 + H, 2 + i * (W + 4):2 + i * (W + 4) + W][m] = f[m]
    out = sys.argv[1] if len(sys.argv) > 1 else 'npc_preview.png'
    Image.fromarray(img).resize((img.shape[1] * 6, img.shape[0] * 6), Image.NEAREST).save(out)
    print('ok', out)
