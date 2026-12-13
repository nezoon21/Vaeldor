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

# ================= A: karta bohatera =================
def a_title(shot):
    im = shot.copy(); d = ImageDraw.Draw(im)
    panel(im, 240, 396, 720, 330)
    framed(im, vignette(64, 62, 'tavern'), 282, 436, 4)
    pointer(im, 560, 438); text(d, (604, 428), 'Kontynuuj', 40, RED)
    text(d, (604, 474), 'Aren · poziom 3 · Pod Złamanym Kuflem', 20, SOFT)
    text(d, (604, 500), 'Dzień 4, 21:10 · zapisano 2 min temu', 20, SOFT)
    rule(im, 742, 530, 310)
    for i, (ic, s) in enumerate([('book', 'Kronika'), ('quill', 'Nowa gra'), ('gear', 'Ustawienia')]):
        icon(im, ic, 556, 556 + i * 48); text(d, (604, 558 + i * 48), s, 28)
    return im

def a_pause():
    im = game_bg(); d = ImageDraw.Draw(im)
    panel(im, 225, 135, 750, 480, seal=True)
    text(d, (600, 166), 'Pauza', 52, (74, 26, 22), 800, 'm')
    rule(im, 600, 232, 640)
    framed(im, vignette(64, 68, 'dusk'), 274, 278, 4)
    text(d, (402, 562), 'Aren, człowiek · poziom 3', 21, INK, anchor='m')
    for i, (ic, s, k) in enumerate([('sword', 'Wróć do gry', 'Esc'), ('book', 'Kronika', 'F5'), ('gear', 'Ustawienia', None)]):
        y = 284 + i * 62
        icon(im, ic, 626, y + 2); text(d, (676, y), s, 34, RED if i == 0 else INK)
        if k: kbd(d, 868, y + 5, k)
    pointer(im, 576, 292)
    for i, (lab, fr, col) in enumerate([('Życie', .82, (160, 40, 44)), ('Mana', .55, (50, 80, 170)), ('Kondycja', .94, (90, 130, 50))]):
        y = 484 + i * 24; text(d, (580, y - 5), lab, 18, SOFT); bar(d, 676, y, 226, fr, col)
    return im

def a_chron():
    im = game_bg(); d = ImageDraw.Draw(im)
    panel(im, 180, 36, 840, 690, seal=True)
    text(d, (600, 62), 'Kronika', 50, (74, 26, 22), 800, 'm'); rule(im, 600, 124, 720)
    for i, (name, kind, place, when, ago, lvl) in enumerate(SAVES):
        y = 154 + i * 120
        if i == 1:
            d.rectangle((232, y - 6, 968, y + 106), fill=(236, 214, 160), outline=(154, 108, 48), width=3); pointer(im, 196, y + 40)
        if kind:
            framed(im, vignette(64, 44, kind, False), 252, y + 6, 2)
            im.alpha_composite(up(hero_sprite(), 2), (292, y + 14))
            text(d, (410, y + 4), place, 30, RED if i == 1 else INK)
            text(d, (410, y + 42), f'{when} · Aren, poziom {lvl}', 21, SOFT)
            text(d, (410, y + 70), f'{name} · {ago}', 19, SOFT, 400)
        else:
            d.rectangle((246, y + 2, 384, y + 98), outline=(160, 124, 82), width=3)
            icon(im, 'quill', 297, y + 32)
            text(d, (410, y + 18), 'Pusta karta', 30, SOFT); text(d, (410, y + 56), 'Zapisz tutaj', 21, SOFT, 400)
        if i == 1:
            for j, s in enumerate(['Wczytaj', 'Nadpisz']):
                plate(im, 820, y + 6 + j * 48, 132, 44); text(d, (886, y + 14 + j * 48), s, 22, anchor='m')
        if i < 3: d.line((250, y + 112, 950, y + 112), fill=(160, 124, 82), width=2)
    for x, s in ((262, 'Przepisz na zwój'), (622, 'Wczytaj zwój')):
        plate(im, x, 640, 318, 58); icon(im, 'scroll', x + 34, 652); text(d, (x + 182, 654), s, 25, anchor='m')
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

