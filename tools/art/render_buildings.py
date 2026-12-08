"""Arkusz podgladu architektury (agent A): dzien i noc na trawie, skala x3."""
import sys
import numpy as np
from PIL import Image, ImageDraw
import epic
import night
import buildings as B
from lib import canvas, paste, shadow_rect

T = 16
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/art/review/A_budynki.png'
SCALE = 3
GAP = 16
ROW_H = 10 * T


def row(lit):
    items = [(n, f(lit)) for n, f in B.ALL]
    extra = [('tree', epic.tree(1)), ('hero', epic.hero())]
    wtot = sum(im.shape[1] for _, im in items) + GAP * (len(items) + 1) + 80
    wtot = (wtot + T - 1) // T * T
    sc = canvas(wtot, ROW_H)
    g = [epic.grass_tile(s) for s in (1, 2, 3, 4)]
    for ty in range(ROW_H // T):
        for tx in range(wtot // T):
            sc[ty * T:(ty + 1) * T, tx * T:(tx + 1) * T] = g[(tx * 7 + ty * 13) % 4]
    base_y = ROW_H - 12
    x = GAP
    emis = np.zeros(sc.shape[:2], bool)
    lights = []
    labels = []
    placed = []
    for n, im in items:
        x = (x + T - 1) // T * T
        bx = x + 0
        y0 = base_y - im.shape[0]
        placed.append((n, im, bx, y0))
        labels.append((n, bx))
        x += im.shape[1] + GAP
    # cienie rzucane (scena, nie sprite)
    for n, im, bx, y0 in placed:
        a = im[:, :, 3] > 0
        cols = np.where(a[-1])[0]
        if len(cols):
            shadow_rect(sc, bx + cols.min() + 3, base_y, bx + cols.max() + 3, base_y + 3, .5, (16, 22, 36))
    for n, im, bx, y0 in placed:
        paste(sc, im, bx, y0)
        if lit:
            m, ls = B.emissive_lights(im, bx, y0)
            ys, xs = np.where(m)
            emis[ys + y0, xs + bx] = True
            lights += ls
    tr = extra[0][1]
    paste(sc, tr, x, base_y - tr.shape[0] + 4)
    he = extra[1][1]
    paste(sc, he, x + 54, base_y - he.shape[0])
    if lit:
        out = night.light_frame(sc, emis, lights)
    else:
        out = epic.grade(sc)
    return out, labels


def main():
    d, lab = row(False)
    n, _ = row(True)
    w = max(d.shape[1], n.shape[1])
    pad = 14
    sheet = Image.new('RGB', (w * SCALE, (d.shape[0] + n.shape[0]) * SCALE + pad * 2), (18, 16, 28))
    for k, img in enumerate((d, n)):
        im = Image.fromarray(img, 'RGBA').convert('RGB').resize((img.shape[1] * SCALE, img.shape[0] * SCALE), Image.NEAREST)
        sheet.paste(im, (0, k * (d.shape[0] * SCALE + pad) + pad))
    dr = ImageDraw.Draw(sheet)
    for k in range(2):
        for name, bx in lab:
            dr.text((bx * SCALE + 2, k * (d.shape[0] * SCALE + pad) + 1), name + (' (noc)' if k else ''), fill=(230, 220, 190))
    sheet.save(OUT)
    # zblizenia x4 do krytyki
    for img, tag in ((d, 'dzien'), (n, 'noc')):
        Image.fromarray(img).convert('RGB').resize((img.shape[1] * 4, img.shape[0] * 4), Image.NEAREST).save(
            OUT.replace('.png', f'_{tag}_x4.png'))
    print(sheet.size)


if __name__ == '__main__':
    main()
