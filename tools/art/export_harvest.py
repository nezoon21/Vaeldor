"""Dożynki: snopy, wieńce z kłosów i kwiatów, stóg beli, stół biesiadny, wóz z plonami, ołtarzyk plonów, chorągiewki
-> assets/sprites/fest_*.png + manifest. Uruchom z tools/art, potem tools/pack_atlas.py. Podgląd: docs/dozynki_sprite.png"""
import json, math, os, random
from PIL import Image, ImageDraw
from epic import E

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
rgb = lambda c: tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) if isinstance(c, str) else tuple(c[:3])
hx = lambda *a: [rgb(c) for c in a]
W, LF = [rgb(c) for c in E['wood']], [rgb(c) for c in E['leaf']]
STRAW = hx('#4a2818', '#8a5418', '#c08a24', '#e8b83c', '#fadc74', '#fff2b4')
RED, BLUE, WHITE, PUMP = hx('#5a0c1c', '#a01c28', '#e04038', '#ff9080'), hx('#14204a', '#2c4a9a', '#5a82d8', '#a8c8ff'), hx('#8a7a88', '#d8d0c8', '#fffaf0'), hx('#5a1c10', '#a8440c', '#e0741c', '#ffac44')


def new(w, h): im = Image.new('RGBA', (w, h)); return im, ImageDraw.Draw(im)
def px(im, x, y, c):
    if 0 <= x < im.width and 0 <= y < im.height: im.putpixel((x, y), tuple(c) + (255,))


def outline(im, c=(36, 18, 20)):
    a = im.getchannel('A').load(); w, h = im.size
    for x, y in [(x, y) for y in range(h) for x in range(w) if not a[x, y] and any(0 <= x + i < w and 0 <= y + j < h and a[x + i, y + j] for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)))]: px(im, x, y, c)
    return im


def ear(im, x, y, lean=0):                          # kłos: naprzemienne ziarna i wąs
    for j in range(6):
        px(im, x + round(lean * j / 4), y + j, STRAW[4 if j % 2 else 3]); px(im, x + round(lean * j / 4) + (1 if j % 2 else -1), y + j, STRAW[3 if j % 2 else 2])
    px(im, x - round(lean / 2), y - 1, STRAW[5]); px(im, x - round(lean), y - 2, STRAW[4])


def sheaf(v):
    im, d = new(22, 30); rnd = random.Random(3 + v)
    for i in range(17):                             # źdźbła rozchodzą się od przewiązki w górę i w dół
        t = i / 16 * 2 - 1
        top = 11 + round(t * 8), 6 + round(abs(t) * 4) + rnd.randrange(2)
        col = STRAW[3 if t < -.3 else 2 if t < .4 else 1]
        d.line((11 + round(t * 2), 17, *top), fill=col); d.line((11 + round(t * 2), 18, 11 + round(t * 7), 28), fill=col)
    for i in range(7): t = i / 6 * 2 - 1; ear(im, 11 + round(t * 8), 3 + round(abs(t) * 4) + (i % 2), round(t * 2))
    band = RED if v == 0 else BLUE
    d.rectangle((7, 16, 15, 19), fill=band[2]); d.line((7, 19, 15, 19), fill=band[1]); d.line((7, 16, 12, 16), fill=band[3])
    d.line((13, 20, 15, 24), fill=band[2]); d.line((11, 20, 10, 23), fill=band[1])
    return outline(im)


