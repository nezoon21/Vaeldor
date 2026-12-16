"""Kramy targowe: 2 koncepcje do wyboru (nie wpięte do gry). A = pawilon z dwuspadowym płótnem, B = wóz kramarski
z klapą-markizą. Po 3 zestawy towarów. Uruchom z tools/art: python3 market_concepts.py  ->  docs/targ_*.png"""
import os
from PIL import Image, ImageDraw, ImageFont
from epic import E, grass_tile, path_tile

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
def rgb(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) if isinstance(h, str) else tuple(h[:3])
R = {k: [rgb(c) for c in v] for k, v in E.items()}
ramp = lambda *h: [rgb(x) for x in h]
CRIMSON = ramp('#2e0f1e', '#56182a', '#86242e', '#b23c34', '#d4654a')
CREAM = ramp('#6a5450', '#9a8266', '#c4ac80', '#e4d09c', '#f6ecc0')
TEAL = ramp('#10202c', '#173c48', '#236060', '#378a78', '#62b094')
MUSTARD = ramp('#3c2018', '#70421c', '#a86c20', '#d49c30', '#f0c85c')
PLUM = ramp('#1c1028', '#34204a', '#503270', '#744c92', '#9c74b0')
W, IR, G, LE = R['wood'], R['iron'], R['gold'], R['leather']


class C:
    def __init__(s, w, h): s.im = Image.new('RGBA', (w, h)); s.d = ImageDraw.Draw(s.im)
    def r(s, x, y, w, h, c): s.d.rectangle((x, y, x + w - 1, y + h - 1), fill=c)
    def p(s, x, y, c):
        if 0 <= x < s.im.width and 0 <= y < s.im.height: s.im.putpixel((x, y), c + (255,))
    def l(s, a, b, c, w=1): s.d.line((*a, *b), fill=c, width=w)
    def outline(s, c=(30, 16, 26)):
        a = s.im.getchannel('A').load(); w, h = s.im.size; edge = []
        for y in range(h):
            for x in range(w):
                if not a[x, y] and any(0 <= x + i < w and 0 <= y + j < h and a[x + i, y + j] for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))): edge.append((x, y))
        for x, y in edge: s.im.putpixel((x, y), c + (255,))
        return s.im


def ball(c, x, y, rmp, r=2):                       # owoc / warzywo: kulka cieniowana z lewej-góry
    for j in range(-r, r + 1):
        for i in range(-r, r + 1):
            if i * i + j * j <= r * r + 1:
                v = 2 - (i + j) / r
                c.p(x + i, y + j, rmp[max(0, min(len(rmp) - 1, int(v + .5)))])
    c.p(x - 1, y - 1, rmp[-1])

def crate(c, x, y, w, h=7):                        # skrzynka przechylona ku widzowi
    c.r(x, y, w, h, W[1]); c.r(x + 1, y + 1, w - 2, h - 2, W[0])
    c.r(x, y + h - 3, w, 3, W[3]); c.r(x, y + h - 3, w, 1, W[4]); c.r(x, y + h - 1, w, 1, W[1])
    c.p(x + 1, y + h - 2, IR[3]); c.p(x + w - 2, y + h - 2, IR[3])

def veg(c, x, y, w, kind):
    crate(c, x, y, w, 8)
    rmp = {'apple': CRIMSON, 'cabbage': R['leaf'][1:], 'carrot': MUSTARD, 'plum': PLUM}[kind]
    for i in range(x + 3, x + w - 2, 4):
        ball(c, i, y + 2, rmp); ball(c, i - 2 if i > x + 3 else i + 1, y, rmp, 1)
    if kind == 'carrot':
        for i in range(x + 3, x + w - 2, 3): c.p(i, y - 1, R['leaf'][5]); c.p(i + 1, y - 2, R['leaf'][4])

def loaf(c, x, y, w=8):
    c.r(x + 1, y, w - 2, 1, MUSTARD[3]); c.r(x, y + 1, w, 3, MUSTARD[2]); c.r(x + 1, y + 4, w - 2, 1, MUSTARD[1])
    for i in range(x + 2, x + w - 1, 3): c.p(i, y + 1, MUSTARD[4]); c.p(i - 1, y + 2, MUSTARD[4])

