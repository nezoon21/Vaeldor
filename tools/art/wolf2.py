"""Wilk v2 (Hollowmere): 3 odmiany (czarny/szary/bialy), pazury, zacisniecie szczeki, wycie, trafienie.
Bryly z enemies.py (wolf_side/wolf_front) rozszerzone o tryby ataku: 0 chod, 1 kuczenie, 2 skok z otwarta paszcza,
3 pazur: zamach, 4 pazur: cios, 5 zacisniecie szczeki, 6 wycie, 7 trafienie (zacisniete oczy, odchylony).
Podglad: python3 wolf2.py [plik.png]"""
import math, sys
import numpy as np
import hero as HR
from lib import ramp, clean_spikes
import enemies as EN
from enemies import _use_grid, _fur, WW, WH

def wolf_side(c, phase, bob, attack=0, idle=False, shake=0):
    """phase: 0..3 cykl chodu; attack 0 = nie, 1 = napiecie, 2 = skok z otwarta paszcza."""
    E, C, P, R = HR.ellipsoid, HR.capsule, HR.poly, HR.rect
    lean = {0: 0, 1: -1, 2: 3, 3: -2, 4: 2, 5: 2, 6: -2, 7: -2}[attack]
    # nogi: (x barku/biodra, faza) kat -> przesuniecie lap
    def leg(hx, hy, off, z, dark=0.0, rear=False):
        # off = -3..3 przesuniecie lapy w przod/tyl, lift 0..3 uniesienie
        px = hx + off[0] + (lean if not rear else 0)
        py = 25.5 - off[1]
        if rear:
            kx, ky = hx - 2.2 + off[0] * .4, (hy + py) / 2 + 1.2        # zadnia noga: staw skokowy zgiety do tylu
            m, v = C(hx, hy, kx, ky, 2.7, 1.5)
            c.draw(m, 'fur', _fur(v), z, dark)
            m, v = C(kx, ky, px, py, 1.5, 1.2)
            c.draw(m, 'fur', _fur(v), z + .02, dark)
        else:
            m, v = C(hx, hy, px, py, 2.3, 1.3)
            c.draw(m, 'fur', _fur(v), z, dark)
        m, v = E(px + .6, py + .6, 2.1, 1.2)
        c.draw(m, 'fur', v, z + .05, dark)
        m, v = E(px + .8, py + .9, 1.2, .5)
        c.draw(m, 'tooth', .15 + .0 * v, z + .06, dark)   # pazury: ciemne na koncu lapy
    gait = [((4, 0), (-4, 1.5)), ((1, 0), (-1, 0)), ((-4, 1.5), (4, 0)), ((-1, 0), (1, 0))][phase % 4]
    if idle:
        gait = ((0, 0), (0, 0))
    if attack == 2:
        gait = ((4, 2), (-4, 2))
    nearF = {3: (5, 8.5), 4: (8.5, 1.5), 5: (3, 0), 6: (0, 0), 7: (-1, 0)}.get(attack)
    # dalsze nogi (ciemniejsze, za cialem)
    leg(25.5, 15, gait[1] if attack == 0 else (-2, 1), 1.0, .22)
    leg(13, 15.5, gait[0] if attack == 0 else (2, 1), 1.0, .22, rear=True)
    # ogon: puszysty, opuszczony (w ataku wyprostowany)
    ty = (11 + bob, 13 + bob) if attack != 2 else (10 + bob, 8 + bob)
    m, v = C(8.5 + lean * .3, 11.5 + bob, 3.0 + lean * .3, ty[1] + (1 if attack != 2 else -1), 2.4, 1.1)
    c.draw(m, 'back', _fur(v, 3), .8)
    # tulow
    m, v = E(19 + lean * .5, 12 + bob + (1 if attack == 1 else 0), 11.5, 5.8)
    c.draw(m, 'fur', _fur(v, 0), 2.0)
    m, v = E(17.5 + lean * .4, 9.2 + bob, 10, 3.6)                       # ciemny grzbiet
    c.draw(m & (HR.PY < 11 + bob), 'back', _fur(v, 1) - .05, 2.1)
    m, v = E(21 + lean * .6, 15.6 + bob, 8, 2.8)                          # jasniejszy brzuch
    c.draw(m & (HR.PY > 14.4 + bob), 'belly', v - .12, 2.2)
    m, v = E(12.5 + lean * .3, 12.8 + bob, 5.8, 6.0)                      # zad
    c.draw(m, 'fur', _fur(v, 5), 2.05)
    m, v = E(26.4 + lean * .8, 12.2 + bob, 5.6, 6.2)                      # klatka piersiowa / kark
    c.draw(m, 'fur', _fur(v, 2), 2.1)
    m, v = E(27.0 + lean * .8, 8.4 + bob, 5.0, 4.2)                       # grzywa na karku
    c.draw(m & (HR.PY < 11.5 + bob), 'back', _fur(v, 4) - .02, 2.15)
    # kepki siersci: zeby grzbietu, kryza na piersi, strzepy ogona (poszarpana sylwetka)
    for k, bx in enumerate((10.5, 13.5, 16.5, 19.5, 22.5, 25.5, 28.0)):
        top = 3.6 + bob + (0 if k % 2 else 1.0) - (.5 if k > 4 else 0)
        m, v = P([(bx - 1.8, 9.2 + bob), (bx + 1.4, 8.8 + bob), (bx + lean * .3 + .3, top)])
        c.draw(m, 'back', v - .02, 2.25)
    for k, (bx, by) in enumerate(((29.5, 15.8), (27.5, 17.6), (31.2, 14.4))):
        m, v = P([(bx - 1.6, by - 1.6), (bx + 1.6, by - 1.8), (bx + lean * .5, by + 2.0)])
        c.draw(m, 'belly', v - .1, 2.3)
    # blizsze nogi
    leg(26.2, 16, gait[0] if attack == 0 else (nearF or (3, 0)), 3.0)
    leg(14.2, 16.2, gait[1] if attack == 0 else (-3, 0), 3.0, rear=True)
    # glowa
    hx, hy = 32.4 + lean * 1.2, 8.4 + bob + (1 if attack == 1 else 0) + (-1 if attack == 2 else 0)
    if attack == 5: hy += 1.6 + shake
    if attack == 6: hy -= 3.6; hx -= 1.2
    if attack == 7: hy += 1.2
    m, v = C(27.6 + lean * .8, 10.4 + bob, hx, hy, 3.6, 3.7)
    c.draw(m, 'fur', _fur(v, 6), 4.0)
    m, v = E(hx, hy, 4.3, 3.7)
    c.draw(m, 'fur', _fur(v, 7), 4.2)
    # pysk
    jaw_open = attack in (2, 6)
    howl = attack == 6
    mz_y = hy + 1.4
    mex, mey = (hx + 4.6, mz_y - 4.4) if howl else (hx + 6.4, mz_y + (.1 if not jaw_open else -.7))
    m, v = C(hx + 1.5, mz_y - .4, mex, mey, 2.0, 1.4)
    c.draw(m, 'fur', _fur(v, 8) + .08, 4.3)
    m, v = E(mex, mey, 1.2, 1.1)
    c.draw(m, 'nose', v, 4.5)
    # dolna szczeka
    if howl:
        m, v = C(hx + 1.6, mz_y + 1.8, hx + 6.0, mz_y - .2, 1.5, 1.0)
        c.draw(m, 'belly', v - .2, 4.2)
        m, v = P([(hx + 1.8, mz_y + .2), (hx + 4.4, mz_y - 2.4), (hx + 6.2, mz_y - .6), (hx + 2.4, mz_y + 2.4)])
        c.draw(m, 'gum', v - .1, 4.25)
        for px_, py_ in ((hx + 4.6, mz_y - 1.7), (hx + 5.6, mz_y - .9), (hx + 3.4, mz_y + 0.4), (hx + 4.6, mz_y + 0.0)):
            c.mat[int(py_), int(px_)] = 'tooth'; c.val[int(py_), int(px_)] = .9
    elif jaw_open:
        m, v = C(hx + 1.6, mz_y + 1.6, hx + 5.6, mz_y + 4.1, 1.5, 1.0)
        c.draw(m, 'belly', v - .2, 4.2)
        m, v = P([(hx + 1.6, mz_y + .4), (hx + 6, mz_y - .1), (hx + 5.8, mz_y + 3.2), (hx + 2, mz_y + 2.8)])
        c.draw(m, 'gum', v - .1, 4.25)
        for tx in (hx + 3.0, hx + 4.4, hx + 5.6):
            c.mat[int(mz_y + 0.9), int(tx)] = 'tooth'; c.val[int(mz_y + 0.9), int(tx)] = .9
        for tx in (hx + 3.6, hx + 5.2):
            c.mat[int(mz_y + 2.9), int(tx)] = 'tooth'; c.val[int(mz_y + 2.9), int(tx)] = .8
    elif attack == 5:                                                      # zacisniecie: zeby na wierzchu, pysk zmarszczony
        m, v = C(hx + 1.6, mz_y + 1.4, hx + 5.4, mz_y + .9, 1.3, .9)
        c.draw(m, 'belly', v - .15, 4.15)
        for tx in (hx + 2.6, hx + 3.6, hx + 4.6, hx + 5.6):
            c.mat[int(mz_y + .6), int(tx)] = 'tooth'; c.val[int(mz_y + .6), int(tx)] = .95
        for tx in (hx + 3.1, hx + 4.1, hx + 5.1):
            c.mat[int(mz_y + 1.8), int(tx)] = 'tooth'; c.val[int(mz_y + 1.8), int(tx)] = .85
    else:
        m, v = C(hx + 1.6, mz_y + 1.5, hx + 5.2, mz_y + 1.2, 1.2, .8)
        c.draw(m, 'belly', v - .15, 4.15)
        c.mat[int(mz_y + .9), int(hx + 4.2)] = 'tooth'; c.val[int(mz_y + .9), int(hx + 4.2)] = .9
    # oko (bursztynowe, z mrokiem w srodku), brew nad nim
    ex, ey = int(hx + 1.6), int(hy - .8)
    if attack == 7:
        c.mat[ey, ex] = 'nose'; c.val[ey, ex] = .1; c.mat[ey, ex + 1] = 'nose'; c.val[ey, ex + 1] = .1
    else:
        c.mat[ey, ex] = 'eye'; c.val[ey, ex] = 1.0
        c.mat[ey, ex + 1] = 'eye'; c.val[ey, ex + 1] = .35
    c.mat[ey - 1, ex] = 'nose'; c.val[ey - 1, ex] = .2
    c.mat[ey - 1, ex + 1] = 'nose'; c.val[ey - 1, ex + 1] = .1
    # blizna na pysku
    c.mat[int(hy + .4), int(hx + 3)] = 'scar'; c.val[int(hy + .4), int(hx + 3)] = .7
    if attack == 4:                                                       # trzy jasne rysy pazurow przed pyskiem
        for k in range(3):
            for j in range(7):
                xx, yy = int(37 + k * 3 + j * .7), int(8 + k * .5 + j * 1.9)
                if 0 <= xx < WW and 0 <= yy < WH: c.mat[yy, xx] = 'tooth'; c.val[yy, xx] = .95 - j * .08
    # uszy
    for dx, z, dark in ((-2.2, 3.9, .2), (-.4, 4.4, 0)):
        bx = hx + dx
        m, v = P([(bx - 1.2, hy - 2.6), (bx + 1.8, hy - 2.7), (bx + .6 + (-1 if attack in (2, 6) else 0) + (-2.2 if attack in (5, 7) else 0), hy - 6.6 + (1.5 if attack in (5, 7) else 0))])
        c.draw(m, 'back', v, z, dark)
        m, v = P([(bx - .2, hy - 3.1), (bx + 1.0, hy - 3.1), (bx + .4, hy - 5.2)])
        c.draw(m, 'belly', .15, z + .02, dark)


