"""Makieta: latarnie z rogu w uzyciu (dom, kij przy sciezce, beczka). python3 props_scene.py wyjscie.png"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import layout_plan as LP
from propkit import *
import props_horn as H, props_horn_v2 as V

R = '/Users/antoni/Documents/vaeldor/assets/sprites/'
Wd, Ht, SC = 224, 144, 5
GY = 128


def A(a): return Image.fromarray(a)


def pole_lantern():
    """Kij z hakiem i mala latarnia-puszka."""
    im = np.zeros((52, 20, 4), np.uint8)
    vshade(im, 2, 5, 4, 52, W, 1, 4)
    for y in range(10, 50, 6):
        px(im, 3, y, W[1])
    fill(im, 2, 2, 13, 5, W[3]); fill(im, 2, 2, 13, 3, W[5]); fill(im, 2, 4, 13, 5, W[1])
    finish(im, W[0], W[4])
    t = V.horn_bell(0)
    for y in range(t.shape[0]):
        for x in range(t.shape[1]):
            if t[y, x, 3] and y + 4 < 52:
                im[y + 4, x + 6] = t[y, x]
    return im


def scene(night):
    g = LP.ground(Wd, Ht, lambda x, y: 70 < x < 158 and y > 100 or (x > 160 and 118 < y < 144)).convert('RGBA')
    house = Image.open(R + ('house_night.png' if night else 'house.png')).convert('RGBA')
    hx, hy = 52, GY - house.height
    g.alpha_composite(house, (hx, hy))
    layers = []
    glow = []
    # 1) latarnia drewniana na wysiegniku przy rogu domu
    ax, ay = hx + 116, hy + 70                                   # slup naroznika
    br = np.zeros((16, 20, 4), np.uint8)
    fill(br, 0, 2, 15, 4, I[3]); fill(br, 0, 2, 15, 3, I[4]); fill(br, 0, 3, 15, 4, I[1])
    for k in range(6):
        px(br, 1 + k, 4 + k, I[3]); px(br, 2 + k, 4 + k, I[1])
    fill(br, 0, 0, 3, 14, I[3]) if False else None
    for y in range(1, 12):
        px(br, 0, y, I[4]); px(br, 1, y, I[3]); px(br, 2, y, I[1])
    finish(br, I[0], I[4])
    g.alpha_composite(A(br), (ax - 2, ay - 4))
    l2 = A(V.horn_classic(0))
    lx = ax - 2 + 14 - l2.width // 2 + 1
    g.alpha_composite(l2, (lx, ay - 4 + 4 - 2 + 0))
    glow.append((lx + 5, ay + 8, 30))
    # 2) kij ze puszka przy sciezce
    pl = A(pole_lantern())
    px_, py_ = 206, GY + 12
    g.alpha_composite(pl, (px_ - 3, py_ - 52))
    glow.append((px_ + 8, py_ - 52 + 14, 30))
    # 3) beczka z przenosna latarnia
    bar = Image.open(R + 'barrel.png').convert('RGBA')
    bpx, bpy = 28, GY + 4
    g.alpha_composite(bar, (bpx - bar.width // 2, bpy - bar.height))
    hx3 = A(V.horn_cage(0))
    g.alpha_composite(hx3, (bpx - hx3.width // 2, bpy - bar.height - hx3.height + 3))
    glow.append((bpx, bpy - bar.height - 6, 26))
    arr = np.array(g).astype(float)
    if night:
        yy, xx = np.mgrid[0:Ht, 0:Wd]
        arr[..., :3] *= np.array([.34, .38, .6])
        gl = np.zeros((Ht, Wd))
        for (x, y, r) in glow:
            gl += np.clip(1 - np.sqrt((xx - x) ** 2 + (yy - y) ** 2) / r, 0, 1) ** 1.6
        arr[..., :3] += np.clip(gl, 0, 1.2)[..., None] * np.array([255, 185, 90]) * .55
        # latarnie i okna zostaja jasne (emisyjne)
        em = (arr[..., 0] > 195) & (arr[..., 1] > 140) & (arr[..., 2] < 140)
        base = np.array(g).astype(float)
        arr[em] = base[em]
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).convert('RGB').resize((Wd * SC, Ht * SC), Image.NEAREST)


d, n = scene(False), scene(True)
out = Image.new('RGB', (d.width * 2 + 30, d.height), (18, 14, 22))
out.paste(d, (0, 0)); out.paste(n, (d.width + 30, 0))
out.save(sys.argv[1])
