"""Test migotania: 4 warianty na scenie z wieloma latarniami + pomiar 'migotliwosci'."""
import math, random
import numpy as np
from PIL import Image, ImageDraw
import night as N
from lib import BAYER4

sc, emis, _ = N.build()
lp = N.lamp_post()
# dodatkowe latarnie wzdluz traktu
lamps = [(202, 134), (40, 134), (120, 134), (284, 134), (250, 176), (160, 176)]
from lib import paste
for (x, y) in lamps[1:]:
    paste(sc, lp, x - 6, y - lp.shape[0])
    for yy in range(lp.shape[0]):
        for xx in range(lp.shape[1]):
            if tuple(lp[yy, xx]) in {tuple(N.GD[2]), tuple(N.GD[3])}:
                emis[y - lp.shape[0] + yy, x - 6 + xx] = True
lights = [(x, y - 32, 58, 1.15) for x, y in lamps]
h, w = sc.shape[:2]
yy, xx = np.mgrid[0:h, 0:w]
contrib = []
for (lx, ly, r, s) in lights:
    d = np.sqrt((xx + .5 - lx) ** 2 + ((yy + .5 - ly) * 1.25) ** 2) / r
    contrib.append(np.clip(1 - d, 0, 1) ** 1.6 * s)
contrib = np.array(contrib)
rgb0 = sc[:, :, :3].astype(float) / 255
B = BAYER4[yy % 4, xx % 4]

def bands(acc):
    q = acc * 4; base = np.floor(q)
    return np.clip(base + ((q - base) > B), 0, 6) / 4

def render(flicks, radius_shift=None, mode='full'):
    if mode == 'full':           # wariant A: kazda latarnia zmienia jasnosc i zasieg -> pasma sie przesuwaja
        acc = np.zeros((h, w))
        for i, (lx, ly, r, s) in enumerate(lights):
            rr = r + (radius_shift[i] if radius_shift else 0)
            d = np.sqrt((xx + .5 - lx) ** 2 + ((yy + .5 - ly) * 1.25) ** 2) / rr
            acc += np.clip(1 - d, 0, 1) ** 1.6 * s * flicks[i]
        lvl = bands(acc); tint = 1.0
    else:                        # stale pasma; zmienia sie tylko barwa plamy (C: wcale)
        lvl = bands(contrib.sum(0))
        tot = contrib.sum(0) + 1e-9
        tint = (contrib * np.array(flicks)[:, None, None]).sum(0) / tot if mode == 'tint' else np.ones((h, w))
        tint = np.where(contrib.sum(0) > 0, tint, 1.0)
    out = rgb0 * (N.AMBIENT + N.LCOL * (lvl * (tint if np.ndim(tint) else tint))[..., None] * .85)
    fl = np.ones((h, w))
    for i, (x, y) in enumerate(lamps):
        fl[max(0, y - 40):y, max(0, x - 8):x + 8] = flicks[i]
    out[emis] = rgb0[emis] * (1.0 + (fl[emis] - 1) * 2.5)[:, None] + .05
    return (np.clip(out, 0, 1) * 255).astype(np.uint8)

rnd = random.Random(1)
F = 16
ph = [rnd.random() * math.tau for _ in lamps]
variants = {
    'A obecny': lambda t: (render([1 + .09 * math.sin(t * 1.7) + rnd.uniform(-.04, .04)] * len(lamps),
                                  [int(round(2 * math.sin(t * 1.3)))] * len(lamps), 'full')),
    'B subtelny': lambda t: render([1 + .03 * math.sin(t * math.tau / F + ph[i]) for i in range(len(lamps))], None, 'full'),
    'C tylko plomien': lambda t: render([1 + .06 * math.sin(t * math.tau / F * 2 + ph[i]) for i in range(len(lamps))], None, 'static'),
    'D plomien + barwa': lambda t: render([1 + .035 * math.sin(t * math.tau / F + ph[i]) for i in range(len(lamps))], None, 'tint'),
}
results = {}
panels = {k: [] for k in variants}
for k, fn in variants.items():
    prev = None; changed = []; lum = []
    for t in range(F):
        fr = fn(t)
        panels[k].append(fr)
        if prev is not None:
            diff = np.abs(fr.astype(int) - prev.astype(int)).sum(2)
            changed.append((diff > 6).mean() * 100)
            lum.append(diff.mean() / 3)
        prev = fr
    results[k] = (np.mean(changed), np.mean(lum))

frames = []
for t in range(F):
    canvas = Image.new('RGB', (w * 2 * 2 + 12, (h * 2 + 22) * 2), (10, 10, 20))
    d = ImageDraw.Draw(canvas)
    for i, k in enumerate(variants):
        im = Image.fromarray(panels[k][t]).resize((w * 2, h * 2), Image.NEAREST)
        ox, oy = (i % 2) * (w * 2 + 12), (i // 2) * (h * 2 + 22)
        canvas.paste(im, (ox, oy + 20))
        ch, lu = results[k]
        d.text((ox + 6, oy + 4), f'{k}   zmienione piksele/klatke: {ch:.1f}%', fill=(240, 220, 180))
    frames.append(canvas)
frames[0].save('/home/claude/art/test_swiatla.gif', save_all=True, append_images=frames[1:], duration=120, loop=0)
for k, (ch, lu) in results.items():
    print(f'{k:22s} piksele zmienione/klatke {ch:5.1f}%   srednia zmiana jasnosci {lu:5.2f}')
