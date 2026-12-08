"""Zlozona scena testowa kuzni (statyczny podglad bez serwera): mapa data/maps/forge_interior.json + sprite'y z assets + Brogan.
Uzycie: python3 forge_scene.py wyjscie.png [hammer|bellows|quench|grind|counter]. Swiatlo przyblizone (przyciemnienie + cieple plamy)."""
import json, os, sys
import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
A = os.path.join(ROOT, 'assets')
man = json.load(open(os.path.join(A, 'manifest.json')))
mp = json.load(open(os.path.join(ROOT, 'data/maps/forge_interior.json')))
T = 16


def load(rel): return np.array(Image.open(os.path.join(A, rel)).convert('RGBA'))


tiles = load('tiles.png')
W, H = mp['w'] * T, mp['h'] * T
img = np.zeros((H, W, 4), np.uint8); img[..., 3] = 255
for y in range(mp['h']):
    for x in range(mp['w']):
        k = mp['legend'][mp['ground'][y][x]]
        if k == 'wall': sx, sy = man['tiles']['wall'][0]
        else: sx, sy = man['tiles']['forge'][(x * 7 + y * 13) % 4]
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


state = sys.argv[2] if len(sys.argv) > 2 else 'hammer'
frames = {'hearth': 5 if state == 'bellows' else 1, 'anvil': 1 if state == 'hammer' else 0, 'bellows': 2 if state == 'bellows' else 1, 'grindstone': 1 if state == 'grind' else 0}
for dd in mp['decor']:
    im, d = sprite(dd['sprite']); paste(im, dd['at'][0] - d['foot'][0], dd['at'][1] - d['foot'][1])
items = []
for o in mp['objects']:
    im, d = sprite(o['sprite'], frames.get(o['sprite'], 0), night=True)
    items.append((o['at'][1], o['at'][0], im, o['at'][0] - d['foot'][0], o['at'][1] - d['foot'][1]))
POS = {'hammer': (200, 121, 'hammer', 2), 'bellows': (176, 95, 'bellows', 2), 'quench': (136, 119, 'quench', 1), 'grind': (40, 129, 'grind', 1), 'counter': (96, 166, 'inspect', 1)}
bx, by, anim, fi = POS[state]
sheet = load('npc_smith.png'); nd = man['npcs']['smith']
lst = nd['anims']['down'][anim]; ox, oy = lst[fi]
b = sheet[oy:oy+nd['h'], ox:ox+nd['w']]
items.append((by, bx, b, bx - nd['foot'][0], by - nd['foot'][1]))
items.sort(key=lambda t: (t[0], t[1]))
for fy, fx, im, x, y in items: paste(im, x, y)
# player stand-in marker for scale: none. swiatlo: ambient + cieple plamy
out = img.astype(np.float32)
amb = mp['indoor']['ambient']
dark = np.full((H, W), 1.0 - amb * 0.75, np.float32)
yy, xx = np.mgrid[0:H, 0:W]
glow = np.zeros((H, W, 3), np.float32)
lights = [(232, 84, 120, 1.0 + (0.4 if state == 'bellows' else 0)), (200, 118, 66, 0.5 + (0.8 if state == 'hammer' else 0))] + [(l[0], l[1], l[2], l[3]) for l in mp['indoor']['lights']]
for lx, ly, r, s in lights:
    d = np.sqrt((xx - lx) ** 2 + (yy - ly) ** 2) / r
    k = np.clip(1 - d, 0, 1) ** 1.6 * s
    dark = np.maximum(0.0, dark - k * 0.9)
    glow += k[..., None] * np.array([40, 18, 4], np.float32)
out[..., :3] = out[..., :3] * (1 - dark[..., None]) * np.array([1.0, 0.95, 0.92]) + glow + dark[..., None] * np.array([6, 8, 18], np.float32) * 0
out = np.clip(out, 0, 255).astype(np.uint8)
# iskry/para (przyblizenie)
if state == 'hammer':
    for sx, sy in ((196, 106), (204, 102), (210, 108), (192, 110), (208, 112), (200, 99)): out[sy, sx] = (255, 230, 150, 255)
Image.fromarray(out).resize((W * 3, H * 3), Image.NEAREST).save(sys.argv[1])
print('ok')
