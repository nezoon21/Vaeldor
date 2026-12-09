"""Nocna makieta swiatel: python3 props_night.py wyjscie.png  (A gorny rzad, B dolny)."""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import props_a as A, props_b as B
from props_mock import grass

F = ImageFont.truetype('/System/Library/Fonts/Supplemental/Georgia.ttf', 13)
SC = 5


def row(items, W=300, H=96, seed=4):
    g = np.array(grass(W, H, seed)).astype(float)
    g[..., :3] *= np.array([.28, .34, .55])
    glow = np.zeros((H, W, 3))
    yy, xx = np.mgrid[0:H, 0:W]
    spr = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    n = len(items)
    for i, (fn, fx, fy, r) in enumerate(items):
        im = fn(i)
        x0 = int((i + .5) * W / n - im.shape[1] / 2); y0 = H - 8 - im.shape[0]
        # cien pod spodem
        spr.alpha_composite(Image.fromarray(im), (x0, y0))
        d = np.sqrt((xx - (x0 + fx)) ** 2 + (yy - (y0 + fy)) ** 2)
        k = np.clip(1 - d / r, 0, 1) ** 1.6
        glow += k[..., None] * np.array([255, 190, 90]) * .9
    base = np.array(Image.fromarray(g.astype(np.uint8), 'RGBA'))[..., :3].astype(float)
    # swiecace obiekty lekko doswietlone, reszta ciemniejsza
    s = np.array(spr).astype(float)
    a = s[..., 3:4] / 255
    s_rgb = s[..., :3] * np.array([.42, .45, .62])
    base = base * (1 - a) + s_rgb * a
    base = base + glow * (1 - .35 * a) * .55
    # emisyjne piksele (gold) zostaja jasne
    em = (a[..., 0] > 0) & (s[..., 0] > 190) & (s[..., 1] > 130) & (s[..., 2] < 120)
    base[em] = s[..., :3][em]
    return Image.fromarray(np.clip(base, 0, 255).astype(np.uint8)).resize((W * SC, H * SC), Image.NEAREST)


a = row([(lambda f: A.a_torch_post(f), 7, 9, 46), (lambda f: A.a_oil_lamp(f), 20, 13, 38), (lambda f: A.a_horn_lantern(f), 13, 19, 42), (lambda f: A.a_fire_ring(f), 13, 8, 56)])
b = row([(lambda f: B.b_iron_lamp(f), 11, 14, 56), (lambda f: B.b_stone_brazier(f), 12, 6, 62), (lambda f: B.b_chain_cup(f), 14, 10, 50), (lambda f: B.b_gauntlet_torch(f), 8, 3, 44)])
out = Image.new('RGB', (a.width, a.height * 2 + 70), (18, 14, 22))
d = ImageDraw.Draw(out)
d.text((10, 6), 'A  Ludowe rzemioslo: pochodnia na palu, kaganek na wysiegniku, latarnia z rogu, palenisko', font=F, fill=(235, 215, 150))
out.paste(a, (0, 30))
d.text((10, a.height + 38), 'B  Kute zelazo i kamien: gotycka latarnia, kamienny kosz ogniowy, trojnog z czara, kinkiet z rekawica', font=F, fill=(235, 215, 150))
out.paste(b, (0, a.height + 62))
out.save(sys.argv[1])
