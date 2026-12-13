"""Pozy ultów włóczni (skok, zamach, rzut, lądowanie, wyrwanie) z tego samego szkieletu co walka dużych mieczy.
Prawo/dół/góra (lewo = odbicie). python3 tools/art/hero_spear.py -> assets/hero_spear.png + .json; ubrania: ONLY=spear export_gear.py"""
import json, math, os
import numpy as np
from PIL import Image
import hero as HR
from hero import Canvas, W
from hero import render        # export_gear podmienia HG.render-owy odpowiednik: hero_spear.render

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))


def P(hand, lean=0, drop=0, legs=(-2, 2), lifts=(0, 0), flare=0):
    return dict(hand=hand, lean=lean, drop=drop, legs=legs, lifts=lifts, flare=flare)


# kolejność = indeksy w src/gfx/ult_spear.js (stała POSE)
POSES = {
    'ready':   P((15, 24), lean=1, drop=2, legs=(-4, 4)),
    'coil':    P((8, 28), lean=4, drop=6, legs=(-5, 5), flare=1),
    'launch':  P((13, 18), lean=2, drop=-1, legs=(-4, 2), lifts=(1, 4), flare=2),
    'rise':    P((5, 14), lean=0, drop=0, legs=(-3, 3), lifts=(6, 3), flare=4),
    'wind':    P((3, 11), lean=-3, drop=0, legs=(-5, 3), lifts=(3, 7), flare=4),
    'wind2':   P((1, 14), lean=-5, drop=1, legs=(-6, 2), lifts=(4, 8), flare=5),
    'release': P((22, 10), lean=3, drop=0, legs=(-4, 4), lifts=(6, 2), flare=3),
    'follow':  P((23, 24), lean=5, drop=1, legs=(-3, 4), lifts=(7, 4), flare=5),
    'fall':    P((18, 14), lean=1, drop=0, legs=(-4, 4), lifts=(3, 3), flare=6),
    'land':    P((19, 31), lean=5, drop=7, legs=(-6, 6), flare=3),
    'recover': P((17, 27), lean=3, drop=4, legs=(-5, 5), flare=1),
    'grip':    P((18, 21), lean=4, drop=3, legs=(-4, 5)),
    'strain':  P((17, 23), lean=1, drop=5, legs=(-6, 5), flare=1),
    'rip':     P((4, 9), lean=-4, drop=0, legs=(-5, 4), flare=4),
    'settle':  P((17, 21), lean=0, drop=1, legs=(-3, 3), flare=1),
    'tuck':    P((14, 20), lean=3, drop=2, legs=(-1, 3), lifts=(9, 10), flare=2),
}


def body(k, facing):
    hx, hy = k['hand']
    c = Canvas()
    b = int(k['drop'])
    if facing == 'right':
        sx, sy = 11.5 + k['lean'], 18 + b
        a = math.degrees(math.atan2((hy - sy) / .9, hx - sx))
        h2 = (max(2, hx - 2), min(34, hy + 1))
        HR.body_side(c, b, None, False, lean_px=k['lean'], arm=(a, math.hypot(hx - sx, (hy - sy) / .9)), stance=k['legs'],
                     lifts=k['lifts'], flare=k['flare'], arm2=h2 if hy > 18 else None, arm_z=9.5 if hy < 18 else 6)
    else:
        down = facing == 'down'
        fw = hx - 12                                    # wysunięcie dłoni przed postać -> w dół (przód) albo w górę ekranu
        hand = (21.5 if hy < 18 else 16, max(8, min(32, hy + (.3 if down else -.3) * fw)))
        wide = abs(k['legs'][1] - k['legs'][0]) * .5
        other = (2.5, max(12, min(24, hy + 6))) if hy < 18 else (12, hand[1] + 1)     # druga ręka: w powietrzu dla równowagi, nisko na drzewcu
        HR.body_front(c, b, 0, 0, [(10 - wide, k['lifts'][0]), (10 + wide, k['lifts'][1])], facing == 'up', False, arm_pos=hand, arm_pos_l=other, up_z=10)
        hx, hy = hand
    return render(c), [round(hx, 1), round(hy, 1)]


def keys():
    for f in ('right', 'down', 'up'):
        for n, k in POSES.items():
            yield (f, n), k


def frames():
    return {key: [body(k, key[0])[0]] for key, k in keys()}


def export():
    imgs, meta = [], {}
    for n, ((f, name), k) in enumerate(keys()):
        img, hand = body(k, f)
        imgs.append(img)
        meta.setdefault(f, []).append(dict(n=name, fx=n * W, hand=hand))
    Image.fromarray(np.ascontiguousarray(np.concatenate(imgs, axis=1))).save(os.path.join(ROOT, 'assets', 'hero_spear.png'))
    json.dump({'w': W, 'h': imgs[0].shape[0], 'image': 'hero_spear.png', 'dirs': meta}, open(os.path.join(ROOT, 'assets', 'hero_spear.json'), 'w'), separators=(',', ':'))
    print('ok', len(imgs), 'klatek')


if __name__ == '__main__':
    export()
