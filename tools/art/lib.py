"""Biblioteka do proceduralnego pixel artu Vaeldoru.

Zasady stylu:
- swiatlo zawsze z lewej-gory,
- rampy kolorow z przesunieciem barwy (cienie w strone fioletu/blekitu, swiatla w strone zolci),
- obrys w najciemniejszym kolorze rampy materialu, nie czarny,
- dithering Bayera tylko na przejsciach miedzy poziomami jasnosci.
"""
import math
import random
import numpy as np
from PIL import Image

def hx(h):
    h = h.lstrip('#')
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), 255)

def ramp(*hexes):
    return [hx(h) for h in hexes]

R = {
    'grass':   ramp('#1d3a33', '#2a5340', '#4d7f43', '#5a8f47', '#6a9d4f', '#86b35a', '#b2d277'),
    'dirt':    ramp('#3d2a2e', '#5c3f37', '#8e6a48', '#a27a55', '#b08660', '#c29a6b', '#d8d0c4'),
    'stone':   ramp('#26222f', '#403a4a', '#5e5866', '#827b86', '#a7a0a4', '#cbc5bd', '#ebe6da'),
    'wood':    ramp('#2a1a20', '#45282a', '#643a30', '#86513a', '#a86d48', '#c78d5e'),
    'plaster': ramp('#5a4650', '#86705f', '#ad9677', '#cdb892', '#e3d2ac', '#f3e6c6'),
    'roof':    ramp('#2e1424', '#4d1c2b', '#732933', '#9c3a3a', '#bd5243', '#d6714f', '#ec9a68'),
    'leaf':    ramp('#152a2c', '#1e3b33', '#2e5e3f', '#43824c', '#7db357', '#a8cf6a', '#d2e88a'),
    'bark':    ramp('#23161c', '#3a2524', '#56352b', '#744a36', '#946446'),
    'skin':    ramp('#4a2630', '#7d3f3c', '#b5674f', '#dc9470', '#f2c098'),
    'hair':    ramp('#1c1218', '#33202a', '#523234', '#734a3e', '#94654c', '#b4845c'),
    'cloth':   ramp('#1a1638', '#2a2862', '#3a4594', '#4a66be', '#6a8ada', '#9ab6ee'),
    'pants':   ramp('#1a1726', '#2e2a40', '#47425e', '#625c7c'),
    'leather': ramp('#1e1418', '#38242a', '#573830', '#7a523c', '#9c6c4c'),
    'glass':   ramp('#1a2440', '#2a4470', '#3f6ea0', '#6aa2cc', '#a8d4ec', '#e8f6ff'),
    'iron':    ramp('#18161e', '#2c2a36', '#4a4858', '#6e6e80'),
    'gold':    ramp('#5a3414', '#9a6020', '#d89a30', '#f6d466'),
    'shadow':  ramp('#1d1a33'),
    'flower_r': ramp('#5c1830', '#a02c3c', '#e04a4a', '#ff8a6a'),
    'flower_y': ramp('#7a4a10', '#c88a20', '#f2c440', '#fff0a0'),
    'flower_w': ramp('#6a6a8a', '#b8bcd8', '#eef0ff', '#ffffff'),
    'flower_b': ramp('#20206a', '#3a46b0', '#6a86ea', '#a8c4ff'),
}

BAYER4 = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0
LIGHT = np.array([-0.55, -0.75, 0.38])
LIGHT = LIGHT / np.linalg.norm(LIGHT)


def canvas(w, h):
    return np.zeros((h, w, 4), dtype=np.uint8)


def put(img, x, y, c):
    h, w = img.shape[:2]
    if 0 <= x < w and 0 <= y < h and c is not None:
        if len(c) == 4 and c[3] < 255:
            a = c[3] / 255.0
            base = img[y, x].astype(float)
            out = base[:3] * (1 - a) + np.array(c[:3]) * a
            img[y, x, :3] = out.astype(np.uint8)
            img[y, x, 3] = max(img[y, x, 3], c[3])
        else:
            img[y, x] = c


def dither_pick(rmp, v, x, y, lo=0, hi=None):
    """v w [0,1] -> kolor z rampy, z ditheringiem miedzy sasiednimi poziomami."""
    hi = len(rmp) - 1 if hi is None else hi
    f = lo + max(0.0, min(1.0, v)) * (hi - lo)
    i = int(math.floor(f))
    frac = f - i
    if frac > BAYER4[y % 4, x % 4] and i < hi:
        i += 1
    return rmp[max(lo, min(hi, i))]


