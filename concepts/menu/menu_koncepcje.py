#!/usr/bin/env python3
"""Koncepcje menu (13.12.2026): A = karta bohatera na pergaminie, B = stół w tawernie.
Uruchom z folderu gry: python3 concepts/menu/menu_koncepcje.py <zrzut_tytulu.png>
Tylko PIL, bez przeglądarki. Wynik: concepts/menu/A.png i B.png."""
import sys, math, random
from PIL import Image, ImageDraw, ImageFont, ImageChops, ImageFilter, ImageEnhance

W, H, PX = 1200, 760, 3
OUT = 'concepts/menu/'
INK, SOFT, RED, GOLD, CREAM = (42, 26, 16), (92, 64, 38), (106, 22, 34), (200, 138, 42), (232, 212, 160)
random.seed(7)

def font(size, w=600):
    return ImageFont.truetype(f'fonts/grenze-{w}-latin.woff2', size) if False else _F(size, w)

_cache = {}
def _F(size, w):
    # pliki latin i latin-ext są osobne; do polskich znaków bierzemy systemową Georgię jako zapas
    k = (size, w)
    if k not in _cache:
        _cache[k] = (ImageFont.truetype(f'fonts/grenze-{w}-latin.woff2', size),
                     ImageFont.truetype(f'fonts/grenze-{w}-latin-ext.woff2', size))
    return _cache[k]

def text(d, xy, s, size=24, fill=INK, w=600, anchor='l', shadow=None):
    base, ext = _F(size, w)
    pick = lambda c: base if ord(c) < 0x100 or c in '—–’“”„·…' else ext
    width = sum(pick(c).getlength(c) for c in s)
    x, y = xy
    if anchor == 'm': x -= width / 2
    if anchor == 'r': x -= width
    for c in s:
        f = pick(c)
        if shadow: d.text((x + 2, y + size * .8 + 2), c, font=f, fill=shadow, anchor='ls')
        d.text((x, y + size * .8), c, font=f, fill=fill, anchor='ls')
        x += f.getlength(c)
    return width

def up(im, k=PX): return im.resize((im.width * k, im.height * k), Image.NEAREST)
def ui(n): return Image.open(f'assets/ui/{n}.png').convert('RGBA')

def panel(img, x, y, w, h, frame='frame_md', b=8, seal=False):
    src = ui(frame); s = src.width
    aw, ah = w // PX, h // PX
    out = Image.new('RGBA', (aw, ah))
    par = ui('parchment')
    for i in range(0, aw, 32):
        for j in range(0, ah, 32): out.paste(par, (i, j))
    def tile(box, tw, th, at):
        t = src.crop(box)
        layer = Image.new('RGBA', (tw, th))
        for i in range(0, tw, t.width):
            for j in range(0, th, t.height): layer.paste(t, (i, j))
        out.alpha_composite(layer, at)
    tile((b, 0, s - b, b), aw - 2 * b, b, (b, 0)); tile((b, s - b, s - b, s), aw - 2 * b, b, (b, ah - b))
    tile((0, b, b, s - b), b, ah - 2 * b, (0, b)); tile((s - b, b, s, s - b), b, ah - 2 * b, (aw - b, b))
    for sx, dx in ((0, 0), (s - b, aw - b)):
        for sy, dy in ((0, 0), (s - b, ah - b)): out.alpha_composite(src.crop((sx, sy, sx + b, sy + b)), (dx, dy))
    big = up(out)
    sh = Image.new('RGBA', img.size)
    ImageDraw.Draw(sh).rectangle((x + 8, y + 12, x + big.width + 8, y + big.height + 12), fill=(0, 0, 0, 130))
    img.alpha_composite(sh.filter(ImageFilter.GaussianBlur(10)))
    img.alpha_composite(big, (x, y))
    if seal: img.alpha_composite(up(ui('seal')), (x + big.width - 52, y - 24))

def plate(img, x, y, w, h):
    """mała tabliczka pergaminowa (cienka ramka, żeby tekst się mieścił)"""
    d = ImageDraw.Draw(img)
    d.rectangle((x + 5, y + 7, x + w + 5, y + h + 7), fill=(10, 4, 2))
    d.rectangle((x, y, x + w, y + h), fill=(30, 16, 12))
    d.rectangle((x + 3, y + 3, x + w - 3, y + h - 3), fill=(212, 160, 70))
    d.rectangle((x + 6, y + 6, x + w - 6, y + h - 6), fill=(92, 56, 32))
    d.rectangle((x + 9, y + 9, x + w - 9, y + h - 9), fill=(232, 212, 160))
    for cx in (x, x + w - 9):
        for cy in (y, y + h - 9): d.rectangle((cx, cy, cx + 9, cy + 9), fill=(240, 200, 110), outline=(30, 16, 12), width=3)

