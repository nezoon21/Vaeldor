"""Dodatkowe animacje bohatera (24x40): kucanie, skok, emotki (machanie, ukłon, wzruszenie, taniec), picie z bukłaka,
ogrzewanie dłoni, otrząsanie z deszczu oraz nakładka „śpiący w łóżku” (36x40, pod kolor łóżka z interior.py).
Te same bryły co hero.py (body_side / body_front z parametrami b, lean, arm, stance, lifts, arm_pos, arm_pos_l, sheath);
dłoń z body_side (c.hand) wyznacza bukłak. Lewy bok = odbicie prawego. Kierunek 'up' ma tylko kucanie, skok i otrząsanie.
Użycie: python3 hero_extra.py [plik.png] [skala]  (podgląd)  |  export_game.py woła frames() i sleep_frames()
"""
import math
import sys
import numpy as np
import hero as HR
from hero import Canvas, ellipsoid, capsule, render, W, H
from lib import ramp, clean_spikes

HR.MAT['flask'] = (ramp('#241812', '#44301f', '#6a4a2e', '#926a3e', '#b88c52'), 1, 4)
HR.MAT['cord'] = (HR.GLD, 1, 3)

FRAMES = {
    # nazwa: (czas klatki, pętla)
    'crouch': 0.5, 'crouch_walk': 0.2, 'jump': 0.1, 'wave': 0.16, 'bow': 0.22, 'shrug': 0.26, 'dance': 0.2,
    'salute': 0.3, 'clap': 0.14, 'cheer': 0.18, 'laugh': 0.16, 'toast': 0.3, 'threat': 0.12, 'touched': 0.4, 'point': 0.3, 'finger': 0.14,
    'drink': 0.3, 'warm': 0.45, 'shake': 0.07, 'stretch': 0.4, 'yawn': 0.4, 'cloak': 0.35, 'scratch': 0.2, 'kick': 0.25, 'pouch': 0.4, 'lean': 0.9,
}


# ---------------------------------------------------------------- pomocnicze
def side(b, ph=None, post=None, **kw):
    c = Canvas()
    HR.body_side(c, b, ph, **kw)
    if post:
        post(c)
    img = render(c)
    clean_spikes(img)
    return img


def front(b, al=0, ar=0, legs=((8, 0), (12, 0)), back=False, post=None, **kw):
    c = Canvas()
    HR.body_front(c, b, al, ar, list(legs), back, **kw)
    if post:
        post(c)
    img = render(c)
    clean_spikes(img)
    return img


def flask(c, N, Bt, z=6.6):
    """Bukłak: korpus od dna Bt do szyjki N, szyjka i złoty korek."""
    ux, uy = N[0] - Bt[0], N[1] - Bt[1]
    L = math.hypot(ux, uy) or 1
    ux, uy = ux / L, uy / L
    m, v = capsule(Bt[0], Bt[1], N[0] - ux * 1.2, N[1] - uy * 1.2, 2.1, 1.7)
    c.draw(m, 'flask', v, z)
    m, v = capsule(N[0] - ux * 1.4, N[1] - uy * 1.4, N[0], N[1], 1.0, .9)
    c.draw(m, 'flask', v, z + .01)
    m, v = ellipsoid(N[0] + ux * .5, N[1] + uy * .5, 1.0, 1.0)
    c.draw(m, 'cord', v, z + .02)
    px, py = -uy, ux                                    # sznur (pasek) przy dnie
    m, v = capsule(Bt[0] + ux * 1.3 - px * 1.6, Bt[1] + uy * 1.3 - py * 1.6, Bt[0] + ux * 1.3 + px * 1.6, Bt[1] + uy * 1.3 + py * 1.6, .5)
    c.draw(m, 'cord', v, z + .03)


def arm_to(hand, lean=0):
    sx, sy = 11.5 + lean, 18
    dx, dy = hand[0] - sx, (hand[1] - sy) / .9
    return (math.degrees(math.atan2(dy, dx)), math.hypot(dx, dy))