# ---------------------------------------------------------------- wilk z przodu/tylu

def wolf_front(c, phase, bob, back=False, attack=0, idle=False, shake=0):
    E, C, P, R = HR.ellipsoid, HR.capsule, HR.poly, HR.rect
    lift = [(0, 0), (1.6, 0), (0, 0), (0, 1.6)][phase % 4] if not idle else (0, 0)
    sq = {1: 1, 5: 2, 7: 1}.get(attack, 0)
    if attack == 3: lift = (0, 8.5)
    if attack == 4: lift = (0, 3)
    # tylne nogi (szersze, za cialem)
    for sx in (-1, 1):
        m, v = C(20 + sx * 5.2, 16 + bob, 20 + sx * 5.6, 25.5, 2.7, 1.3)
        c.draw(m, 'fur', _fur(v, 2), 1.0, .22)
        m, v = E(20 + sx * 5.7, 25.8, 2.0, 1.2)
        c.draw(m, 'fur', v, 1.05, .22)
    # ogon (widok z tylu: opada za zadem)
    if back:
        m, v = C(20, 15 + bob, 20.6, 24.5, 2.9, 1.9)
        c.draw(m, 'back', _fur(v, 3), 5.0)
        m, v = E(20.6, 24.6, 1.9, 1.5)
        c.draw(m, 'belly', v - .1, 5.1)
    # tulow
    m, v = E(20, 14 + bob + sq, 6.4, 7.6)
    c.draw(m, 'fur', _fur(v, 0), 2.0)
    m, v = E(20, 11 + bob, 5.2, 4.5)
    c.draw(m & (HR.PY < 12 + bob), 'back', _fur(v, 1) - .04, 2.1)
    if not back:
        m, v = E(20, 18.4 + bob, 3.6, 4.6)                                # jasna piers
        c.draw(m & (HR.PY > 16.2 + bob), 'belly', v - .1, 2.3)
    # przednie nogi
    for sx, lf in ((-1, lift[0]), (1, lift[1])):
        m, v = C(20 + sx * 3.3, 16 + bob, 20 + sx * 3.2, 25.4 - lf, 2.1, 1.2)
        c.draw(m, 'fur', _fur(v, 1), 3.0)
        m, v = E(20 + sx * 3.2, 25.8 - lf, 1.8, 1.1)
        c.draw(m, 'fur', v, 3.05)
    # glowa
    hy = 8.6 + bob + sq + (-1 if attack == 2 else 0) + (-3 if attack == 6 else 0) + shake * .7
    m, v = E(20, hy, 5.0, 4.3)
    c.draw(m, 'fur', _fur(v, 7), 4.0 if not back else 4.0)
    # grzywa wokol glowy
    for sx in (-1, 1):
        m, v = E(20 + sx * 4.0, hy + 2.6, 2.0, 2.6)
        c.draw(m, 'fur', _fur(v, 3) + .05, 3.8)
    if back:
        m, v = E(20, hy + 3.4, 2.4, 4.4)
        c.draw(m, 'back', _fur(v, 4) - .04, 4.15)
    # uszy
    for sx in (-1, 1):
        bx = 20 + sx * 3.8
        m, v = P([(bx - 1.9, hy - 3), (bx + 1.9, hy - 3), (bx + sx * .6, hy - 7.2)])
        c.draw(m, 'back', v, 4.4)
        if not back:
            m, v = P([(bx - .9, hy - 3.2), (bx + .9, hy - 3.2), (bx + sx * .3, hy - 5.6)])
            c.draw(m, 'belly', .15, 4.5)
    if not back:
        # pysk
        jo = attack in (2, 6)
        m, v = E(20, hy - 1.9, 3.6, 2.3)
        c.draw(m, 'back', v - .05, 4.1)
        m, v = E(20, hy + 2.8, 2.9, 2.5)
        c.draw(m, 'belly', v - .05, 4.3)
        if jo:
            m, v = E(20, hy + 3.9, 2.2, 1.7)
            c.draw(m, 'gum', v - .1, 4.4)
            for tx in (18, 21):
                c.mat[int(hy + 3.0), tx] = 'tooth'; c.val[int(hy + 3.0), tx] = .9
            for tx in (19, 20):
                c.mat[int(hy + 5.0), tx] = 'tooth'; c.val[int(hy + 5.0), tx] = .8
        if attack == 5:
            for tx in (18, 19, 21, 22):
                c.mat[int(hy + 3.2), tx] = 'tooth'; c.val[int(hy + 3.2), tx] = .95
        m, v = E(20, hy + 2.4, 1.3, 1.0)
        c.draw(m, 'nose', v, 4.6)
        for sx in (-1, 1):                                                  # bursztynowe oczy ze skosnymi brwiami
            ex = 20 + sx * 2.6
            c.mat[int(hy - .3), int(ex - (0 if sx < 0 else 1))] = 'nose' if attack == 7 else 'eye'
            c.val[int(hy - .3), int(ex - (0 if sx < 0 else 1))] = .1 if attack == 7 else 1.0
            c.mat[int(hy - 1.3), int(ex - (0 if sx < 0 else 1))] = 'nose'
            c.val[int(hy - 1.3), int(ex - (0 if sx < 0 else 1))] = .15
            bx2 = int(ex - (0 if sx < 0 else 1)) + sx * (-1)
            c.mat[int(hy - 1.3), bx2] = 'nose'; c.val[int(hy - 1.3), bx2] = .15
        c.mat[int(hy + 1.0), 18] = 'scar'; c.val[int(hy + 1.0), 18] = .8


    if attack == 4:                                                           # pazury: wielka lapa z przodu i trzy rysy
        m, v = E(24.6, 22.0, 2.6, 2.1)
        c.draw(m, 'fur', v, 6.0)
        for k in range(3):
            c.mat[24 + (k % 2), 23 + k * 2] = 'tooth'; c.val[24 + (k % 2), 23 + k * 2] = .95
            c.mat[25 + (k % 2), 23 + k * 2] = 'tooth'; c.val[25 + (k % 2), 23 + k * 2] = .8
        for k in range(3):
            for j in range(6):
                xx, yy = 26 + k * 2 + j // 2, 15 + k + j
                if 0 <= xx < WW and 0 <= yy < WH: c.mat[yy, xx] = 'tooth'; c.val[yy, xx] = .95 - j * .08


