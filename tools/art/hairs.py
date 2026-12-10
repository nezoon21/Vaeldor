"""Fryzury, brody i blizny bohatera (kreator postaci). Moduły R_hs_* (fryzura), R_bd_* (broda), R_sc_* (blizna), wspólne zasady z race.py.
Domyślna fryzura (krótka z grzywką) jest w ciele bohatera; moduły fryzur dorysowują/zdejmują piksele włosów (eksport koduje zdjęcie jako materiał 250).
Research (9.12.2026): pakiety modularne (np. Pixel Character Revamped Hairstyles/Beards add-on, LPC) trzymają fryzurę i brodę jako osobne warstwy na tym samym ciele;
kucyk/warkocz/kok widać głównie z tyłu i z boku, z przodu tylko jako kontur i opaska; blizny to 1-2 px jasna kreska przecinająca brew lub policzek.
"""
import numpy as np
from hero import ellipsoid, folds, PX, PY, W, H
from gear import pxz


def _hair_mask(g):
    b, v = g['b'], g['view']
    if v == 'front':
        hm, _ = ellipsoid(12, 8.2 + b, 6.1, 5.7)
        fringe = {7: 3.4, 8: 2.6, 9: 2.2, 10: 1.6, 11: .6, 12: 0, 13: .9, 14: 1.8, 15: 2.6, 16: 3.4}
        fr = np.zeros((H, W))
        for x, d in fringe.items():
            fr[:, x] = d
        return (hm & (PY < 7.0 + b + fr)) | (hm & ((PX < 7.6) | (PX > 16.4)) & (PY < 13.6 + b))
    if v == 'back':
        hm, _ = ellipsoid(12, 9.8 + b, 5.6, 5.6)
        return hm | ((PY > 14.5 + b) & (PY < 16.5 + b) & (abs(PX - 12) < 5))
    hx0 = g['hx0']
    hm, _ = ellipsoid(hx0 - 1.0, 8.6 + b, 5.6, 5.5)
    keep = (PY < 6.8 + b) | (PX < hx0 - .3) | ((PY < 8.2 + b) & (PX < hx0 + 3.6))
    return hm & keep & (PY < 14.6 + b)


def _scalp(c, g, keep=None):
    """Zdejmuje włosy z głowy: wewnątrz czaszki zostaje skóra, poza nią piksel znika. keep = maska, gdzie włosy zostają."""
    b, v = g['b'], g['view']
    hm = _hair_mask(g) & (c.mat == 'hair')
    if keep is not None:
        hm &= ~keep
    cx = g['hx0'] if v == 'side' else 12
    sk, val = ellipsoid(cx, 10.4 + b, 4.7, 5.0)
    c.mat[hm & ~sk] = ''
    ys, xs = np.nonzero(hm & sk)
    for y, x in zip(ys, xs):
        c.mat[y, x] = 'skin'; c.val[y, x] = min(1.0, val[y, x] + .18 + (.12 if y < 6 + b else 0)); c.z[y, x] = 9


def R_hs_bald(c, g):
    _scalp(c, g)


def R_hs_crest(c, g):
    """Grzebień: gołe boki i wysoki pas włosów pośrodku."""
    b, v = g['b'], g['view']
    if v == 'side':
        hx = g['hx0']
        _scalp(c, g, keep=(abs(PX - (hx - 1.0)) < 1.6))
        m, val = ellipsoid(hx - 1.0, 3.6 + b, 2.2, 3.0)
        c.draw(m, 'hair', folds(val, 2.0, .2) + .1, 10)
        return
    cx = 12
    _scalp(c, g, keep=(abs(PX - cx) < 2.1))
    m, val = ellipsoid(cx, 4.0 + b, 2.3, 3.6)
    c.draw(m, 'hair', folds(val, 2.0, .2) + .1, 10)