# ---------------------------------------------------------------- kucanie
def crouch_side(i, ph=None):
    b = 6 + (i % 2 if ph is None else 0)
    if ph is None:
        return side(b, None, lean_px=2, stance=(-2.2, 2.4), lifts=(0, 0))
    s, k = math.sin(ph), math.cos(ph)
    return side(6, ph, lean_px=2, stance=(-s * 2.0 - 1, s * 2.0 + 1.5), lifts=(max(0, k) * 1.4, max(0, -k) * 1.4))


def crouch_front(i, back, ph=None):
    b = 6 + (i % 2 if ph is None else 0)
    sh = 0 if ph is None else math.sin(ph) * 1.5
    return front(b, 0, 0, legs=((6.2 + sh * .3, max(0, sh) * .8), (13.8 + sh * .3, max(0, -sh) * .8)), back=back, sheath=True)


# ---------------------------------------------------------------- skok: 0 przysiad, 1 odbicie, 2 wznos, 3 szczyt, 4 opadanie, 5 lądowanie
def jump_side(k):
    if k in (0, 5):
        return side(5, None, lean_px=2, stance=(-2.2, 2.4), lifts=(0, 0), arm=(70, 7.5), sheath=True)
    if k == 1:
        return side(1, None, lean_px=1, stance=(-1.6, 1.8), lifts=(0, 0), arm=(-35, 8.4), sheath=True)
    if k == 2:
        return side(0, None, lean_px=1, stance=(-2.6, 2.4), lifts=(3, 4), arm=(-75, 8.4), sheath=True)
    if k == 3:
        return side(0, None, lean_px=0, stance=(-3.0, 3.4), lifts=(5, 6), arm=(-62, 8.2), sheath=True)
    return side(0, None, lean_px=0, stance=(-1.8, 2.4), lifts=(2, 3), arm=(-25, 8.2), sheath=True)


def jump_front(k, back):
    if k in (0, 5):
        return front(5, 0, 0, legs=((6.2, 0), (13.8, 0)), back=back, sheath=True)
    if k == 1:
        return front(1, 0, 0, legs=((8, 0), (12, 0)), back=back, arm_pos=(20.5, 24), arm_pos_l=(3.5, 24), sheath=True)
    lift = {2: (3, 4), 3: (5, 6), 4: (2, 3)}[k]
    up = {2: 12, 3: 10, 4: 18}[k]
    return front(0, 0, 0, legs=((8, lift[0]), (12, lift[1])), back=back, arm_pos=(21.5, up), arm_pos_l=(2.5, up), sheath=True)


# ---------------------------------------------------------------- emotki
def wave_side(k):
    hand = (18.6 + (0, 1.4, 0, -1.4)[k], 11.2 + (0, -.6, 0, -.6)[k])
    return side(0, None, arm=arm_to(hand), sheath=True)


def wave_front(k):
    return front(0, 0, 0, arm_pos=(20.6 + (0, 1.2, 0, -1.2)[k], 10.5 + (0, -.8, 0, -.8)[k]), sheath=True)


def bow_side(k):
    lean, b = ((1, 0), (2, 1), (4, 2), (4, 3), (3, 2), (1, 0))[k]
    return side(b, None, lean_px=lean, arm=(78 - lean * 6, 7.2), sheath=True)


def bow_front(k):
    b = (0, 1, 3, 4, 4, 2, 0)[k]
    return front(b, 0, 0, arm_pos=(14.6, 27 + b), arm_pos_l=(9.4, 27 + b), sheath=True)


def shrug_side(k):
    return side(0, None, arm=((-15, 8.2), (-22, 8.4), (-8, 8.0))[k], sheath=True)


def shrug_front(k):
    y = (24, 21.5, 21.5)[k]
    return front(0, 0, 0, arm_pos=(21.2, y), arm_pos_l=(2.8, y), sheath=True)


