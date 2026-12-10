"""Wyglad z kreatora (10.12.2026): oczy, malunki, ozdoby twarzy, owijki, szarfa, sakwy i dwie kobiece fryzury.
Te same zasady co race.py / hairs.py (hook HR.MODS, geometria pozy g). Kolory z wygladu gracza przez materialy modulow:
  void  = teczowka (R_eyes; rampa z look.eyes, 2 kolory: [ciemny, teczowka])
  cloth2 = barwa malunku (R_pt_*), cloth = barwa tkaniny (opaska, szarfa), lacq = ciemna skora (opaska na oko, sakwy), fur = len owijek.
Research (10.12.2026, wyniki wyszukiwania): w malym sprite'ie oko to 1-2 px, kolor teczowki widac jako 1 px pod ciemna powieka;
malunek wojenny czytelny jako pas przez oczy albo pionowe kreski; opaska na oko = lata + ukosny rzemien przez czolo;
kobiece sylwetki: wezsze rece, szersze biodra, inne oczy; korona z warkocza widoczna jako plecionka nad czolem.
"""
import numpy as np
from hero import ellipsoid, capsule, folds, PX, PY, W, H
from gear import pxz


def _pts(c, pts, mat, val, z=23):
    for p in pts:
        x, y = p[0], p[1]
        v = p[2] if len(p) > 2 else val
        pxz(c, int(x), int(y), mat, v, z, c.n)
    c.n += 1


def _face(g, front, side, back=None):
    """Punkty (x, y[, v]) w ukladzie twarzy dla danego widoku; side wzgledem int(hx0)."""
    b, v = g['b'], g['view']
    if v == 'front':
        return [(p[0], p[1] + b) + tuple(p[2:]) for p in front]
    if v == 'side':
        hx = int(g['hx0'])
        return [(hx + p[0], p[1] + b) + tuple(p[2:]) for p in side]
    return [(p[0], p[1] + b) + tuple(p[2:]) for p in (back or [])]


# ---------------------------------------------------------------- oczy (kolor teczowki)

def R_eyes(c, g):
    # 10.12.2026: oko 2 px (górny ciemniejszy = źrenica pod powieką, dolny = tęczówka), żeby kolor był widoczny na sprite'cie
    _pts(c, _face(g, [(9, 11, .0), (9, 12, 1.0), (14, 11, .0), (14, 12, 1.0)], [(2, 11, 1.0), (2, 10, .0)]), 'void', 1.0, 60)   # z 60: oczy nad grzywką (czytelny kolor)


# ---------------------------------------------------------------- malunki (barwa: cloth2)

def R_pt_band(c, g):
    """Pas przez oczy (jak u lowcow z polnocy)."""
    fr = [(x, y, .55 + .1 * (x < 12)) for y in (11, 12) for x in range(8, 16) if (x, y) not in ((9, 12), (14, 12), (9, 11), (14, 11))]
    sd = [(dx, y, .6) for y in (11, 12) for dx in range(0, 4) if (dx, y) not in ((2, 11), (2, 10))]
    _pts(c, _face(g, fr, sd), 'cloth2', .6, 22.5)


def R_pt_stripes(c, g):
    """Trzy pionowe kreski: od dolnej powieki przez policzek i jedna na brodzie."""
    fr = [(9, 13, .7), (9, 14, .6), (14, 13, .5), (14, 14, .45), (12, 15, .55)]
    sd = [(2, 12, .65), (2, 13, .6), (2, 14, .55), (4, 15, .5)]
    _pts(c, _face(g, fr, sd), 'cloth2', .6, 22.5)


def R_pt_tears(c, g):
    """Czarne lzy: kreska pod okiem zakonczona kropla."""
    fr = [(9, 13, .2), (9, 14, .15), (8, 15, .1), (14, 13, .15), (14, 14, .1), (15, 15, .05)]
    sd = [(2, 12, .2), (2, 13, .15), (1, 14, .1)]
    _pts(c, _face(g, fr, sd), 'cloth2', .2, 22.5)


