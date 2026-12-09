"""Arkusz podgladu rekwizytow: python3 props_mock.py A|B wyjscie.png [skala]  (nic nie dotyka gry)."""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import epic

FONT = ImageFont.truetype('/System/Library/Fonts/Supplemental/Georgia.ttf', 13)
FONT_B = ImageFont.truetype('/System/Library/Fonts/Supplemental/Georgia Bold.ttf', 15)


def grass(w, h, seed=2):
    g = Image.new('RGBA', (w, h))
    for ty in range(0, h, 16):
        for tx in range(0, w, 16):
            t = epic.grass_tile(seed + (tx // 16) * 3 + (ty // 16) * 7 % 5)
            g.paste(Image.fromarray(t), (tx, ty))
    return g


def sheet(mod, out, scale=3):
    cats = mod.ALL
    pad = 14
    rows = []
    for cat, d in cats.items():
        ims = [(n, Image.fromarray(f())) for n, f in d.items()]
        rows.append((cat, ims))
    rowh = [max(im.height for _, im in ims) * scale + 40 for _, ims in rows]
    width = max(sum(max(im.width*scale,90)+28 for _,im in ims) for _,ims in rows)+60
    H = sum(rowh) + 40
    S = Image.new('RGBA', (width, H), (22, 18, 28, 255))
    dr = ImageDraw.Draw(S)
    y = 14
    for (cat, ims), rh in zip(rows, rowh):
        dr.text((14, y), cat, font=FONT_B, fill=(230, 200, 130))
        strip = grass(width - 28, rh - 22, 3).resize((width - 28, rh - 22))
        S.alpha_composite(strip, (14, y + 22))
        x = 30
        for n, im in ims:
            big = im.resize((im.width * scale, im.height * scale), Image.NEAREST)
            sh = Image.new('RGBA', big.size, (0, 0, 0, 0))
            yy = y + 22 + rh - 22 - 24 - big.height
            # prosty cien pod spodem
            d2 = ImageDraw.Draw(S)
            d2.ellipse((x - 2, yy + big.height - 8, x + big.width + 2, yy + big.height + 8), fill=(20, 18, 40, 255)) if False else None
            S.alpha_composite(big, (x, yy))
            dr.text((x, y + rh - 14), n.split('_', 1)[1], font=FONT, fill=(235, 225, 200))
            x += max(big.width, 90) + 28
        y += rh
    S.convert('RGB').save(out)


if __name__ == '__main__':
    which = sys.argv[1]
    mod = __import__('props_' + which.lower())
    sheet(mod, sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 3)