def dance_side(k):
    arms = (-80, -20, -70, 10)
    return side((0, 1, 0, 1)[k], None, lean_px=(0, 1, 0, -0)[k], stance=((-2.2, 2.4), (-1.0, 1.6), (-2.4, 2.0), (-1.0, 1.8))[k],
                lifts=((0, 3), (1, 0), (3, 0), (0, 1))[k], arm=(arms[k], 8.4), sheath=True)


def dance_front(k):
    ups = [(21.4, 10.5), (21.0, 26), (21.4, 26), (21.0, 26)]
    upl = [(2.6, 26), (3.0, 10.5), (2.6, 26), (3.0, 12)]
    ups[2] = (21.4, 11)
    lift = ((0, 3), (3, 0), (0, 3), (3, 0))[k]
    return front((0, 1, 0, 1)[k], 0, 0, legs=((8, lift[0]), (12, lift[1])), arm_pos=ups[k], arm_pos_l=upl[k], sheath=True)


# ---------------------------------------------------------------- emotki społeczne: salut, oklaski, okrzyk, śmiech, toast kuflem, groźba, wzruszenie, wskazanie
HR.MAT['foam'] = (ramp('#8a7a5a', '#b8a67a', '#dccb96', '#f0e4b8', '#fff6d8'), 1, 4)


def mug(c, C, z=6.6):
    """Drewniany kufel ze złotą obręczą i pianą; C = środek korpusu."""
    m, v = capsule(C[0], C[1] - 1.6, C[0], C[1] + 1.8, 2.3, 2.1)
    c.draw(m, 'flask', v, z)
    m, v = capsule(C[0] - 2.2, C[1] - 1.0, C[0] + 2.2, C[1] - 1.0, .45)
    c.draw(m, 'cord', v, z + .02)
    m, v = ellipsoid(C[0], C[1] - 2.6, 2.3, 1.2)
    c.draw(m, 'foam', v, z + .03)
    m, v = capsule(C[0] + 2.1, C[1] - .6, C[0] + 3.1, C[1] + .6, .55)
    c.draw(m, 'cord', v, z - .01)


def salute_side(k):
    hand = ((17.4, 15.0), (17.2, 11.2), (17.4, 11.0), (17.6, 17.0))[k]
    return side(0, None, lean_px=(0, 0, 0, 0)[k], arm=arm_to(hand), sheath=True)


def salute_front(k):
    pos = ((17.0, 15.0), (15.6, 9.2), (15.8, 9.0), (18.5, 17.0))[k]
    return front(0, 0, 0, arm_pos=pos, sheath=True)


def clap_side(k):
    hand = ((17.4, 18.6), (19.2, 17.8), (17.4, 18.6), (19.4, 18.0))[k]
    return side(0, None, arm=arm_to(hand), sheath=True)


def clap_front(k):
    o = (0, 1, 0, 1)[k]
    return front(0, 0, 0, arm_pos=(14.6 + o * 3, 19.5), arm_pos_l=(9.4 - o * 3, 19.5), sheath=True)


def cheer_side(k):
    return side((0, 1, 0, 1)[k], None, lean_px=(0, -1, 0, -1)[k], stance=(-2.0, 2.2), lifts=((0, 0), (2, 3), (0, 0), (2, 3))[k],
                arm=((-70, 8.4), (-95, 8.8), (-70, 8.4), (-100, 8.8))[k], sheath=True)


def cheer_front(k):
    up = (11, 7.5, 11, 8)[k]
    lift = ((0, 0), (2, 3), (0, 0), (3, 2))[k]
    return front((0, 1, 0, 1)[k], 0, 0, legs=((8, lift[0]), (12, lift[1])), arm_pos=(21.2, up), arm_pos_l=(2.8, up + (k % 2)), sheath=True)


def laugh_side(k):
    return side((0, 1, 0, 1)[k], None, lean_px=(-1, -1, 0, -1)[k], arm=arm_to((16.4, 21.2 - (k % 2) * .6)), sheath=True)


