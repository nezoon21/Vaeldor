"""Moduly sprzetu bohatera: bryly dorysowywane do Canvas z hero.py (hook hero.MODS) w geometrii kazdej pozy.

Dwie koncepcje wygladu (do wyboru):
  A  'Czarny rycerz'  ciezka plytowka: wielki helm ze szczelina, napiersnik z lamami, duze naramienniki, tasset,
                      dluga peleryna, katana przy biodrze. Sylwetka rosnie (szerokie ramiona, helm).
  B  'Wedrowiec'      warstwy tkaniny i skory: kaptur z szalikiem-maska, skorzana kamizela z pasem na piersi,
                      jednostronny plaszcz z futrem na ramieniu, karwasze, krotka peleryna, miecz na plecach.
Material sprzetu to nazwa z rampa (metal, trim, cloth...). Ramy ustawia use(); w grze kolory podmienia JS (maska materialow).
Research (9.12.2026, tylko wyniki wyszukiwania): paczki modularne itch/OGA: identyczne siatki klatek dla wszystkich warstw,
kolejnosc warstw zalezna od animacji (bron/kolczan przed lub za postacia); czarny rycerz: proporcje w stylu SotN/Dark Souls.
"""
import math
import numpy as np
import hero as HR
from hero import ellipsoid, capsule, poly, rect, folds, PX, PY, W, H
from epic import E


def R(*cols):
    return [(r, g, b, 255) for r, g, b in cols]


RAMPS = {
    'blacksteel': R((8, 7, 16), (22, 20, 36), (40, 40, 62), (68, 70, 102), (116, 120, 156)),
    'lacqk': R((8, 6, 12), (22, 14, 26), (44, 26, 44), (78, 44, 64), (120, 70, 90)),
    'gamb': R((10, 8, 16), (26, 20, 34), (46, 38, 56), (70, 58, 78), (98, 84, 104)),
    'darkpants': R((8, 8, 16), (20, 18, 32), (36, 34, 54), (56, 54, 80)),
    'darkboot': R((8, 6, 12), (22, 16, 24), (44, 32, 40), (74, 54, 58)),
    'steel': E['iron'],
    'void': R((8, 6, 14), (18, 14, 26)),
    'crimson': E['cloak'],
    'nightcloth': R((14, 10, 22), (30, 22, 40), (52, 40, 62), (80, 64, 90), (112, 92, 120)),
    'moss': R((16, 20, 18), (34, 44, 34), (58, 72, 48), (92, 106, 64), (132, 142, 88)),
    'leather2': R((20, 12, 16), (46, 30, 28), (78, 52, 40), (110, 76, 52), (146, 104, 68)),
    'fur': R((50, 40, 46), (100, 88, 86), (150, 138, 126), (196, 186, 168), (228, 220, 200)),
    'brass': E['gold'],
}
LOOKS = {
    'A': {'metal': 'blacksteel', 'trim': 'crimson', 'cloth': 'nightcloth', 'void': 'void', 'lacq': 'lacqk',
          'shirt': 'gamb', 'sleeve': 'gamb', 'pants': 'darkpants', 'boot': 'darkboot', 'hand': 'blacksteel'},
    'C': {'metal': 'steel', 'trim': 'crimson', 'cloth': 'moss', 'lacq': 'leather2', 'void': 'void'},
    'B': {'metal': 'steel', 'trim': 'crimson', 'cloth': 'moss', 'cloth2': 'crimson', 'lacq': 'leather2', 'fur': 'fur', 'void': 'void'},
}


_ORIG = {}


def use(look):
    for k, r in LOOKS[look].items():
        _ORIG.setdefault(k, HR.MAT.get(k))
        lo = 0 if k in ('void', 'boot') else 1
        HR.MAT[k] = (RAMPS[r], lo, len(RAMPS[r]) - 1) if k != 'void' else (RAMPS[r], 0, 1)
        if k in ('pants',):
            HR.MAT[k] = (RAMPS[r], 1, 3)
        if k == 'boot':
            HR.MAT[k] = (RAMPS[r], 0, 3)


def reset():
    for k, v in list(_ORIG.items()):
        if v is None:
            HR.MAT.pop(k, None)
        else:
            HR.MAT[k] = v
    _ORIG.clear()


def px(c, x, y, mat, v):
    x, y = HR.FWD[0](x, y)
    if 0 <= x < W and 0 <= y < H and c.z[y, x] > -1e8:
        c.mat[y, x] = mat
        c.val[y, x] = v