def R_hs_long(c, g):
    b, v = g['b'], g['view']
    if v == 'back':
        m, val = ellipsoid(12, 17.6 + b, 5.3, 8.4)
        m &= PY > 8 + b
        c.draw(m, 'hair', folds(val, 2.6, .16) + .05, 14)
        return
    if v == 'side':
        hx = g['hx0']
        m, val = ellipsoid(hx - 3.4, 16.5 + b, 2.7, 8.4)
        m &= (PX < hx - 0.6) & (PY > 7 + b)
        c.draw(m, 'hair', folds(val, 2.4, .16) + .08, 21)
        return
    for cx in (6.9, 17.1):
        m, val = ellipsoid(cx, 16.5 + b, 1.9, 8.0)
        m &= (PY > 8 + b) & (abs(PX - 12) > 5.0)
        c.draw(m, 'hair', folds(val, 2.4, .16) + (.1 if cx < 12 else -.1), 21)


def R_hs_pony(c, g):
    b, v = g['b'], g['view']
    if v == 'back':
        m, val = ellipsoid(12, 14.5 + b, 1.9, 6.6)
        m &= PY > 6 + b
        c.draw(m, 'hair', folds(val, 2.0, .25) + .1, 14)
        pxz(c, 11, int(7 + b), 'gold', .8, 22, c.n); pxz(c, 12, int(7 + b), 'gold', .9, 22, c.n); pxz(c, 13, int(7 + b), 'gold', .6, 22, c.n)
        c.n += 1
        return
    if v == 'side':
        hx = g['hx0']
        m, val = ellipsoid(hx - 5.4, 12.5 + b, 1.9, 6.0)
        m &= PY > 6 + b
        c.draw(m, 'hair', folds(val, 2.0, .25) + .1, 10)
        pxz(c, int(hx - 4), int(7 + b), 'gold', .85, 22, c.n); pxz(c, int(hx - 4), int(8 + b), 'gold', .6, 22, c.n)
        c.n += 1
        return
    pxz(c, 8, int(6 + b), 'hair', .6, 22, c.n); pxz(c, 16, int(6 + b), 'hair', .4, 22, c.n)   # gumka widoczna przy skroniach
    c.n += 1


def R_hs_knot(c, g):
    b, v = g['b'], g['view']
    cx = g['hx0'] - 1.6 if v == 'side' else 12
    m, val = ellipsoid(cx, 2.7 + b, 2.2, 2.0)
    c.draw(m, 'hair', folds(val, 2.0, .2) + .12, 10)
    pxz(c, int(cx) - 1, int(4.6 + b), 'gold', .85, 22, c.n); pxz(c, int(cx), int(4.6 + b), 'gold', .7, 22, c.n); pxz(c, int(cx) + 1, int(4.6 + b), 'gold', .5, 22, c.n)
    c.n += 1