def laugh_front(k):
    b = (0, 1, 0, 1)[k]
    return front(b, 0, 0, arm_pos=(15.0, 21.0 + b), arm_pos_l=(9.0, 21.0 + b), sheath=True)


TS = [(17.6, 17.2), (18.4, 8.6), (19.0, 8.4), (16.6, 12.6), (17.6, 17.6)]


def toast_side(k):
    C = TS[k]
    return side(0, None, arm=arm_to((C[0] - .3, C[1] + 1.2)), sheath=True, post=lambda c: mug(c, C))


TF = [(16.4, 21.0), (19.6, 11.0), (20.2, 10.4), (15.0, 15.0), (16.4, 21.0)]


def toast_front(k):
    C = TF[k]
    return front(0, 0, 0, arm_pos=(C[0] + .4, C[1] + 1.4), sheath=True, post=lambda c: mug(c, C, 4.6))


def threat_side(k):
    hand = ((18.8, 12.6), (19.4, 11.2), (18.8, 12.8), (19.4, 11.4))[k]
    return side(0, None, lean_px=1, arm=arm_to(hand), sheath=True)


def threat_front(k):
    j = (0, 1, 0, 1)[k]
    return front(0, 0, 0, arm_pos=(20.4 + j * .8, 11.5 - j * 1.4), arm_pos_l=(8.6, 25), sheath=True)


def touched_side(k):
    hand = ((16.4, 19.6), (16.6, 13.4), (16.4, 19.6), (16.9, 12.4))[k]
    return side((0, 1, 0, 1)[k], None, lean_px=(0, 1, 0, 1)[k], arm=arm_to(hand), sheath=True)


def touched_front(k):
    b = (0, 1, 0, 1)[k]
    pos = ((14.6, 19.4), (14.4, 11.8), (14.6, 19.4), (13.8, 11.2))[k]
    return front(b, 0, 0, arm_pos=pos, sheath=True)


def point_side(k):
    return side(0, None, lean_px=(0, 1, 1)[k], arm=arm_to((20.6 + (0, 1.2, .6)[k], 16.4 - (0, .4, 0)[k])), sheath=True)


def point_front(k):
    return front(0, 0, 0, arm_pos=(22.0 + (0, 1, .5)[k], 17.0), sheath=True)



def finger(c, H, dx, dy, z=7.0):
    """Wyprostowany środkowy palec nad dłonią H (dx, dy = kierunek palca)."""
    m, v = capsule(H[0], H[1], H[0] + dx, H[1] + dy, 1.0, .85)
    c.draw(m, 'hand', v, z)


def finger_side(k):
    hand = ((19.0, 12.6), (19.4, 11.6), (19.0, 12.6), (19.6, 11.8))[k]
    return side(0, None, lean_px=1, arm=arm_to(hand), sheath=True, post=lambda c: finger(c, (hand[0] + .6, hand[1] - .6), .4, -3.2))


def finger_front(k):
    j = (0, 1, 0, 1)[k]
    pos = (20.8, 13.2 - j * 1.2)
    return front(0, 0, 0, arm_pos=pos, arm_pos_l=(8.6, 25), sheath=True, post=lambda c: finger(c, (pos[0], pos[1] - 1.4), 0, -3.4))


# ---------------------------------------------------------------- bukłak: 0 chwyt, 1 uniesienie, 2 do ust, 3 łyk, 4 do ust, 5 opuszczenie
DR_SIDE = [((17, 19.5), (17, 25.5)), ((16.8, 15.4), (19.6, 20.6)), ((16.7, 13.8), (19.8, 17.6)),
           ((16.5, 13.4), (20.8, 13.4)), ((16.7, 13.8), (19.8, 17.6)), ((17, 19.5), (17.2, 25.5))]


def drink_side(k):
    N, Bt = DR_SIDE[k]
    hand = (Bt[0] * .45 + N[0] * .55 + .4, Bt[1] * .45 + N[1] * .55)
    return side(0, None, arm=arm_to(hand), sheath=True, post=lambda c: flask(c, N, Bt))