def R_pt_rune(c, g):
    """Znak Zaslony na czole: rozwidlona runa (jasna, z poswiata na brzegach)."""
    fr = [(12, 8, 1.0), (12, 9, .9), (11, 8, .55), (13, 8, .55), (11, 7, .4), (13, 7, .4)]
    sd = [(3, 7, .9), (3, 8, .8), (4, 8, .5)]
    _pts(c, _face(g, fr, sd), 'cloth2', .9, 22.6)


# ---------------------------------------------------------------- ozdoby

def R_ac_earring(c, g):
    """Zlote kolko w uchu (widoczne pod wlosami)."""
    b, v = g['b'], g['view']
    if v == 'side':
        hx = int(g['hx0'])
        _pts(c, [(hx - 1, 12 + b, .95), (hx - 1, 13 + b, .55), (hx, 13 + b, .35)], 'gold', .8, 23)
        return
    _pts(c, [(7, 14 + b, .9), (7, 15 + b, .5), (16, 14 + b, .6), (16, 15 + b, .35)], 'gold', .8, 23)


def R_ac_patch(c, g):
    """Skorzana opaska na oko + rzemien ukosem przez czolo."""
    b, v = g['b'], g['view']
    if v == 'back':
        _pts(c, [(x, 9 + b, .35 + .05 * (x % 2)) for x in range(7, 18)], 'lacq', .4, 23)
        return
    if v == 'side':
        hx = int(g['hx0'])
        pts = [(hx + 2, 10 + b, .45), (hx + 2, 11 + b, .3), (hx + 3, 11 + b, .2), (hx + 1, 10 + b, .4), (hx + 3, 10 + b, .55)]
        pts += [(hx, 9 + b, .4), (hx - 1, 9 + b, .35), (hx - 2, 9 + b, .3), (hx - 3, 9 + b, .3)]
        _pts(c, pts, 'lacq', .4, 23.5)
        return
    pts = [(8, 11 + b, .5), (9, 11 + b, .6), (10, 11 + b, .45), (8, 12 + b, .35), (9, 12 + b, .3), (10, 12 + b, .25), (9, 13 + b, .2)]
    pts += [(8, 10 + b, .4), (7, 9 + b, .35), (11, 10 + b, .4), (12, 9 + b, .45), (13, 9 + b, .4), (14, 8 + b, .45), (15, 8 + b, .4), (16, 7 + b, .35)]
    _pts(c, pts, 'lacq', .4, 23.5)


def R_ac_band(c, g):
    """Przepaska na czolo z wezlem i dwoma koncami (barwa: cloth)."""
    b, v = g['b'], g['view']
    if v == 'front':
        pts = [(x, 7 + b, .75 - .04 * x / 2) for x in range(6, 18)] + [(x, 8 + b, .45 - .03 * x / 2) for x in range(6, 18)]
        _pts(c, pts, 'cloth', .6, 24)
        return
    if v == 'side':
        hx = int(g['hx0'])
        pts = [(x, 7 + b, .75) for x in range(hx - 5, hx + 4)] + [(x, 8 + b, .45) for x in range(hx - 5, hx + 4)]
        pts += [(hx - 6, 8 + b, .55), (hx - 7, 9 + b, .5), (hx - 7, 10 + b, .4), (hx - 6, 10 + b, .3), (hx - 8, 11 + b, .35), (hx - 6, 11 + b, .2)]
        _pts(c, pts, 'cloth', .6, 24)
        return
    pts = [(x, 7 + b, .6) for x in range(6, 19)] + [(x, 8 + b, .35) for x in range(6, 19)]
    pts += [(11, 8 + b, .8), (12, 8 + b, .9), (13, 8 + b, .7), (11, 9 + b, .6), (11, 10 + b, .5), (10, 11 + b, .4), (13, 9 + b, .5), (14, 10 + b, .4), (14, 11 + b, .3)]
    _pts(c, pts, 'cloth', .6, 24)


