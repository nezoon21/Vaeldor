"""Moduly plotow (koncowki slupkow, furtki) i eksport zestawow do concept/props/export/{wioska_A,miasto_B}/ (nie rusza assets)."""
import os, inspect
import numpy as np
from PIL import Image
from propkit import *
import props_a as A, props_b as B


def end_post(tile, w):
    """Koncowka plotu = lewy slupek kafelka."""
    return tile[:, :w].copy()


def gate_picket():
    t = A.a_fence_picket()
    g = canvas(32, 24)
    g[:, 0:4] = t[:, 0:4]
    for k in range(2):
        g[:, 4 + k * 12:16 + k * 12] = t[:, 4:16]
    g[:, 28:32] = t[:, 0:4]
    for x in range(4, 28):                                       # zastrzal po przekatnej
        y = 19 - int((x - 4) * 11 / 23)
        for d in range(2):
            if 0 <= y + d < 24:
                g[y + d, x] = W[2] if d else W[3]
    for y in (10, 17):                                           # zawiasy i zasuwa
        fill(g, 4, y, 8, y + 2, I[3]); px(g, 4, y, I[4])
    fill(g, 25, 12, 28, 14, I[3]); px(g, 25, 12, I[4]); px(g, 24, 13, I[2])
    selective_outline(g, g[..., 3] > 0, W[0], W[5])
    return g


def gate_iron():
    t = B.b_fence_iron()
    g = canvas(32, 26)
    g[:, 0:6] = t[:, 0:6]
    for k in range(2):
        g[:, 6 + k * 10:16 + k * 10] = t[:, 6:16]
    g[:, 26:32] = t[:, 0:6]
    for (cx, cy) in ((16, 15),):                                 # zamek i krag ozdobny
        for dx, dy in ((-2, 0), (-1, -2), (0, -3), (1, -2), (2, 0), (1, 2), (0, 3), (-1, 2)):
            px(g, cx + dx, cy + dy, I[4] if dx < 0 else I[2])
        fill(g, cx - 1, cy - 1, cx + 1, cy + 2, G[1]); px(g, cx - 1, cy - 1, G[2]); px(g, cx, cy + 1, PITCH[0])
    return g


MODS = {'a_fence_picket_end': lambda: end_post(A.a_fence_picket(), 4), 'a_fence_buck_end': lambda: end_post(A.a_fence_buck(), 4),
        'a_gate_picket': gate_picket,
        'b_fence_iron_end': lambda: end_post(B.b_fence_iron(), 6), 'b_fence_stonecap_end': lambda: end_post(B.b_fence_stonecap(), 7),
        'b_fence_chain_end': lambda: end_post(B.b_fence_chain(), 6), 'b_gate_iron': gate_iron}


def export(root):
    for mod, sub, mods in ((A, 'wioska_A', {k: v for k, v in MODS.items() if k.startswith('a_')}), (B, 'miasto_B', {k: v for k, v in MODS.items() if k.startswith('b_')})):
        d = os.path.join(root, sub)
        os.makedirs(d, exist_ok=True)
        n = 0
        for cat, items in mod.ALL.items():
            for name, fn in items.items():
                if 'frame' in inspect.signature(fn).parameters:
                    for f in range(4):
                        Image.fromarray(fn(f)).save(os.path.join(d, f'{name}_f{f}.png')); n += 1
                else:
                    Image.fromarray(fn()).save(os.path.join(d, f'{name}.png')); n += 1
        for name, fn in mods.items():
            Image.fromarray(fn()).save(os.path.join(d, f'{name}.png')); n += 1
        print(sub, n, 'plikow')


if __name__ == '__main__':
    export('../../concept/props/export')
    # arkusz modulow
    from props_mock import grass
    ims = [(n, Image.fromarray(f())) for n, f in MODS.items()]
    S = 6
    W_ = sum(im.width * S + 24 for _, im in ims) + 20
    out = Image.new('RGBA', (W_, 24 * S + 30), (22, 18, 28, 255))
    out.alpha_composite(grass(W_ - 20, 24 * S, 3).resize((W_ - 20, 24 * S)), (10, 20))
    x = 20
    for n, im in ims:
        big = im.resize((im.width * S, im.height * S), Image.NEAREST)
        out.alpha_composite(big, (x, 20 + 24 * S - big.height - 6)); x += big.width + 24
    out.convert('RGB').save('../../concept/props/moduly_plotow.png')
