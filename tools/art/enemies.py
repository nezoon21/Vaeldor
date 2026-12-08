"""Przeciwnicy Vaeldoru: Wilk lesny (40x28) i Rozbojnik z traktu (24x40, bryly bohatera, inna paleta).

Wilk: bryly (elipsoidy, kapsuly) cieniowane swiatlem z lewej-gory, jak hero.py; siersc z pasmami,
jasniejszy brzuch, burzowe bursztynowe oczy. Animacje: idle (2), walk (4), atak/skok (2), 4 kierunki.
Rozbojnik: te same klatki co bohater (hero.frames), ale ciemna rozdarta peleryna, skorzany kaftan, czerwona
chusta zakrywajaca dol twarzy i czolo (post-processing pikseli skory).
Podglad: python3 enemies.py [plik.png]
"""
import math
import sys
import numpy as np
import hero as HR
from lib import ramp, canvas, BAYER4, clean_spikes
import epic

WW, WH = 46, 28
WOLF_FOOT = (20, 28)

WOLF_MAT = {
    'fur':   (ramp('#1a1218', '#30262a', '#4c4038', '#6c5c4c', '#8c7a62', '#b6a07e'), 1, 4),
    'back':  (ramp('#120e14', '#221a1e', '#342a2a', '#4c3e38', '#665a4c'), 1, 4),
    'belly': (ramp('#2a2028', '#54463e', '#82705c', '#ad9a7e', '#d2c3a2'), 1, 4),
    'eye':   (ramp('#3a1c10', '#9a6020', '#d89a30', '#f6d466'), 2, 3),
    'tooth': (ramp('#3a3038', '#8c8480', '#cfc8b8', '#efe8d6'), 1, 3),
    'nose':  (ramp('#0c0a10', '#1a161c', '#2c2630', '#443c44'), 1, 3),
    'gum':   (ramp('#2a0c14', '#5a1822', '#8c2a30', '#b04440'), 1, 3),
    'scar':  (ramp('#241a20', '#5a3a3c', '#8a5a52'), 1, 2),
}


def _use_grid(w, h):
    HR.W, HR.H = w, h
    HR.YY, HR.XX = np.mgrid[0:h, 0:w]
    HR.PX, HR.PY = HR.XX + .5, HR.YY + .5


def _fur(v, x_off=0.0, amp=.13):
    """Pasma siersci: skosne smugi wzdluz ciala."""
    return v + amp * np.sin((HR.PX * .9 + HR.PY * 1.7 + x_off) * 1.9) * np.clip(.9 - 0, 0, 1)


# ---------------------------------------------------------------- wilk z boku (prawo)

