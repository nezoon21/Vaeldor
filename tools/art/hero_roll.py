"""Klatki uniku: A „przewrót” (skok w przód, zwinięta kulka rysowana w src/gfx/roll.js, wstanie z przysiadu) i B „ślizg” (niski wypad).
python3 tools/art/hero_roll.py -> assets/hero_roll.png + .json; ubrania i ciała: ONLY=roll export_gear.py"""
import json, os
import numpy as np
from PIL import Image
import hero as HR
from hero import Canvas, W, H
from hero import render        # export_gear podmienia render, więc jest nazwą modułu

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
NAMES = ('dive', 'rise', 'slide')


def side(name):
    c = Canvas()
    if name == 'dive':        # odbicie: tułów nisko i w przód, ręce przed siebie, tylna noga wyprostowana
        HR.body_side(c, 5, None, False, lean_px=5, arm=(12, 8.4), stance=(-5.0, 1.5), lifts=(2, 0), flare=2.5, sheath=True)
    elif name == 'rise':      # przyklęk z podparciem przed wstaniem
        HR.body_side(c, 6, None, False, lean_px=2, arm=(72, 8.6), stance=(-3.6, 3.2), sheath=True)
    else:                     # ślizg: głęboki wypad, tułów odchylony od kierunku, peleryna w tyle
        HR.body_side(c, 8, None, False, lean_px=-3, arm=(155, 8.0), stance=(-4.0, 7.5), lifts=(0, 1), flare=4.0, sheath=True)
    return render(c)


def front(name, back):
    c = Canvas()
    if name == 'dive':
        HR.body_front(c, 5, 0, 0, [(7, 1), (13, 3)], back, False, arm_pos=(19.5, 31), arm_pos_l=(4.5, 31), sheath=True)
    elif name == 'rise':
        HR.body_front(c, 6, 0, 0, [(6.5, 0), (13.5, 2)], back, False, arm_pos=(20, 33), arm_pos_l=(5, 29), sheath=True)
    else:
        HR.body_front(c, 8, 0, 0, [(5, 0), (15.5, 2)], back, True, arm_pos=(20, 32), arm_pos_l=(3, 27), sheath=True)
    return render(c)


def frames():
    return {(f, n): [side(n) if f == 'right' else front(n, f == 'up')] for f in ('right', 'down', 'up') for n in NAMES}


def export():
    imgs, meta = [], {}
    for i, ((f, n), v) in enumerate(frames().items()):
        imgs.append(v[0])
        meta.setdefault(f, {})[n] = i * W
    Image.fromarray(np.ascontiguousarray(np.concatenate(imgs, axis=1))).save(os.path.join(ROOT, 'assets', 'hero_roll.png'))
    json.dump({'w': W, 'h': H, 'image': 'hero_roll.png', 'frames': meta}, open(os.path.join(ROOT, 'assets', 'hero_roll.json'), 'w'), separators=(',', ':'))
    print('ok', len(imgs))


if __name__ == '__main__':
    export()