def b_title():
    im = table_base()
    d = ImageDraw.Draw(im)
    map_obj(im, 46, 116); candle(ImageDraw.Draw(im), 208, 112); inkwell(im, 334, 176); coins(d, 150, 214); mug(im, 366, 76)
    shadow(im, (164, 148, 244, 228)); d = ImageDraw.Draw(im)      # pusta karta + pióro (nowa gra)
    d.rectangle((164, 148, 240, 222), fill=(228, 210, 162), outline=O); d.line((170, 156, 234, 156), fill=(176, 148, 98))
    d.polygon([(236, 214), (248, 192), (262, 176), (258, 198), (244, 210)], fill=(238, 232, 214), outline=O); d.line((228, 222, 260, 178), fill=O)
    book = lambda o: open_book(o, 262, 104, 74, 52)
    book(im); d = ImageDraw.Draw(im); scribble(d, 271, 114, 24, 6, 1); scribble(d, 304, 114, 24, 6, 2)
    compass(im, 46, 62, 24); glow(lambda o: map_obj(o, 46, 116), im)
    light(im, 208, 96, 250, .30)
    out = finish(im)
    logo = Image.open('assets/title/logo.png').convert('RGBA')
    logo = logo.crop(logo.getbbox()); k = 640 / logo.width; logo = logo.resize((640, int(logo.height * k)), Image.NEAREST); out.alpha_composite(logo, (280, 40))
    tag(out, 282, 572, 'Kontynuuj', 'Aren · dzień 4, 21:10', True); tag(out, 606, 684, 'Nowa gra'); tag(out, 900, 476, 'Kronika'); tag(out, 138, 278, 'Ustawienia')
    return out

def b_pause():
    t = table_base()
    map_obj(t, 56, 100); candle(ImageDraw.Draw(t), 200, 62); mug(t, 356, 196); coins(ImageDraw.Draw(t), 176, 212)
    open_book(t, 168, 100, 100, 72); d = ImageDraw.Draw(t); scribble(d, 178, 112, 36, 8, 3); scribble(d, 224, 112, 36, 8, 4)
    compass(t, 324, 134, 30); glow(lambda o: map_obj(o, 56, 100), t)
    light(t, 200, 66, 270, .34)
    out = finish(t)
    text(ImageDraw.Draw(out), (600, 30), 'Pauza', 60, CREAM, 800, 'm', (20, 8, 4))
    tag(out, 312, 538, 'Wróć do gry', 'mapa · Esc', True); tag(out, 654, 538, 'Kronika', 'księga · F5 / F9'); tag(out, 972, 538, 'Ustawienia', 'kompas')
    return out

def b_chron():
    t = table_base()
    candle(ImageDraw.Draw(t), 24, 50); scroll(t, 46, 222); letter(t, 290, 214)
    open_book(t, 40, 22, 320, 186)
    light(t, 40, 30, 420, .55)
    out = finish(t); d = ImageDraw.Draw(out)
    text(d, (360, 98), 'Kronika', 46, (74, 26, 22), 800, 'm'); rule(out, 360, 154, 360)
    for i, (name, kind, place, when, ago, lvl) in enumerate(SAVES):
        y = 184 + i * 94
        if i == 1:
            d.rectangle((150, y - 6, 570, y + 80), fill=(246, 228, 178), outline=(154, 108, 48), width=3); pointer(out, 112, y + 26)
        # pieczęć z numerem
        d.ellipse((166, y + 8, 222, y + 64), fill=(146, 32, 42) if kind else None, outline=(60, 14, 18), width=4)
        text(d, (194, y + 16), ['A', 'I', 'II', 'III'][i], 30, (240, 196, 100) if kind else SOFT, 800, 'm')
        text(d, (242, y + 4), place or 'Czysta strona', 28, RED if i == 1 else (INK if kind else SOFT))
        text(d, (242, y + 44), f'{when} · {ago}' if kind else 'Zapisz tutaj', 20, SOFT, 400)
    framed(out, vignette(80, 56, 'dusk'), 674, 110, 4)
    text(d, (834, 356), 'Hollowmere, rynek', 34, RED, anchor='m')
    text(d, (834, 402), 'Aren, człowiek · poziom 3', 22, INK, anchor='m')
    text(d, (834, 432), 'Dzień 3 · 17:40 · zmierzch, pada', 20, SOFT, 400, 'm')
    for x, s in ((666, 'Wczytaj'), (846, 'Nadpisz')):
        plate(out, x, 486, 156, 56); text(d, (x + 78, 498), s, 26, anchor='m')
    tag(out, 236, 704, 'Przepisz na zwój'); tag(out, 954, 704, 'Wczytaj zwój')
    return out

def sheet(name, title, frames):
    s = Image.new('RGB', (W, 3 * (H + 56)), (14, 12, 22)); d = ImageDraw.Draw(s)
    for i, (lab, f) in enumerate(zip(('ekran tytułowy', 'pauza (Esc)', 'Kronika'), frames)):
        y = i * (H + 56); text(d, (20, y + 10), f'{title}: {lab}', 32, CREAM); s.paste(f.convert('RGB'), (0, y + 56))
    s.save(OUT + name)

shot = Image.open(sys.argv[1]).convert('RGBA').resize((W, 756), Image.LANCZOS)
base = Image.new('RGBA', (W, H), (8, 8, 24, 255)); base.alpha_composite(shot)
sheet('A.png', 'A · Karta bohatera', [a_title(base), a_pause(), a_chron()])
sheet('B.png', 'B · Stół w tawernie', [b_title(), b_pause(), b_chron()])
