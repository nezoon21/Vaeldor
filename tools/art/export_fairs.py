"""Targ farmerów, Dzień Łowców, przeciąganie liny na Dożynkach i świąteczne nakrycia głowy mieszkańców.
Z tools/art, potem tools/pack_atlas.py. Podgląd: docs/targi_sprite.png"""
import json, math, os, random
from PIL import Image
from export_harvest import ROOT, rgb, hx, new, px, outline, W, LF
from export_archery import put

STRAW = hx('#4a2818', '#8a5418', '#c08a24', '#e8b83c', '#fadc74', '#fff2b4')
PUMP = hx('#5a1c10', '#a8440c', '#e0741c', '#ffac44', '#ffd488'); RED = hx('#5a0c1c', '#a01c28', '#e04038', '#ff9080')
BLUE = hx('#14204a', '#2c4a9a', '#5a82d8'); WHITE = hx('#8a7a88', '#d8d0c8', '#fffaf0'); GOLD = hx('#6a4410', '#c89024', '#ffd858')
BONE = hx('#6a5a44', '#c8b48c', '#f0e4c0'); FUR = hx('#2e1c12', '#5a3a22', '#86603a', '#b08a58')


def pumpkin():                                        # dynia-olbrzym na palecie z rozetą
    im, d = new(36, 34)
    d.rectangle((3, 29, 32, 33), fill=W[2]); d.line((3, 29, 32, 29), fill=W[5])
    d.ellipse((1, 6, 34, 30), fill=PUMP[2], outline=PUMP[0])
    for x0, x1 in ((7, 28), (13, 22)): d.arc((x0, 6, x1, 30), 90, 270, fill=PUMP[1]); d.arc((x0, 6, x1, 30), 270, 450, fill=PUMP[1])
    d.arc((5, 9, 26, 27), 180, 250, fill=PUMP[4], width=2); d.arc((3, 8, 32, 29), 20, 110, fill=PUMP[1], width=2)
    d.rectangle((16, 2, 19, 7), fill=LF[3]); d.line((19, 3, 24, 1), fill=LF[4]); d.ellipse((22, 2, 29, 7), fill=LF[2])
    d.ellipse((22, 18, 30, 26), fill=BLUE[2], outline=BLUE[0]); px(im, 26, 22, GOLD[2]); d.line((24, 26, 22, 31), fill=BLUE[1]); d.line((28, 26, 30, 31), fill=BLUE[1])
    return outline(im)


def trophies():                                       # stojak z porożami i rozpiętą skórą
    im, d = new(44, 40)
    for x in (3, 39): d.rectangle((x, 4, x + 2, 39), fill=W[2]); d.line((x, 4, x, 39), fill=W[4])
    d.rectangle((3, 6, 41, 8), fill=W[3]); d.line((3, 6, 41, 6), fill=W[5])
    d.polygon([(12, 14), (17, 17), (27, 17), (32, 14), (29, 23), (31, 32), (26, 29), (22, 33), (18, 29), (13, 32), (15, 23)], fill=FUR[2]); d.line((22, 17, 22, 30), fill=FUR[1]); d.line((15, 18, 29, 18), fill=FUR[3])
    for a, b in (((12, 14), (5, 9)), ((32, 14), (39, 9)), ((13, 32), (5, 36)), ((31, 32), (39, 36))): d.line((a, b), fill=(150, 130, 100))
    for s, cx in ((-1, 16), (1, 28)):                  # poroże
        d.line((22, 6, cx, 1), fill=BONE[2], width=1); d.line((cx, 1, cx + s * 4, 3), fill=BONE[1]); d.line((cx + s * 1, 1, cx + s * 2, -1), fill=BONE[2]); d.line((cx - s * 2, 2, cx - s * 1, 0), fill=BONE[1])
    d.ellipse((19, 5, 25, 11), fill=BONE[1]); px(im, 21, 8, (30, 20, 16)); px(im, 23, 8, (30, 20, 16))
    return outline(im)


