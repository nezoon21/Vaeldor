"""Klatki ataku bohatera (24x40): zamach w 8 fazach x 2 kierunki ciecia (z gory / z dolu) + gard, dla widokow: bok (prawo), przod (dol), tyl (gora).
Lewy bok = odbicie prawego. Ciezar: antycypacja (przysiad, tulow w tyl, peleryna opada), cios (wypad, noga do przodu, peleryna lopocze),
wybrzmienie, powrot. Reka wedruje po luku zamachu (te same katy co angleAt w combat_fx.js, luk miecza), a poza dloni jest eksportowana
w manifescie (hands), zeby bron i smuga w grze wychodzily z dloni.
Uzycie: python3 hero_attack.py [plik.png] (podglad)  |  export_game.py wola sheet()
"""
import math
import sys
import numpy as np
import hero as HR
from hero import Canvas, render, W, H

PS = [0.06, 0.16, 0.24, 0.32, 0.42, 0.52, 0.66, 0.85]     # fazy zamachu (p), jak w combat_fx.swingPose
ARC = (-85.0, 75.0)                                        # luk miecza (WEAPONS.sword.arc)
ARM = 8.2


def swing_pose(p):
    if p < 0.24:
        u = p / 0.24
        return -5 * u, -2 * u, 1.4 * u
    if p < 0.52:
        u = (p - 0.24) / 0.28
        e = 1 - (1 - u) ** 3
        return -5 + 11.5 * e, -2 + 7 * e, 1.4 * (1 - e)
    u = min(1.0, (p - 0.52) / 0.3)
    return 6.5 * (1 - u * u), 5 * (1 - u), 0.0


def rel_angle(p, sign):
    a0, a1 = (ARC[0], ARC[1]) if sign > 0 else (ARC[1], ARC[0])
    back = a0 - math.copysign(16, a1 - a0)
    if p < 0.24:
        return a0 + (back - a0) * (p / 0.24)
    if p < 0.52:
        u = (p - 0.24) / 0.28
        return back + (a1 - back) * (1 - (1 - u) ** 3)
    return a1


def pose_frame(facing, lean, shift, drop, rel, guard=False):
    """Zwraca (obraz RGBA 24x40, dlon (x, y))."""
    c = Canvas()
    b = int(round(drop))
    if facing == 'right':
        near = 2 + shift * .5
        far = -2 - abs(shift) * .3
        if guard:
            near, far = 2.4, -2.0
        HR.body_side(c, b, None, False, lean_px=lean * .7, arm=(rel, 6.6 if guard else ARM), stance=(far, near), flare=max(0, shift) * .5)
        hand = c.hand
    else:
        back = facing == 'up'
        sx, sy = 17.4, 18 + b
        th = math.radians((270 if back else 90) + rel)
        L = 6.2 if guard else ARM
        hx, hy = sx + L * math.cos(th), sy + L * math.sin(th) * .9
        hx = max(2.0, min(21.5, hx)); hy = max(8.0, min(33.0, hy))
        wide = 1.5 + max(0, shift) * .35
        legs = [(8 - wide * .6, 0), (12 + wide * .6, 0)]
        HR.body_front(c, b, 0, 0, legs, back, False, arm_pos=(hx, hy))
        hand = (hx, hy)
    return render(c), hand


def frames():
    """{(kierunek, wariant): [(img, dlon)]}; wariant: 1 = z gory, -1 = z dołu, 'guard'."""
    out = {}
    for f in ('right', 'down', 'up'):
        for sign in (1, -1):
            lst = []
            for p in PS:
                lean, shift, drop = swing_pose(p)
                lst.append(pose_frame(f, lean, shift, drop, rel_angle(p, sign)))
            out[(f, sign)] = lst
        out[(f, 'guard')] = [pose_frame(f, -1.5, -1, .6, -50, guard=True)]
    return out


def sheet(fr):
    keys = [(f, v) for f in ('right', 'down', 'up') for v in (1, -1, 'guard')]
    cols = 8 + 8 + 1
    img = np.zeros((H * 3, W * cols, 4), np.uint8)
    meta = {}
    for r, f in enumerate(('right', 'down', 'up')):
        col = 0
        meta[f] = {'y': r * H, 'cols': {}}
        for v in (1, -1, 'guard'):
            hands = []
            for i, (im, hand) in enumerate(fr[(f, v)]):
                img[r * H:(r + 1) * H, (col + i) * W:(col + i + 1) * W] = im
                hands.append([round(float(hand[0]), 2), round(float(hand[1]), 2)])
            meta[f]['cols'][str(v)] = {'x': col * W, 'n': len(fr[(f, v)]), 'hands': hands}
            col += len(fr[(f, v)])
    return img, meta


if __name__ == '__main__':
    from PIL import Image
    fr = frames()
    img, meta = sheet(fr)
    bg = np.zeros_like(img); bg[..., :3] = (42, 62, 44); bg[..., 3] = 255
    m = img[..., 3] > 0
    bg[m] = img[m]
    out = sys.argv[1] if len(sys.argv) > 1 else 'attack_preview.png'
    Image.fromarray(bg).resize((bg.shape[1] * 5, bg.shape[0] * 5), Image.NEAREST).save(out)
    print('ok', out)
