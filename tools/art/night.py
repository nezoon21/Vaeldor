"""Noc w stylu epic: ambient + punktowe swiatla z pasmami (pixel-art banding) + migotanie latarni (GIF)."""
import math, random
import numpy as np
from PIL import Image
import epic as E_
from epic import E, T, canvas, paste, shadow_ellipse, shadow_rect
from lib import BAYER4, save

GD, I, S = E['gold'], E['iron'], E['stone']

def lamp_post():
    w, h = 12, 34
    img = canvas(w, h)
    # podstawa
    for y in range(29, 34):
        for x in range(2, 10):
            img[y, x] = S[4] if x < 5 else S[3] if x < 8 else S[2]
    for x in range(2, 10): img[29, x] = S[5]; img[33, x] = S[1]
    # slup
    for y in range(10, 29):
        img[y, 5] = I[3]; img[y, 6] = I[2]
    # ramie i latarnia
    for x in range(3, 9): img[9, x] = I[2]
    for y in range(1, 9):
        for x in range(2, 10):
            edge = x in (2, 9) or y in (1, 8)
            img[y, x] = I[1] if edge else (GD[3] if y < 5 else GD[2])
    for x in range(3, 9): img[0, x] = I[2]
    img[0, 5] = I[3]; img[0, 6] = I[3]
    for y in range(2, 8): img[y, 5] = I[1]
    return img

def build(lit=True):
    """Kompozycja sceny bez gradingu + lista swiatel i maska emisyjna."""
    TW, TH = 20, 12
    corners = [[0] * (TW + 1) for _ in range(TH + 1)]
    def mark(a, b, c_, d):
        for cy in range(b, d + 1):
            for cx in range(a, c_ + 1): corners[cy][cx] = 1
    mark(0, 8, TW, 10); mark(6, 6, 7, 8); mark(14, 10, 15, TH)
    sc = canvas(TW * T, TH * T)
    grass = [E_.grass_tile(s) for s in (1, 2, 3, 4)]
    cache = {}
    for ty in range(TH):
        for tx in range(TW):
            c = (corners[ty][tx], corners[ty][tx + 1], corners[ty + 1][tx], corners[ty + 1][tx + 1])
            if c == (0, 0, 0, 0): tile = grass[(tx * 7 + ty * 13) % 4]
            else:
                k = (c, (tx * 5 + ty * 11) % 4)
                if k not in cache: cache[k] = E_.path_tile(c, 5 + k[1])
                tile = cache[k]
            sc[ty * T:(ty + 1) * T, tx * T:(tx + 1) * T] = tile
    emis = np.zeros(sc.shape[:2], bool)
    objs = []
    tav = E_.tavern()
    tx0, ty0 = 3 * T - 5, 96 - tav.shape[0]
    objs.append((96, tav, tx0, ty0, None, 'tav'))
    for bx, by, s in ((268, 92, 1), (300, 186, 2), (22, 186, 3), (214, 62, 4)):
        t = E_.tree(s); objs.append((by, t, bx - 24, by - t.shape[0] + 4, (bx + 4, by - 1, 15, 5), None))
    objs.append((100, E_.bush(3), 148, 84, (161, 100, 10, 3), None))
    objs.append((170, E_.bush(8, False), 60, 155, (73, 171, 10, 3), None))
    for rx, ry, s in ((206, 168, 4), (126, 176, 6), (300, 120, 7)):
        r = E_.rock(s); objs.append((ry, r, rx, ry - r.shape[0], (rx + 9, ry, 7, 2.5), None))
    lp = lamp_post()
    objs.append((134, lp, 196, 134 - lp.shape[0], (204, 134, 5, 2), 'lamp'))
    objs.append((150, E_.hero(), 112, 119, (121, 150, 6, 2), None))
    objs.sort(key=lambda o: o[0])
    shadow_rect(sc, 3 * T + 3, 96, 11 * T + 3, 99, .5, (16, 22, 36))
    shadow_rect(sc, 11 * T, 58, 11 * T + 3, 95, .5, (16, 22, 36))
    for o in objs:
        if o[4]: shadow_ellipse(sc, *o[4], strength=.4, tint=(16, 22, 36))
    warm = {tuple(GD[2]), tuple(GD[3])}
    for o in objs:
        img, x0, y0, tag = o[1], o[2], o[3], o[5]
        paste(sc, img, x0, y0)
        if tag in ('tav', 'lamp'):
            for y in range(img.shape[0]):
                for x in range(img.shape[1]):
                    if tuple(img[y, x]) in warm and 0 <= y0 + y < sc.shape[0] and 0 <= x0 + x < sc.shape[1]:
                        emis[y0 + y, x0 + x] = True
    # swiatla: (x, y, promien, sila)
    lights = [
        (202, 102, 62, 1.25),          # latarnia uliczna
        (tx0 + 5 + 3 * T - 6, ty0 + 14 + 46 + 13, 30, 0.9),   # latarnia przy drzwiach
        (tx0 + 5 + 24, ty0 + 14 + 46 + 14, 26, 0.7),          # okno lewe
        (tx0 + 5 + 8 * T - 24, ty0 + 14 + 46 + 14, 26, 0.7),  # okno prawe
    ]
    return sc, emis, lights

AMBIENT = np.array([0.24, 0.29, 0.52])
LCOL = np.array([1.55, 1.08, 0.55])

def light_frame(sc, emis, lights, flick=1.0, rflick=0):
    h, w = sc.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    acc = np.zeros((h, w))
    for i, (lx, ly, r, s) in enumerate(lights):
        f = flick if i < 2 else 1.0 + (flick - 1) * .3
        rr = r + (rflick if i < 2 else 0)
        d = np.sqrt((xx + .5 - lx) ** 2 + ((yy + .5 - ly) * 1.25) ** 2) / rr
        v = np.clip(1 - d, 0, 1) ** 1.6 * s * f
        acc += v
    # pasma: 5 poziomow z ditheringiem Bayera na granicach
    q = acc * 4
    base = np.floor(q)
    frac = q - base
    b = BAYER4[yy % 4, xx % 4]
    lvl = np.clip(base + (frac > b), 0, 6) / 4
    rgb = sc[:, :, :3].astype(float) / 255
    out = rgb * (AMBIENT + LCOL * lvl[..., None] * 0.85)
    out[emis] = rgb[emis] * 1.15 + 0.05
    # lekka poświata wokol zrodel
    out = np.clip(out, 0, 1)
    res = sc.copy()
    res[:, :, :3] = (out * 255).astype(np.uint8)
    # winieta nocna
    d = np.sqrt(((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2)
    v = np.clip((d - .65) * .6, 0, .45)
    res[:, :, :3] = (res[:, :, :3] * (1 - v[..., None]) + np.array([6, 6, 18]) * v[..., None]).astype(np.uint8)
    return res

if __name__ == '__main__':
    sc, emis, lights = build()
    still = light_frame(sc, emis, lights)
    save(still, '/home/claude/art/noc.png', 4)
    rnd = random.Random(3)
    frames = []
    for i in range(10):
        f = 1.0 + 0.09 * math.sin(i * 1.7) + rnd.uniform(-0.04, 0.04)
        fr = light_frame(sc, emis, lights, f, int(round(2 * math.sin(i * 1.3))))
        im = Image.fromarray(fr, 'RGBA').convert('RGB').resize((960, 576), Image.NEAREST)
        frames.append(im)
    frames[0].save('/home/claude/art/noc_migotanie.gif', save_all=True, append_images=frames[1:], duration=110, loop=0)
    print('ok')