def _render(c):
    img = HR.render(c)
    return img



# ---------------------------------------------------------------- odmiany

def _mat(fur, back, belly, eye, nose='#0c0a10'):
    from enemies import WOLF_MAT
    m = dict(WOLF_MAT)
    m['fur'] = (ramp(*fur), 1, 4); m['back'] = (ramp(*back), 1, 4); m['belly'] = (ramp(*belly), 1, 4)
    m['eye'] = (ramp(*eye), 2, 3)
    return m

VARIANTS = {
    # szary pospolity: chlodny popiel, niebieskie oczy
    'grey': _mat(('#16181e', '#2c3038', '#4a4e58', '#6c717c', '#939aa4', '#bcc2c8'), ('#0e1016', '#1c2028', '#2e323c', '#464b56', '#626874'),
                 ('#22262e', '#464a54', '#70747e', '#a0a4ac', '#cdd0d4'), ('#0c2040', '#1e56a8', '#52a6e8', '#cdeeff')),
    # czarny: granat w cieniach, zolte oczy
    'black': _mat(('#0a0a10', '#14141c', '#22222c', '#363440', '#4e4a58', '#6c6676'), ('#06060a', '#0e0e14', '#18181e', '#262430', '#383444'),
                  ('#14121a', '#2a2630', '#443e4a', '#625a66', '#867c88'), ('#3a2808', '#a07808', '#e8c01c', '#fff2a0')),
    # bialy: sniegowy, niebieskawe cienie, czerwone oczy
    'white': _mat(('#5c6478', '#8a94a8', '#b4bccc', '#d4dae4', '#ecf0f6', '#ffffff'), ('#48506a', '#6e7894', '#98a2b8', '#bcc4d4', '#d8deea'),
                  ('#6c748a', '#9aa4b8', '#c4ccda', '#e2e7ef', '#f6f8fb'), ('#3c0608', '#a01016', '#ee2c30', '#ffb4a8')),
}


