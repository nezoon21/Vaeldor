"""Przesilenie: ognisko (4 klatki) i wieńce na drzwi (2) -> assets/sprites/fest_*.png + manifest. Uruchom z tools/art,
potem python3 tools/pack_atlas.py. Podgląd: docs/przesilenie_sprite.png"""
import json, math, os, random
from PIL import Image, ImageDraw
from epic import E

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
rgb = lambda c: tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) if isinstance(c, str) else tuple(c[:3])
W, ST, LF = [rgb(c) for c in E['wood']], [rgb(c) for c in E['stone']], [rgb(c) for c in E['leaf']]
FIRE = [rgb(c) for c in ('#5c1420', '#a8281c', '#e05a1c', '#f89a24', '#ffd24a', '#fff6c0')]
PINE = [rgb(c) for c in ('#0c2028', '#143a34', '#1e5640', '#2e764a', '#56985a')]
GOLD = [rgb(c) for c in E['gold']]
RED = [rgb(c) for c in ('#5a0c1c', '#a01c28', '#e04038', '#ff9080')]


def fire(frame):
    im = Image.new('RGBA', (48, 62)); d = ImageDraw.Draw(im); rnd = random.Random(40 + frame)
    def p(x, y, c):
        if 0 <= x < 48 and 0 <= y < 62: im.putpixel((x, y), c + (255,))
    # tylny rząd kamieni
    for x in range(8, 40, 7): d.ellipse((x, 45, x + 7, 51), fill=ST[2], outline=ST[0]); d.line((x + 2, 46, x + 4, 46), fill=ST[5])
    # płomień: trzy języki, od ciemnego brzegu po biały rdzeń
    tongues = ((24, 17, 44), (16, 9, 26), (33, 10, 30))
    for layer, (scale, col) in enumerate(((1.0, 1), (0.8, 2), (0.6, 3), (0.42, 4), (0.22, 5))):
        for i, (cx, half, hgt) in enumerate(tongues):
            H = int(hgt * (0.55 + 0.45 * scale))
            for j in range(H):
                t = j / H
                wob = math.sin(t * 7 + frame * 1.6 + i * 2.1) * 3.2 * t
                w = half * scale * (1 - t) ** 0.72 * (1 + 0.18 * math.sin(t * 13 + frame * 2.3 + i))
                if j < 4: w *= 0.7 + j * 0.08
                for x in range(int(round(cx + wob - w)), int(round(cx + wob + w)) + 1): p(x, 49 - j, FIRE[col])
    for _ in range(9):                                     # oderwane iskry
        x, y = 12 + rnd.randrange(25), rnd.randrange(2, 24); p(x, y, FIRE[4]); p(x, y + 1, FIRE[2])
    # polana na krzyż, żar w przekrojach
    for a, b, c in (((6, 55), (34, 46), 2), ((42, 55), (14, 46), 3), ((14, 57), (33, 50), 2)):
        d.line((*a, *b), fill=W[0], width=7); d.line((*a, *b), fill=W[c], width=5); d.line((a[0], a[1] - 2, b[0], b[1] - 2), fill=W[4], width=1)
        d.ellipse((a[0] - 3, a[1] - 3, a[0] + 3, a[1] + 3), fill=W[4], outline=W[0]); d.point(a, fill=FIRE[2 + frame % 3])
    for _ in range(14): x = 14 + rnd.randrange(21); y = 47 + rnd.randrange(6); p(x, y, FIRE[2 + rnd.randrange(3)])
    # przedni krąg kamieni ze śniegiem
    for i, x in enumerate(range(3, 40, 7)):
        y = 54 + int(math.sin(i / 5 * math.pi) * 3)
        d.ellipse((x, y, x + 8, y + 6), fill=ST[3], outline=ST[0]); d.line((x + 2, y + 1, x + 5, y + 1), fill=ST[6]); d.line((x + 2, y + 5, x + 6, y + 5), fill=ST[1])
        if i in (0, 5): d.line((x + 2, y, x + 6, y), fill=(232, 240, 250))
    return im


def wreath(v):
    im = Image.new('RGBA', (17, 21)); rnd = random.Random(7 + v)
    def p(x, y, c):
        if 0 <= x < 17 and 0 <= y < 21: im.putpixel((x, y), c + (255,))
    for n in range(150):
        a = n / 150 * math.tau; r = 5.6 + rnd.uniform(-1.6, 1.6)
        x, y = 8 + round(math.cos(a) * r), 8 + round(math.sin(a) * r)
        k = 2 + (1 if math.cos(a) + math.sin(a) < -0.3 else -1 if math.cos(a) + math.sin(a) > 0.6 else 0) + (rnd.random() < 0.2)
        p(x, y, PINE[max(0, min(4, k))])
    for x, y in ((3, 4), (13, 5), (12, 13), (4, 12)) if v == 0 else ((8, 2), (2, 9), (14, 9), (6, 13)):
        p(x, y, RED[2]); p(x + 1, y, RED[1]); p(x, y + 1, RED[1]); p(x, y, RED[3])
    if v == 1:
        for x, y in ((4, 3), (12, 3), (14, 12), (2, 12)): p(x, y, GOLD[3]); p(x, y + 1, GOLD[1])
    bow = RED if v == 0 else [GOLD[0], GOLD[1], GOLD[2], GOLD[3]]
    for x, y, c in ((6, 13, 2), (7, 13, 2), (9, 13, 1), (10, 13, 1), (6, 14, 1), (8, 14, 3), (10, 14, 0), (7, 15, 2), (9, 15, 1), (6, 16, 2), (10, 16, 1), (6, 17, 1), (10, 17, 0), (5, 18, 1), (11, 18, 0)):
        p(x, y, bow[c])
    for x in range(5, 12): p(x, 2 if x in (5, 11) else 1, (232, 240, 250))       # śnieg na czubku
    p(8, 0, (232, 240, 250))
    return im


ALL = {**{f'fest_fire_{i}': fire(i) for i in range(4)}, 'fest_wreath_0': wreath(0), 'fest_wreath_1': wreath(1)}
MAN = os.path.join(ROOT, 'assets', 'manifest.json')
man = json.load(open(MAN))
for name, im in ALL.items():
    im.save(os.path.join(ROOT, 'assets', 'sprites', name + '.png'))
    man['sprites'][name] = {'frames': [f'sprites/{name}.png'], 'w': im.width, 'h': im.height, 'foot': [im.width // 2, im.height], 'base': [-1, -1, 2, 1]}
open(MAN, 'w').write(json.dumps(man, ensure_ascii=False, indent=1))
sheet = Image.new('RGBA', (240, 66), (40, 36, 62, 255)); x = 4
for im in ALL.values(): sheet.alpha_composite(im, (x, 64 - im.height)); x += im.width + 4
sheet.resize((1440, 396), Image.NEAREST).save(os.path.join(ROOT, 'docs', 'przesilenie_sprite.png'))
print('ok', x)