def wolf_side(c, phase, bob, attack=0, idle=False):
    """phase: 0..3 cykl chodu; attack 0 = nie, 1 = napiecie, 2 = skok z otwarta paszcza."""
    E, C, P, R = HR.ellipsoid, HR.capsule, HR.poly, HR.rect
    lean = {0: 0, 1: -1, 2: 3}[attack]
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
    leg(26.2, 16, gait[0] if attack == 0 else (3, 0), 3.0)
    leg(14.2, 16.2, gait[1] if attack == 0 else (-3, 0), 3.0, rear=True)
    # glowa
    hx, hy = 32.4 + lean * 1.2, 8.4 + bob + (1 if attack == 1 else 0) + (-1 if attack == 2 else 0)
    m, v = C(27.6 + lean * .8, 10.4 + bob, hx, hy, 3.6, 3.7)
    c.draw(m, 'fur', _fur(v, 6), 4.0)
    m, v = E(hx, hy, 4.3, 3.7)
    c.draw(m, 'fur', _fur(v, 7), 4.2)
    # pysk
    jaw_open = attack == 2
    mz_y = hy + 1.4
    m, v = C(hx + 1.5, mz_y - .4, hx + 6.4, mz_y + (.1 if not jaw_open else -.7), 2.0, 1.4)
    c.draw(m, 'fur', _fur(v, 8) + .08, 4.3)
    m, v = E(hx + 6.4, mz_y + (.1 if not jaw_open else -.7), 1.2, 1.1)
    c.draw(m, 'nose', v, 4.5)
    # dolna szczeka
    if jaw_open:
        m, v = C(hx + 1.6, mz_y + 1.6, hx + 5.6, mz_y + 4.1, 1.5, 1.0)
        c.draw(m, 'belly', v - .2, 4.2)
        m, v = P([(hx + 1.6, mz_y + .4), (hx + 6, mz_y - .1), (hx + 5.8, mz_y + 3.2), (hx + 2, mz_y + 2.8)])
        c.draw(m, 'gum', v - .1, 4.25)
        for tx in (hx + 3.0, hx + 4.4, hx + 5.6):
            c.mat[int(mz_y + 0.9), int(tx)] = 'tooth'; c.val[int(mz_y + 0.9), int(tx)] = .9
        for tx in (hx + 3.6, hx + 5.2):
            c.mat[int(mz_y + 2.9), int(tx)] = 'tooth'; c.val[int(mz_y + 2.9), int(tx)] = .8
    else:
        m, v = C(hx + 1.6, mz_y + 1.5, hx + 5.2, mz_y + 1.2, 1.2, .8)
        c.draw(m, 'belly', v - .15, 4.15)
        c.mat[int(mz_y + .9), int(hx + 4.2)] = 'tooth'; c.val[int(mz_y + .9), int(hx + 4.2)] = .9
    # oko (bursztynowe, z mrokiem w srodku), brew nad nim
    ex, ey = int(hx + 1.6), int(hy - .8)
    c.mat[ey, ex] = 'eye'; c.val[ey, ex] = 1.0
    c.mat[ey, ex + 1] = 'eye'; c.val[ey, ex + 1] = .35
    c.mat[ey - 1, ex] = 'nose'; c.val[ey - 1, ex] = .2
    c.mat[ey - 1, ex + 1] = 'nose'; c.val[ey - 1, ex + 1] = .1
    # blizna na pysku
    c.mat[int(hy + .4), int(hx + 3)] = 'scar'; c.val[int(hy + .4), int(hx + 3)] = .7
    # uszy
    for dx, z, dark in ((-2.2, 3.9, .2), (-.4, 4.4, 0)):
        bx = hx + dx
        m, v = P([(bx - 1.2, hy - 2.6), (bx + 1.8, hy - 2.7), (bx + .6 - lean * .3 * 0 + (-1 if attack == 2 else 0), hy - 6.6)])
        c.draw(m, 'back', v, z, dark)
        m, v = P([(bx - .2, hy - 3.1), (bx + 1.0, hy - 3.1), (bx + .4, hy - 5.2)])
        c.draw(m, 'belly', .15, z + .02, dark)


# ---------------------------------------------------------------- wilk z przodu/tylu

def wolf_front(c, phase, bob, back=False, attack=0, idle=False):
    E, C, P, R = HR.ellipsoid, HR.capsule, HR.poly, HR.rect
    lift = [(0, 0), (1.6, 0), (0, 0), (0, 1.6)][phase % 4] if not idle else (0, 0)
    sq = 1 if attack == 1 else 0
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
    hy = 8.6 + bob + sq + (-1 if attack == 2 else 0)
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
        jo = attack == 2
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
        m, v = E(20, hy + 2.4, 1.3, 1.0)
        c.draw(m, 'nose', v, 4.6)
        for sx in (-1, 1):                                                  # bursztynowe oczy ze skosnymi brwiami
            ex = 20 + sx * 2.6
            c.mat[int(hy - .3), int(ex - (0 if sx < 0 else 1))] = 'eye'
            c.val[int(hy - .3), int(ex - (0 if sx < 0 else 1))] = 1.0
            c.mat[int(hy - 1.3), int(ex - (0 if sx < 0 else 1))] = 'nose'
            c.val[int(hy - 1.3), int(ex - (0 if sx < 0 else 1))] = .15
            bx2 = int(ex - (0 if sx < 0 else 1)) + sx * (-1)
            c.mat[int(hy - 1.3), bx2] = 'nose'; c.val[int(hy - 1.3), bx2] = .15
        c.mat[int(hy + 1.0), 18] = 'scar'; c.val[int(hy + 1.0), 18] = .8