DR_FRONT = [((12.8, 21), (16.6, 26)), ((12.6, 17), (16.6, 21)), ((12.4, 15.6), (17.2, 18.4)),
            ((12.3, 15.2), (18.6, 14)), ((12.4, 15.6), (17.2, 18.4)), ((12.8, 21), (16.6, 26))]


def drink_front(k):
    N, Bt = DR_FRONT[k]
    hand = (Bt[0] * .5 + N[0] * .5 + 1.2, Bt[1] * .5 + N[1] * .5)
    return front(0, 0, 0, arm_pos=hand, sheath=True, post=lambda c: flask(c, N, Bt, 4.6))


# ---------------------------------------------------------------- ogrzewanie dłoni
def warm_side(k):
    return side(k % 2 * 0, None, lean_px=1, arm=(-14 - k * 3, 8.6), sheath=True)


def warm_front(k, back=False):
    y = 22.8 + k * .8
    if back:
        return front(k, 0, 0, back=True, arm_pos=(19.2, y - 1), arm_pos_l=(4.8, y - 1), sheath=True)
    return front(0, 0, 0, arm_pos=(14.4, y), arm_pos_l=(9.6, y), sheath=True)


# ---------------------------------------------------------------- otrząsanie
def shake_side(k):
    return side(k % 2, None, lean_px=(1, -1)[k % 2], arm=((55, 7.6), (35, 8.2))[k % 2], sheath=True)


def shake_front(k, back=False):
    if back:
        return front(k % 2, 0, 0, back=True, legs=((8, 0), (12, 0)), arm_pos=(21 - k % 2, 27 - k % 2 * 2), arm_pos_l=(3 + k % 2, 27 - k % 2 * 2), sheath=True)
    return front(k % 2, 0, 0, arm_pos=(21 - k % 2, 27 - k % 2 * 2), arm_pos_l=(3 + k % 2, 27 - k % 2 * 2), sheath=True)


# ---------------------------------------------------------------- bezczynność (losowe animacje, gdy gracz stoi)
def sword(c, hand, z=6.6, front_view=False):
    """Miecz oparty ostrzem o ziemię: głowica nad dłonią, jelec, ostrze w dół do gruntu."""
    hx, hy = hand
    m, v = capsule(hx, hy - 3.2, hx, hy - 1.2, .8)
    c.draw(m, 'gold', v, z)
    m, v = capsule(hx - 2.4, hy + .6, hx + 2.4, hy + .6, .7)
    c.draw(m, 'gold', v, z + .01)
    m, v = capsule(hx, hy + 1.2, hx, 38.6, 1.0, .6)
    c.draw(m, 'iron', v, z - .01)


def stretch_side(k):
    arm = ((-20, 8.4), (-60, 9), (-88, 9.6), (-88, 9.6))[k]
    return side((0, 0, 0, 1)[k], None, lean_px=(0, 0, -1, -1)[k], arm=arm, sheath=True)


def stretch_front(k):
    up = (24, 14, 6, 6)[k]
    return front((0, 0, 0, 1)[k], 0, 0, arm_pos=(21.2 - (k > 1), up), arm_pos_l=(2.8 + (k > 1), up), sheath=True)


def yawn_side(k):
    hand = ((17.4, 21), (17.8, 15.6), (17.6, 14.6), (17.8, 15.6))[k]
    return side(0, None, arm=arm_to(hand), sheath=True)


def yawn_front(k):
    p = ((15.8, 22), (14.6, 16.6), (14.2, 15.8), (14.6, 16.6))[k]
    return front(0, 0, 0, arm_pos=p, sheath=True)


def cloak_side(k):
    hand = ((15.0, 22.4), (12.6, 20.2), (10.8, 19.2), (12.6, 20.2))[k]
    return side(0, None, arm=arm_to(hand), sheath=True)


