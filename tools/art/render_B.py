"""Arkusz podgladu agenta B: natura + rekwizyty na trawie, x4, z podpisami."""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import epic, nature as N, props as P
from lib import canvas, paste, shadow_ellipse

SC = 4
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/art/review/B_natura.png'

def fence_run():
    img = canvas(16 * 6, 16 * 5)
    paste(img, P.fence_post(north=True), 64, 64)
    for i in range(4):
        paste(img, P.fence_h(), i * 16, 0)
    paste(img, P.fence_corner(), 64, 0)
    for j in range(1, 4):
        paste(img, P.fence_v(), 64, j * 16)
    return img

rows = [
    [('epic.tree (wzor)', epic.tree(1)), ('oak 0', N.oak(0)), ('oak 1', N.oak(1)), ('oak 2', N.oak(2)),
     ('pine 0', N.pine(0)), ('pine 1', N.pine(1)), ('birch 0', N.birch(0)), ('birch 1', N.birch(1)), ('dead', N.dead_tree(0)), ('dead 1', N.dead_tree(1))],
    [('bush', N.bush(0)), ('bush+ber', N.bush(1, True)), ('bush 2', N.bush(2)), ('rock s', N.rock('small', 1)),
     ('rock m', N.rock('medium', 2)), ('rock l', N.rock('large', 3)), ('boulder', N.boulder(0)),
     ('stump', N.stump(0)), ('log', N.log(0))],
    [('grass0', N.tall_grass(0)), ('grass1', N.tall_grass(1)), ('grass2', N.tall_grass(2)),
     ('mush0', N.mushrooms(0)), ('mush1', N.mushrooms(1)), ('mush2', N.mushrooms(2)),
     ('fl r', N.flowers('r', 0)), ('fl y', N.flowers('y', 1)), ('fl w', N.flowers('w', 2)), ('fl b', N.flowers('b', 3))],
    [('fence', fence_run()), ('barrel', P.barrel()), ('crate', P.crate()), ('sack', P.sack()),
     ('barrels', P.barrel_stack()), ('well', P.well())],
    [('lamp f0', P.lamp_post(0)), ('lamp f1', P.lamp_post(1)), ('lamp f2', P.lamp_post(2)),
     ('night.lamp', __import__('night').lamp_post()), ('signpost', P.signpost()), ('cart', P.cart())],
]
NOSHADOW = {'fence', 'grass0', 'grass1', 'grass2', 'fl r', 'fl y', 'fl w', 'fl b'}
PAD, LAB = 8, 10
W = 500
layout, y = [], 4
for row in rows:
    x = PAD; rh = max(s.shape[0] for _, s in row)
    for name, spr in row:
        layout.append((name, spr, x, y + rh - spr.shape[0]))
        x += spr.shape[1] + PAD
    y += rh + LAB + 4
H = ((y + 15) // 16) * 16
Wt = ((W + 15) // 16) * 16
bg = canvas(Wt, H)
tiles = [epic.grass_tile(s) for s in (1, 2, 3, 4)]
for ty in range(H // 16):
    for tx in range(Wt // 16):
        bg[ty*16:(ty+1)*16, tx*16:(tx+1)*16] = tiles[(tx * 7 + ty * 13) % 4]
for name, spr, x, yy in layout:
    if name not in NOSHADOW:
        w_ = spr.shape[1]
        bg_cx = x + w_ / 2 + 2
        a = spr[:, :, 3] > 0
        xs = np.where(a[-3:].any(axis=0))[0]
        rx = max(4, (xs.max() - xs.min()) / 2 + 2) if len(xs) else w_ / 3
        shadow_ellipse(bg, bg_cx, yy + spr.shape[0] - 1, rx, max(2, rx / 3), strength=.4, tint=(16, 22, 36))
    paste(bg, spr, x, yy)
im = Image.fromarray(bg, 'RGBA').convert('RGB').resize((Wt * SC, H * SC), Image.NEAREST)
d = ImageDraw.Draw(im)
try:
    font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 14)
except Exception:
    font = ImageFont.load_default()
for name, spr, x, yy in layout:
    tx, ty = x * SC, (yy + spr.shape[0] + 1) * SC
    d.text((tx + 1, ty + 1), name, fill=(0, 0, 0), font=font)
    d.text((tx, ty), name, fill=(255, 240, 200), font=font)
im.save(OUT)
Image.fromarray(bg, 'RGBA').save(OUT.replace('.png', '_1x.png'))
print('ok', im.size)
