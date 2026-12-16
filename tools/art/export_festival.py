"""Lampiony Nocy Latarni: wiszące (5 kształtów), unoszone (3), ręczny i stolik z lampionami -> assets/sprites/fest_*.png
+ manifest. Uruchom z tools/art, potem python3 tools/pack_atlas.py. Arkusz podglądu: docs/lampiony.png"""
import json, os
from PIL import Image, ImageDraw
from epic import E

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
h2 = lambda *s: [tuple(int(x[i:i + 2], 16) for i in (1, 3, 5)) for x in s]
# ramy: cień -> papier -> rozgrzany środek -> płomień
RED = h2('#4a0f22', '#8c1f2c', '#c73c32', '#ee7444', '#ffd27a')
AMBER = h2('#5a2a14', '#a8581c', '#e39228', '#ffc24a', '#fff0b0')
TEAL = h2('#0e2c3a', '#155a5c', '#25918a', '#66c8aa', '#e6ffd0')
PLUM = h2('#28103c', '#522466', '#8a4290', '#c87ab4', '#ffe0d0')
MOON = h2('#5c4a58', '#a89482', '#e0d2ac', '#fff0c8', '#fffbe8')
G = [tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) if isinstance(c, str) else tuple(c[:3]) for c in E['gold']]
WOOD = h2('#241018', '#46222a', '#6e3c2c', '#9a5e38', '#c48a52')


def body(rows, rmp, top=2, tassel=4, ribs=True):
    """rows = szerokości kolejnych rzędów korpusu (nieparzyste); światło z lewej-góry, środek rozżarzony"""
    W = max(rows) + 2; H = top + 2 + len(rows) + 2 + tassel
    im = Image.new('RGBA', (W, H)); cx = W // 2; n = len(rows)
    def p(x, y, c): im.putpixel((x, y), c + (255,))
    for y in range(top): p(cx, y, WOOD[2])
    for x in range(cx - 2, cx + 3): p(x, top, G[2]); p(x, top + 1, G[1])
    p(cx - 2, top, G[3])
    y0 = top + 2
    for j, w in enumerate(rows):
        for i in range(w):
            x = cx - w // 2 + i; u = (i + .5) / w - .5; v = (j + .5) / n - .55
            d = (u * u * 3.2 + v * v * 2.6) ** .5
            k = 4 if d < .2 else 3 if d < .46 else 2 if d < .74 else 1
            if i == 0 or i == w - 1: k = 0 if i else 1
            elif ribs and (i - w // 2) % 3 == 0 and i != w // 2: k = max(1, k - 1)      # żeberka
            if i == 1 and j < n // 2: k = min(4, k + 1)                                 # połysk
            p(x, y0 + j, rmp[k])
    y1 = y0 + n
    for x in range(cx - 2, cx + 3): p(x, y1, G[2]); p(x, y1 + 1, G[0])
    for t in range(tassel):
        p(cx, y1 + 2 + t, G[2] if t < 1 else rmp[2])
        if t >= tassel - 2: p(cx - 1, y1 + 2 + t, rmp[1]); p(cx + 1, y1 + 2 + t, rmp[3])
    return im


HANG = {
    'round': body([5, 9, 11, 11, 11, 9, 5], RED),
    'long': body([5, 7, 7, 7, 7, 7, 7, 7, 5], AMBER, tassel=3),
    'hex': body([3, 5, 9, 11, 9, 7, 5, 3], TEAL),
    'bell': body([3, 5, 7, 7, 9, 9, 11], PLUM, tassel=5),
    'moon': body([5, 7, 9, 9, 9, 7, 5], MOON, ribs=False),
}


def sky(rmp):
    """lampion unoszony: szerszy u góry, otwarty dół z płomykiem"""
    rows = [5, 7, 9, 9, 9, 9, 7, 7, 5]
    im = Image.new('RGBA', (11, len(rows) + 3))
    def p(x, y, c): im.putpixel((x, y), c + (255,))
    for j, w in enumerate(rows):
        for i in range(w):
            x = 5 - w // 2 + i
            k = 1 if j < 2 else 2 if j < 4 else 3 if j < 7 else 4
            if i in (0, w - 1): k = max(0, k - 2)
            elif i == 1: k = min(4, k + 1)
            elif i == w // 2 and j > 2: k = max(1, k - 1)
            p(x, j, rmp[k])
    n = len(rows)
    for x in range(3, 8): p(x, n, WOOD[2])
    p(5, n, G[3]); p(5, n + 1, G[2]); p(4, n + 1, RED[3]); p(5, n + 2, RED[2])
    return im


def table():
    im = Image.new('RGBA', (40, 30)); d = ImageDraw.Draw(im)
    for x in (4, 33): d.rectangle((x, 18, x + 2, 29), fill=WOOD[2]); d.line((x, 18, x, 29), fill=WOOD[4])
    d.rectangle((1, 15, 38, 19), fill=WOOD[3]); d.line((1, 15, 38, 15), fill=WOOD[4]); d.line((1, 19, 38, 19), fill=WOOD[0])
    d.polygon([(6, 20), (33, 20), (31, 25), (26, 22), (20, 26), (13, 22), (8, 25)], fill=RED[1])
    d.line((6, 20, 33, 20), fill=G[2])
    for x, rmp in ((3, AMBER), (15, MOON), (26, RED)):
        s = sky(rmp); im.alpha_composite(s, (x, 3))
    d.rectangle((13, 13, 14, 14), fill=G[3]); d.rectangle((25, 12, 25, 14), fill=MOON[2]); d.point((25, 11), fill=G[3])
    return im


ALL = {f'fest_{k}': v for k, v in HANG.items()}
ALL.update({'fest_sky_0': sky(AMBER), 'fest_sky_1': sky(RED), 'fest_sky_2': sky(MOON), 'fest_sky_own': sky(TEAL).resize((11, 12), Image.NEAREST),
            'fest_table': table()})
MAN = os.path.join(ROOT, 'assets', 'manifest.json')
man = json.load(open(MAN))
for name, im in ALL.items():
    im.save(os.path.join(ROOT, 'assets', 'sprites', name + '.png'))
    man['sprites'][name] = {'frames': [f'sprites/{name}.png'], 'w': im.width, 'h': im.height, 'foot': [im.width // 2, im.height], 'base': [-1, -1, 2, 1]}
open(MAN, 'w').write(json.dumps(man, ensure_ascii=False, indent=1))
sheet = Image.new('RGBA', (170, 36), (24, 16, 34, 255)); x = 4
for im in ALL.values(): sheet.alpha_composite(im, (x, 33 - im.height)); x += im.width + 4
sheet.crop((0, 0, x, 36)).resize((x * 6, 216), Image.NEAREST).save(os.path.join(ROOT, 'docs', 'lampiony.png'))
print('ok', x)