def pose(direction, anim, i, var='grey'):
    _use_grid(WW, WH)
    HR.MAT.update(VARIANTS[var])
    c = HR.Canvas()
    atk = {'idle': 0, 'walk': 0, 'bite': 1 + i, 'claw': 3 + i, 'clamp': 5, 'howl': 6, 'hit': 7}[anim]
    bob = (i % 2) if anim in ('walk', 'idle') else 0
    if atk in (3, 6): bob = -1
    phase = i if anim == 'walk' else 0
    shake = (i % 2) * 1.0 - .5 if anim == 'clamp' else 0
    if direction == 'right':
        wolf_side(c, phase, bob, atk, anim == 'idle', shake)
    else:
        wolf_front(c, phase, bob, direction == 'up', atk, anim == 'idle', shake)
    img = HR.render(c)
    clean_spikes(img)
    runes(img, direction, var, anim, i)
    return img


# Runy/pioruny na siersci w kolorze oczu (zygzak na boku, znak na zadzie; z przodu: pioruny na piersi i lbie)
RUNES = {
    'side': [[(19, 9), (20, 10), (19, 11), (21, 12), (20, 13), (22, 14)], [(23, 8), (24, 9), (23, 10), (25, 11)], [(11, 10), (11, 12), (13, 11), (12, 13), (14, 13)]],
    'front': [[(18, 12), (19, 13), (18, 14), (20, 15), (19, 16)], [(22, 11), (21, 12), (23, 13)], [(20, 6), (19, 7), (20, 8)]],
}
RUNE_STRENGTH = {'grey': 1, 'black': 3, 'white': 3}