def cloak_front(k):
    p = ((15.8, 22), (15.6, 18.8), (14.8, 18.0), (15.6, 18.8))[k]
    return front(0, 0, 0, arm_pos=p, sheath=True)


def scratch_side(k):
    hand = (18.4 + (0, .8, -.8, .8)[k], 8.2 + (0, .4, -.2, .6)[k])
    return side(0, None, arm=arm_to(hand), sheath=True)


def scratch_front(k):
    return front(0, 0, 0, arm_pos=(18.6 + (0, 1, -.6, 1)[k], 8.6 + (0, .5, -.3, .7)[k]), sheath=True)


def kick_side(k):
    st = ((-1.4, 2.2), (-2.4, -1.5), (-1.8, 4.8), (-1.6, 3.6), (-1.4, 2.2))[k]
    li = ((0, 0), (0, 2), (0, 1), (0, 0), (0, 0))[k]
    return side(k % 2 * 0, None, lean_px=(0, -1, 1, 1, 0)[k], stance=st, lifts=li, sheath=True)


def kick_front(k):
    lift = ((0, 0), (0, 3), (0, 1), (0, 1), (0, 0))[k]
    return front(0, 0, 0, legs=((8, lift[0]), (12 + (k in (2, 3)), lift[1])), sheath=True)


def pouch_side(k):
    hand = ((13.8, 26.4), (14.8, 26.6), (14.8, 27.2), (14.8, 26.6))[k]
    return side((0, 1, 1, 1)[k], None, lean_px=(0, 1, 1, 1)[k], arm=arm_to(hand), sheath=True)


def pouch_front(k):
    p = ((15.6, 26), (15.5, 27.6), (15.5, 28.4), (15.5, 27.6))[k]
    return front((0, 1, 1, 1)[k], 0, 0, arm_pos=p, sheath=True)


def lean_side(k):
    hand = (16.6, 25.2 + k * .0)
    return side(k, None, lean_px=1, stance=(-2.0, 2.2), lifts=(0, 0), arm=arm_to(hand), post=lambda c: sword(c, c.hand))


def lean_front(k):
    hand = (16.8, 24.6)
    return front(k, 0, 0, legs=((7, 0), (13, 0)), arm_pos=hand, post=lambda c: sword(c, hand))


def mirror(fr):
    return [np.ascontiguousarray(f[:, ::-1]) for f in fr]


def frames():
    out = {}

    def both(name, fr_right, fr_down, fr_up=None):
        out[('right', name)] = fr_right
        out[('left', name)] = mirror(fr_right)
        out[('down', name)] = fr_down
        if fr_up is not None:
            out[('up', name)] = fr_up
    both('crouch', [crouch_side(i) for i in range(2)], [crouch_front(i, False) for i in range(2)], [crouch_front(i, True) for i in range(2)])
    walk_ph = [i * math.pi / 2 + math.pi / 2 for i in range(4)]
    both('crouch_walk', [crouch_side(0, p) for p in walk_ph],
         [crouch_front(0, False, p) for p in walk_ph], [crouch_front(0, True, p) for p in walk_ph])
    both('jump', [jump_side(k) for k in range(6)], [jump_front(k, False) for k in range(6)], [jump_front(k, True) for k in range(6)])
    both('wave', [wave_side(k) for k in range(4)], [wave_front(k) for k in range(4)])
    both('bow', [bow_side(k) for k in range(6)], [bow_front(k) for k in range(7)])
    both('shrug', [shrug_side(k) for k in range(3)], [shrug_front(k) for k in range(3)])
    both('dance', [dance_side(k) for k in range(4)], [dance_front(k) for k in range(4)])
    for nm, fs, ff, n in (('salute', salute_side, salute_front, 4), ('clap', clap_side, clap_front, 4), ('cheer', cheer_side, cheer_front, 4), ('laugh', laugh_side, laugh_front, 4),
                          ('toast', toast_side, toast_front, 5), ('threat', threat_side, threat_front, 4), ('touched', touched_side, touched_front, 4), ('point', point_side, point_front, 3), ('finger', finger_side, finger_front, 4)):
        both(nm, [fs(k) for k in range(n)], [ff(k) for k in range(n)])
    both('drink', [drink_side(k) for k in range(6)], [drink_front(k) for k in range(6)])
    both('warm', [warm_side(k) for k in range(2)], [warm_front(k) for k in range(2)], [warm_front(k, True) for k in range(2)])
    both('shake', [shake_side(k) for k in range(2)], [shake_front(k) for k in range(2)], [shake_front(k, True) for k in range(2)])
    for nm, fs, ff, n in (('stretch', stretch_side, stretch_front, 4), ('yawn', yawn_side, yawn_front, 4), ('cloak', cloak_side, cloak_front, 4),
                          ('scratch', scratch_side, scratch_front, 4), ('kick', kick_side, kick_front, 5), ('pouch', pouch_side, pouch_front, 4), ('lean', lean_side, lean_front, 2)):
        both(nm, [fs(k) for k in range(n)], [ff(k) for k in range(n)])
    return out


