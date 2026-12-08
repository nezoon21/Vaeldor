"""Podglad wnetrza tawerny z assets/ (bez przegladarki): python3 tav_preview.py wyjscie.png [skala] [x0 y0 x1 y1]
Sitters: lista (sprite_png, kolumna_klatki, x, y) dokladana przez wolajacego (import tav_preview as TP; TP.render(extra))."""
import json, os, sys
import numpy as np
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
A = os.path.join(ROOT, 'assets')


def render(extra=(), crop=None, scale=4, out='tav.png', dim=0.0):
    man = json.load(open(os.path.join(A, 'manifest.json')))
    mp = json.load(open(os.path.join(ROOT, 'data', 'maps', 'tavern_interior.json')))
    T = 16
    W, H = mp['w'] * T, mp['h'] * T
    img = Image.new('RGBA', (W, H), (20, 14, 16, 255))
    tiles = Image.open(os.path.join(A, 'tiles.png')).convert('RGBA')
    tm = man['tiles']
    for y, row in enumerate(mp['ground']):
        for x, ch in enumerate(row):
            fl = tm['wall'][0] if mp['legend'][ch] == 'wall' else tm['floor'][(x * 7 + y * 3) % 4]
            img.alpha_composite(tiles.crop((fl[0], fl[1], fl[0] + T, fl[1] + T)), (x * T, y * T))
    items = []
    def spr(name, x, y, deco=False):
        d = man['sprites'][name]
        im = Image.open(os.path.join(A, d['frames'][0])).convert('RGBA')
        items.append((y if not deco else -1, im, x - d['foot'][0], y - d['foot'][1]))
    for o in mp['decor']: spr(o['sprite'], *o['at'], deco=True)
    for o in mp['objects']: spr(o['sprite'], *o['at'])
    for (im, x, y, fy) in extra: items.append((fy, im, x, y))
    items.sort(key=lambda t: t[0])
    for _, im, x, y in items: img.alpha_composite(im, (int(x), int(y)))
    if dim:
        ov = Image.new('RGBA', img.size, (14, 10, 30, int(255 * dim))); img = Image.alpha_composite(img, ov)
    if crop: img = img.crop(crop)
    img.resize((img.width * scale, img.height * scale), Image.NEAREST).save(out)
    return out


if __name__ == '__main__':
    print(render(out=sys.argv[1] if len(sys.argv) > 1 else 'tav.png', scale=int(sys.argv[2]) if len(sys.argv) > 2 else 4))