def _render(c):
    img = HR.render(c)
    return img


def wolf_pose(direction, anim, i):
    _use_grid(WW, WH)
    HR.MAT.update(WOLF_MAT)
    c = HR.Canvas()
    phase = i
    bob = 0
    attack = 0
    idle = anim == 'idle'
    if anim == 'idle':
        bob = i % 2 * 0.0
    if anim == 'walk':
        bob = 0 if i % 2 == 0 else 1
    if anim == 'attack':
        attack = 1 + i
    if direction == 'right':
        wolf_side(c, phase, bob if anim != 'idle' else (i % 2), attack, idle)
    else:
        wolf_front(c, phase, bob if anim != 'idle' else (i % 2), direction == 'up', attack, idle)
    img = HR.render(c)
    clean_spikes(img)
    return img


WOLF_ANIMS = {'idle': 2, 'walk': 4, 'attack': 2}


def wolf_frames():
    out = {}
    for d in ('down', 'up', 'right'):
        for a, n in WOLF_ANIMS.items():
            out[(d, a)] = [wolf_pose(d, a, i) for i in range(n)]
    for a in WOLF_ANIMS:
        out[('left', a)] = [np.ascontiguousarray(f[:, ::-1]) for f in out[('right', a)]]
    _use_grid(24, 40)
    return out


# ---------------------------------------------------------------- rozbojnik (paleta bohatera)

BANDIT_MAT = {
    'hair':   (ramp('#0c0a10', '#1a1620', '#2c2428', '#40343a', '#584a48'), 1, 4),
    'cloak':  (ramp('#0a0c10', '#161c1e', '#242e2a', '#364238', '#4c5a46', '#667458'), 1, 4),
    'tunic':  (ramp('#0e0c10', '#1e1a1e', '#322c2e', '#4a403c', '#665848'), 1, 4),
    'iron':   (ramp('#18161a', '#2c2a2c', '#464444', '#6c6864', '#8e8a84'), 1, 4),
    'pants':  (ramp('#0e0c10', '#1c1a1c', '#2e2a28', '#443c36'), 1, 3),
    'boot':   (ramp('#0c0a0c', '#1c1618', '#2e2420', '#46362c'), 0, 3),
    'belt':   (ramp('#0c0a0c', '#1c1618', '#2e2420', '#46362c'), 1, 2),
    'sheath': (ramp('#0c0a0c', '#1c1618', '#2e2420', '#46362c'), 1, 3),
}
CLOTH = ramp('#2a0a14', '#561424', '#8a2234', '#b43a40')       # czerwona chusta


# Warianty rozbójnika (ta sama bryła, inna paleta): z tarczą (stalowy kaptur, rdzawa opończa) i łucznik (zielony kaptur)
def _variant(hair, cloak, tunic, iron, pants):
    m = dict(BANDIT_MAT)
    m['hair'] = (ramp(*hair), 1, 4); m['cloak'] = (ramp(*cloak), 1, 4); m['tunic'] = (ramp(*tunic), 1, 4)
    m['iron'] = (ramp(*iron), 1, 4); m['pants'] = (ramp(*pants), 1, 3)
    return m


SHIELD_MAT = _variant(('#10121a', '#232a38', '#3c4658', '#5c6a82', '#8a98b0'), ('#140c0a', '#2e1a14', '#4e2a1e', '#704030', '#8e5a42', '#a87454'),
                      ('#0e0c10', '#24202a', '#3c3640', '#58505a', '#766c72'), ('#12141a', '#2c303a', '#4a505e', '#7a8294', '#aab2c4'), ('#0e0c10', '#1c1a1e', '#2e2c32', '#464450'))
SHIELD_CLOTH = ramp('#10182a', '#1c2c48', '#2e4a72', '#4a6a98')
ARCHER_MAT = _variant(('#0a140c', '#142a16', '#244a24', '#366a34', '#4e8a46'), ('#08100a', '#122216', '#1e3a22', '#2e5632', '#447246', '#5c8e5a'),
                      ('#100e0a', '#24201a', '#3c3426', '#58493a', '#766450'), ('#18161a', '#2c2a2c', '#464444', '#6c6864', '#8e8a84'), ('#0e0c0a', '#201a14', '#34281c', '#4a3a28'))
