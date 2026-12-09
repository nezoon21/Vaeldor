"""Moduly rasowe bohatera (kreator postaci): uszy elfa i gnurka, kly gharna, broda durga, loki mirri.
Te same zasady co gear.py (hook HR.MODS, geometria pozy g). Material 'skin'/'hair' dostaje kolor z wygladu gracza (look.body), 'fur' to kosc sloniowa.
Research (9.12.2026, wyniki wyszukiwania): uszy jako osobna warstwa nakladana na rozne fryzury; kly orka rosna z dolnej szczeki, jasne czubki;
goblin: duze szpiczaste uszy i wydatny nos; krasnolud: pelna broda z mocnym cieniowaniem; mirri/halfling: kudlate loki.
"""
import numpy as np
from hero import ellipsoid, folds, PX, PY, W, H
from gear import pxz


def _p(c, pts, mat, val, z=21):
    for (x, y), v in zip(pts, val if isinstance(val, (list, tuple)) else [val] * len(pts)):
        pxz(c, int(x), int(y), mat, v, z, c.n)
    c.n += 1


def _ears(rows, lit):
    """rows: {y: [x...]} dla lewego ucha w widoku z przodu/tylu (prawe = odbicie 23-x)."""
    L, Rr = [], []
    for y, xs in rows.items():
        for x in xs:
            L.append((x, y, lit - .15 * (x - min(xs)) / max(1, len(xs) - 1)))
            Rr.append((23 - x, y, lit - .4))
    return L, Rr


def R_elf_ears(c, g):
    b, v = g['b'], g['view']
    if v == 'side':
        hx = int(g['hx0'])
        pts = [(hx - 1, 12, .5), (hx - 1, 11, .6), (hx - 2, 11, .7), (hx - 2, 10, .75), (hx - 3, 10, .8), (hx - 3, 9, .85), (hx - 4, 9, .9), (hx - 4, 8, .85), (hx - 5, 7, .95)]
        for x, y, val in pts:
            pxz(c, x, y + b, 'skin', val, 21, c.n)
        c.n += 1
        return
    rows = {12: [6], 11: [6, 5], 10: [5, 4], 9: [4, 3], 8: [3, 2], 7: [2]}
    L, Rr = _ears(rows, .85)
    for x, y, val in L + Rr:
        pxz(c, x, y + b, 'skin', max(.1, val), 21, c.n)
    c.n += 1


def R_gnurk_ears(c, g):
    b, v = g['b'], g['view']
    if v == 'side':
        hx = int(g['hx0'])
        pts = [(hx - 1, 12), (hx - 1, 11), (hx - 2, 11), (hx - 2, 10), (hx - 3, 10), (hx - 3, 9), (hx - 4, 9), (hx - 4, 8), (hx - 5, 8), (hx - 6, 7), (hx - 2, 12), (hx - 3, 11), (hx - 4, 10), (hx - 5, 9)]
        for i, (x, y) in enumerate(pts):
            pxz(c, x, y + b, 'skin', .9 - .04 * i if i < 10 else .55, 21, c.n)
        c.n += 1
        m, val = ellipsoid(g['hx0'] + 5.0, 12.8 + b, 2.3, 1.9)        # wydatny nos
        c.draw(m, 'skin', val + .08, 22)
        return
    rows = {12: [6, 5], 11: [6, 5, 4], 10: [5, 4, 3, 2], 9: [4, 3, 2, 1], 8: [2, 1, 0]}
    L, Rr = _ears(rows, .88)
    for x, y, val in L + Rr:
        pxz(c, x, y + b, 'skin', max(.1, val), 21, c.n)
    c.n += 1
    if v == 'front':
        m, val = ellipsoid(12.0, 13.2 + b, 1.7, 1.5)
        c.draw(m, 'skin', val + .1, 22)
        pxz(c, 11, 14 + b, 'skin', .1, 22, c.n); pxz(c, 13, 14 + b, 'skin', .1, 22, c.n)


def R_gharn_tusks(c, g):
    b, v = g['b'], g['view']
    if v == 'back':
        return
    if v == 'side':
        hx = int(g['hx0'])
        for (x, y, val) in ((hx + 3, 16, .8), (hx + 3, 15, .95), (hx + 4, 15, 1.0), (hx + 4, 14, 1.0), (hx + 4, 13, 1.0), (hx + 3, 14, .9)):
            pxz(c, x, y + b, 'fur', val, 22, c.n)
        c.n += 1
        return
    for (x, y, val) in ((8, 16, .9), (8, 15, 1.0), (9, 15, 1.0), (8, 14, 1.0), (9, 14, 1.0), (9, 13, 1.0), (15, 16, .7), (15, 15, .8), (14, 15, .8), (15, 14, .8), (14, 14, .8), (14, 13, .85)):
        pxz(c, x, y + b, 'fur', val, 22, c.n)
    c.n += 1
    m, val = ellipsoid(12.0, 15.2 + b, 3.6, 1.2)                       # ciezka szczeka
    m &= PY > 14.6 + b
    c.draw(m, 'skin', val - .12, 20)


def R_durg_beard(c, g):
    b, v = g['b'], g['view']
    if v == 'back':
        m, val = ellipsoid(12, 15.5 + b, 4.0, 1.6)
        m &= PY > 14.5 + b
        c.draw(m, 'hair', folds(val, 3, .1), 14)
        return
    if v == 'side':
        hx = g['hx0']
        m, val = ellipsoid(hx + 2.4, 18.0 + b, 3.2, 4.8)
        m &= (PY > 13.4 + b) & (PX > hx - 1.2)
        c.draw(m, 'hair', folds(val, 2.4, .18) + .05, 22)
        for k in range(5):                                           # zaplecione koncowki
            pxz(c, int(hx) + 2, int(21 + b + k), 'hair', .75 if k % 2 == 0 else .35, 22, c.n)
        c.n += 1
        return
    m, val = ellipsoid(12.0, 18.4 + b, 4.8, 5.2)
    m &= (PY > 13.4 + b) & ~((PY < 14.6 + b) & (abs(PX - 12) < 1.1))   # wąsy zaczynają się pod nosem, szpara na usta
    c.draw(m, 'hair', folds(val, 2.2, .2) + .06, 22)
    for k in range(7):                                               # dwa warkocze
        shade = .8 if k % 2 == 0 else .3
        pxz(c, 9, int(21 + b + k * .8), 'hair', shade, 22, c.n); pxz(c, 14, int(21 + b + k * .8), 'hair', shade - .1, 22, c.n)
    c.n += 1
    for x in (9, 14):
        pxz(c, x, int(26.6 + b), 'gold', .8, 23, c.n)                # spinki
    c.n += 1


def R_mirri_curls(c, g):
    b, v = g['b'], g['view']
    if v == 'side':
        hx = g['hx0']
        for (cx, cy, r) in ((hx - 1, 4.6, 2.3), (hx - 4.0, 6.6, 2.0), (hx + 2, 4.4, 2.0)):
            m, val = ellipsoid(cx, cy + b, r, r)
            c.draw(m, 'hair', folds(val, 2.4, .2) + .05, 21)
        return
    for (cx, cy, r) in ((7.0, 6.2, 2.2), (17.0, 6.2, 2.2), (12.0, 3.4, 2.5), (9.5, 4.0, 2.0), (14.5, 4.0, 2.0)):
        m, val = ellipsoid(cx, cy + b, r, r)
        c.draw(m, 'hair', folds(val, 2.4, .2) + .05 if cx < 12 else folds(val, 2.4, .2) - .1, 21)


MODS = {n: f for n, f in globals().items() if n.startswith('R_') and callable(f)}