def tile_noise(w, h, seed, octaves=((1, 1.0), (2, 0.5), (4, 0.25))):
    """Szum okresowy (bez szwow przy kafelkowaniu), wartosci 0..1."""
    rnd = random.Random(seed)
    yy, xx = np.mgrid[0:h, 0:w]
    out = np.zeros((h, w))
    total = 0
    for freq, amp in octaves:
        for _ in range(3):
            fx, fy = rnd.randint(-freq, freq), rnd.randint(-freq, freq)
            if fx == 0 and fy == 0:
                fx = freq
            ph = rnd.random() * math.tau
            out += amp * np.sin(math.tau * (fx * xx / w + fy * yy / h) + ph)
            total += amp
    out = out / total
    return (out - out.min()) / (out.max() - out.min() + 1e-9)


def outline(img, color_fn, sides=(-1, 0, 1)):
    """Dodaje obrys wokol nieprzezroczystych pikseli. color_fn(x, y) -> kolor."""
    h, w = img.shape[:2]
    alpha = img[:, :, 3] > 0
    out = img.copy()
    for y in range(h):
        for x in range(w):
            if alpha[y, x]:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < w and 0 <= ny < h and alpha[ny, nx]:
                    out[y, x] = color_fn(x, y)
                    break
    return out


def inner_outline(img, mask, color):
    """Zamienia brzegowe piksele maski na kolor obrysu (obrys wewnatrz ksztaltu)."""
    h, w = mask.shape
    for y in range(h):
        for x in range(w):
            if not mask[y, x]:
                continue
            edge = False
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if not (0 <= nx < w and 0 <= ny < h) or not mask[ny, nx]:
                    edge = True
                    break
            if edge:
                img[y, x] = color


def paste(dst, src, ox, oy):
    """Nakladanie z przezroczystoscia (alfa 0/255 albo polprzezroczyste cienie)."""
    sh, sw = src.shape[:2]
    for y in range(sh):
        for x in range(sw):
            c = src[y, x]
            if c[3] == 0:
                continue
            put(dst, ox + x, oy + y, tuple(int(v) for v in c))


def shadow_ellipse(dst, cx, cy, rx, ry, strength=0.34, tint=(29, 26, 51)):
    h, w = dst.shape[:2]
    for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
        for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
            if not (0 <= x < w and 0 <= y < h):
                continue
            d = ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2
            if d <= 1:
                a = strength
                base = dst[y, x, :3].astype(float)
                dst[y, x, :3] = (base * (1 - a) + np.array(tint) * a).astype(np.uint8)


def char_sprite(rows, cmap):
    h, w = len(rows), len(rows[0])
    img = canvas(w, h)
    for y, row in enumerate(rows):
        assert len(row) == w, f'wiersz {y} ma {len(row)} znakow zamiast {w}: {row!r}'
        for x, ch in enumerate(row):
            if ch != '.':
                img[y, x] = cmap[ch]
    return img


def save(img, path, scale=1):
    im = Image.fromarray(img, 'RGBA')
    if scale != 1:
        im = im.resize((im.width * scale, im.height * scale), Image.NEAREST)
    im.save(path)


def shadow_rect(dst, x0, y0, x1, y1, strength=0.34, tint=(29, 26, 51)):
    h, w = dst.shape[:2]
    for y in range(max(0, y0), min(h, y1 + 1)):
        for x in range(max(0, x0), min(w, x1 + 1)):
            base = dst[y, x, :3].astype(float)
            dst[y, x, :3] = (base * (1 - strength) + np.array(tint) * strength).astype(np.uint8)


def quant_pick(rmp, v, lo=0, hi=None):
    """Bez ditheringu: twarde poziomy jasnosci."""
    hi = len(rmp) - 1 if hi is None else hi
    i = int(round(lo + max(0.0, min(1.0, v)) * (hi - lo)))
    return rmp[max(lo, min(hi, i))]


def selective_outline(img, mask, dark, light):
    """Obrys z ciemnym kolorem po stronie cienia (prawo/dol) i jasniejszym po stronie swiatla."""
    h, w = mask.shape
    out = img.copy()
    for y in range(h):
        for x in range(w):
            if not mask[y, x]:
                continue
            for dx, dy in ((1, 0), (0, 1), (-1, 0), (0, -1)):
                nx, ny = x + dx, y + dy
                if not (0 <= nx < w and 0 <= ny < h) or not mask[ny, nx]:
                    out[y, x] = dark if (dx > 0 or dy > 0) else light
                    break
    img[:] = out


def multiply_rect(dst, x0, y0, x1, y1, color, strength):
    shadow_rect(dst, x0, y0, x1, y1, strength, color[:3])


def clean_spikes(img):
    """Usuwa samotne piksele brzegu (mniej niz 2 sasiadow), zeby nie bylo 'wloskow'."""
    h, w = img.shape[:2]
    a = img[:, :, 3] > 0
    for y in range(h):
        for x in range(w):
            if a[y, x]:
                n = sum(1 for dx, dy in ((1,0),(-1,0),(0,1),(0,-1))
                        if 0 <= x+dx < w and 0 <= y+dy < h and a[y+dy, x+dx])
                if n < 2:
                    img[y, x] = 0