def runes(img, direction, var, anim, i):
    if direction == 'up': return
    from lib import ramp as _r
    col = VARIANTS[var]['eye'][0]
    n = RUNE_STRENGTH[var]
    groups = RUNES['side' if direction == 'right' else 'front'][:n]
    pulse = 3 if (anim in ('howl', 'claw', 'clamp') or (anim in ('idle', 'walk') and i % 2)) else 2
    for g in groups:
        for k, (x, y) in enumerate(g):
            if y < img.shape[0] and x < img.shape[1] and img[y, x, 3]:
                img[y, x, :3] = col[pulse if k % 3 == 0 else pulse - 1][:3]
                img[y, x, 3] = 255


ANIMS = {'idle': 2, 'walk': 4, 'bite': 2, 'claw': 2, 'clamp': 2, 'howl': 1, 'hit': 1}


def frames(var='grey'):
    out = {}
    for d in ('down', 'up', 'right'):
        for a, n in ANIMS.items():
            out[(d, a)] = [pose(d, a, i, var) for i in range(n)]
    for a in ANIMS:
        out[('left', a)] = [np.ascontiguousarray(f[:, ::-1]) for f in out[('right', a)]]
    _use_grid(24, 40)
    return out


if __name__ == '__main__':
    from PIL import Image
    path = sys.argv[1] if len(sys.argv) > 1 else 'wolf2_preview.png'
    rows = []
    for v in ('grey', 'black', 'white'):
        fr = frames(v)
        rows.append([f for a in ('idle', 'walk', 'bite', 'claw', 'clamp', 'howl', 'hit') for f in fr[('right', a)]][1:])
        rows.append([f for d in ('down', 'up') for a in ('idle', 'bite', 'claw', 'clamp', 'howl', 'hit') for f in fr[(d, a)][:2]])
    cw = 48; Wd = max(len(r) for r in rows) * cw + 4; Ht = len(rows) * 30 + 4
    big = np.zeros((Ht, Wd, 4), np.uint8); big[..., :3] = (42, 62, 44); big[..., 3] = 255
    for ri, r in enumerate(rows):
        for k, f in enumerate(r):
            h, w = f.shape[:2]; m = f[..., 3] > 0
            big[2 + ri * 30:2 + ri * 30 + h, 2 + k * cw:2 + k * cw + w][m] = f[m]
    Image.fromarray(big).resize((big.shape[1] * 3, big.shape[0] * 3), Image.NEAREST).save(path)
    print('ok', big.shape)