def tracks():                                         # świeże tropy: trzy ślady racic w ziemi
    im, d = new(20, 16)
    for x, y in ((2, 10), (9, 5), (14, 11)):
        for dx in (0, 3): d.ellipse((x + dx, y, x + dx + 1, y + 3), fill=(52, 34, 24)); px(im, x + dx, y + 4, (176, 140, 100))
    px(im, 6, 3, (255, 244, 180)); px(im, 16, 4, (255, 244, 180))     # błysk, żeby dało się zauważyć
    return im


def knot():                                           # środek liny do przeciągania: czerwona wstęga
    im, d = new(7, 12)
    d.ellipse((1, 0, 5, 4), fill=STRAW[2], outline=STRAW[0]); d.line((2, 4, 1, 11), fill=RED[2], width=2); d.line((4, 4, 5, 10), fill=RED[1], width=2)
    return im


def rope():
    im, d = new(48, 4)
    for x in range(48): px(im, x, 1 + (x // 2) % 2, STRAW[3]); px(im, x, 2 + (x // 2) % 2, STRAW[1])
    return im


def hat_flowers():
    im, d = new(14, 6)
    d.arc((1, 0, 12, 7), 180, 360, fill=LF[3], width=2)
    for i, (x, y) in enumerate(((2, 3), (4, 1), (7, 0), (10, 1), (11, 3))):
        c = (RED[2], WHITE[2], BLUE[2], GOLD[2])[i % 4]; px(im, x, y, c); px(im, x + 1, y, c); px(im, x, y + 1, c); px(im, x + 1, y + 1, GOLD[1])
    return outline(im)


def hat_wheat():
    im, d = new(14, 7)
    d.arc((1, 1, 12, 9), 180, 360, fill=STRAW[2], width=2)
    for x in (2, 4, 6, 8, 10, 12): px(im, x, 1 + abs(x - 7) // 3, STRAW[4]); px(im, x, abs(x - 7) // 3, STRAW[5])
    px(im, 7, 3, RED[2]); px(im, 8, 3, RED[2])
    return outline(im)


def hat_winter():
    im, d = new(14, 9)
    d.pieslice((2, 1, 11, 14), 180, 360, fill=RED[2]); d.line((4, 3, 6, 2), fill=RED[3])
    d.rectangle((1, 6, 12, 8), fill=WHITE[2]); d.line((1, 8, 12, 8), fill=WHITE[1]); d.ellipse((5, 0, 8, 2), fill=WHITE[2])
    return outline(im)


def hat_feather():                                    # łowcy i łucznicy: zielona czapka z piórem
    im, d = new(14, 8)
    d.polygon([(1, 7), (3, 3), (9, 2), (12, 7)], fill=hx('#2c4a28')[0]); d.line((1, 7, 12, 7), fill=hx('#1a2e18')[0]); d.line((4, 3, 8, 3), fill=hx('#48703c')[0])
    d.line((8, 3, 12, 0), fill=RED[2]); d.line((9, 3, 12, 1), fill=RED[3])
    return outline(im)


ALL = {'fest_gpumpkin': pumpkin(), 'fest_trophies': trophies(), 'fest_tracks': tracks(), 'fest_knot': knot(), 'fest_rope': rope(),
       'fest_hat_flowers': hat_flowers(), 'fest_hat_wheat': hat_wheat(), 'fest_hat_winter': hat_winter(), 'fest_hat_feather': hat_feather()}
MAN = os.path.join(ROOT, 'assets', 'manifest.json')
man = json.load(open(MAN)); put(man, ALL); open(MAN, 'w').write(json.dumps(man, ensure_ascii=False, indent=1))
sheet = Image.new('RGBA', (300, 44), (90, 130, 70, 255)); x = 4
for im in ALL.values(): sheet.alpha_composite(im, (x, 40 - im.height)); x += im.width + 4
sheet.crop((0, 0, x, 44)).resize((x * 5, 220), Image.NEAREST).save(os.path.join(ROOT, 'docs', 'targi_sprite.png'))
print('ok', x)
