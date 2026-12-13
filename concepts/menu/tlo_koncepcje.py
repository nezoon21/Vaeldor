#!/usr/bin/env python3
"""Tło portretu w menu: A = rynek Hollowmere o zmierzchu, B = próg tawerny. Używa prawdziwych sprite'ów gry."""
import random, math
from PIL import Image, ImageDraw, ImageChops, ImageFilter, ImageFont

W, H, K = 96, 100, 4
S = lambda n: Image.open(f'assets/sprites/{n}.png').convert('RGBA')
BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
HERO = Image.open('assets/hero.png').convert('RGBA').crop((0, 0, 24, 40))

def half(im): 
    out = im.resize((im.width // 2, im.height // 2), Image.LANCZOS)
    out.putalpha(out.getchannel('A').point(lambda v: 255 if v > 110 else 0)); return out
def tint(im, col, t):
    a = im.getchannel('A'); o = Image.blend(im.convert('RGB'), Image.new('RGB', im.size, col), t).convert('RGBA'); o.putalpha(a); return o
def sky(h, stops):
    im = Image.new('RGBA', (W, h))
    for y in range(h):
        v = y / h * (len(stops) - 1.001)
        for x in range(W): im.putpixel((x, y), stops[max(0, min(len(stops) - 1, int(v + (BAYER[y % 4][x % 4] + .5) / 16)))] + (255,))
    return im
def glow(im, x, y, r, col=(255, 150, 50), k=.45):
    g = Image.new('RGB', im.size); d = ImageDraw.Draw(g)
    for f in (1, .66, .36): d.ellipse((x - r * f, y - r * f, x + r * f, y + r * f), fill=tuple(int(c * k / 3 * (1.6 - f)) for c in col))
    out = ImageChops.add(im.convert('RGB'), g.filter(ImageFilter.GaussianBlur(r / 6))).convert('RGBA'); im.paste(out)
def shadow(im, cx, y, rx):
    s = Image.new('RGBA', im.size); ImageDraw.Draw(s).ellipse((cx - rx, y - 3, cx + rx, y + 3), fill=(0, 0, 0, 120)); im.alpha_composite(s)
def cobbles(d, y0, seed, base):
    r = random.Random(seed); d.rectangle((0, y0, W, H), fill=tuple(int(c * .6) for c in base))
    y, row = y0, 0
    while y < H:
        h = 3 + row // 2; x = -r.randrange(6)
        while x < W:
            w = r.randint(5, 7) + row // 2; f = r.uniform(.85, 1.15)
            d.rounded_rectangle((x, y, x + w - 2, y + h - 2), 1, fill=tuple(int(c * f) for c in base))
            d.line((x + 1, y, x + w - 3, y), fill=tuple(min(255, int(c * f * 1.3)) for c in base)); x += w
        y += h; row += 1

def a_square():
    g = 70
    im = Image.new('RGBA', (W, H)); im.alpha_composite(sky(g, [(30, 24, 64), (66, 40, 92), (134, 62, 98), (204, 98, 88), (244, 160, 96)]))
    d = ImageDraw.Draw(im); r = random.Random(4)
    for _ in range(30): d.point((r.randrange(W), r.randrange(22)), fill=(230, 224, 255))
    d.ellipse((74, 6, 86, 18), fill=(246, 232, 200)); 
    for p in ((77, 9), (81, 13), (79, 15)): d.point(p, fill=(204, 188, 172))
    for y, x, w in ((24, 4, 34), (27, 14, 30), (33, 58, 36)): d.line((x, y, x + w, y), fill=(226, 122, 108))
    d.polygon([(0, 50), (18, 28), (30, 44), (52, 24), (76, 48), (96, 34), (96, g), (0, g)], fill=(88, 50, 92))
    d.line([(45, 30), (52, 24), (60, 32)], fill=(236, 196, 196)); d.line([(12, 34), (18, 28), (22, 33)], fill=(236, 196, 196))
    for x in (-8, 56, 84):
        p = tint(half(S('pine0')), (50, 30, 66), .72); im.alpha_composite(p, (x, g - p.height + 2)) if x >= 0 else im.alpha_composite(p.crop((-x, 0, p.width, p.height)), (0, g - p.height + 2))
    tav = tint(half(S('tavern_night')), (70, 36, 80), .16); im.alpha_composite(tav.crop((6, 0, tav.width, tav.height)), (0, g - tav.height - 1))
    ho = tint(half(S('house_night')), (70, 36, 80), .2); im.alpha_composite(ho.crop((0, 0, min(ho.width, W - 72), ho.height)), (72, g - ho.height + 1) )
    d = ImageDraw.Draw(im)
    for i, (x, y) in enumerate(((76, 17), (79, 12), (77, 7), (81, 3))): d.ellipse((x - 2 - i // 2, y - 2, x + 2 + i // 2, y + 2), fill=(150, 120, 150, 255))
    cobbles(d, g, 2, (112, 84, 92))
    wl = half(S('well')); shadow(im, 80, 84, 12); im.alpha_composite(wl, (71, 84 - wl.height + 2))
    lp = S('lamp_0'); shadow(im, 11, 92, 7); im.alpha_composite(lp, (4, 92 - lp.height))
    glow(im, 11, 92 - lp.height + 8, 30); glow(im, 24, 66, 18, k=.3); glow(im, 74, 62, 14, k=.3)
    d = ImageDraw.Draw(im)
    for _ in range(9): x, y = r.randrange(W), r.randrange(40, 82); d.point((x, y), fill=(255, 226, 120))
    shadow(im, 49, 93, 11); im.alpha_composite(HERO, (36, 94 - 40))
    return im

def b_door():
    im = Image.new('RGBA', (W, H)); tav = S('tavern_night')
    # wycinek 1:1: drzwi, szyld z kuflem i okna tawerny
    crop = tav.crop((36, 150 - 88, 36 + W, 150)); im.alpha_composite(sky(40, [(14, 14, 40), (34, 30, 66), (66, 46, 84)]).crop((0, 0, W, 40)))
    im.alpha_composite(crop, (0, 88 - crop.height))
    sign = tav.crop((0, 76, 25, 101)); d = ImageDraw.Draw(im)
    d.line((0, 27, 26, 27), fill=(30, 16, 12), width=2); d.line((4, 28, 4, 32), fill=(150, 140, 130)); d.line((20, 28, 20, 32), fill=(150, 140, 130))
    im.alpha_composite(sign, (0, 30))
    d.rectangle((0, 86, W, 89), fill=(96, 92, 104)); d.line((0, 86, W, 86), fill=(160, 154, 170))
    cobbles(d, 90, 7, (92, 80, 96))
    d.polygon([(34, 89), (66, 89), (80, H), (20, H)], fill=(146, 36, 40)); d.line((34, 89, 20, H), fill=(214, 164, 70)); d.line((66, 89, 80, H), fill=(214, 164, 70))
    dk = Image.new('RGBA', (W, H), (16, 10, 34, 80)); im.alpha_composite(dk)
    glow(im, 48, 60, 34, k=.4); glow(im, 16, 62, 22, k=.5); glow(im, 82, 62, 22, k=.5)
    lp = S('lamp_0'); shadow(im, 88, 95, 6); im.alpha_composite(lp, (81, 95 - lp.height)); glow(im, 88, 95 - lp.height + 8, 20, k=.6)
    r = random.Random(9); d = ImageDraw.Draw(im)
    for _ in range(14): x, y = r.randrange(W), r.randrange(2, 84); d.point((x, y), fill=(255, 214, 110))
    shadow(im, 49, 95, 12); im.alpha_composite(HERO, (36, 96 - 40))
    return im

def old():
    return None

font = ImageFont.truetype('fonts/grenze-600-latin.woff2', 30)
ext = ImageFont.truetype('fonts/grenze-600-latin-ext.woff2', 30)
def label(d, x, y, s):
    for c in s:
        f = font if ord(c) < 256 or c in '„”' else ext; d.text((x, y), c, font=f, fill=(232, 212, 160)); x += f.getlength(c)
def framed(v):
    im = Image.new('RGBA', (W * K + 36, H * K + 36), (228, 208, 156, 255)); d = ImageDraw.Draw(im)
    d.rectangle((6, 6, W * K + 29, H * K + 29), fill=(30, 16, 12)); d.rectangle((10, 10, W * K + 25, H * K + 25), fill=(212, 160, 70)); d.rectangle((14, 14, W * K + 21, H * K + 21), fill=(30, 16, 12))
    im.alpha_composite(v.resize((W * K, H * K), Image.NEAREST), (18, 18)); return im
a, b = framed(a_square()), framed(b_door())
sheet = Image.new('RGBA', (a.width * 2 + 60, a.height + 70), (20, 16, 30, 255)); d = ImageDraw.Draw(sheet)
label(d, 20, 12, 'A · Rynek Hollowmere o zmierzchu'); label(d, a.width + 40, 12, 'B · Próg tawerny „Pod Złamanym Kuflem”')
sheet.alpha_composite(a, (20, 56)); sheet.alpha_composite(b, (a.width + 40, 56)); sheet.convert('RGB').save('concepts/menu/tlo_AB.png')