def cheese(c, x, y):
    c.r(x, y, 9, 6, MUSTARD[3]); c.r(x, y, 9, 2, MUSTARD[4]); c.r(x, y + 5, 9, 1, MUSTARD[1]); c.r(x + 8, y + 1, 1, 5, MUSTARD[2])
    for px, py in ((2, 3), (5, 2), (6, 4)): c.p(x + px, y + py, MUSTARD[1])

def jug(c, x, y, rmp, tall=8):
    c.r(x + 2, y, 3, 2, rmp[3]); c.r(x + 1, y + 2, 5, tall - 2, rmp[2]); c.r(x, y + 4, 7, tall - 5, rmp[2])
    c.r(x + 1, y + 3, 1, tall - 4, rmp[4]); c.r(x + 5, y + 3, 2, tall - 4, rmp[1]); c.r(x + 1, y + tall, 5, 1, rmp[0])

def bolt(c, x, y, rmp):                            # bela sukna
    c.r(x, y, 12, 5, rmp[2]); c.r(x, y, 12, 1, rmp[4]); c.r(x, y + 4, 12, 1, rmp[0]); c.r(x + 10, y, 2, 5, rmp[1])
    c.r(x + 10, y + 2, 2, 1, CREAM[3]); c.r(x + 1, y + 2, 8, 1, rmp[3])

def goods(c, kind, x, y, w):
    """towar na ladzie o szerokości w, podstawa na wysokości y"""
    if kind == 'warzywa':
        n = (w - 4) // 3
        for i, k in enumerate(('apple', 'cabbage', 'carrot')): veg(c, x + 1 + i * (n + 1), y - 7, n, k)
    elif kind == 'piekarz':
        for i in range(3): loaf(c, x + 2 + i * 7, y - 5)
        loaf(c, x + 6, y - 9); loaf(c, x + 13, y - 9)
        cheese(c, x + w - 22, y - 6); cheese(c, x + w - 11, y - 6); cheese(c, x + w - 16, y - 11)
    else:                                          # sukno i garnki
        bolt(c, x + 2, y - 5, TEAL); bolt(c, x + 3, y - 10, CRIMSON); bolt(c, x + 15, y - 5, PLUM)
        jug(c, x + w - 24, y - 9, LE, 8); jug(c, x + w - 16, y - 12, TEAL, 11); jug(c, x + w - 8, y - 8, MUSTARD, 7)

def hanging(c, kind, x0, x1, y):
    n = 0
    for x in range(x0, x1, 8):
        c.l((x, y), (x, y + 3), LE[1]); n += 1
        if kind == 'warzywa':
            if n % 2: [ball(c, x, y + 5 + i * 3, CREAM if i % 2 else MUSTARD, 1) for i in range(3)]      # warkocz czosnku i cebuli
            else: [c.l((x + i - 2, y + 4), (x + i - 2 + (i % 2), y + 9 + i % 3), R['leaf'][2 + i % 3]) for i in range(5)]   # pęk ziół
        elif kind == 'piekarz':
            if n % 2: c.r(x - 1, y + 4, 3, 8, CRIMSON[2]); c.r(x - 1, y + 5, 1, 6, CRIMSON[4]); c.p(x, y + 8, CREAM[3])   # kiełbasa
            else: [c.p(x + a, y + 7 + b, MUSTARD[3 if a + b < 0 else 2]) for a in range(-3, 4) for b in range(-3, 4) if 4 <= a * a + b * b <= 10]   # precel
        else:
            if n % 2: c.r(x - 2, y + 4, 5, 9, (TEAL, PLUM, CRIMSON)[n % 3][2]); c.r(x - 2, y + 4, 1, 9, CREAM[2]); c.r(x - 2, y + 11, 5, 1, G[2])
            else: c.r(x - 3, y + 4, 6, 4, IR[2]); c.r(x - 3, y + 4, 6, 1, IR[4]); c.p(x + 3, y + 5, IR[3])