def pxz(c, x, y, mat, v, z, part=None):
    x, y = HR.FWD[0](x, y)
    if 0 <= x < W and 0 <= y < H:
        c.mat[y, x] = mat; c.val[y, x] = v; c.z[y, x] = z
        c.part[y, x] = c.n if part is None else part


def head_mask(m):
    return m


# ===================================================================== A: czarny rycerz

def A_helm(c, g):
    b, v = g['b'], g['view']
    if v == 'side':
        hx = g['hx0'] + .3
        m, val = ellipsoid(hx, 9.2 + b, 5.7, 6.3)
        c.draw(m, 'metal', folds(val, 5, .06) + .06, 21)
        m2, v2 = rect(hx - 5, 13.6 + b, hx + 3.4, 16.8 + b)       # nakarcznik
        c.draw(m2, 'metal', v2 - .12, 20)
        for y in (9, 10):                                            # szczelina na oczy
            for x in range(int(hx) + 1, int(hx) + 6):
                if m[y + b, x]:
                    px(c, x, y + b, 'void', 0)
        for y in (12, 13, 14):                                       # otwory oddechowe
            for x in (int(hx) + 3, int(hx) + 5):
                if m[y + b, x] and (x + y) % 2 == 0:
                    px(c, x, y + b, 'void', 0)
        for x in range(int(hx) - 4, int(hx) + 5):                    # listwa nad szczelina
            if m[8 + b, x]:
                px(c, x, 8 + b, 'metal', .95)
        for y in range(3 + b, 9 + b):                                # grzbiet helmu
            if m[y, int(hx) - 1]:
                px(c, int(hx) - 1, y, 'metal', .9)
        pxz(c, int(hx) - 1, 2 + b, 'trim', .8, 22, c.n); pxz(c, int(hx) - 2, 3 + b, 'trim', .55, 22, c.n)
        pxz(c, int(hx) - 3, 4 + b, 'trim', .35, 22, c.n); pxz(c, int(hx) - 4, 5 + b, 'trim', .2, 22, c.n)
        return
    m, val = ellipsoid(12, 9.2 + b, 5.6, 6.3)
    c.draw(m, 'metal', folds(val, 5, .06) + .06, 21)
    m2, v2 = rect(7.6, 14 + b, 16.4, 16.8 + b)
    c.draw(m2, 'metal', v2 - .12, 20)
    if v == 'front':
        for y in (9, 10):
            for x in range(7, 17):
                if m[y + b, x] and x not in (11, 12):
                    px(c, x, y + b, 'void', 0)
        for y in range(3 + b, 16 + b):                               # pionowa listwa nosa
            for x in (11, 12):
                if y < 9 + b or y > 10 + b:
                    px(c, x, y, 'metal', .95 if x == 11 else .55)
        for y in (12, 13, 14):
            for x in (14, 15):
                if (x + y) % 2 == 0:
                    px(c, x, y + b, 'void', 0)
        for x in range(7, 17):
            if m[8 + b, x]:
                px(c, x, 8 + b, 'metal', .98)
    else:
        for y in range(3 + b, 15 + b):                               # szew z tylu
            px(c, 12, y, 'metal', .35)
            if y % 3 == 0:
                px(c, 11, y, 'metal', .95)
    for k, (x, y) in enumerate(((11, 2), (12, 2), (12, 3), (11, 3))):   # kita
        pxz(c, x, y + b, 'trim', (.85, .55, .4, .7)[k], 22, c.n)