def R_ac_circlet(c, g):
    """Zloty diadem z kamieniem Zaslony na czole."""
    b, v = g['b'], g['view']
    if v == 'front':
        pts = [(x, 7 + b, .9 if x < 12 else .6) for x in range(7, 18)]
        _pts(c, pts, 'gold', .8, 24)
        _pts(c, [(12, 8 + b, .9), (12, 7 + b, .6)], 'cloth2', .9, 24.2)
        return
    if v == 'side':
        hx = int(g['hx0'])
        _pts(c, [(x, 7 + b, .85) for x in range(hx - 5, hx + 4)], 'gold', .8, 24)
        _pts(c, [(hx + 3, 8 + b, .9)], 'cloth2', .9, 24.2)
        return
    _pts(c, [(x, 7 + b, .6) for x in range(7, 18)], 'gold', .6, 24)


# ---------------------------------------------------------------- stroj

def _forearm(c, sx, sy, hx, hy, t0=.5, t1=.9, z=6.5, r=1.75):
    """Owijki: paski lnu na przedramieniu (od t0 do t1 drogi bark -> dlon)."""
    ax, ay = sx + (hx - sx) * t0, sy + (hy - sy) * t0
    bx, by = sx + (hx - sx) * t1, sy + (hy - sy) * t1
    m, val = capsule(ax, ay, bx, by, r, r * .9)
    stripe = ((PY + PX * .5).astype(int) % 2 == 0)
    c.draw(m, 'fur', np.where(stripe, .12 + .2 * val, .55 + .45 * val), z)


def R_arm_wraps(c, g):
    b, v = g['b'], g['view']
    if v == 'side':
        sx, sy = g['sh']
        hx, hy = g['hand']
        _forearm(c, sx, sy, hx, hy, z=6.05)
        return
    zc = 16 if v == 'back' else 4.05
    for (hx, hy), sx in zip(g['hands'], (6.6, 17.4)):
        _forearm(c, sx, 18 + b, hx, hy - 1.5, z=zc)


def R_belt_sash(c, g):
    """Szarfa na pasie (pas przebarwiony na tkanine) z wiszacym koncem."""
    b, v = g['b'], g['view']
    belt = (c.mat == 'belt') | (c.mat == 'gold') & (PY > 22 + b) & (PY < 27.5 + b)
    ys, xs = np.nonzero(belt)
    for y, x in zip(ys, xs):
        c.mat[y, x] = 'cloth'; c.val[y, x] = .55 + .25 * ((x + y) % 3 == 0) - .2 * (x > 13); c.z[y, x] = 3.6
    if v == 'front':
        _pts(c, [(9, 26 + b, .6), (9, 27 + b, .5), (10, 27 + b, .35), (9, 28 + b, .45), (9, 29 + b, .4), (10, 29 + b, .3), (9, 30 + b, .25)], 'cloth', .5, 3.7)
    elif v == 'side':
        lean = g.get('lean', 0)
        _pts(c, [(8 + lean, 25 + b, .5), (7 + lean, 26 + b, .45), (7 + lean, 27 + b, .4), (6 + lean, 28 + b, .35), (7 + lean, 29 + b, .3)], 'cloth', .5, 3.7)
    else:
        _pts(c, [(11, 24 + b, .8), (12, 24 + b, .9), (13, 24 + b, .7), (12, 25 + b, .6), (11, 26 + b, .5), (13, 26 + b, .45), (11, 27 + b, .4), (14, 27 + b, .35)], 'cloth', .6, 12)