ARCHER_CLOTH = ramp('#2a1c0a', '#4e3414', '#7a5224', '#a87a3a')
VARIANTS = {'bandit': (BANDIT_MAT, None), 'bandit_shield': (SHIELD_MAT, SHIELD_CLOTH), 'archer': (ARCHER_MAT, ARCHER_CLOTH)}


def _bandit_pose(d, a, i, base, mat=None):
    mat = mat or BANDIT_MAT
    saved = {k: HR.MAT[k] for k in mat}
    HR.MAT.update(mat)
    img = HR.pose(d, a, i)
    HR.MAT.update(saved)
    return img


def _is_skin(px):
    return any(tuple(px[:3]) == tuple(s[:3]) for s in epic.E['skin'])


def bandit_frames(variant='bandit'):
    mat, cloth_ramp = VARIANTS[variant]
    CL = cloth_ramp or CLOTH
    out = {}
    for d in ('down', 'up', 'right'):
        for a, n in HR.ANIMS.items():
            frs = []
            for i in range(n):
                img = _bandit_pose(d, a, i, None, mat)
                frs.append(img)
            out[(d, a)] = frs
    # chusta: dolna polowa twarzy (z przodu i z boku) + opaska na czole
    for (d, a), frs in out.items():
        if d == 'up':
            continue
        for img in frs:
            ys = [y for y in range(5, 16) if any(_is_skin(img[y, x]) for x in range(24) if img[y, x, 3])]
            if not ys:
                continue
            top = min(ys)
            for y in range(top, min(top + 9, 20)):
                for x in range(24):
                    if img[y, x, 3] and _is_skin(img[y, x]):
                        rel = y - top
                        if rel >= 5 and y < 18:                              # chusta zakrywa nos i usta
                            lit = (BAYER4[y % 4, x % 4] + x * .02) % 1
                            idx = 2 if lit > .38 else 1
                            if x < 12 and d == 'down': idx = 3 if lit > .6 else idx
                            img[y, x] = CL[idx]
                        elif rel == 1:
                            img[y, x] = CL[1]                              # opaska na czole
    for a in HR.ANIMS:
        out[('left', a)] = [np.ascontiguousarray(f[:, ::-1]) for f in out[('right', a)]]
    return out


def sheet(fr, w, h):
    keys = list(fr.keys())
    n = sum(len(fr[k]) for k in keys)
    sh = np.zeros((h, w * n, 4), np.uint8)
    anims, col = {}, 0
    for (d, a) in keys:
        anims.setdefault(d, {})[a] = []
        for f in fr[(d, a)]:
            sh[:, col * w:(col + 1) * w] = f
            anims[d][a].append([col * w, 0])
            col += 1
    return sh, anims


if __name__ == '__main__':
    from PIL import Image
    out_path = sys.argv[1] if len(sys.argv) > 1 else 'enemies_preview.png'
    wf, bf = wolf_frames(), bandit_frames()
    rows = [
        [f for a in ('idle', 'walk', 'attack') for f in wf[('right', a)]],
        [f for d in ('down', 'up') for a in ('idle', 'attack') for f in wf[(d, a)]] + wf[('down', 'walk')][:2],
        [f for d in ('down', 'up', 'right') for f in bf[(d, 'idle')][:1] + bf[(d, 'walk')][:3]],
    ]
    cw = [47, 47, 25]; ch = [30, 30, 42]
    Wd = max(len(r) * c for r, c in zip(rows, cw)) + 4
    Ht = sum(ch) + 4
    big = np.zeros((Ht, Wd, 4), np.uint8); big[..., :3] = (42, 62, 44); big[..., 3] = 255
    y = 2
    for r, c, hh in zip(rows, cw, ch):
        for k, f in enumerate(r):
            h, w = f.shape[:2]; m = f[..., 3] > 0
            big[y:y + h, 2 + k * c:2 + k * c + w][m] = f[m]
        y += hh
    Image.fromarray(big).resize((big.shape[1] * 5, big.shape[0] * 5), Image.NEAREST).save(out_path)
    print('ok', out_path, big.shape)