# ---------------------------------------------------------------- śpiący w łóżku (nakładka 36x40 na lozko z interior.bed / farm_bed)
def sleep_frames(w=36, h=40, blanket=None):
    """Głowa na poduszce, garb kołdry z pola wysokości (barki, tułów, nogi, stopy), oddech unosi klatkę. Paleta jak interior.bed()."""
    import interior as IN
    from lib import BAYER4
    CL = blanket or IN.CLOTH
    CR = IN.B.CREAM
    SK, HA = HR.SKIN, HR.HAIR
    yy, xx = np.mgrid[0:h, 0:w]
    px, py = xx + .5, yy + .5

    def q(rmp, v, lo, hi, x, y, dith=True):
        f = lo + max(0.0, min(1.0, v)) * (hi - lo)
        i = int(math.floor(f))
        if dith and f - i > BAYER4[y % 4, x % 4] * .9 + .05 and i < hi:
            i += 1
        elif not dith and f - i > .55 and i < hi:
            i += 1
        return rmp[max(lo, min(hi, i))]

    def bump(cx, cy, rx, ry, hgt):
        d = ((px - cx) / rx) ** 2 + ((py - cy) / ry) ** 2
        return np.where(d < 1, hgt * np.sqrt(np.clip(1 - d, 0, 1)), 0.0)

    out = []
    for br in range(2):
        img = np.zeros((h, w, 4), np.uint8)
        # wgłębienie poduszki pod głową
        # głowa (twarzą ku górze), włosy z kosmykami nad czołem i po bokach
        hc = (18.0, 16.0)
        for y, x in zip(*np.where(((px - hc[0]) / 4.3) ** 2 + ((py - hc[1]) / 4.5) ** 2 <= 1)):
            dx, dy = (px[y, x] - hc[0]) / 4.3, (py[y, x] - hc[1]) / 4.5
            nz = math.sqrt(max(0, 1 - dx * dx - dy * dy))
            v = .5 + .5 * (-.55 * dx - .75 * dy + .38 * nz) * .9
            img[y, x] = q(SK, v, 2, 4, x, y, False)
        for y, x in zip(*np.where(((px - hc[0]) / 4.9) ** 2 + ((py - (hc[1] - .9)) / 4.8) ** 2 <= 1)):
            if py[y, x] < hc[1] - 2.4 + abs(px[y, x] - 18) * .34 or abs(px[y, x] - 18) > 3.9:
                dx = (px[y, x] - 18) / 4.9
                img[y, x] = q(HA, .55 - dx * .25 + (13 - py[y, x]) * .06, 1, 4, x, y, False)
        for ex in (16, 19):                                    # zamknięte oczy, usta
            img[16, ex] = SK[1]; img[16, ex + 1] = SK[1]
        img[18, 18] = SK[1]; img[18, 19] = SK[1]
        # pole wysokości kołdry
        lift = .5 * br
        hf = np.maximum.reduce([
            bump(18, 22.4 - lift * .4, 10.2, 3.4, 2.2 + lift),       # barki
            bump(18, 26.0 - lift * .4, 7.4, 4.2, 2.6 + lift * 1.3),  # klatka i brzuch
            bump(18, 29.4, 6.6, 3.8, 2.0),                           # biodra i uda
            bump(14.4, 31.2, 2.7, 2.6, 2.3),                         # stopy
            bump(21.6, 31.2, 2.7, 2.6, 2.3),
        ])
        mask = hf > .3
        for y, x in zip(*np.where(mask)):
            v = .5 + hf[y, x] * .1 - (x - 18) * .028 - (y - 24) * .02
            idx = 2 if v < .52 else 3 if v < .68 else 4
            right = x + 1 >= w or not mask[y, x + 1]
            below = y + 1 >= h or not mask[y + 1, x]
            left = x == 0 or not mask[y, x - 1]
            above = y == 0 or not mask[y - 1, x]
            if below or (right and v < .9):
                idx = 1
            elif above or left:
                idx = 4
            img[y, x] = CL[min(idx, len(CL) - 1)]
        for fy in (27, 30):                                     # fałdy kołdry
            for x in range(13, 24):
                if mask[fy, x] and (x + fy) % 3:
                    img[fy, x] = CL[2]
        # jasna krawędź kołdry pod szyją i brzeg odgiętej pościeli
        for x in range(9, 28):
            col = hf[:, x]
            ys = np.where(col > .35)[0]
            if len(ys):
                y0 = ys[0]
                if abs(x - 18) < 9.4 and y0 < 24:
                    img[y0, x] = CL[min(4, len(CL) - 1)]
        fold = (py >= 19.0 - lift * .5) & (py < 20.9 - lift * .5) & (((px - 18) / 7.0) ** 2 + ((py - 20.3 + lift * .5) / 1.9) ** 2 <= 1)
        for y, x in zip(*np.where(fold)):
            img[y, x] = CR[3] if py[y, x] < 19.9 - lift * .5 else CR[2]
        # cień pod mułem i na łóżku obok
        out.append(img)
    return out