def A_plate(c, g):
    b, v = g['b'], g['view']
    if v == 'side':
        L = g['lean']
        m, val = poly([(9 + L, 16.2 + b), (15.4 + L, 16.4 + b), (15.4 + L, 24 + b), (14.5 + L, 27.6 + b), (9 + L, 27.6 + b)])
        c.draw(m, 'metal', folds(val, 5, .05) + .02, 3.1)
        for y in (20, 23):                                           # lamy
            for x in range(9 + L, 16 + L):
                if m[y + b, x]:
                    px(c, x, y + b, 'metal', .12)
        for y in range(17, 20):                                      # podniesienie piersi
            for x in range(13 + L, 16 + L):
                if m[y + b, x]:
                    px(c, x, y + b, 'metal', .92)
        m2, v2 = ellipsoid(11.5 + L, 17.8 + b, 3.4, 3.0)              # naramiennik
        c.draw(m2, 'metal', v2 + .04, 7.2)
        for x in range(9 + L, 15 + L):
            if m2[15 + b, x]:
                px(c, x, 15 + b, 'metal', .98)
        for k in range(3):                                           # krawedz z nitami
            px(c, 9 + L + k * 2, 20 + b, 'trim', .8)
        m3, v3 = poly([(9 + L, 27.4 + b), (15.2 + L, 27.4 + b), (14.6 + L, 31.5), (9.4 + L, 31.5)])
        c.draw(m3, 'metal', v3 - .1, 3.6)
        for x in range(10 + L, 15 + L):
            px(c, x, 31, 'metal', .15)
        return
    back = v == 'back'
    m, val = poly([(7.0, 16.2 + b), (17.0, 16.2 + b), (16.3, 24 + b), (14.8, 27.6 + b), (9.2, 27.6 + b), (7.7, 24 + b)])
    c.draw(m, 'metal', folds(val, 6, .05) + .03, 3.1 if not back else 6.5)
    zt = 3.1 if not back else 6.5
    for y in (20, 23):
        for x in range(7, 17):
            if m[y + b, x]:
                px(c, x, y + b, 'metal', .1 + (.08 if y == 23 else 0))
    if not back:
        for y in range(17, 27):                                      # grzbiet napiersnika
            if m[y + b, 12]:
                px(c, 11, y + b, 'metal', .98); px(c, 12, y + b, 'metal', .55)
        for y in (18, 22):
            for x in (8, 15):
                px(c, x, y + b, 'trim', .85)                          # nity
    else:
        for y in range(17, 27):
            px(c, 12, y + b, 'metal', .3); px(c, 11, y + b, 'metal', .85)
    gm, gv = ellipsoid(12, 16.6 + b, 3.9, 1.7)                        # kolnierz
    c.draw(gm, 'metal', gv - .05, 8.6 if not back else 7.6)
    for sx in (6.3, 17.7):                                            # naramienniki
        pm, pv = ellipsoid(sx, 17.6 + b, 3.1, 2.8)
        c.draw(pm, 'metal', pv + .05, 12 if back else 5)
        for x in range(int(sx - 3), int(sx + 4)):
            if pm[15 + b, x]:
                px(c, x, 15 + b, 'metal', .98)
        px(c, int(sx), 17 + b, 'trim', .8)
    if not back:                                                      # tasset
        for x0, x1 in ((7.6, 11.6), (12.4, 16.4)):
            tm, tv = poly([(x0, 27.4 + b), (x1, 27.4 + b), (x1 - .4, 32.2), (x0 + .4, 32.2)])
            c.draw(tm, 'metal', tv - .08, 3.6)
            for x in range(int(x0) + 1, int(x1)):
                px(c, x, 32, 'metal', .12)
    else:
        tm, tv = poly([(7.6, 27.4 + b), (16.4, 27.4 + b), (16, 32.2), (8, 32.2)])
        c.draw(tm, 'metal', tv - .08, 6.6)


def A_cloak(c, g):
    b, v = g['b'], g['view']
    if v == 'side':
        L = g['lean']
        tail = 3.2 - (2 if g['run'] else 0)
        m, val = poly([(9.5 + L, 15.5 + b), (13.5 + L, 16 + b), (12.5, 36.5), (tail, 37.6), (7.0 + L * .5, 19 + b)])
        c.draw(m, 'cloth', folds(val, 3, .12) - .22, -.5)
        for x in range(int(tail), 13):
            if m[36, x]:
                px(c, x, 36, 'trim', .3)
        return
    cl = [(6.2, 16 + b), (17.8, 16 + b), (20.4, 37), (3.6, 37)]
    m, val = poly(cl)
    if v == 'back':
        c.draw(m, 'cloth', folds(val, 3.6, .22) - .08 * (PY > 30), 6.2)
        for x in range(4, 21):
            if m[36, x]:
                px(c, x, 36, 'trim', .35 + .1 * (x % 2))
    else:
        c.draw(m, 'cloth', val - .3, -.5)
        for x in range(3, 21):
            if m[36, x]:
                px(c, x, 36, 'trim', .3)
    if v == 'front':
        for sx in (8.6, 15.4):                                        # lamowka z zapinka
            pass
        pxz(c, 11, 16 + b, 'trim', .9, 9, c.n); pxz(c, 12, 16 + b, 'trim', .6, 9, c.n)