def R_hs_braid(c, g):
    """Gruby warkocz przerzucony przez ramię."""
    b, v = g['b'], g['view']
    if v == 'back':
        for k in range(15):
            y = int(8 + b + k)
            for dx in (0, 1):
                pxz(c, 11 + dx + (1 if k % 4 < 2 else 0) - 1, y, 'hair', .75 if (k + dx) % 2 == 0 else .3, 14, c.n)
        c.n += 1
        return
    if v == 'side':
        hx = int(g['hx0'])
        for k in range(14):
            y = int(8 + b + k)
            for dx in (0, 1):
                pxz(c, hx - 4 + (k // 6) + dx, y, 'hair', .75 if (k + dx) % 2 == 0 else .3, 21, c.n)
        pxz(c, hx - 3 + 2, int(22 + b), 'gold', .8, 22, c.n)
        c.n += 1
        return
    for k in range(15):
        y = int(10 + b + k)
        for dx in (0, 1):
            pxz(c, 6 + (k % 4 < 2) + dx - 0, y, 'hair', .8 if (k + dx) % 2 == 0 else .3, 21, c.n)
    pxz(c, 6, int(25 + b), 'gold', .8, 22, c.n); pxz(c, 7, int(25 + b), 'gold', .6, 22, c.n)
    c.n += 1

def R_hs_bob(c, g):
    b, v = g['b'], g['view']
    if v == 'back':
        m, val = ellipsoid(12, 13.0 + b, 5.5, 4.2)
        m &= PY > 9 + b
        c.draw(m, 'hair', folds(val, 2.6, .16) + .05, 14)
        return
    if v == 'side':
        hx = g['hx0']
        m, val = ellipsoid(hx - 2.6, 12.6 + b, 3.0, 4.2)
        m &= (PX < hx - .2) & (PY > 8 + b)
        c.draw(m, 'hair', folds(val, 2.4, .16) + .08, 21)
        return
    for cx in (6.8, 17.2):
        m, val = ellipsoid(cx, 12.8 + b, 1.7, 4.2)
        m &= (PY > 8 + b) & (abs(PX - 12) > 5.0)
        c.draw(m, 'hair', folds(val, 2.4, .16) + (.1 if cx < 12 else -.1), 21)


def R_hs_undercut(c, g):
    """Wygolone boki i kark, góra zostaje."""
    b = g['b']
    _scalp(c, g, keep=(PY < (7.2 if g['view'] != 'back' else 7.8) + b))


def R_hs_spiky(c, g):
    b, v = g['b'], g['view']
    xs = [8, 10, 12, 14, 16] if v != 'side' else [int(g['hx0']) - 4 + k * 2 for k in range(4)]
    for k, x in enumerate(xs):
        hgt = 3 if k % 2 == 0 else 2
        for d in range(hgt):
            pxz(c, x, int(2 + b - d + 1), 'hair', .85 - .2 * d + (.1 if k % 2 else 0), 10, c.n)
            pxz(c, x + 1, int(3 + b), 'hair', .5, 10, c.n)
    c.n += 1


def R_hs_pigtails(c, g):
    b, v = g['b'], g['view']
    if v == 'side':
        hx = g['hx0']
        m, val = ellipsoid(hx - 4.6, 12.6 + b, 1.7, 4.6)
        m &= PY > 7 + b
        c.draw(m, 'hair', folds(val, 2.0, .25) + .1, 10)
        pxz(c, int(hx - 3), int(8 + b), 'gold', .85, 22, c.n); pxz(c, int(hx - 3), int(9 + b), 'gold', .6, 22, c.n); c.n += 1
        return
    for cx in (5.0, 19.0):
        m, val = ellipsoid(cx, 12.5 + b, 1.8, 4.6)
        m &= PY > 7 + b
        c.draw(m, 'hair', folds(val, 2.0, .25) + (.1 if cx < 12 else -.1), 21 if v == 'front' else 14)
        pxz(c, int(cx + (1 if cx < 12 else -1)), int(8 + b), 'gold', .8, 22, c.n)
    c.n += 1


# ---------------------------------------------------------------- brody

def _jaw(c, g, cy, rx, ry, z=22, cut=13.4, mouth=True, pf=.06):
    b, v = g['b'], g['view']
    if v == 'back':
        return
    if v == 'side':
        hx = g['hx0']
        m, val = ellipsoid(hx + 1.8, cy + b, rx * .62, ry)
        m &= (PY > cut + b) & (PX > hx - 1.0)
        c.draw(m, 'fur', folds(val, 2.2, .18) + pf, z)
        return
    m, val = ellipsoid(12.0, cy + b, rx, ry)
    m &= PY > cut + b
    if mouth:
        m &= ~((PY < 15.6 + b) & (abs(PX - 12) < 1.6) & (PY > 14.6 + b))
    c.draw(m, 'fur', folds(val, 2.2, .2) + pf, z)


def R_bd_stubble(c, g):
    b, v = g['b'], g['view']
    if v == 'back':
        return
    cx = g['hx0'] + 1.6 if v == 'side' else 12
    rx = 3.0 if v == 'side' else 4.6
    m, val = ellipsoid(cx, 14.6 + b, rx, 2.8)
    m &= (PY > 13.2 + b) & ((PX.astype(int) + PY.astype(int)) % 2 == 0)
    if v != 'side':
        m &= ~((PY < 15.6 + b) & (abs(PX - 12) < 1.4) & (PY > 14.6 + b))
    c.draw(m, 'fur', .35 + .25 * val, 22)


def R_bd_mustache(c, g):
    b, v = g['b'], g['view']
    if v == 'back':
        return
    if v == 'side':
        hx = int(g['hx0'])
        for x, y, val in ((hx + 3, 14, .5), (hx + 4, 14, .6), (hx + 2, 14, .5)):
            pxz(c, x, y + b, 'fur', val, 22, c.n)
        c.n += 1
        return
    for x, y, val in ((10, 14, .6), (11, 14, .7), (13, 14, .6), (14, 14, .55), (9, 15, .45), (15, 15, .4), (12, 14, .2)):
        pxz(c, x, y + b, 'fur', val, 22, c.n)
    c.n += 1


def R_bd_goatee(c, g):
    b, v = g['b'], g['view']
    if v == 'back':
        return
    if v == 'side':
        hx = g['hx0']
        m, val = ellipsoid(hx + 3.0, 16.6 + b, 1.6, 2.4)
        m &= PY > 15.4 + b
        c.draw(m, 'fur', folds(val, 2.0, .2) + .05, 22)
        return
    m, val = ellipsoid(12.0, 17.0 + b, 1.9, 2.6)
    m &= PY > 15.8 + b
    c.draw(m, 'fur', folds(val, 2.0, .2) + .05, 22)
    for x, y in ((10, 14), (11, 14), (13, 14), (14, 14)):
        pxz(c, x, y + b, 'fur', .5, 22, c.n)
    c.n += 1


def R_bd_short(c, g):
    _jaw(c, g, 15.6, 4.7, 3.0, pf=.1)


def R_bd_long(c, g):
    b, v = g['b'], g['view']
    if v == 'back':
        return
    if v == 'side':
        hx = g['hx0']
        m, val = ellipsoid(hx + 2.2, 19.5 + b, 2.8, 6.4)
        m &= (PY > 13.4 + b) & (PX > hx - 1.0)
        c.draw(m, 'fur', folds(val, 2.4, .18) + .05, 22)
        return
    m, val = ellipsoid(12.0, 19.2 + b, 4.6, 6.8)
    m &= (PY > 13.4 + b) & ~((PY < 15.6 + b) & (abs(PX - 12) < 1.4) & (PY > 14.6 + b))
    m &= abs(PX - 12) < 4.6 - np.clip((PY - 20 - b) * .22, 0, 3)          # zwęża się ku dołowi
    c.draw(m, 'fur', folds(val, 2.2, .2) + .06, 22)


# ---------------------------------------------------------------- blizny (jasna kreska, kolor jak skóra)

def _scar(c, g, pts_front, pts_side, z=23, v=1.0):
    b, view = g['b'], g['view']
    if view == 'back':
        return
    if view == 'side':
        hx = int(g['hx0'])
        for dx, y in pts_side:
            pxz(c, hx + dx - 1, y + b, 'skin', .12, z, c.n)
        for dx, y in pts_side:
            pxz(c, hx + dx, y + b, 'skin', v, z, c.n)
    else:
        # 10.12.2026: blizna czytelna: jasny zrost + ciemna bruzda obok (od strony cienia) i ciemne końce
        for k, (x, y) in enumerate(pts_front):
            pxz(c, x + 1, y + b, 'skin', .12, 60 if y >= 10 else z, c.n)
        for k, (x, y) in enumerate(pts_front):
            pxz(c, x, y + b, 'skin', v if 0 < k < len(pts_front) - 1 else .55, 60 if y >= 10 else z, c.n)   # poniżej linii grzywki blizna nad włosami
    c.n += 1


def R_sc_eye(c, g):
    _scar(c, g, [(14, 8), (14, 9), (13, 10), (13, 11), (13, 12), (12, 13)], [(3, 8), (3, 9), (2, 10), (3, 11), (2, 12), (2, 13)])


def R_sc_cheek(c, g):
    _scar(c, g, [(8, 12), (9, 13), (10, 14), (11, 14)], [(2, 13), (3, 14), (3, 15)], v=.95)


def R_sc_brow(c, g):
    _scar(c, g, [(10, 8), (10, 9), (10, 10), (9, 11)], [(3, 8), (3, 9), (3, 10)])


def R_sc_claw(c, g):
    _scar(c, g, [(14, 12), (15, 13), (15, 14), (13, 13), (14, 14), (14, 15), (16, 12), (16, 13), (16, 14)][:6], [(1, 12), (2, 13), (2, 14), (0, 13), (1, 14), (1, 15)], v=.92)


def R_sc_lip(c, g):
    _scar(c, g, [(13, 14), (13, 15), (14, 16)], [(4, 14), (4, 15), (3, 16)], v=.95)


MODS = {n: f for n, f in globals().items() if n.startswith('R_') and callable(f)}