if __name__ == '__main__':
    from PIL import Image
    fr = frames()
    rows = []
    for name in ('finger', 'salute', 'clap', 'cheer', 'laugh', 'toast', 'threat', 'touched', 'point', 'wave'):
        for d in ('down', 'up', 'right'):
            if (d, name) in fr:
                rows.append((f'{name} {d}', fr[(d, name)]))
    cols = max(len(r[1]) for r in rows)
    pad = 4
    img = np.zeros(((H + pad) * len(rows), (W + pad) * cols, 4), np.uint8)
    img[..., :3] = (44, 30, 32); img[..., 3] = 255
    for r, (_, row) in enumerate(rows):
        for i, f in enumerate(row):
            m = f[..., 3] > 0
            img[r * (H + pad) + 2:r * (H + pad) + 2 + H, 2 + i * (W + pad):2 + i * (W + pad) + W][m] = f[m]
    out = sys.argv[1] if len(sys.argv) > 1 else 'extra_preview.png'
    sc = int(sys.argv[2]) if len(sys.argv) > 2 else 4
    Image.fromarray(img).resize((img.shape[1] * sc, img.shape[0] * sc), Image.NEAREST).save(out)
    sl = sleep_frames()
    s2 = np.concatenate([f for f in sl], axis=1)
    bg = np.zeros_like(s2); bg[..., :3] = (44, 30, 32); bg[..., 3] = 255
    m = s2[..., 3] > 0; bg[m] = s2[m]
    Image.fromarray(bg).resize((bg.shape[1] * 8, bg.shape[0] * 8), Image.NEAREST).save(out.replace('.png', '_sleep.png'))
    print('ok', out, img.shape, len(rows))