def A_katana(c, g):
    b, v = g['b'], g['view']
    if v == 'side':
        L = g['lean']
        m, val = capsule(10.8 + L, 25.4 + b, 3.2, 33.4, 1.15)       # saya sterczy do tylu
        c.draw(m, 'lacq', val, .6)
        m, val = capsule(11.2 + L, 25 + b, 8.8 + L, 27.4 + b, .75)
        c.draw(m, 'trim', val, .7)
        return
    if v == 'front':                                                  # lewe biodro: widac tsuka z owinieciem i saya w dol
        m, val = capsule(15.8, 26.4 + b, 19.8, 36, 1.5)
        c.draw(m, 'lacq', val, 3.45)
        for t in (.25, .5, .75):
            x, y = 15.8 + 3.8 * t, 26.4 + b + (9.6 - b) * t
            px(c, x, y, 'trim', .6)
        m, val = capsule(13.4, 23.4 + b, 15.8, 26 + b, .95)         # tsuka
        c.draw(m, 'lacq', val - .1, 3.5)
        for t in (.2, .55, .9):
            px(c, 13.4 + 2.4 * t, 23.4 + b + 2.6 * t, 'trim', .95)
        m, val = ellipsoid(16.1, 26.2 + b, 1.4, 1.1)                 # tsuba
        c.draw(m, 'metal', val + .1, 3.6)
    else:
        m, val = capsule(8.4, 26.4 + b, 4.4, 36, 1.2)
        c.draw(m, 'lacq', val, 6.8)
        px(c, 6, 31, 'trim', .6)


# ===================================================================== B: wedrowiec

def B_hood(c, g):
    b, v = g['b'], g['view']
    if v == 'side':
        hx = g['hx0']
        m, val = ellipsoid(hx - .4, 8.6 + b, 6.3, 6.5)
        fm, _ = ellipsoid(hx + 2.4, 11.2 + b, 3.8, 3.9)              # otwor na twarz
        mm = m & ~fm
        c.draw(mm, 'cloth', folds(val, 3, .14) + .04, 21)
        sm, sv = ellipsoid(hx + 2.6, 14.2 + b, 3.0, 1.9)              # szalik-maska
        c.draw(sm, 'cloth2', sv, 22)
        dm, dv = ellipsoid(hx - 1.5, 15.3 + b, 5.2, 2.6)              # kaptur opada na kark
        c.draw(dm, 'cloth', dv - .15, 20)
        for y in range(5, 10):                                        # cien pod brzegiem
            px(c, int(hx) + 4, y + b, 'cloth', .0)
        return
    if v == 'front':
        m, val = ellipsoid(12, 8.8 + b, 6.4, 6.6)
        fm, _ = ellipsoid(12, 11.4 + b, 3.9, 4.1)
        c.draw(m & ~fm, 'cloth', folds(val, 3, .14) + .04, 21)
        for x in range(8, 17):                                        # cien kaptura na czole
            px(c, x, 7 + b, 'cloth', .0)
        sm, sv = ellipsoid(12, 14.6 + b, 4.0, 1.7)                    # szalik na twarzy
        c.draw(sm, 'cloth2', sv - .25, 22)
        for x in range(9, 16):
            px(c, x, 13 + b, 'cloth2', .85)
        cm, cv = ellipsoid(12, 17.2 + b, 6.8, 2.5)                    # kaptur na barkach
        c.draw(cm, 'cloth', cv - .1, 7.4)
    else:
        m, val = ellipsoid(12, 9.2 + b, 6.4, 6.8)
        c.draw(m, 'cloth', folds(val, 3, .2) + .04, 21)
        for y in range(3 + b, 14 + b):
            px(c, 12, y, 'cloth', .12)
        cm, cv = ellipsoid(12, 17.2 + b, 6.8, 2.6)
        c.draw(cm, 'cloth', cv - .12, 13.6)