def rule(img, cx, y, w):
    d = ImageDraw.Draw(img)
    d.rectangle((cx - w // 2, y + 9, cx + w // 2, y + 11), fill=(154, 108, 48))
    r = up(ui('rule')); img.alpha_composite(r, (cx - r.width // 2, y))

# ---------- ikony pikselowe 12x12 ----------
ICONS = {
 'sword': ["..........oo","........ookw","........okwo","......ookwo.",".....okwwo..",".o..okwwo...",".oookwwo....","..oowwo.....","..ooooo.....",".obo..oo....","obo.........","oo.........."],
 'book':  ["............",".oooooooooo.",".orrrrrrrro.",".orggggggro.",".orrrggrrro.",".orrrggrrro.",".orggggggro.",".orrrrrrrro.",".ooooooooooo",".owwwwwwwwwo",".ooooooooooo","............"],
 'gear':  ["....oooo....",".oo.ogGo.oo.",".oGooggooGo.",".ooggggggoo.","ooggoooogGoo","ogggo..oggGo","ogggo..oggGo","ooggoooogGoo",".ooggggggoo.",".oGooggooGo.",".oo.ogGo.oo.","....oooo...."],
 'quill': [".........ooo","........owwo",".......owwwo","......owwwo.",".....owwko..","....owwko...","...owwko....","...okko.....","..okoo......","..oo........",".oo...ooooo.","oo.........."],
 'scroll':["..oooooooo..",".oGggggggGo.",".ooooooooooo","..owwwwwwo..","..owkkkkwo..","..owwwwwwo..","..owkkkwwo..","..owwwwwwo..",".ooooooooooo",".oGggggggGo.","..oooooooo..","............"],
}
PAL = {'o': (30, 16, 12), 'w': (238, 232, 214), 'k': (150, 150, 170), 'b': (122, 74, 40), 'r': (128, 34, 44), 'g': (224, 172, 70), 'G': (150, 100, 36)}

def icon(img, name, x, y, k=3):
    im = Image.new('RGBA', (12, 12))
    for j, row in enumerate(ICONS[name]):
        for i, c in enumerate(row):
            if c != '.': im.putpixel((i, j), PAL[c] + (255,))
    img.alpha_composite(up(im, k), (x, y))

def pointer(img, x, y): img.alpha_composite(up(ui('pointer')), (x, y))

def kbd(d, x, y, s):
    d.rectangle((x, y, x + 34, y + 30), outline=(160, 124, 82), width=2)
    text(d, (x + 17, y + 4), s, 17, SOFT, anchor='m')

# ---------- winiety miejsc (mały pixel art) ----------
def hero_sprite(): return Image.open('assets/hero.png').convert('RGBA').crop((0, 0, 24, 40))

def vignette(w, h, kind, hero=True):
    r = random.Random(hash(kind) % 999 + w)
    im = Image.new('RGBA', (w, h)); d = ImageDraw.Draw(im)
    sky = {'dusk': ((60, 40, 90), (226, 130, 80)), 'night': ((10, 14, 40), (44, 54, 100)),
           'day': ((90, 150, 200), (200, 220, 210)), 'tavern': ((40, 22, 16), (96, 54, 30))}[kind]
    for y in range(h):
        t = int(y / h * 6) / 5
        d.line((0, y, w, y), fill=tuple(int(a + (b - a) * min(t, 1)) for a, b in zip(*sky)))
    g = int(h * .72)
    if kind == 'tavern':
        for x in range(0, w, 9): d.line((x, 0, x, g), fill=(58, 32, 20))
        d.rectangle((3, g - 24, 17, g), fill=(70, 58, 56), outline=(28, 18, 14))
        d.rectangle((6, g - 13, 14, g - 2), fill=(30, 14, 10))
        for i, c in enumerate([(255, 120, 30), (255, 190, 60), (255, 230, 140)]):
            d.polygon([(7 + i, g - 2), (13 - i, g - 2), (10, g - 12 + i * 3)], fill=c)
        d.rectangle((w - 16, g - 30, w - 3, g - 28), fill=(120, 76, 40))
        for x in (w - 14, w - 9, w - 5): d.rectangle((x, g - 35, x + 2, g - 31), fill=(150, 160, 150))
        d.rectangle((0, g, w, h), fill=(84, 52, 30))
        for y in range(g, h, 5): d.line((0, y, w, y), fill=(50, 30, 18))
    else:
        if kind == 'night':
            for _ in range(w // 3): d.point((r.randrange(w), r.randrange(g - 8)), fill=(220, 224, 255))
            d.ellipse((w - 17, 4, w - 6, 15), fill=(220, 226, 240)); d.point((w - 13, 8), fill=(170, 180, 210))
        else:
            sun = (255, 214, 130) if kind == 'dusk' else (255, 244, 190)
            d.ellipse((w - 19, g - 24 if kind == 'dusk' else 5, w - 8, g - 13 if kind == 'dusk' else 16), fill=sun)
        hill = {'dusk': (90, 52, 84), 'night': (24, 30, 64), 'day': (96, 140, 110)}[kind]
        d.polygon([(0, g - 8), (w * .25, g - 20), (w * .55, g - 6), (w * .8, g - 16), (w, g - 7), (w, g), (0, g)], fill=hill)
        for bx in (4, 17, w - 24):                      # domy Hollowmere
            d.rectangle((bx, g - 9, bx + 11, g), fill=(64, 42, 44))
            d.polygon([(bx - 2, g - 9), (bx + 5, g - 16), (bx + 13, g - 9)], fill=(120, 48, 40))
            d.rectangle((bx + 3, g - 6, bx + 4, g - 4), fill=(255, 204, 100)); d.rectangle((bx + 8, g - 6, bx + 9, g - 4), fill=(255, 204, 100))
        ground = {'dusk': (86, 74, 46), 'night': (26, 40, 40), 'day': (92, 130, 58)}[kind]
        d.rectangle((0, g, w, h), fill=ground)
        d.polygon([(w / 2 - 4, g), (w / 2 + 4, g), (w / 2 + 14, h), (w / 2 - 14, h)], fill=tuple(min(255, c + 34) for c in ground))
        for _ in range(w):
            x, y = r.randrange(w), r.randrange(g + 1, h); d.point((x, y), fill=tuple(int(c * r.choice((.75, 1.25))) for c in ground))
    if hero:
        sh = Image.new('RGBA', (w, h)); ImageDraw.Draw(sh).ellipse((w / 2 - 9, h - 9, w / 2 + 9, h - 4), fill=(0, 0, 0, 110)); im.alpha_composite(sh)
        im.alpha_composite(hero_sprite(), (w // 2 - 12, h - 46))
    return im

def framed(img, v, x, y, k):
    d = ImageDraw.Draw(img); w, h = v.width * k, v.height * k
    d.rectangle((x - 9, y - 9, x + w + 8, y + h + 8), fill=(30, 16, 12))
    d.rectangle((x - 6, y - 6, x + w + 5, y + h + 5), fill=(212, 160, 70))
    d.rectangle((x - 3, y - 3, x + w + 2, y + h + 2), fill=(30, 16, 12))
    img.alpha_composite(up(v, k), (x, y))
    for cx in (x - 9, x + w - 3):
        for cy in (y - 9, y + h - 3):
            d.rectangle((cx, cy, cx + 11, cy + 11), fill=(240, 200, 110), outline=(30, 16, 12), width=3)

def bar(d, x, y, w, frac, col):
    d.rectangle((x, y, x + w, y + 14), fill=(40, 22, 16))
    d.rectangle((x + 3, y + 3, x + 3 + int((w - 6) * frac), y + 11), fill=col)
    d.line((x + 3, y + 4, x + 3 + int((w - 6) * frac), y + 4), fill=tuple(min(255, c + 70) for c in col), width=2)

def game_bg():
    g = Image.open('concept/Hollowmere_dzien.png').convert('RGB')
    k = max(W / g.width, H / g.height)
    g = g.resize((round(g.width * k), round(g.height * k)), Image.NEAREST).crop((0, 0, W, H))
    return ImageEnhance.Brightness(g.filter(ImageFilter.GaussianBlur(1.5))).enhance(.38).convert('RGBA')

SAVES = [('Autozapis', 'tavern', 'Pod Złamanym Kuflem', 'Dzień 4 · 21:10', '2 min temu', 3),
         ('Zapis I', 'dusk', 'Hollowmere, rynek', 'Dzień 3 · 17:40', 'wczoraj', 3),
         ('Zapis II', 'day', 'Farma Pella', 'Dzień 2 · 11:05', '9 grudnia', 2),
         ('Zapis III', None, '', '', '', 0)]

# ================= wspólne (po krytyce) =================
def mix(a, b, t): return tuple(int(x + (y - x) * t) for x, y in zip(a, b))
BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]

def scene(w, h, kind, hero=True):
    """winieta miejsca: niebo z ditheringiem, plany, dachówki, kominek, poświata"""
    r = random.Random(w * 7 + len(kind))
    im = Image.new('RGBA', (w, h)); d = ImageDraw.Draw(im); g = int(h * .72)
    if kind == 'tavern':
        for x in range(0, w, 8):
            d.rectangle((x, 0, x + 7, g), fill=r.choice([(52, 30, 20), (60, 34, 22), (46, 27, 18)])); d.line((x, 0, x, g), fill=(24, 13, 9))
        d.rectangle((0, 3, w, 7), fill=(34, 19, 12)); d.line((0, 7, w, 7), fill=(92, 58, 34))
        for yy in range(g - 30, g, 5):                      # kamienny kominek
            for xx in range(1 + (yy // 5 % 2) * 3, 22, 7):
                d.rectangle((xx, yy, xx + 5, yy + 3), fill=r.choice([(96, 86, 84), (80, 72, 74), (110, 98, 92)]), outline=(30, 20, 18))
        d.rectangle((0, g - 33, 25, g - 30), fill=(122, 78, 40), outline=(30, 16, 12)); d.rectangle((6, g - 16, 17, g), fill=(14, 6, 6))
        for i, col in enumerate([(200, 60, 20), (255, 140, 30), (255, 220, 110)]):
            d.polygon([(7 + i * 2, g - 1), (9 + i, g - 9 + i * 3), (11, g - 14 + i * 3), (14 - i, g - 7 + i * 2), (16 - i * 2, g - 1)], fill=col)
        d.rectangle((w - 22, g - 31, w - 2, g - 29), fill=(132, 84, 44)); d.rectangle((w - 22, g - 18, w - 2, g - 16), fill=(132, 84, 44))
        for i, x in enumerate(range(w - 20, w - 4, 4)):
            d.rectangle((x, g - 36 + i % 2, x + 2, g - 32), fill=[(90, 130, 100), (150, 60, 50), (170, 160, 130), (80, 90, 140)][i % 4]); d.point((x + 1, g - 37 + i % 2), fill=(220, 210, 180))
        d.ellipse((w - 18, g - 9, w - 4, g + 6), fill=(110, 68, 34), outline=(30, 16, 12)); d.line((w - 18, g - 3, w - 4, g - 3), fill=(90, 90, 104))
        d.rectangle((0, g, w, h), fill=(70, 42, 26))
        for y in range(g + 3, h, 4):
            d.line((0, y, w, y), fill=(38, 22, 14))
            for x in range(r.randrange(14), w, 19): d.line((x, y - 3, x, y), fill=(38, 22, 14))
        d.ellipse((w // 2 - 17, h - 11, w // 2 + 17, h - 1), fill=(112, 32, 36), outline=(196, 146, 66))
        lx, ly = 11, g - 8
    else:
        stops = {'dusk': [(34, 24, 66), (104, 52, 100), (196, 88, 90), (244, 156, 86)], 'night': [(6, 8, 26), (16, 24, 58), (34, 48, 92), (62, 78, 118)],
                 'day': [(62, 120, 184), (104, 164, 208), (160, 204, 218), (214, 230, 208)]}[kind]
        for y in range(g):
            v = y / g * 2.999
            for x in range(w):
                i = int(v + (BAYER[y % 4][x % 4] + .5) / 16 - .5); d.point((x, y), fill=stops[max(0, min(3, i))])
        if kind == 'night':
            for _ in range(w): d.point((r.randrange(w), r.randrange(max(2, g - 16))), fill=r.choice([(240, 244, 255), (150, 160, 210)]))
        mx, my = w - 14, (g - 22 if kind == 'dusk' else 10)
        d.ellipse((mx - 6, my - 6, mx + 6, my + 6), fill=(224, 230, 244) if kind == 'night' else (255, 226, 150))
        if kind == 'night':
            for dx, dy in ((-2, -2), (2, 1), (-1, 3)): d.point((mx + dx, my + dy), fill=(160, 172, 204))
        far = mix(stops[2], (20, 20, 50), .45); near = mix(stops[1], (10, 14, 30), .5)
        d.polygon([(0, g - 14), (w * .2, g - 30), (w * .38, g - 16), (w * .62, g - 34), (w * .84, g - 18), (w, g - 26), (w, g), (0, g)], fill=far)
        d.line([(w * .56, g - 27), (w * .62, g - 34), (w * .68, g - 28)], fill=(220, 214, 230))
        for x in range(-2, w + 4, 5):
            th = r.randint(7, 16); d.polygon([(x - 3, g - 3), (x, g - 3 - th), (x + 3, g - 3)], fill=near)
        for bx, bw, bh in ((1, 17, 12), (w - 20, 17, 10), (w - 34, 11, 7)):
            d.rectangle((bx, g - bh, bx + bw, g), fill=(150, 122, 96) if kind == 'day' else (96, 74, 70), outline=(30, 18, 20))
            for tx in (bx + 1, bx + bw // 2, bx + bw - 1): d.line((tx, g - bh, tx, g), fill=(52, 30, 24))
            d.polygon([(bx - 2, g - bh), (bx + bw // 2, g - bh - 10), (bx + bw + 2, g - bh)], fill=(134, 54, 42), outline=(30, 14, 14))
            for k in range(3, 9, 3): d.line((bx + bw // 2 - k, g - bh - 10 + k, bx + bw // 2 + k, g - bh - 10 + k), fill=(92, 34, 32))
            d.rectangle((bx + bw // 2 + 4, g - bh - 10, bx + bw // 2 + 6, g - bh - 5), fill=(80, 70, 74))
            for wx in (bx + 3, bx + bw - 6):
                d.rectangle((wx, g - bh + 3, wx + 2, g - bh + 6), fill=(255, 204, 104) if kind != 'day' else (70, 100, 130), outline=(30, 16, 12))
        ground = {'dusk': (74, 66, 42), 'night': (22, 36, 40), 'day': (88, 128, 54)}[kind]
        d.rectangle((0, g, w, h), fill=ground)
        d.polygon([(w / 2 - 4, g), (w / 2 + 4, g), (w / 2 + 18, h), (w / 2 - 18, h)], fill=mix(ground, (200, 170, 120), .4))
        for _ in range(w * 3):
            x, y = r.randrange(w), r.randrange(g + 1, h); d.line((x, y, x, y - r.randint(0, 2)), fill=mix(ground, r.choice([(0, 0, 0), (220, 230, 140)]), .25))
        lx, ly = (8, g - 6)
    if hero:
        sh = Image.new('RGBA', (w, h)); ImageDraw.Draw(sh).ellipse((w / 2 - 10, h - 9, w / 2 + 12, h - 3), fill=(0, 0, 0, 130)); im.alpha_composite(sh)
        im.alpha_composite(hero_sprite(), (w // 2 - 12, h - 46))
    glow_l = Image.new('RGB', (w, h)); gd = ImageDraw.Draw(glow_l)
    for rad, v in ((30, 16), (20, 30), (11, 50)): gd.ellipse((lx - rad, ly - rad, lx + rad, ly + rad), fill=(v, v * 6 // 10, v // 5))
    a = im.getchannel('A'); im = ImageChops.add(im.convert('RGB'), glow_l.filter(ImageFilter.GaussianBlur(3))).convert('RGBA'); im.putalpha(a)
    return im
vignette = scene

_panel = panel
def panel(img, x, y, w, h, frame='frame_md', b=8, seal=False):
    """pergamin przypalony przy brzegach, z plamami i światłem świecy"""
    _panel(img, x, y, w, h, frame, b, False)
    e = b * PX; iw, ih = w - 2 * e, h - 2 * e
    burn = Image.new('L', (iw // 6, ih // 6), 0); bd = ImageDraw.Draw(burn); r = random.Random(w + h)
    for i in range(10): bd.rectangle((i, i, burn.width - 1 - i, burn.height - 1 - i), outline=int(150 * (1 - i / 10) ** 1.6))
    for _ in range(9):
        cx, cy, cr = r.randrange(burn.width), r.randrange(burn.height), r.randint(3, 9); bd.ellipse((cx - cr, cy - cr, cx + cr, cy + cr), outline=34, width=1)
    burn = burn.resize((iw, ih), Image.NEAREST)
    base = Image.new('RGBA', (iw, ih), (92, 48, 18, 0)); base.putalpha(burn); img.alpha_composite(base, (x + e, y + e))
    lit = Image.new('L', (iw, ih), 0); ImageDraw.Draw(lit).ellipse((-iw // 3, -ih // 3, iw * 3 // 4, ih * 3 // 4), fill=255)
    lit = lit.filter(ImageFilter.GaussianBlur(120))
    shade = Image.new('RGBA', (iw, ih), (30, 14, 6, 0)); shade.putalpha(lit.point(lambda v: int((255 - v) * .24))); img.alpha_composite(shade, (x + e, y + e))
    if seal:
        s = up(ui('seal')); d = ImageDraw.Draw(img); sx, sy = x + w - e - 76, y + e + 2
        for dx in (12, 40): d.polygon([(sx + dx, sy + 44), (sx + dx + 18, sy + 44), (sx + dx + 16, sy + 98), (sx + dx + 9, sy + 84), (sx + dx + 1, sy + 98)], fill=(132, 30, 40), outline=(30, 16, 12))
        img.alpha_composite(s, (sx, sy))

def button(img, x, y, w, s, kind='main'):
    plate(img, x, y, w, 46); d = ImageDraw.Draw(img)
    if kind == 'main':
        d.rectangle((x + 9, y + 9, x + w - 9, y + 37), fill=(124, 28, 40)); text(d, (x + w / 2, y + 9), s, 24, (255, 224, 150), 800, 'm')
    else: text(d, (x + w / 2, y + 9), s, 22, SOFT, anchor='m')

def legend(d, cx, y, pairs, fill=INK, edge=(110, 76, 44)):
    widths = [max(30, len(k) * 11 + 16) + 8 + int(_F(19, 600)[0].getlength(v.encode('ascii', 'replace').decode())) + 26 for k, v in pairs]
    x = cx - sum(widths) / 2
    for (k, v), wd in zip(pairs, widths):
        kw = max(30, len(k) * 11 + 16)
        d.rectangle((x, y, x + kw, y + 26), outline=edge, width=2); text(d, (x + kw / 2, y + 2), k, 18, fill, anchor='m')
        text(d, (x + kw + 8, y + 3), v, 19, fill); x += wd

def bars(d, x, y, w, col_t=SOFT):
    for i, (lab, cur, mx, col) in enumerate([('Życie', 82, 100, (160, 40, 44)), ('Mana', 22, 40, (50, 80, 170)), ('Kondycja', 94, 100, (90, 130, 50))]):
        yy = y + i * 24; text(d, (x, yy - 5), lab, 20, col_t); bar(d, x + 90, yy, w, cur / mx, col); text(d, (x + 90 + w + 10, yy - 5), f'{cur}/{mx}', 19, col_t)

def confirm(bg):
    im = bg.copy(); dim = Image.new('RGBA', im.size, (8, 4, 14, 170)); im.alpha_composite(dim)
    panel(im, 330, 222, 540, 312); d = ImageDraw.Draw(im)
    text(d, (600, 252), 'Nadpisać Zapis I?', 40, (74, 26, 22), 800, 'm'); rule(im, 600, 304, 420)
    text(d, (600, 334), 'Zniknie: Hollowmere, rynek', 26, INK, anchor='m')
    text(d, (600, 368), 'Dzień 3 · 17:40 · Aren, poziom 3', 21, SOFT, anchor='m')
    button(im, 374, 420, 200, 'Nie, zostaw'); button(im, 626, 420, 200, 'Tak, nadpisz', 'quiet'); pointer(im, 340, 434)
    legend(d, 600, 478, [('A D', 'wybór'), ('E', 'zatwierdź'), ('Esc', 'wróć')])
    return im

# ================= A: karta bohatera =================
def a_title(shot):
    im = shot.copy()
    panel(im, 270, 414, 660, 318); d = ImageDraw.Draw(im)
    framed(im, scene(64, 62, 'tavern'), 308, 450, 4)
    plate(im, 594, 446, 298, 82); d.rectangle((603, 455, 883, 519), fill=(246, 228, 178))
    pointer(im, 562, 470); text(d, (612, 452), 'Kontynuuj', 36, RED, 800)
    text(d, (612, 494), 'Tawerna · dzień 4, 21:10 · poz. 3', 20, SOFT)
    for i, (ic, s) in enumerate([('book', 'Kronika'), ('quill', 'Nowa gra'), ('gear', 'Ustawienia')]):
        icon(im, ic, 590, 548 + i * 46); text(d, (638, 550 + i * 46), s, 28)
    legend(d, 736, 690, [('W S', 'wybór'), ('E', 'zatwierdź')])
    return im

def a_pause():
    im = game_bg()
    panel(im, 210, 100, 780, 560, seal=True); d = ImageDraw.Draw(im)
    text(d, (600, 130), 'Pauza', 52, (74, 26, 22), 800, 'm')
    text(d, (600, 186), 'Hollowmere, rynek · dzień 3, 17:40 · deszcz', 22, SOFT, anchor='m')
    rule(im, 600, 216, 660)
    framed(im, scene(64, 68, 'dusk'), 260, 262, 4)
    text(d, (388, 544), 'Aren, człowiek · poziom 3', 23, INK, anchor='m')
    for i, (ic, s, k) in enumerate([('sword', 'Wróć do gry', 'Esc'), ('book', 'Kronika', None), ('gear', 'Ustawienia', None), ('scroll', 'Do ekranu tytułowego', None)]):
        y = 264 + i * 54
        if i == 0: d.rectangle((590, y - 4, 940, y + 44), fill=(246, 228, 178), outline=(154, 108, 48), width=3)
        icon(im, ic, 608, y + 2); text(d, (660, y + 2), s, 30, RED if i == 0 else INK, 800 if i == 0 else 600)
        if k: kbd(d, 894, y + 5, k)
    pointer(im, 552, 272)
    bars(d, 556, 498, 210)
    legend(d, 600, 600, [('W S', 'wybór'), ('E', 'zatwierdź'), ('F5', 'szybki zapis'), ('F9', 'szybkie wczytanie')])
    return im

def a_chron():
    im = game_bg()
    panel(im, 180, 22, 840, 718, seal=True); d = ImageDraw.Draw(im)
    text(d, (600, 46), 'Kronika', 48, (74, 26, 22), 800, 'm'); rule(im, 600, 106, 700)
    for i, (name, kind, place, when, ago, lvl) in enumerate(SAVES):
        y = 136 + i * 118
        if i == 1:
            d.rectangle((230, y - 6, 970, y + 106), fill=(246, 228, 178), outline=(154, 108, 48), width=3); pointer(im, 194, y + 40)
        if kind:
            framed(im, scene(64, 44, kind, False), 250, y + 6, 2)
            im.alpha_composite(up(hero_sprite(), 2), (290, y + 14))
            text(d, (404, y + 4), place, 30, RED if i == 1 else INK, 800 if i == 1 else 600)
            text(d, (404, y + 42), f'{when} · poziom {lvl}', 23, SOFT)
            text(d, (404, y + 72), f'{name} · {ago}', 20, SOFT)
        else:
            d.rectangle((244, y + 2, 382, y + 98), outline=(160, 124, 82), width=3)
            icon(im, 'quill', 295, y + 32)
            text(d, (404, y + 18), 'Zapis III · pusta karta', 30, SOFT); text(d, (404, y + 58), 'E: zapisz tutaj', 22, SOFT)
        if i == 1:
            button(im, 790, y + 2, 160, 'Wczytaj'); button(im, 802, y + 58, 136, 'Nadpisz', 'quiet')
        if i == 0: text(d, (950, y + 40), 'tylko do wczytania', 19, SOFT, anchor='r')
        if i < 3: d.line((250, y + 111, 950, y + 111), fill=(160, 124, 82), width=2)
    for x, s in ((262, 'Eksportuj do pliku'), (622, 'Importuj z pliku')):
        plate(im, x, 620, 316, 50); icon(im, 'scroll', x + 30, 627); text(d, (x + 180, 630), s, 24, anchor='m')
    legend(d, 600, 686, [('W S', 'zapis'), ('A D', 'akcja'), ('E', 'zatwierdź'), ('Esc', 'wróć')])
    return im

# ================= B: stół w tawernie =================
TW, TH = 400, 254
def table_base():
    r = random.Random(3)
    im = Image.new('RGBA', (TW, TH)); d = ImageDraw.Draw(im)
    y = 0
    while y < TH:
        h = r.randint(30, 40); base = r.choice([(92, 56, 32), (104, 64, 36), (84, 50, 30)])
        d.rectangle((0, y, TW, y + h), fill=base)
        for _ in range(140):
            x, yy, l = r.randrange(TW), r.randrange(y + 2, y + h - 1), r.randint(3, 22)
            d.line((x, yy, x + l, yy), fill=tuple(int(c * r.choice((.8, .86, 1.14))) for c in base))
        for _ in range(2):
            x, yy = r.randrange(TW), r.randrange(y + 6, y + h - 6)
            d.ellipse((x - 5, yy - 3, x + 5, yy + 3), outline=(60, 34, 20)); d.ellipse((x - 2, yy - 1, x + 2, yy + 1), fill=(44, 24, 14))
        d.line((0, y, TW, y), fill=(34, 18, 10), width=2); d.line((0, y + 2, TW, y + 2), fill=(132, 86, 50))
        for x in (8, TW - 10): d.rectangle((x, y + h // 2, x + 2, y + h // 2 + 2), fill=(40, 34, 34)); d.point((x, y + h // 2), fill=(150, 140, 130))
        y += h
    return im

O = (30, 16, 12)
def shadow(im, box, ell=False):
    s = Image.new('RGBA', im.size); d = ImageDraw.Draw(s)
    b = (box[0] + 4, box[1] + 5, box[2] + 4, box[3] + 5)
    (d.ellipse if ell else d.rectangle)(b, fill=(10, 4, 2, 120)); im.alpha_composite(s)

def candle(d, x, y):
    d.ellipse((x - 15, y + 8, x + 15, y + 22), fill=(120, 84, 34), outline=O); d.ellipse((x - 11, y + 9, x + 11, y + 18), fill=(196, 148, 60))
    d.ellipse((x + 12, y + 10, x + 22, y + 19), outline=(196, 148, 60), width=2)
    d.rectangle((x - 6, y - 14, x + 6, y + 14), fill=(232, 218, 184), outline=O)
    d.line((x - 3, y - 13, x - 3, y + 12), fill=(255, 244, 214), width=2); d.line((x + 4, y - 13, x + 4, y + 13), fill=(188, 166, 130), width=2)
    for dx, l in ((-6, 10), (2, 6), (5, 15)): d.line((x + dx, y - 14, x + dx, y - 14 + l), fill=(246, 234, 202), width=2)
    d.line((x, y - 18, x, y - 14), fill=O)
    d.polygon([(x, y - 32), (x + 5, y - 22), (x, y - 17), (x - 5, y - 22)], fill=(255, 150, 40))
    d.polygon([(x, y - 28), (x + 3, y - 21), (x, y - 18), (x - 3, y - 21)], fill=(255, 220, 90)); d.point((x, y - 21), fill=(255, 255, 230))

def open_book(im, x, y, w, h):
    shadow(im, (x, y, x + w, y + h)); d = ImageDraw.Draw(im); m = x + w // 2
    d.rectangle((x, y, x + w, y + h), fill=(104, 30, 38), outline=O)
    for cx, cy in ((x, y), (x + w - 7, y), (x, y + h - 7), (x + w - 7, y + h - 7)): d.rectangle((cx, cy, cx + 7, cy + 7), fill=(214, 164, 68), outline=O)
    for i in range(3): d.rectangle((x + 4 + i, y + 3 + i, x + w - 4 - i, y + h - 3 - i), outline=[(150, 124, 86), (184, 160, 116), (232, 214, 166)][i])
    d.rectangle((x + 7, y + 6, x + w - 7, y + h - 6), fill=(232, 214, 166))
    for i in range(10):
        c = tuple(int(a * (.66 + i * .034)) for a in (232, 214, 166))
        d.line((m - i, y + 6, m - i, y + h - 6), fill=c); d.line((m + i, y + 6, m + i, y + h - 6), fill=c)
    d.line((m, y + 4, m, y + h - 4), fill=(92, 64, 38))
    d.polygon([(m + 6, y + h - 8), (m + 13, y + h - 8), (m + 15, y + h + 16), (m + 11, y + h + 11), (m + 8, y + h + 17)], fill=(170, 36, 44), outline=O)

def scribble(d, x, y, w, n, seed):
    r = random.Random(seed)
    for i in range(n):
        cx = x
        while cx < x + w - 4:
            l = r.randint(3, 9); d.line((cx, y + i * 6, min(cx + l, x + w), y + i * 6), fill=(150, 116, 78)); cx += l + 2

def map_obj(im, x, y):
    shadow(im, (x, y, x + 96, y + 70)); d = ImageDraw.Draw(im); r = random.Random(11)
    d.polygon([(x, y + 3), (x + 30, y), (x + 62, y + 4), (x + 96, y + 1), (x + 94, y + 68), (x + 62, y + 72), (x + 30, y + 67), (x + 2, y + 70)], fill=(214, 190, 134), outline=O)
    for fx in (30, 62): d.line((x + fx, y + 3, x + fx, y + 68), fill=(180, 152, 100))
    d.line([(x + 8, y + 60), (x + 24, y + 46), (x + 22, y + 30), (x + 40, y + 20), (x + 52, y + 34), (x + 70, y + 40), (x + 80, y + 18)], fill=(92, 120, 150), width=2)
    for _ in range(9):
        tx, ty = r.randint(x + 6, x + 40), r.randint(y + 8, y + 26); d.polygon([(tx, ty), (tx + 3, ty + 6), (tx - 3, ty + 6)], fill=(96, 112, 60))
    for tx, ty in ((68, 62), (78, 58), (86, 63)): d.polygon([(x + tx, y + ty - 12), (x + tx + 7, y + ty), (x + tx - 7, y + ty)], outline=(92, 64, 38))
    for i in range(12): d.point((x + 14 + i * 5, y + 54 - i * 2 - (i % 3)), fill=(120, 30, 30))
    d.line((x + 70, y + 26, x + 78, y + 34), fill=(150, 30, 36), width=2); d.line((x + 78, y + 26, x + 70, y + 34), fill=(150, 30, 36), width=2)
    # pionek bohatera
    d.ellipse((x + 45, y + 45, x + 59, y + 51), fill=(40, 20, 16)); d.polygon([(x + 47, y + 47), (x + 52, y + 34), (x + 57, y + 47)], fill=(70, 100, 170), outline=O); d.ellipse((x + 49, y + 30, x + 55, y + 36), fill=(224, 176, 130), outline=O)

def compass(im, x, y, R=26):
    shadow(im, (x - R, y - R, x + R, y + R), True); d = ImageDraw.Draw(im)
    d.ellipse((x - 5, y - R - 8, x + 5, y - R + 2), outline=(214, 164, 68), width=2)
    for r, c in ((R, O), (R - 1, (150, 100, 36)), (R - 3, (224, 176, 72)), (R - 6, (110, 72, 30)), (R - 7, (226, 214, 180))): d.ellipse((x - r, y - r, x + r, y + r), fill=c)
    for a in range(0, 360, 30):
        ra = math.radians(a); d.line((x + math.cos(ra) * (R - 11), y + math.sin(ra) * (R - 11), x + math.cos(ra) * (R - 8), y + math.sin(ra) * (R - 8)), fill=(92, 64, 38))
    d.polygon([(x + 12, y - 13), (x + 3, y + 3), (x - 3, y - 3)], fill=(176, 40, 46), outline=O); d.polygon([(x - 12, y + 13), (x + 3, y + 3), (x - 3, y - 3)], fill=(90, 100, 130), outline=O)
    d.ellipse((x - 2, y - 2, x + 2, y + 2), fill=(240, 200, 90), outline=O); d.arc((x - R + 9, y - R + 9, x + R - 9, y + R - 9), 190, 260, fill=(255, 250, 230), width=2)

def mug(im, x, y):
    shadow(im, (x - 15, y - 18, x + 15, y + 22), True); d = ImageDraw.Draw(im)
    d.ellipse((x + 8, y - 8, x + 28, y + 14), outline=O, width=6); d.ellipse((x + 10, y - 6, x + 26, y + 12), outline=(150, 98, 52), width=3)
    d.rectangle((x - 14, y - 12, x + 14, y + 18), fill=(140, 90, 48), outline=O); d.ellipse((x - 14, y + 11, x + 14, y + 23), fill=(120, 74, 40), outline=O); d.rectangle((x - 13, y + 8, x + 13, y + 17), fill=(140, 90, 48))
    for dx in (-7, 0, 7): d.line((x + dx, y - 8, x + dx, y + 17), fill=(100, 62, 32))
    for yy in (-6, 11): d.rectangle((x - 14, y + yy, x + 14, y + yy + 3), fill=(110, 110, 122), outline=O)
    d.ellipse((x - 14, y - 19, x + 14, y - 5), fill=(90, 52, 30), outline=O)
    for bx, by, br in ((-8, -13, 6), (0, -15, 7), (8, -12, 5), (-2, -10, 5)): d.ellipse((x + bx - br, y + by - br, x + bx + br, y + by + br), fill=(244, 234, 208))

def inkwell(im, x, y):
    shadow(im, (x - 10, y - 8, x + 10, y + 10), True); d = ImageDraw.Draw(im)
    d.ellipse((x - 11, y - 8, x + 11, y + 12), fill=(44, 52, 80), outline=O); d.ellipse((x - 5, y - 9, x + 5, y - 1), fill=(10, 8, 20), outline=(214, 164, 68))
    d.line((x + 1, y - 6, x + 30, y - 44), fill=(226, 218, 196), width=2)
    d.polygon([(x + 12, y - 20), (x + 16, y - 40), (x + 36, y - 56), (x + 34, y - 36), (x + 22, y - 24)], fill=(238, 232, 214), outline=O)
    d.line((x + 12, y - 20, x + 36, y - 54), fill=(150, 140, 120))

def coins(d, x, y):
    for dx, dy in ((0, 0), (11, 3), (5, 9), (5, 6), (-7, 8), (17, 11)):
        d.ellipse((x + dx, y + dy, x + dx + 10, y + dy + 7), fill=(196, 140, 44), outline=O); d.ellipse((x + dx + 2, y + dy + 1, x + dx + 7, y + dy + 4), fill=(250, 214, 110))

def scroll(im, x, y):
    shadow(im, (x, y, x + 62, y + 18)); d = ImageDraw.Draw(im)
    d.rectangle((x + 4, y + 2, x + 58, y + 16), fill=(222, 200, 146), outline=O); d.line((x + 6, y + 5, x + 56, y + 5), fill=(246, 230, 184), width=2); d.line((x + 6, y + 14, x + 56, y + 14), fill=(176, 148, 98), width=2)
    for ex in (x, x + 56): d.ellipse((ex, y, ex + 8, y + 18), fill=(196, 170, 118), outline=O); d.ellipse((ex + 2, y + 6, ex + 6, y + 12), fill=(120, 76, 40))
    d.rectangle((x + 27, y + 2, x + 34, y + 16), fill=(150, 32, 42), outline=O); d.polygon([(x + 30, y + 16), (x + 24, y + 26), (x + 30, y + 23), (x + 36, y + 27)], fill=(150, 32, 42), outline=O)

def letter(im, x, y):
    shadow(im, (x, y, x + 56, y + 36)); d = ImageDraw.Draw(im)
    d.rectangle((x, y, x + 56, y + 36), fill=(228, 210, 162), outline=O); d.line((x, y, x + 28, y + 20), fill=(150, 120, 80)); d.line((x + 56, y, x + 28, y + 20), fill=(150, 120, 80))
    d.ellipse((x + 21, y + 13, x + 36, y + 28), fill=(150, 32, 42), outline=O); d.line([(x + 25, y + 18), (x + 28, y + 24), (x + 32, y + 18)], fill=(240, 196, 90), width=2)

def light(im, lx, ly, R=260, dark=.34):
    """ciepłe światło świecy w schodkach z ditheringiem"""
    B = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            t = max(0, 1 - math.hypot(x - lx, (y - ly) * 1.25) / R)
            t = math.floor(t * 7 + (B[y % 4][x % 4] + .5) / 16) / 7
            k = dark + (1.2 - dark) * t
            r, g, b, a = px[x, y]
            px[x, y] = (min(255, int(r * (k + .06 * t))), min(255, int(g * k)), min(255, int(b * (k * .92 + (1 - t) * .12))), a)
    return im

def glow(layer_fn, im):
    """złota obwódka wokół wybranego przedmiotu"""
    obj = Image.new('RGBA', (TW, TH)); layer_fn(obj)
    a = obj.getchannel('A').point(lambda v: 255 if v > 200 else 0)
    ring = ImageChops.subtract(a.filter(ImageFilter.MaxFilter(5)), a)
    gold = Image.new('RGBA', (TW, TH), (255, 214, 96, 255)); gold.putalpha(ring); im.alpha_composite(gold)

def tag(img, cx, y, s, sub=None, sel=False):
    base, ext = _F(30, 600); w = max(150, int(sum((base if ord(c) < 256 else ext).getlength(c) for c in s)) + 60)
    if sub: w = max(w, len(sub) * 9 + 40)
    w = w // 3 * 3; h = 78 if sub else 54
    plate(img, cx - w // 2, y, w, h); d = ImageDraw.Draw(img)
    text(d, (cx, y + (10 if sub else 11)), s, 30, RED if sel else INK, anchor='m')
    if sub: text(d, (cx, y + 47), sub, 18, SOFT, 400, 'm')
    if sel: pointer(img, cx - w // 2 - 40, y + h // 2 - 10)

def finish(im): return up(im).crop((0, 0, W, H))

def aged_book_art(d, x, y):
    """szkice i pismo na stronach"""
    r = random.Random(x)
    d.rectangle((x + 10, y + 11, x + 38, y + 31), outline=(110, 78, 48))
    d.polygon([(x + 13, y + 29), (x + 21, y + 17), (x + 28, y + 26), (x + 32, y + 21), (x + 36, y + 29)], outline=(110, 78, 48))
    scribble(d, x + 10, y + 36, 28, 5, 3); scribble(d, x + 56, y + 14, 34, 8, 4)
    d.ellipse((x + 72, y + 55, x + 84, y + 67), fill=(146, 32, 42), outline=O); d.point((x + 78, y + 61), fill=(240, 196, 100))
    for k in range(3): d.line((x + 13 + k * 3, y + 14, x + 13 + k * 3, y + 16), fill=(146, 32, 42))

def clutter(im, seed=5):
    """plamy po kuflach, rysy, okruchy, krople wosku"""
    r = random.Random(seed); s = Image.new('RGBA', im.size); d = ImageDraw.Draw(s)
    for _ in range(6):
        x, y, rr = r.randrange(TW), r.randrange(TH), r.randint(9, 15); d.arc((x - rr, y - rr, x + rr, y + rr), r.randrange(180), r.randrange(220, 360), fill=(30, 14, 6, 120), width=2)
    for _ in range(22):
        x, y = r.randrange(TW), r.randrange(TH); d.line((x, y, x + r.randint(4, 14), y + r.randint(-4, 4)), fill=(176, 122, 76, 110))
    for _ in range(90):
        x, y = r.randrange(TW), r.randrange(TH); d.point((x, y), fill=(214, 170, 100, 255)); d.point((x + 1, y + 1), fill=(30, 14, 6, 180))
    im.alpha_composite(s)

def parchment_new(im, x, y):
    shadow(im, (x, y, x + 58, y + 70)); d = ImageDraw.Draw(im)
    d.polygon([(x, y), (x + 58, y + 2), (x + 56, y + 56), (x + 44, y + 70), (x + 2, y + 68)], fill=(232, 214, 166), outline=O)
    d.polygon([(x + 56, y + 56), (x + 44, y + 70), (x + 43, y + 57)], fill=(180, 152, 100), outline=O)
    d.line((x + 8, y + 11, x + 50, y + 11), fill=(146, 32, 42)); scribble(d, x + 8, y + 18, 42, 3, 9)
    d.ellipse((x + 18, y + 40, x + 36, y + 58), fill=(146, 32, 42), outline=O); d.ellipse((x + 22, y + 44, x + 32, y + 54), outline=(196, 80, 70))
    d.line([(x + 24, y + 46), (x + 27, y + 52), (x + 30, y + 46)], fill=(240, 196, 90), width=2)
    d.polygon([(x + 46, y + 40), (x + 54, y + 14), (x + 72, y - 4), (x + 68, y + 20), (x + 54, y + 34)], fill=(238, 232, 214), outline=O); d.line((x + 40, y + 50, x + 70, y - 2), fill=(90, 70, 60))

def lit(t, lx, ly, R, dark):
    light(t, lx, ly, R, dark)
    g = Image.new('RGB', (TW, TH)); gd = ImageDraw.Draw(g)
    for rad, v in ((56, 16), (34, 26), (18, 46)): gd.ellipse((lx - rad, ly - rad, lx + rad, ly + rad), fill=(v, v * 6 // 10, v // 6))
    out = ImageChops.add(t.convert('RGB'), g.filter(ImageFilter.GaussianBlur(9))).convert('RGBA'); t.paste(out)
    return t

def label(img, cx, y, s, sel=False, sub=None):
    w = 228 if len(s) > 10 else 204; plate(img, cx - w // 2, y, w, 54); d = ImageDraw.Draw(img)
    if sel:
        d.rectangle((cx - w // 2 + 9, y + 9, cx + w // 2 - 9, y + 45), fill=(124, 28, 40)); text(d, (cx, y + 11), s, 30, (255, 224, 150), 800, 'm')
        d.polygon([(cx - 12, y - 16), (cx + 12, y - 16), (cx, y - 3)], fill=(255, 214, 96), outline=O)
    else: text(d, (cx, y + 11), s, 28, INK, anchor='m')
    if sub: text(d, (cx, y + 62), sub, 20, CREAM, anchor='m', shadow=(0, 0, 0))

def b_title():
    im = table_base(); clutter(im)
    sel = Image.new('RGBA', (TW, TH)); map_obj(sel, 14, 108)
    im.alpha_composite(sel)
    open_book(im, 126, 116, 68, 56); d = ImageDraw.Draw(im); scribble(d, 134, 126, 22, 6, 1); scribble(d, 164, 126, 22, 6, 2)
    parchment_new(im, 214, 108); compass(im, 340, 144, 28)
    candle(ImageDraw.Draw(im), 200, 90); mug(im, 376, 54); inkwell(im, 24, 60); coins(ImageDraw.Draw(im), 90, 222); coins(ImageDraw.Draw(im), 292, 226)
    glow(lambda o: map_obj(o, 14, 108), im)
    lit(im, 200, 62, 265, .20)
    out = finish(im)
    logo = Image.open('assets/title/logo.png').convert('RGBA'); logo = logo.crop(logo.getbbox())
    logo = logo.resize((520, int(logo.height * 520 / logo.width)), Image.NEAREST); out.alpha_composite(logo, (340, 22))
    for i, (cx, s) in enumerate(((186, 'Kontynuuj'), (480, 'Kronika'), (737, 'Nowa gra'), (1020, 'Ustawienia'))):
        label(out, cx, 590, s, i == 0, 'dzień 4, 21:10 · poz. 3' if i == 0 else None)
    legend(ImageDraw.Draw(out), 600, 712, [('A D', 'wybór'), ('E', 'zatwierdź')], CREAM, (196, 150, 80))
    return out

def table_over_game(t, box=(90, 70, 1110, 690)):
    """blat leży na przyciemnionej grze, świat zostaje widoczny"""
    out = game_bg(); full = finish(t); x0, y0, x1, y1 = box
    sh = Image.new('RGBA', out.size); ImageDraw.Draw(sh).rectangle((x0 + 12, y0 + 18, x1 + 12, y1 + 18), fill=(0, 0, 0, 180)); out.alpha_composite(sh.filter(ImageFilter.GaussianBlur(16)))
    out.alpha_composite(full.crop(box), (x0, y0)); d = ImageDraw.Draw(out)
    d.rectangle(box, outline=(30, 16, 12), width=9); d.rectangle((x0 + 3, y0 + 3, x1 - 3, y1 - 3), outline=(132, 86, 50), width=3)
    for cx in (x0 - 3, x1 - 21):
        for cy in (y0 - 3, y1 - 21): d.rectangle((cx, cy, cx + 24, cy + 24), fill=(214, 164, 68), outline=(30, 16, 12), width=4)
    return out

def b_pause():
    t = table_base(); clutter(t, 8)
    map_obj(t, 56, 92); open_book(t, 160, 88, 80, 68); d = ImageDraw.Draw(t); scribble(d, 170, 100, 28, 8, 3); scribble(d, 206, 100, 28, 8, 4)
    compass(t, 296, 124, 30); candle(ImageDraw.Draw(t), 66, 66); mug(t, 334, 64); coins(ImageDraw.Draw(t), 344, 180)
    glow(lambda o: map_obj(o, 56, 92), t)
    lit(t, 90, 56, 340, .34)
    out = table_over_game(t); d = ImageDraw.Draw(out)
    text(d, (600, 92), 'Pauza', 54, CREAM, 800, 'm', (20, 8, 4))
    text(d, (600, 156), 'Hollowmere, rynek · dzień 3, 17:40 · deszcz', 22, CREAM, anchor='m', shadow=(0, 0, 0))
    for i, (cx, s) in enumerate(((312, 'Wróć do gry'), (600, 'Kronika'), (888, 'Ustawienia'))): label(out, cx, 494, s, i == 0)
    plate(out, 270, 568, 660, 96); framed(out, scene(64, 62, 'dusk').crop((16, 14, 48, 46)), 290, 584, 2)
    text(d, (372, 586), 'Aren, człowiek', 24); text(d, (372, 616), 'poziom 3', 20, SOFT); bars(d, 540, 586, 210)
    legend(d, 600, 708, [('A D', 'wybór'), ('E', 'zatwierdź'), ('F5', 'szybki zapis'), ('F9', 'wczytaj'), ('T', 'do tytułu')], CREAM, (196, 150, 80))
    return out

def b_chron():
    t = table_base(); clutter(t, 12)
    open_book(t, 56, 14, 288, 180)
    candle(ImageDraw.Draw(t), 27, 54); scroll(t, 66, 200); letter(t, 270, 194); coins(ImageDraw.Draw(t), 368, 150)
    lit(t, 30, 26, 440, .50)
    out = table_over_game(t, (30, 18, 1170, 742)); d = ImageDraw.Draw(out)
    text(d, (396, 66), 'Kronika', 44, (74, 26, 22), 800, 'm'); rule(out, 396, 120, 320)
    for i, (name, kind, place, when, ago, lvl) in enumerate(SAVES):
        y = 150 + i * 96
        if i == 1:
            d.rectangle((198, y - 6, 582, y + 82), fill=(246, 228, 178), outline=(154, 108, 48), width=3); pointer(out, 160, y + 28)
        d.ellipse((212, y + 8, 268, y + 64), fill=(146, 32, 42) if kind else None, outline=(60, 14, 18), width=4)
        text(d, (240, y + 16), ['A', 'I', 'II', 'III'][i], 30, (240, 196, 100) if kind else SOFT, 800, 'm')
        text(d, (286, y + 4), place or 'Czysta strona', 27, RED if i == 1 else (INK if kind else SOFT), 800 if i == 1 else 600)
        text(d, (286, y + 44), f'{when} · {ago}' if kind else 'E: zapisz tutaj', 21, SOFT)
    framed(out, scene(80, 52, 'dusk'), 660, 80, 4)
    text(d, (820, 310), 'Hollowmere, rynek', 32, RED, 800, 'm')
    text(d, (820, 354), 'Aren, człowiek · poziom 3', 23, INK, anchor='m')
    text(d, (820, 386), 'Dzień 3 · 17:40 · zmierzch, pada', 21, SOFT, anchor='m')
    button(out, 726, 434, 190, 'Wczytaj'); button(out, 752, 496, 138, 'Nadpisz', 'quiet')
    for cx, s in ((291, 'Eksportuj do pliku'), (891, 'Importuj z pliku')):
        plate(out, cx - 140, 648, 280, 48); text(d, (cx, 658), s, 24, anchor='m')
    legend(d, 600, 708, [('W S', 'zapis'), ('A D', 'akcja'), ('E', 'zatwierdź'), ('Esc', 'wróć')], CREAM, (196, 150, 80))
    return out

def sheet(name, title, frames):
    s = Image.new('RGB', (W * 2, 2 * (H + 56)), (14, 12, 22)); d = ImageDraw.Draw(s)
    for i, (lab, f) in enumerate(zip(('ekran tytułowy', 'pauza (Esc)', 'Kronika', 'potwierdzenie nadpisania'), frames)):
        x, y = (i % 2) * W, (i // 2) * (H + 56); text(d, (x + 20, y + 10), f'{title}: {lab}', 32, CREAM); s.paste(f.convert('RGB'), (x, y + 56))
    s.resize((W * 2 * 3 // 4, (H + 56) * 3 // 2), Image.LANCZOS).save(OUT + name)

shot = Image.open(sys.argv[1]).convert('RGBA').resize((W, 756), Image.LANCZOS)
base = Image.new('RGBA', (W, H), (8, 8, 24, 255)); base.alpha_composite(shot)
ac, bc = a_chron(), b_chron()
sheet('A2.png', 'A · Karta bohatera', [a_title(base), a_pause(), ac, confirm(ac)])
sheet('B2.png', 'B · Stół w tawernie', [b_title(), b_pause(), bc, confirm(bc)])