def stripes(c, x, y, w, h, a, b, sw, skew=0.0, cx=None):
    for j in range(h):
        for i in range(x(j), w(j)):
            u = (i - cx) / max(1, (w(j) - x(j))) * 8 if cx else (i // sw)
            rmp = a if int(u // 1) % 2 == 0 else b
            shade = 3 if j < h * .45 else 2
            if int(i + j) % 7 == 0 and j > h * .3: shade -= 1
            if cx and i > cx + (w(j) - x(j)) * .2: shade -= 1
            c.p(i, y + j, rmp[max(0, shade)])

def scallop(c, x0, x1, y, a, b, sw):               # lambrekin z zębami i frędzlem
    for i in range(x0, x1):
        k = (i - x0) % sw; rmp = a if ((i - x0) // sw) % 2 == 0 else b
        d = 4 + round((1 - abs(k - (sw - 1) / 2) / (sw / 2)) * 3)
        for j in range(d): c.p(i, y + j, rmp[3 if j == 0 else 2 if j < d - 1 else 1])
        if k == sw // 2: c.p(i, y + d, G[2]); c.p(i, y + d + 1, G[3])


def stall_a(kind):
    """Pawilon kupiecki: wysokie dwuspadowe płótno, maszt z proporcem, drapowana lada, towar wiszący pod kalenicą."""
    a, b = {'warzywa': (CRIMSON, CREAM), 'piekarz': (MUSTARD, CREAM), 'sukno': (TEAL, CREAM)}[kind]
    c = C(76, 84)
    for x in (8, 65):                              # słupy z bejcowanego drewna, okucia
        c.r(x, 30, 3, 50, W[2]); c.r(x, 30, 1, 50, W[4]); c.r(x + 2, 30, 1, 50, W[1])
        for y in (44, 70): c.r(x - 1, y, 5, 2, IR[2]); c.p(x, y, IR[4])
        c.r(x - 2, 79, 7, 2, R['stone'][3]); c.r(x - 2, 81, 7, 1, R['stone'][1])
    c.r(11, 34, 54, 24, (38, 20, 32))              # cień pod dachem
    for x in range(14, 64, 9): c.r(x, 36, 1, 20, (52, 30, 40))
    c.r(8, 33, 60, 2, W[3])
    hanging(c, kind, 16, 62, 35)
    c.r(7, 58, 62, 4, W[3]); c.r(7, 58, 62, 1, W[5]); c.r(7, 61, 62, 1, W[1])          # blat
    goods(c, kind, 10, 58, 56)
    c.r(11, 62, 54, 17, W[1])
    for x in range(11, 65, 9): c.r(x, 62, 1, 17, W[0]); c.r(x + 1, 62, 1, 17, W[2])
    for i in range(20, 56):                        # spływająca serweta z herbem-słońcem
        d = 11 - abs(i - 38) // 3
        c.r(i, 62, 1, d, a[2 if i < 44 else 1]); c.p(i, 62 + d, G[2]); c.p(i, 62, a[3])
    for i, j in ((0, 0), (-2, 0), (2, 0), (0, -2), (0, 2), (-1, -1), (1, 1), (1, -1), (-1, 1)): c.p(38 + i, 66 + j, G[3] if i + j <= 0 else G[2])
    for y in (10,): c.r(37, 2, 2, 9, W[3])         # maszt i proporzec
    c.p(37, 1, G[3]); c.p(38, 1, G[2]); c.d.polygon([(39, 3), (52, 5), (46, 7), (50, 9), (39, 8)], fill=a[2]); c.r(39, 3, 9, 1, a[4])
    half = lambda j: int(10 + 27 * (j / 21) ** .8)
    stripes(c, lambda j: 38 - half(j), 10, lambda j: 38 + half(j), 22, a, b, 6, cx=38)
    for j in range(22): c.p(38 - half(j), 10 + j, W[4]); c.p(37 + half(j), 10 + j, W[1])
    c.r(1, 31, 74, 2, W[2]); c.r(1, 31, 74, 1, W[4])
    scallop(c, 2, 74, 33, a, b, 9)
    for x in (2, 73): c.r(x - 1, 31, 3, 3, G[2]); c.p(x - 1, 31, G[3])
    # przy nodze: worek i koszyk
    c.d.ellipse((0, 68, 12, 82), fill=LE[2]); c.r(3, 66, 6, 3, LE[3]); c.r(2, 69, 2, 9, LE[4]); c.r(9, 72, 3, 8, LE[1]); c.r(3, 69, 7, 1, W[1])
    c.r(63, 73, 12, 8, MUSTARD[1]); [c.r(63 + i, 74 + (i % 4) // 2, 2, 6, MUSTARD[2]) for i in range(0, 12, 3)]; c.r(62, 72, 14, 2, MUSTARD[3])
    for i in range(3): ball(c, 65 + i * 4, 71, R['leaf'][1:] if kind == 'warzywa' else MUSTARD if kind == 'piekarz' else PLUM, 2)
    return c.outline()


def wheel(c, cx, cy, r):
    c.d.ellipse((cx - r, cy - r, cx + r, cy + r), outline=W[1], width=3)
    c.d.ellipse((cx - r + 1, cy - r + 1, cx + r - 1, cy + r - 1), outline=W[3], width=1)
    for dx, dy in ((0, 1), (1, 0), (.7, .7), (.7, -.7)):
        c.l((round(cx - dx * (r - 2)), round(cy - dy * (r - 2))), (round(cx + dx * (r - 2)), round(cy + dy * (r - 2))), W[3])
    c.d.ellipse((cx - 2, cy - 2, cx + 2, cy + 2), fill=IR[2]); c.p(cx - 1, cy - 1, IR[4])


def stall_b(kind):
    """Wóz kramarski: beczkowaty dach z desek, otwarta burta z półkami, markiza na tyczkach, koła, latarnia, dyszel."""
    a, b = {'warzywa': (TEAL, CREAM), 'piekarz': (CRIMSON, CREAM), 'sukno': (PLUM, MUSTARD)}[kind]
    c = C(92, 76)
    body = [(10, 18), (16, 8), (70, 8), (76, 18), (76, 56), (10, 56)]
    c.d.polygon(body, fill=W[2])
    for y in range(9, 18):                         # wypukły dach z gontów
        for x in range(12, 75):
            if x >= 16 - (y - 8) // 2 * 1 and x <= 70 + (y - 8) // 2: c.p(x, y, R['roof'][3 if (x + (y // 3) * 3) % 6 else 1] if y % 3 else R['roof'][1])
    c.r(16, 7, 55, 1, R['roof'][5]); c.r(9, 17, 69, 3, W[3]); c.r(9, 17, 69, 1, W[5])
    c.r(64, 1, 5, 8, IR[1]); c.r(63, 1, 7, 2, IR[3]); c.p(66, 0, (150, 140, 150))       # komin piecyka
    for x in range(10, 76, 6): c.r(x, 20, 1, 36, W[1]); c.r(x + 1, 20, 1, 36, W[3])
    c.r(17, 24, 52, 24, (40, 22, 30)); c.r(16, 23, 54, 1, W[4]); c.r(16, 23, 1, 26, W[4]); c.r(69, 24, 1, 25, W[0])   # okno-kram
    for y in (33,): c.r(17, y, 52, 2, W[3]); c.r(17, y + 2, 52, 1, W[0])                # półka z towarem
    for x in range(19, 66, 7):
        if kind == 'warzywa': jug(c, x, 26, (CRIMSON, MUSTARD, R['leaf'][1:])[x % 3], 6); c.r(x + 2, 26, 3, 1, CREAM[3])
        elif kind == 'piekarz': loaf(c, x - 1, 28, 7) if x % 2 else cheese(c, x - 1, 27)
        else: jug(c, x, 25, (TEAL, LE, MUSTARD)[x % 3], 7)
    goods(c, kind, 17, 47, 52)
    c.r(13, 47, 60, 4, W[3]); c.r(13, 47, 60, 1, W[5]); c.r(13, 50, 60, 1, W[1])        # opuszczona klapa = lada
    for x in (16, 68): c.l((x, 51), (x + (3 if x < 40 else -3), 57), IR[2], 2)
    c.r(9, 55, 69, 3, IR[1]); c.r(9, 55, 69, 1, IR[3])
    for x in range(12, 76, 8): c.p(x, 56, IR[4])
    c.r(34, 52, 18, 10, W[4]); c.r(34, 52, 18, 1, W[5]); c.r(34, 61, 18, 1, W[1])       # szyld z monetą
    ball(c, 40, 57, G, 3); c.r(45, 55, 5, 1, W[1]); c.r(45, 58, 4, 1, W[1])
    wheel(c, 21, 62, 11); wheel(c, 66, 62, 11)
    c.l((76, 54), (90, 68), W[3], 3); c.l((77, 53), (91, 67), W[4]); c.r(88, 68, 3, 6, W[2])      # dyszel na koźle
    c.l((9, 21), (3, 72), W[3], 1); c.l((76, 21), (82, 62), W[3], 1)                    # tyczki markizy
    for j in range(9):                             # markiza w pasy, skośna
        for x in range(10 - j // 2 - 3, 76 + j // 2 + 3):
            rmp = a if ((x + j // 3) // 8) % 2 == 0 else b
            c.p(x, 14 + j, rmp[4 if j == 0 else 3 if j < 6 else 2])
    scallop(c, 3, 83, 23, a, b, 8)
    c.l((80, 26), (80, 30), IR[2]); c.r(78, 30, 5, 7, IR[1]); c.r(79, 31, 3, 5, G[2]); c.r(79, 32, 1, 2, G[3]); c.r(77, 29, 7, 2, IR[3])   # latarnia
    for x, rm in ((77, LE), (4, LE)):
        if x > 40: c.r(79, 63, 11, 11, W[2]); c.r(79, 65, 11, 2, IR[2]); c.r(79, 71, 11, 2, IR[2]); c.r(79, 63, 11, 1, W[5]); c.r(81, 63, 2, 11, W[4])   # beczułka
        else: c.d.ellipse((0, 63, 11, 74), fill=rm[2]); c.r(3, 61, 5, 3, rm[3]); c.r(2, 65, 2, 7, rm[4]); c.r(3, 64, 6, 1, W[1])
    return c.outline()


def ground(w, h):
    g = Image.new('RGBA', (w, h))
    tiles = [Image.fromarray(grass_tile(s)).convert('RGBA') for s in (1, 2)]
    for y in range(0, h, 16):
        for x in range(0, w, 16): g.paste(tiles[(x // 16 + y // 16) % 2], (x, y))
    dirt = ImageDraw.Draw(g)
    for y in range(h):
        for x in range(0, w): 
            if y > h - 34 and (x * 7 + y * 13) % 11: g.putpixel((x, y), R['dirt'][3 if (x * 3 + y * 5) % 17 else 2] + (255,))
    return g


def sheet(name, fn, title, hero):
    kinds = ('warzywa', 'piekarz', 'sukno')
    w, h = 300, 112
    im = ground(w, h); x = 8
    for k in kinds:
        s = fn(k); sh = Image.new('RGBA', im.size); ImageDraw.Draw(sh).ellipse((x + 2, 98, x + s.width + 4, 108), fill=(20, 10, 30, 90))
        im.alpha_composite(sh); im.alpha_composite(s, (x, 104 - s.height)); x += s.width + (20 if fn is stall_a else 6)
    if hero and x < w: im.alpha_composite(hero, (w - hero.width - 1, 106 - hero.height))
    im = im.resize((w * 4, h * 4), Image.NEAREST); d = ImageDraw.Draw(im)
    f = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf', 22)
    d.rectangle((0, 0, w * 4, 34), fill=(24, 14, 22)); d.text((12, 5), title, font=f, fill=(246, 230, 170))
    os.makedirs(os.path.join(ROOT, 'docs'), exist_ok=True); im.save(os.path.join(ROOT, 'docs', name)); return im


if __name__ == '__main__':
    hero = None
    A = sheet('targ_koncepcja_A.png', stall_a, 'A: Pawilon kupiecki (warzywa · pieczywo i sery · sukno i garnki)', hero)
    B = sheet('targ_koncepcja_B.png', stall_b, 'B: Wóz kramarski z markizą (te same trzy towary)', hero)
    ab = Image.new('RGBA', (A.width, A.height + B.height + 8), (24, 14, 22, 255)); ab.paste(A, (0, 0)); ab.paste(B, (0, A.height + 8))
    ab.save(os.path.join(ROOT, 'docs', 'targ_A_B.png')); print('ok')
