"""Odwilż: wianki z pierwszych kwiatów (drzwi i na wodzie), ołtarzyk pamięci z trzema świecami, donice z kwiatami,
wiosenne chorągiewki, błędne światełka i mgiełka -> assets/sprites/fest_*.png. Z tools/art, potem tools/pack_atlas.py."""
import json, math, os, random
from PIL import Image
from export_harvest import ROOT, rgb, hx, new, px, outline, W, LF   # (import przebudowuje też sprite'y dożynek, bez zmian)

LIL, SKY, PINK, WHITE = hx('#3a2460', '#6a48a8', '#a884e0', '#dcc8ff'), hx('#1c3a68', '#3c6ab0', '#78aee8', '#c8e8ff'), hx('#68244a', '#b04878', '#e884ac', '#ffc8dc'), hx('#7a7a98', '#c0c4dc', '#eef0ff', '#ffffff')
GOLD = hx('#6a4410', '#c89024', '#ffd858', '#fff4b0')
STONE = hx('#26222e', '#46425a', '#6c687e', '#9894a8', '#c4c0d0')
FL = (LIL, WHITE, SKY, PINK)


def flower(im, x, y, c, r=1):
    for dx, dy in ((0, -1), (-1, 0), (1, 0), (0, 1)):
        for k in range(1, r + 1): px(im, x + dx * k, y + dy * k, c[3 if dx + dy < 0 else 2])
    if r > 1:
        for dx, dy in ((-1, -1), (1, -1), (-1, 1), (1, 1)): px(im, x + dx, y + dy, c[1])
    px(im, x, y, GOLD[2])


