"""Zlozona scena testowa domu farmera (statyczny podglad bez serwera): data/maps/farm_interior.json + sprite'y z assets + Pell.
Uzycie: python3 farm_scene.py wyjscie.png [cook|repair|count|idle|sleep] [sezon 0-3] [skala]. Swiatlo przyblizone."""
import json, os, sys
import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
A = os.path.join(ROOT, 'assets')
man = json.load(open(os.path.join(A, 'manifest.json')))
mp = json.load(open(os.path.join(ROOT, 'data/maps/farm_interior.json')))
T = 16


def load(rel): return np.array(Image.open(os.path.join(A, rel)).convert('RGBA'))


tiles = load('tiles.png')
W, H = mp['w'] * T, mp['h'] * T
img = np.zeros((H, W, 4), np.uint8); img[..., 3] = 255
for y in range(mp['h']):
    for x in range(mp['w']):
        k = mp['legend'][mp['ground'][y][x]]
        if k == 'wall': sx, sy = man['tiles']['wall'][0]
        else: sx, sy = man['tiles']['farm'][(x * 7 + y * 13) % 4]
        img[y*T:(y+1)*T, x*T:(x+1)*T] = tiles[sy:sy+T, sx:sx+T]


def paste(im, x, y, base=None):
    base = img if base is None else base
    h, w = im.shape[:2]
    x0, y0 = max(0, x), max(0, y)
    x1, y1 = min(base.shape[1], x + w), min(base.shape[0], y + h)
    if x1 <= x0 or y1 <= y0: return
    s = im[y0 - y:y1 - y, x0 - x:x1 - x]
    m = s[..., 3] > 0
    base[y0:y1, x0:x1][m] = s[m]


def sprite(name, frame=0, night=False):
    d = man['sprites'][name]
    if night and 'night' in d: return load(d['night']), d
    return load(d['frames'][frame % len(d['frames'])]), d


state = sys.argv[2] if len(sys.argv) > 2 else 'cook'
season = int(sys.argv[3]) if len(sys.argv) > 3 else 2
scale = int(sys.argv[4]) if len(sys.argv) > 4 else 3
frames = {'farm_stove': 1, 'harvest_crate': season, 'farm_bed': 1 if state == 'sleep' else 0, 'dog_sleep': 0}
for dd in mp['decor']:
    im, d = sprite(dd['sprite'], frames.get(dd['sprite'], 0)); paste(im, dd['at'][0] - d['foot'][0], dd['at'][1] - d['foot'][1])
items = []
for o in mp['objects']:
    im, d = sprite(o['sprite'], frames.get(o['sprite'], 0), night=True)
    items.append((o['at'][1], o['at'][0], im, o['at'][0] - d['foot'][0], o['at'][1] - d['foot'][1]))
POS = {'cook': (104, 88, 'cook', 1), 'repair': (176, 88, 'repair', 2), 'count': (80, 146, 'count', 1), 'idle': (80, 146, 'idle', 0)}
if state in POS:
    bx, by, anim, fi = POS[state]
    sheet = load('npc_farmer.png'); nd = man['npcs']['farmer']
    lst = nd['anims']['down'][anim]; ox, oy = lst[fi % len(lst)]
    items.append((by, bx, sheet[oy:oy+nd['h'], ox:ox+nd['w']], bx - nd['foot'][0], by - nd['foot'][1]))
items.sort(key=lambda t: (t[0], t[1]))
for fy, fx, im, x, y in items: paste(im, x, y)
# swiatlo: lekkie przyciemnienie + cieple plamy
dark = img.astype(np.float32); dark[..., :3] *= 0.72
yy, xx = np.mgrid[0:H, 0:W]
for lx, ly, r, s in mp['indoor']['lights']:
    d2 = ((xx - lx) ** 2 + ((yy - ly) * 1.25) ** 2) / (r * r)
    k = np.clip(1 - d2, 0, 1) * s
    dark[..., 0] += k * 60; dark[..., 1] += k * 36; dark[..., 2] += k * 6
out = np.clip(dark, 0, 255).astype(np.uint8)
Image.fromarray(out).resize((W * scale, H * scale), Image.NEAREST).save(sys.argv[1])
print('ok')