def B_vest(c, g):
    b, v = g['b'], g['view']
    if v == 'side':
        L = g['lean']
        m, val = rect(8.8 + L, 16.6 + b, 15.2 + L, 27.8 + b)
        c.draw(m, 'lacq', folds(val, 4, .08), 3.1)
        sm, sv = poly([(9.5 + L, 16.4 + b), (11.6 + L, 16.4 + b), (15.2 + L, 25 + b), (13.1 + L, 25 + b)])
        c.draw(sm, 'cloth2', sv, 3.3)
        for k in range(3):
            px(c, 10 + L + k * 2, 18 + b + k * 2, 'metal', .9)
        return
    back = v == 'back'
    z = 3.1 if not back else 6.5
    m, val = poly([(7.4, 16.3 + b), (16.6, 16.3 + b), (16.9, 27.8 + b), (7.1, 27.8 + b)])
    c.draw(m, 'lacq', folds(val, 4, .08), z)
    if not back:
        for y in range(17, 23):                                       # rozcięcie V odslania koszule
            w = 5 - (y - 17)
            for x in range(12 - w // 2 - 1, 12 + w // 2 + 1):
                if 7 <= x <= 16:
                    c.mat[y + b, x] = 'shirt'; c.val[y + b, x] = .6; c.z[y + b, x] = z + .01
        sm, sv = poly([(7.4, 16.4 + b), (9.6, 16.4 + b), (17.2, 26.2 + b), (14.9, 26.2 + b)])   # pas bandolieru
        c.draw(sm, 'cloth2', sv, 3.35)
        for k in range(4):
            px(c, 10 + k * 1.7, 19.2 + b + k * 1.9, 'trim', .45)
        for x in range(8, 11):                                         # klamerki
            px(c, x, 27 + b, 'metal', .9)
        bm, bv = ellipsoid(8.6, 24.6 + b, 1.5, 1.6)                    # fiolka na pasie
        c.draw(bm, 'trim', bv, 3.4)
        px(c, 8, 22 + b, 'metal', .95)
    else:
        sm, sv = poly([(7.4, 16.4 + b), (9.6, 16.4 + b), (17.2, 26.2 + b), (14.9, 26.2 + b)])
        c.draw(sm, 'cloth2', sv, 6.6)


def B_mantle(c, g):
    b, v = g['b'], g['view']
    if v == 'side':
        L = g['lean']
        tail = 5.0 - (2 if g['run'] else 0)
        m, val = poly([(9.5 + L, 15.5 + b), (13.5 + L, 16 + b), (12.5, 29.5), (tail, 30.5), (7.0 + L * .5, 19 + b)])
        c.draw(m, 'cloth', folds(val, 3, .12) - .18, -.5)
        for x in range(int(tail), 13):
            if m[29, x] or m[30, x]:
                px(c, x, 29 if m[29, x] else 30, 'fur', .55)
        return
    m, val = poly([(6.2, 16 + b), (17.8, 16 + b), (19.4, 30), (4.6, 30)])
    if v == 'back':
        c.draw(m, 'cloth', folds(val, 3.4, .2) - .1, 6.2)
    else:
        c.draw(m, 'cloth', val - .3, -.5)
    for x in range(5, 20):
        for y in (29, 30):
            if m[y, x] and (x + y) % 2 == 0:
                px(c, x, y, 'fur', .6)
    if v == 'front':                                                   # futrzany naramiennik na jednym barku
        fm, fv = ellipsoid(6.4, 17.4 + b, 3.4, 2.6)
        c.draw(fm, 'fur', fv, 5)
        for x in range(3, 10):
            if fm[15 + b, x]:
                px(c, x, 15 + b, 'fur', .98)
        px(c, 6, 20 + b, 'fur', .55); px(c, 8, 20 + b, 'fur', .45)
        sm, sv = rect(8.4, 16.4 + b, 15.6, 17.8 + b)                   # lancuszek zapiecia
        c.draw(sm, 'lacq', sv, 8.9)
        px(c, 12, 18 + b, 'metal', .95)
    elif v == 'back':
        fm, fv = ellipsoid(6.4, 17.4 + b, 3.4, 2.6)
        c.draw(fm, 'fur', fv, 12)


def B_bracers(c, g):
    v = g['view']
    if v == 'side':
        hx, hy = g['hand']
        m, val = ellipsoid(hx - .7, hy - 2.7, 1.8, 1.7)
        c.draw(m, 'lacq', val, 6.3)
        px(c, hx - 1, hy - 2.7, 'metal', .9)
        return
    for hx, hy in g['hands']:
        m, val = ellipsoid(hx, hy - 2.8, 1.95, 1.5)
        c.draw(m, 'lacq', val, 10.2 if v == 'back' else 4.2)
        px(c, hx, hy - 2.8, 'metal', .9)


def B_sword(c, g):
    """Miecz na plecach: wersja z hero.py przeniesiona do modulu."""
    b, v = g['b'], g['view']
    if v == 'side':
        L = g['lean']
        m, val = capsule(10.4 + L, 7.5 + b, 9.0 + L, 13 + b, .85)
        c.draw(m, 'metal', val, 2.7)
        m, val = capsule(7.2 + L, 12.6 + b, 11.0 + L, 13.6 + b, .8)
        c.draw(m, 'trim', val, 2.8)
        m, val = capsule(11.4 + L, 15 + b, 6.5 + L, 30.5, 1.05)
        c.draw(m, 'lacq', val, -.2)
    elif v == 'back':
        m, val = capsule(16.5, 13 + b, 8.5, 30, 1.25)
        c.draw(m, 'lacq', val, 11)
        m, val = capsule(17.6, 7 + b, 16.6, 12 + b, .9)
        c.draw(m, 'metal', val, 11.5)
        m, val = capsule(15.2, 12.3 + b, 18.8, 11.3 + b, .8)
        c.draw(m, 'trim', val, 11.6)
        m, val = ellipsoid(17.8, 6.4 + b, 1.2, 1.1)
        c.draw(m, 'trim', val, 11.7)
    else:
        m, val = capsule(19.0, 3 + b, 18.2, 12 + b, .9)
        c.draw(m, 'metal', val - .1, .5)
        m, val = ellipsoid(19.1, 2.6 + b, 1.2, 1.1)
        c.draw(m, 'trim', val, .6)


# ===================================================================== C: wspolne (czapki, kolczuga, tarcza, bron, maska)

def C_cap(c, g):
    """Skorzana czapka: miekka kopula z podwinietym rondem."""
    b, v = g['b'], g['view']
    if v == 'side':
        hx = g['hx0']
        m, val = ellipsoid(hx - .6, 8.0 + b, 6.0, 5.5)
        m = m & (PY < 8.0 + b) | (m & (PX < hx - 1.8) & (PY < 11 + b))
        c.draw(m, 'lacq', folds(val, 2.6, .12) + .05, 21)
        for x in range(max(0, int(hx) - 5), min(W, int(hx) + 5)):
            if m[7 + b, x]:
                px(c, x, 7 + b, 'lacq', .95 if x < hx else .3)
        return
    m, val = ellipsoid(12, 8.0 + b, 6.1, 5.6)
    m = m & (PY < 7.8 + b)
    c.draw(m, 'lacq', folds(val, 2.6, .12) + .05, 21)
    for x in range(6, 18):
        if m[7 + b, x]:
            px(c, x, 7 + b, 'lacq', .95 if x < 12 else .28)
    px(c, 12, 2 + b, 'lacq', .2)


def C_kettle(c, g):
    """Zelazny kapalin: kopula, szerokie rondo i nosal."""
    b, v = g['b'], g['view']
    if v == 'side':
        hx = g['hx0']
        m, val = ellipsoid(hx - .4, 7.8 + b, 5.2, 4.8)
        m &= PY < 7.6 + b
        c.draw(m, 'metal', val + .05, 21)
        bm, bv = ellipsoid(hx + .2, 7.4 + b, 6.6, 1.2)
        c.draw(bm, 'metal', bv + .1, 22)
        for x in range(max(0, int(hx) - 6), min(W, int(hx) + 8)):
            if bm[8 + b, x]:
                px(c, x, 8 + b, 'metal', .1)
        for y in range(8, 13):
            px(c, int(hx) + 5, y + b, 'metal', .85)
        return
    m, val = ellipsoid(12, 7.2 + b, 5.0, 4.6)
    m &= PY < 7.0 + b
    c.draw(m, 'metal', folds(val, 5, .05) + .05, 21)
    bm, bv = ellipsoid(12, 7.4 + b, 6.9, 1.2)
    c.draw(bm, 'metal', bv + .1, 22)
    for x in range(5, 19):
        if bm[8 + b, x]:
            px(c, x, 8 + b, 'metal', .1)
    if v == 'front':
        for y in range(9, 14):
            px(c, 12, y + b, 'metal', .9); px(c, 11, y + b, 'metal', .5)
    for x in (9, 12, 15):
        px(c, x, 6 + b, 'metal', .98)


def C_mask(c, g):
    """Chusta na twarzy (zlodziej): od nosa po brode, wezel z boku."""
    b, v = g['b'], g['view']
    if v == 'side':
        hx = g['hx0']
        sm, sv = ellipsoid(hx + 2.6, 13.6 + b, 3.4, 2.5)
        c.draw(sm, 'cloth', sv - .1, 22)
        px(c, hx - 1, 12 + b, 'cloth', .2); px(c, hx - 2, 13 + b, 'cloth', .1)
        return
    if v == 'front':
        sm, sv = ellipsoid(12, 13.4 + b, 4.5, 2.7)
        sm &= PY > 11.6 + b
        c.draw(sm, 'cloth', sv - .1, 22)
        for x in range(8, 17):
            px(c, x, 12 + b, 'cloth', .85 if x < 12 else .45)
    else:
        for x in (8, 15):
            pxz(c, x, 12 + b, 'cloth', .4, 22, c.n)
        pxz(c, 16, 13 + b, 'cloth', .3, 22, c.n); pxz(c, 16, 14 + b, 'cloth', .15, 22, c.n)


def C_mail(c, g):
    """Kolczuga: polka do bioder, krotkie rekawy z kolek, wzor oczek."""
    b, v = g['b'], g['view']

    def rings(m, base, z):
        for y in range(H):
            for x in range(W):
                if m[y, x]:
                    px(c, x, y, 'metal', base + (.09 if (x + y) % 2 == 0 else -.04))
    if v == 'side':
        L = g['lean']
        m, val = poly([(8.8 + L, 16.4 + b), (15.4 + L, 16.4 + b), (15.8 + L, 30.5), (8.2 + L, 30.5)])
        c.draw(m, 'metal', val * .8 + .1, 3.1)
        rings(m, .45, 3.1)
        sm, sv = ellipsoid(11.5 + L, 18 + b, 3.0, 3.3)
        c.draw(sm, 'metal', sv * .8 + .1, 7.1)
        rings(sm, .5, 7.1)
        for x in range(9 + L, 16 + L):
            px(c, x, 30, 'metal', .12)
        return
    back = v == 'back'
    z = 6.4 if back else 3.1
    m, val = poly([(7.0, 16.3 + b), (17.0, 16.3 + b), (17.6, 30.8), (6.4, 30.8)])
    c.draw(m, 'metal', val * .8 + .1, z)
    rings(m, .45, z)
    for x in range(6, 19):
        px(c, x, 30, 'metal', .12)
    for sx in (6.2, 17.8):
        sm, sv = ellipsoid(sx, 18.2 + b, 2.6, 3.4)
        c.draw(sm, 'metal', sv * .8 + .1, 11 if back else 4.6)
        rings(sm, .5, 4.6)
        for x in range(int(sx - 2), int(sx + 3)):
            px(c, x, 21 + b, 'metal', .15)


def C_round(c, g):
    """Okragla tarcza na lewym ramieniu: obrzeze, wypukly umbo, deski."""
    b, v = g['b'], g['view']
    if v == 'side':
        L = g['lean']
        m, val = ellipsoid(16.0 + L, 21.5 + b, 2.2, 4.6)
        c.draw(m, 'lacq', val, 2.9)
        for y in range(17, 26):
            px(c, int(16 + L), y + b, 'metal', .85)
            px(c, int(17.6 + L), y + b, 'metal', .25)
        px(c, 16 + L, 21 + b, 'metal', .95)
        return
    hx, hy = g['hands'][0]
    cx, cy = hx + .2, hy - 3.8
    m, val = ellipsoid(cx, cy, 4.3, 4.8)
    z = 12.5 if v == 'back' else 4.4
    c.draw(m, 'lacq', folds(val, 3, .06), z)
    rim = m & ~ellipsoid(cx, cy, 3.3, 3.8)[0]
    for y in range(H):
        for x in range(W):
            if rim[y, x]:
                px(c, x, y, 'metal', .9 if (x + y) % 3 else .55)
    if v == 'front':
        um, uv = ellipsoid(cx, cy, 1.7, 1.9)
        c.draw(um, 'metal', uv + .2, z + .1)
        px(c, cx - 1, cy - 1, 'metal', 1.0)
        for x in range(int(cx - 2), int(cx + 3)):
            px(c, x, cy + 2.2, 'lacq', .15)
    else:
        for y in range(int(cy - 3), int(cy + 4)):
            px(c, cx, y, 'lacq', .2)
        px(c, cx - 1, cy - 1, 'metal', .8)


def C_dagger(c, g):
    """Sztylet w pochwie przy pasie."""
    b, v = g['b'], g['view']
    if v == 'side':
        L = g['lean']
        m, val = capsule(11.4 + L, 26.6 + b, 9.0 + L, 31, .9)
        c.draw(m, 'lacq', val, 3.45)
        m, val = capsule(11.8 + L, 25 + b, 11.4 + L, 26.8 + b, .7)
        c.draw(m, 'metal', val, 3.5)
        return
    x = 7.6 if v == 'front' else 16.4
    m, val = capsule(x, 27 + b, x - 1.6, 32, 1.0)
    c.draw(m, 'lacq', val, 3.45 if v == 'front' else 6.9)
    m, val = capsule(x + .4, 24.6 + b, x, 27.2 + b, .75)
    c.draw(m, 'metal', val, 3.5 if v == 'front' else 7)
    px(c, x - .5, 27 + b, 'trim', .85)


def C_club(c, g):
    """Maczuga zawieszona przy pasie."""
    b, v = g['b'], g['view']
    if v == 'side':
        L = g['lean']
        m, val = capsule(11.4 + L, 25.6 + b, 8.4 + L, 33.4, 1.0, 1.9)
        c.draw(m, 'lacq', val, 3.45)
        return
    x = 16.6 if v == 'front' else 7.4
    d = 1 if v == 'front' else -1
    m, val = capsule(x, 25.8 + b, x + d * 2.4, 33.6, 1.0, 2.1)
    c.draw(m, 'lacq', val, 3.45 if v == 'front' else 6.9)
    px(c, x + d * 2.4, 33, 'metal', .3)


def C_axe(c, g):
    """Topor na plecach: drzewce skosem, ostrze nad ramieniem."""
    b, v = g['b'], g['view']
    if v == 'side':
        L = g['lean']
        m, val = capsule(9.6 + L, 5.5 + b, 7.4 + L, 30, .9)
        c.draw(m, 'lacq', val, -.2)
        hm, hv = poly([(5.6 + L, 3 + b), (10.2 + L, 3.6 + b), (9.6 + L, 9 + b), (5.4 + L, 8.2 + b)])
        c.draw(hm, 'metal', hv, -.1)
        return
    back = v == 'back'
    z = 11 if back else .4
    m, val = capsule(18.6, 3.6 + b, 8.2, 30.5, .95)
    c.draw(m, 'lacq', val, z)
    hm, hv = poly([(16.4, 1.2 + b), (21.6, .8 + b), (21.8, 7.4 + b), (17.4, 7.8 + b), (18.2, 4.4 + b)])
    c.draw(hm, 'metal', hv, z + .1)
    px(c, 21, 2 + b, 'metal', .98)


def C_spear(c, g):
    """Wlocznia na plecach: dlugie drzewce skosem, grot nad ramieniem."""
    b, v = g['b'], g['view']
    if v == 'side':
        L = g['lean']
        m, val = capsule(9.4 + L, 1.6 + b, 6.2 + L, 38, .7)
        c.draw(m, 'lacq', val, -.2)
        hm, hv = poly([(9.4 + L, -1), (10.8 + L, 3 + b), (9.4 + L, 4.6 + b), (8 + L, 3 + b)])
        c.draw(hm, 'metal', hv, -.1)
        return
    back = v == 'back'
    z = 11 if back else .4
    m, val = capsule(19.2, 3 + b, 5.2, 38, .7)
    c.draw(m, 'lacq', val, z)
    hm, hv = poly([(19.6, 0), (21.4, 4 + b), (19.4, 6 + b), (17.8, 3.6 + b)])
    c.draw(hm, 'metal', hv, z + .1)
    px(c, 19, 5 + b, 'trim', .8)


SETS = {
    'A': {'look': 'A', 'mods': [A_cloak, A_katana, A_plate, A_helm]},
    'B': {'look': 'B', 'mods': [B_mantle, B_sword, B_vest, B_bracers, B_hood]},
}


def dressed(setname, d, anim, i):
    """Klatka bohatera (kierunek, animacja, nr) w zestawie. d='left' = odbicie 'right'."""
    HR.NAKED = True
    use(SETS[setname]['look'])
    HR.MODS = SETS[setname]['mods']
    try:
        dd = 'right' if d == 'left' else d
        img = HR.pose(dd, anim, i)
    finally:
        HR.MODS = []
        reset()
    return np.ascontiguousarray(img[:, ::-1]) if d == 'left' else img