def door_wreath(v):
    im, d = new(19, 24); rnd = random.Random(41 + v)
    for n in range(190):
        a = n / 190 * math.tau; r = 6.2 + rnd.uniform(-1.6, 1.6)
        light = -(math.cos(a) + math.sin(a))
        px(im, 9 + round(math.cos(a) * r), 9 + round(math.sin(a) * r), LF[max(1, min(len(LF) - 1, 3 + (light > .5) - (light < -.6) + (rnd.random() < .25)))])
    for i in range(8):
        a = i / 8 * math.tau + v * .4
        flower(im, 9 + round(math.cos(a) * 6), 9 + round(math.sin(a) * 6), FL[(i + v) % 4])
    for col, ex in ((LIL, -1), (SKY, 1)):
        for j in range(9): px(im, 9 + ex * (1 + j // 3), 15 + j, col[2]); px(im, 9 + ex * (2 + j // 3), 15 + j, col[1])
    return outline(im)


def water_wreath(v, f):                               # widziany skośnie: elipsa na wodzie ze świeczką i kręgami
    im, d = new(22, 15); rnd = random.Random(77 + v)
    d.ellipse((0 + f, 6, 21 - f, 14), outline=(150, 200, 240))
    for n in range(140):
        a = n / 140 * math.tau
        px(im, 11 + round(math.cos(a) * (7.4 + rnd.uniform(-1, 1))), 9 + round(math.sin(a) * (3.4 + rnd.uniform(-.8, .8))), LF[2 + (math.sin(a) < 0) + (rnd.random() < .3)])
    for i in range(7):
        a = i / 7 * math.tau + v
        flower(im, 11 + round(math.cos(a) * 7), 9 + round(math.sin(a) * 3.4), FL[(i + v) % 4])
    d.rectangle((10, 6, 12, 9), fill=WHITE[2]); d.line((12, 6, 12, 9), fill=WHITE[1])
    px(im, 11, 5, GOLD[1]); px(im, 11, 4, GOLD[2]); px(im, 11, 3 - (f % 2), GOLD[3])
    return im


def shrine():                                         # kamień pamięci: dwie korony, trzy świece (trzecia zgaszona)
    im, d = new(40, 44)
    d.rectangle((2, 38, 37, 43), fill=STONE[1]); d.line((2, 38, 37, 38), fill=STONE[3])
    d.rounded_rectangle((8, 8, 31, 38), 9, fill=STONE[2]); d.line((9, 16, 9, 37), fill=STONE[4]); d.line((30, 16, 30, 37), fill=STONE[1])
    rnd = random.Random(5)
    for _ in range(60): px(im, rnd.randrange(10, 30), rnd.randrange(12, 37), STONE[rnd.choice((1, 3, 3))])
    for x in (11, 22):                                # dwie korony
        d.rectangle((x, 17, x + 6, 19), fill=GOLD[1]); d.line((x, 17, x + 6, 17), fill=GOLD[2])
        for k in (0, 3, 6): d.line((x + k, 14, x + k, 16), fill=GOLD[2]); px(im, x + k, 13, GOLD[3])
    for i, (x, h) in enumerate(((5, 8), (19, 6), (33, 8))):
        y = 38 - h if i != 1 else 30
        d.rectangle((x, y, x + 2, y + h - 1), fill=WHITE[2 if i != 1 else 1]); d.line((x + 2, y, x + 2, y + h - 1), fill=WHITE[0])
        if i == 1: px(im, x + 1, y - 1, STONE[0])     # nikt nie pamięta, po co ta trzecia
        else: px(im, x + 1, y - 1, GOLD[1]); px(im, x + 1, y - 2, GOLD[2]); px(im, x + 1, y - 3, GOLD[3])
    for i, (x, y) in enumerate(((5, 40), (11, 41), (16, 39), (25, 40), (31, 41), (35, 39))): flower(im, x, y, FL[i % 4])
    for x, y in ((8, 24), (9, 29), (31, 22), (30, 31)): px(im, x, y, LF[3]); px(im, x + 1, y - 1, LF[4])
    return outline(im)


def tub(v):
    im, d = new(20, 22); rnd = random.Random(9 + v)
    for i in range(9):
        x = 3 + i * 7 // 4; top = 4 + rnd.randrange(6)
        d.line((x, 14, x + rnd.choice((-1, 0, 1)), top + 1), fill=LF[3]); flower(im, x, top, FL[(i + v) % 4], 2 if i % 3 == 0 else 1)
    d.polygon([(2, 13), (17, 13), (15, 21), (4, 21)], fill=W[2]); d.line((2, 13, 17, 13), fill=W[5]); d.line((3, 17, 16, 17), fill=W[0]); d.line((6, 14, 7, 20), fill=W[3])
    return outline(im)


def pennant(c):
    im, d = new(7, 11)
    for j in range(8):
        w = max(0, 3 - j // 2)
        for x in range(3 - w, 4 + w): px(im, x, j, c[2 if x < 3 else 1])
    px(im, 2, 1, c[3]); px(im, 3, 3, GOLD[2]); d.line((0, 0, 6, 0), fill=c[0])
    return im


def glow(w, h, col, peak, core=None):
    im, d = new(w, h)
    for y in range(h):
        for x in range(w):
            r = math.hypot((x - w / 2 + .5) / (w / 2), (y - h / 2 + .5) / (h / 2))
            a = max(0, 1 - r) * peak
            a = round(a / 40) * 40                     # schodki jak w pixel arcie
            if a: im.putpixel((x, y), col + (min(255, a),))
    if core: 
        for dx, dy in ((0, 0), (1, 0), (0, 1), (1, 1)): px(im, w // 2 - 1 + dx, h // 2 - 1 + dy, core)
    return im


ALL = {'fest_swreath_0': door_wreath(0), 'fest_swreath_1': door_wreath(1), 'fest_shrine': shrine(), 'fest_tub_0': tub(0), 'fest_tub_1': tub(2),
       **{f'fest_wwreath_{v}{f}': water_wreath(v, f) for v in range(2) for f in range(2)},
       **{f'fest_sflag_{i}': pennant(c) for i, c in enumerate((LIL, SKY, PINK, WHITE))},
       'fest_wisp_0': glow(11, 11, (150, 170, 255), 230, WHITE[3]), 'fest_wisp_1': glow(11, 11, (190, 140, 255), 230, WHITE[2]),
       'fest_mist': glow(56, 18, (170, 180, 240), 130)}
MAN = os.path.join(ROOT, 'assets', 'manifest.json')
man = json.load(open(MAN))
for name, im in ALL.items():
    im.save(os.path.join(ROOT, 'assets', 'sprites', name + '.png'))
    man['sprites'][name] = {'frames': [f'sprites/{name}.png'], 'w': im.width, 'h': im.height, 'foot': [im.width // 2, im.height], 'base': [-1, -1, 2, 1]}
open(MAN, 'w').write(json.dumps(man, ensure_ascii=False, indent=1))
sheet = Image.new('RGBA', (460, 56), (60, 80, 100, 255)); x = 4
for name, im in ALL.items():
    if name != 'fest_mist': sheet.alpha_composite(im, (x, 52 - im.height)); x += im.width + 3
sheet.crop((0, 0, x, 56)).resize((x * 4, 224), Image.NEAREST).save(os.path.join(ROOT, 'docs', 'odwilz_sprite.png'))
print('ok', x)