def wreath(v):
    im, d = new(19, 23); rnd = random.Random(17 + v)
    for n in range(170):
        a = n / 170 * math.tau; r = 6.3 + rnd.uniform(-1.7, 1.7)
        x, y = 9 + round(math.cos(a) * r), 9 + round(math.sin(a) * r)
        light = -(math.cos(a) + math.sin(a))
        px(im, x, y, STRAW[max(1, min(5, 3 + (light > .5) - (light < -.6) + (rnd.random() < .2) - (rnd.random() < .2)))])
    for i, (x, y) in enumerate(((3, 4), (14, 4), (16, 11), (2, 11), (9, 1), (5, 15), (13, 15))):
        c = (RED, BLUE, WHITE)[(i + v) % 3]
        for dx, dy in ((0, -1), (-1, 0), (1, 0), (0, 1)): px(im, x + dx, y + dy, c[2 if dx + dy < 0 else 1])
        px(im, x, y, STRAW[4])
    for k, (col, ex) in enumerate(((RED, -1), (BLUE, 1))):   # wstążki
        for j in range(8): px(im, 9 + ex * (1 + j // 3), 15 + j, col[2]); px(im, 9 + ex * (2 + j // 3), 15 + j, col[1])
    return outline(im)


def bale(d, im, x, y, w=20, h=13):
    d.rectangle((x, y, x + w, y + h), fill=STRAW[2]); d.rectangle((x, y, x + w, y + 3), fill=STRAW[4]); d.line((x, y + h, x + w, y + h), fill=STRAW[0]); d.line((x + w, y, x + w, y + h), fill=STRAW[1])
    rnd = random.Random(x * 31 + y)
    for _ in range(w * h // 5): i, j = rnd.randrange(w), rnd.randrange(h); d.line((x + i, y + j, x + i + 2, y + j), fill=STRAW[rnd.choice((1, 3, 3, 4, 5))])
    for t in (w // 4, 3 * w // 4): d.line((x + t, y, x + t, y + h), fill=W[1]); px(im, x + t, y + 1, W[3])


def bales():
    im, d = new(46, 32)
    bale(d, im, 1, 17); bale(d, im, 23, 17); bale(d, im, 12, 3)
    s = sheaf(1).resize((15, 20), Image.NEAREST); im.alpha_composite(s, (30, 0))
    return outline(im)


def pumpkin(d, im, x, y, r=4):
    d.ellipse((x - r - 1, y - r, x + r + 1, y + r), fill=PUMP[2], outline=PUMP[0]); d.line((x, y - r + 1, x, y + r - 1), fill=PUMP[1])
    d.line((x - r + 1, y - 1, x - r + 1, y + 1), fill=PUMP[3]); d.line((x + r - 1, y - 1, x + r - 1, y + 2), fill=PUMP[1])
    px(im, x, y - r - 1, LF[3]); px(im, x + 1, y - r - 2, LF[4])


def apple(im, x, y):
    for dx, dy, k in ((0, 0, 3), (1, 0, 2), (0, 1, 2), (1, 1, 1)): px(im, x + dx, y + dy, RED[k])


def table():
    im, d = new(66, 34)
    for x in (5, 58): d.rectangle((x, 20, x + 3, 33), fill=W[2]); d.line((x, 20, x, 33), fill=W[4])
    d.rectangle((1, 16, 64, 21), fill=W[3]); d.line((1, 16, 64, 16), fill=W[5]); d.line((1, 21, 64, 21), fill=W[0])
    d.rectangle((12, 16, 53, 25), fill=WHITE[1]); d.line((12, 16, 53, 16), fill=WHITE[2])
    for x in range(12, 54, 4): d.line((x, 25, x + 1, 26), fill=RED[2]); px(im, x + 2, 23, RED[2])
    d.line((12, 24, 53, 24), fill=RED[1])
    for x in (15, 25):                               # bochny z nacięciami
        d.ellipse((x, 9, x + 9, 16), fill=STRAW[2], outline=STRAW[0]); d.line((x + 2, 11, x + 4, 13), fill=STRAW[4]); d.line((x + 5, 11, x + 7, 13), fill=STRAW[4])
    d.ellipse((36, 11, 47, 16), fill=STRAW[1], outline=STRAW[0]); d.ellipse((37, 11, 46, 14), fill=RED[1]); [d.line((38 + i, 11, 40 + i, 14), fill=STRAW[3]) for i in (0, 3, 6)]   # placek
    for x in (3, 50):                               # kufle z pianą
        d.rectangle((x, 8, x + 6, 15), fill=W[2]); d.line((x, 11, x + 6, 11), fill=W[0]); d.line((x + 1, 8, x + 1, 15), fill=W[4]); d.rectangle((x, 6, x + 6, 8), fill=WHITE[2]); d.line((x + 8, 10, x + 8, 13), fill=W[3])
    pumpkin(d, im, 60, 11, 3); apple(im, 33, 13); apple(im, 35, 14); apple(im, 11, 14)
    return outline(im)


def cart():
    im, d = new(62, 48)
    for i, x in enumerate((6, 17, 29)): s = sheaf(i % 2); im.alpha_composite(s, (x, 0 + (i % 2) * 2))
    for x, y in ((45, 22), (38, 25), (51, 26), (14, 27)): pumpkin(d, im, x, y, 4)
    for x in range(20, 36, 3): apple(im, x, 27 + (x % 2))
    d.polygon([(3, 27), (56, 27), (52, 39), (7, 39)], fill=W[2]); d.line((3, 27, 56, 27), fill=W[5])
    for y in (31, 35): d.line((5, y, 54, y), fill=W[0]); d.line((5, y + 1, 54, y + 1), fill=W[3])
    for cx in (15, 44):
        d.ellipse((cx - 8, 31, cx + 8, 47), outline=W[1], width=3); d.ellipse((cx - 6, 33, cx + 6, 45), outline=W[3])
        for dx, dy in ((0, 6), (6, 0), (4, 4), (4, -4)): d.line((cx - dx, 39 - dy, cx + dx, 39 + dy), fill=W[3])
        d.ellipse((cx - 2, 37, cx + 2, 41), fill=(70, 66, 80))
    d.line((55, 32, 61, 44), fill=W[3], width=2)
    return outline(im)


def altar():
    im, d = new(42, 40)
    d.rectangle((4, 27, 37, 39), fill=W[1]); d.rectangle((2, 25, 39, 28), fill=W[3]); d.line((2, 25, 39, 25), fill=W[5])
    d.polygon([(9, 29), (32, 29), (20, 37)], fill=RED[2]); d.line((9, 29, 32, 29), fill=STRAW[4])
    big = sheaf(0); im.alpha_composite(big, (10, -3))
    pumpkin(d, im, 8, 21, 4); d.ellipse((26, 18, 38, 25), fill=STRAW[2], outline=STRAW[0]); d.line((29, 20, 31, 22), fill=STRAW[4]); d.line((33, 20, 35, 22), fill=STRAW[4])
    apple(im, 14, 23); apple(im, 24, 23)
    return outline(im)


def flag(c, ribbon=False):
    im, d = new(7, 11)
    if ribbon:
        for j in range(11): x = 3 + round(math.sin(j / 2) * 1.5); px(im, x, j, c[2]); px(im, x + 1, j, c[1])
    else:
        for j in range(8):
            w = max(0, 3 - j // 2)
            for x in range(3 - w, 4 + w): px(im, x, j, c[2 if x < 3 else 1])
        px(im, 2, 1, c[-1]); d.line((0, 0, 6, 0), fill=STRAW[1])
    return im


ALL = {'fest_sheaf_0': sheaf(0), 'fest_sheaf_1': sheaf(1), 'fest_hwreath_0': wreath(0), 'fest_hwreath_1': wreath(1), 'fest_bales': bales(),
       'fest_feast': table(), 'fest_hcart': cart(), 'fest_altar': altar(), 'fest_flag_0': flag(RED), 'fest_flag_1': flag(STRAW[1:5]), 'fest_flag_2': flag(BLUE),
       'fest_flag_3': flag(LF[2:6]), 'fest_ribbon': flag(RED, True)}
MAN = os.path.join(ROOT, 'assets', 'manifest.json')
man = json.load(open(MAN))
for name, im in ALL.items():
    im.save(os.path.join(ROOT, 'assets', 'sprites', name + '.png'))
    man['sprites'][name] = {'frames': [f'sprites/{name}.png'], 'w': im.width, 'h': im.height, 'foot': [im.width // 2, im.height], 'base': [-1, -1, 2, 1]}
open(MAN, 'w').write(json.dumps(man, ensure_ascii=False, indent=1))
sheet = Image.new('RGBA', (420, 56), (90, 130, 70, 255)); x = 4
for im in ALL.values(): sheet.alpha_composite(im, (x, 52 - im.height)); x += im.width + 4
sheet.crop((0, 0, x, 56)).resize((x * 4, 224), Image.NEAREST).save(os.path.join(ROOT, 'docs', 'dozynki_sprite.png'))
print('ok', x)