def R_belt_pouches(c, g):
    """Druga sakwa i nozyk w pochwie przy pasie (ciemna skora)."""
    b, v = g['b'], g['view']
    if v == 'front':
        m, val = ellipsoid(8.6, 27.4 + b, 1.6, 1.8)
        c.draw(m, 'lacq', val, 3.45)
        _pts(c, [(8, 26 + b, .9), (9, 26 + b, .8)], 'gold', .8, 3.5)
        m, val = capsule(16.6, 25.5 + b, 17.2, 30 + b, .8)
        c.draw(m, 'lacq', val - .15, 3.45)
        _pts(c, [(16, 25 + b, .5), (17, 25 + b, .7)], 'iron', .6, 3.5)
    elif v == 'side':
        lean = g.get('lean', 0)
        m, val = ellipsoid(9.6 + lean, 27.2 + b, 1.6, 1.9)
        c.draw(m, 'lacq', val, 3.45)
        _pts(c, [(9 + lean, 25 + b, .85)], 'gold', .8, 3.5)
    else:
        m, val = ellipsoid(15.4, 27.4 + b, 1.6, 1.8)
        c.draw(m, 'lacq', val - .1, 12)
        m, val = capsule(7.4, 25.5 + b, 6.8, 30 + b, .8)
        c.draw(m, 'lacq', val - .2, 12)


# ---------------------------------------------------------------- fryzury kobiece

def R_hs_crown(c, g):
    """Korona z warkocza: plecionka wokol glowy nad czolem, krotkie kosmyki przy skroniach."""
    b, v = g['b'], g['view']
    if v == 'side':
        hx = int(g['hx0'])
        pts = [(x, y + b, .85 if (x + y) % 2 == 0 else .35) for x in range(hx - 6, hx + 3) for y in (4, 5)]
        _pts(c, pts, 'hair', .6, 10.5)
        _pts(c, [(hx - 6, 6 + b, .5), (hx - 6, 7 + b, .4), (hx - 5, 8 + b, .3)], 'hair', .4, 10.5)
        return
    if v == 'back':
        pts = [(x, y + b, .85 if (x + y) % 2 == 0 else .35) for x in range(7, 18) for y in (5, 6)]
        pts += [(x, y + b, .8 if (x + y) % 2 == 0 else .3) for x in range(10, 15) for y in (12, 13, 14)]   # spiety wezel na karku
        _pts(c, pts, 'hair', .6, 14.5)
        _pts(c, [(12, 11 + b, .9)], 'gold', .9, 14.6)
        return
    pts = [(x, y + b, .85 if (x + y) % 2 == 0 else .35) for x in range(7, 18) for y in (3, 4)]
    pts += [(7, 12 + b, .6), (7, 13 + b, .5), (16, 12 + b, .4), (16, 13 + b, .3)]
    _pts(c, pts, 'hair', .6, 10.5)


def R_hs_fringe(c, g):
    """Dlugie proste wlosy z pelna grzywka (prosta linia nad brwiami)."""
    b, v = g['b'], g['view']
    if v == 'back':
        m, val = ellipsoid(12, 17.0 + b, 5.6, 8.6)
        m &= PY > 8 + b
        m &= ~((PY > 24 + b) & (abs(PX - 12) > 4.6 - (PY - 24 - b) * .8))
        c.draw(m, 'hair', folds(val, 2.2, .2) + .06, 14)
        return
    if v == 'side':
        hx = g['hx0']
        m, val = ellipsoid(hx - 3.2, 16.8 + b, 2.9, 8.6)
        m &= (PX < hx - 0.4) & (PY > 7 + b)
        c.draw(m, 'hair', folds(val, 2.2, .2) + .08, 21)
        m, val = ellipsoid(hx + 1.2, 7.6 + b, 3.6, 2.4)
        m &= (PY < 9.6 + b) & (PX < hx + 4.2)
        c.draw(m, 'hair', folds(val, 2.0, .2) + .12, 21)
        return
    for cx in (6.9, 17.1):
        m, val = ellipsoid(cx, 16.8 + b, 2.0, 8.2)
        m &= (PY > 8 + b) & (abs(PX - 12) > 4.9)
        c.draw(m, 'hair', folds(val, 2.2, .2) + (.1 if cx < 12 else -.1), 21)
    m, val = ellipsoid(12, 7.0 + b, 5.6, 3.4)
    m &= (PY < 9.6 + b)
    c.draw(m, 'hair', folds(val, 1.6, .22) + .1, 21)


MODS = {n: f for n, f in globals().items() if n.startswith('R_') and callable(f)}
