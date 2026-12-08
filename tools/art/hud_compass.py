#!/usr/bin/env python3
"""Kompas HUD i monety: dwie koncepcje (A, B) każdego elementu. Własny rysunek, rysowany pikselami.
Użycie:  python3 hud_compass.py mock out.png          -> makieta do wyboru (kompas A/B x4 kierunki, monety A/B, na panelu)
         python3 hud_compass.py js A|B coinA|coinB     -> kod JS do wklejenia (src/ui/compassart.js i icons.js)
Światło z lewej-góry, obrys z ciemnej rampy (nie czarny), N czerwone, igła czerwono-niebieska, złota oprawa."""
import sys, math
from PIL import Image, ImageDraw

OUT = (26, 14, 8)
def hx(s): s = s.lstrip('#'); return tuple(int(s[i:i+2], 16) for i in (0, 2, 4))
GOLD = [hx(c) for c in ('#5a3410', '#8a5a14', '#c08a20', '#e8b830', '#fff0a0')]  # od cienia do blasku
PARCH = [hx(c) for c in ('#cdb77c', '#e2d097', '#f3e8c6', '#fbf4de')]

F57 = {
 'N': ['X...X', 'XX..X', 'X.X.X', 'X.X.X', 'X..XX', 'X...X'],
 'E': ['XXXXX', 'X....', 'XXXX.', 'X....', 'X....', 'XXXXX'],
 'S': ['.XXXX', 'X....', '.XXX.', '....X', '....X', 'XXXX.'],
 'W': ['X...X', 'X...X', 'X.X.X', 'X.X.X', 'XX.XX', 'X...X'],
}

class Cv:
    def __init__(s, w, h):
        s.w, s.h = w, h; s.im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); s.px = s.im.load()
    def P(s, x, y, c, a=255):
        if 0 <= x < s.w and 0 <= y < s.h: s.px[x, y] = (*c, a)
    def letter(s, ch, x0, y0, col, shade=None):
        for j, row in enumerate(F57[ch]):
            for i, v in enumerate(row):
                if v == 'X':
                    if shade: s.P(x0 + i + 1, y0 + j + 1, shade)
        for j, row in enumerate(F57[ch]):
            for i, v in enumerate(row):
                if v == 'X': s.P(x0 + i, y0 + j, col)

def lit(dx, dy):
    """jasność 0..1 dla normalnej (dx,dy) przy świetle z lewej-góry"""
    n = math.hypot(dx, dy) or 1
    return max(0.0, min(1.0, 0.5 - 0.5 * (dx + dy) / (n * 1.4142)))

def ramp(r, t):
    return r[min(len(r) - 1, max(0, int(t * len(r))))]

def needle(c, cx, cy, facing, L=7, W=2):
    """rombowa igła: czerwony grot w stronę patrzenia, niebieski ogon, jasna oś"""
    dx, dy = {'up': (0, -1), 'down': (0, 1), 'left': (-1, 0), 'right': (1, 0)}[facing]
    px_, py_ = -dy, dx
    cells = {}
    for k in range(-L, L + 1):
        half = max(0, int(W - (abs(k) * (W + 0.5)) // (L + 1)))
        for w in range(-half, half + 1):
            cells[(cx + dx * k + px_ * w, cy + dy * k + py_ * w)] = (k, w)
    # obrys
    for (x, y), _ in list(cells.items()):
        for ox in (-1, 0, 1):
            for oy in (-1, 0, 1):
                if (x + ox, y + oy) not in cells: c.P(x + ox, y + oy, (30, 12, 8))
    for (x, y), (k, w) in cells.items():
        red = k > 0
        side = (w * px_ + 0) + (w * py_ * 0)  # strona względem osi
        # światło z lewej-góry: strona, której normalna wskazuje w lewo-górę, jest jasna
        lightside = -(w * (px_ + py_))
        if red: col = hx('#ff7a5a') if lightside > 0 else (hx('#e8402a') if lightside == 0 else hx('#a01c14'))
        else:   col = hx('#7aaaf8') if lightside > 0 else (hx('#2f62c8') if lightside == 0 else hx('#1c3a8a'))
        if k == 0: col = hx('#fff0a0')
        c.P(x, y, col)
    c.P(cx, cy, hx('#fff6c0')); c.P(cx - 1, cy - 1, hx('#ffffff'))

# ------------------------------------------------------------------ KOMPAS A: tarcza nawigatora (ciemny emaliowany pierścień z literami)
def compass_A(facing):
    S = 37; C = 18; c = Cv(S, S)
    for y in range(S):
        for x in range(S):
            dx, dy = x - C, y - C; d = math.hypot(dx, dy)
            if d > 18.4: continue
            if d > 17.4: c.P(x, y, OUT); continue
            if d > 15.6:                                        # złota listwa, światło z lewej-góry
                t = lit(dx, dy); band = (d - 15.6) / 1.8
                c.P(x, y, ramp(GOLD, 0.25 + 0.7 * t - 0.15 * band)); continue
            if d > 14.9: c.P(x, y, hx('#3a2208')); continue     # rowek
            if d > 9.4:                                         # emaliowany pierścień
                t = lit(dx, dy)
                c.P(x, y, hx('#33263a') if t > .7 else (hx('#241a2c') if t > .3 else hx('#1a1220')))
                continue
            if d > 8.6: c.P(x, y, hx('#5a3a12')); continue      # wewnętrzny złoty rant
            t = lit(dx, dy)
            c.P(x, y, PARCH[3 if t > .8 else 2 if t > .35 else 1])
    for k in range(32):                                         # podziałka: kropki na pierścieniu
        a = k * math.pi / 16
        if k % 8 in (0, 1, 7): continue
        col = hx('#f0c040') if k % 4 == 0 else hx('#a8782a')
        c.P(int(round(C + math.sin(a) * 12.4)), int(round(C - math.cos(a) * 12.4)), col)
    R = 12.4
    glow = hx('#ffe58a'); redc = hx('#ff7a5a'); sh = hx('#0a0510')
    c.letter('N', C - 2, int(round(C - R)) - 2, redc, sh)
    c.letter('S', C - 2, int(round(C + R)) - 3, glow, sh)
    c.letter('W', int(round(C - R)) - 2, C - 3, glow, sh)
    c.letter('E', int(round(C + R)) - 2, C - 3, glow, sh)
    rose_l, rose_d = hx('#d9a83c'), hx('#9a6a1e')
    for k in range(1, 7):
        w_ = max(0, (6 - k) // 3)
        for w in range(-w_, w_ + 1):
            for (dx, dy) in [(0, -1), (0, 1), (-1, 0), (1, 0)]:
                x, y = C + dx * k + (w if dx == 0 else 0), C + dy * k + (w if dy == 0 else 0)
                c.P(x, y, rose_l if (dx + dy < 0) == (w <= 0) else rose_d)
    for k in range(1, 5):
        for dx, dy in [(1, 1), (-1, 1), (1, -1), (-1, -1)]:
            c.P(C + dx * k, C + dy * k, rose_l if dx + dy < 0 else rose_d)
    needle(c, C, C, facing, 6, 1)
    return c.im

# ------------------------------------------------------------------ KOMPAS B: kompas kieszonkowy (ucho, koronka, jasna tarcza z ciemnymi literami, szkło)
def compass_B(facing):
    W, H = 35, 41; CX, CY = 17, 24; c = Cv(W, H)
    # koronka i ucho
    for y in range(7, 12):
        for x in range(14, 21):
            c.P(x, y, hx('#e8b830') if x < 17 else hx('#a8701c'))
    for x in range(14, 21): c.P(x, 11, hx('#5a3410')); c.P(x, 6, OUT)
    for y in range(6, 12): c.P(13, y, OUT); c.P(21, y, OUT)
    for x in range(14, 21): c.P(x, 8, hx('#fff0a0') if x < 16 else hx('#7a4c10'))
    # ucho (pierścień)
    for a in range(0, 360, 2):
        r = math.radians(a)
        for rr, col in ((5.2, OUT), (4.3, hx('#e8b830')), (3.3, hx('#a8701c')), (2.7, None)):
            x, y = int(round(17 + math.cos(r) * rr * 1.0)), int(round(3.2 + math.sin(r) * rr * 0.95))
            if col and y <= 7: c.P(x, y, col if not (rr == 4.3 and a > 200 and a < 290) else hx('#fff0a0'))
    # korpus
    for y in range(H):
        for x in range(W):
            dx, dy = x - CX, y - CY; d = math.hypot(dx, dy)
            if d > 16.9: continue
            if d > 16.0: c.P(x, y, OUT); continue
            if d > 13.6:                                    # złota oprawa z ryflowaniem
                t = lit(dx, dy)
                col = ramp(GOLD, 0.2 + 0.75 * t - 0.08 * (d - 13.6))
                ang = (math.degrees(math.atan2(dy, dx)) % 360)
                if int(ang / 7.5) % 2 == 0 and d > 14.6: col = tuple(max(0, v - 28) for v in col)
                c.P(x, y, col); continue
            if d > 12.9: c.P(x, y, hx('#6a4012')); continue
            t = lit(dx, dy)
            base = PARCH[3 if t > .82 else 2 if t > .3 else 1]
            c.P(x, y, base)
    # kamienie na 4 stronach oprawy
    for (gx, gy, col) in [(CX, CY - 15, '#e02a3a'), (CX, CY + 15, '#3a7ae8'), (CX - 15, CY, '#3a7ae8'), (CX + 15, CY, '#3a7ae8')]:
        pass
    # podziałka co 22,5° (cienkie kreski) tuż przy rancie
    for k in range(32):
        a = k * math.pi / 16
        if k % 8 == 0: continue
        r = 12.0 if k % 2 == 0 else 11.4
        c.P(int(round(CX + math.sin(a) * r)), int(round(CY - math.cos(a) * r)), hx('#6a4a22') if k % 4 == 0 else hx('#a8885a'))
    # róża 16-ramienna w tle (jasna, zdobna)
    rl, rd = hx('#e0b858'), hx('#a8782a')
    for k in range(1, 7):
        w_ = max(0, (6 - k) // 3)
        for w in range(-w_, w_ + 1):
            for (dx, dy) in [(0, -1), (0, 1), (-1, 0), (1, 0)]:
                x, y = CX + dx * k + (w if dx == 0 else 0), CY + dy * k + (w if dy == 0 else 0)
                c.P(x, y, rl if (w < 0 or (w == 0 and dx + dy < 0)) else rd)
    for k in range(1, 5):
        for dx, dy in [(1, 1), (-1, 1), (1, -1), (-1, -1)]:
            c.P(CX + dx * k, CY + dy * k, rl if dx + dy <= 0 else rd)
    # litery ciemne na jasnej tarczy
    ink = hx('#2a1608'); red = hx('#b01818'); hi = hx('#fffbe8')
    R = 9.6
    c.letter('N', CX - 2, int(round(CY - R)) - 2, red, hi)
    c.letter('S', CX - 2, int(round(CY + R)) - 3, ink, hi)
    c.letter('W', int(round(CX - R)) - 2, CY - 3, ink, hi)
    c.letter('E', int(round(CX + R)) - 2, CY - 3, ink, hi)
    needle(c, CX, CY, facing, 6, 1)
    # odblask szkła: łuk w lewym górnym rogu
    for a in range(205, 250, 2):
        r = math.radians(a)
        for rr in (12.2,):
            x, y = int(round(CX + math.cos(r) * rr)), int(round(CY + math.sin(r) * rr))
            if c.px[x, y][3]: c.P(x, y, (255, 255, 255))
    return c.im

# ------------------------------------------------------------------ MONETY 10x10
# paleta wspólna z icons.js: o obrys, U/u miedź, Y/y złoto, nowe: srebro  I (światło) i (środek) j (cień)
COINPAL = {'o': '#2a1a10', 'U': '#d88a4a', 'u': '#a85a2a', 'Y': '#f4d878', 'y': '#d8a838', 'a': '#8a5a18',
           'T': '#fcfdff', 'I': '#e6ecf4', 'i': '#aab6c8', 'j': '#6a788e', 'k': '#44506a', 'H': '#fff6d0', 'V': '#7a3a14'}
# koncepcja A: wspólny krążek (ten sam kształt co miedź i złoto), srebro z wybitym kółkiem i obrzeżem
COIN_A = {
 'copper': ['..........', '...oooo...', '..oUUuuo..', '.oUUooUuo.', '.oUUoUuuo.', '.oUUUUuuo.', '..ouuuuo..', '...oooo...', '..........', '..........'],
 'gold':   ['..........', '...oooo...', '..oYYyyo..', '.oYYooYyo.', '.oYYoYyyo.', '.oYYYYyyo.', '..oyyyyo..', '...oooo...', '..........', '..........'],
 'silver': ['..........', '...oooo...', '..oTIiio..', '.oTIooIjo.', '.oTIoIijo.', '.oTIIIijo.', '..oijjjo..', '...oooo...', '..........', '..........'],
}
# koncepcja B: moneta w skrócie 3/4 z widoczną krawędzią (grubość), wybity herb (korona) na licu; ta sama bryła dla 3 metali
def coin_B(light, mid, dark, edge, mark):
    t = {'L': light, 'M': mid, 'D': dark, 'E': edge, 'K': mark}
    rows = ['..........', '...oooo...', '..oLLMMo..', '.oLMKMKMDo', '.oLMKKKMDo', '.oLMMMMMDo', '..oMMDDDo.', '..oEEEEEo.', '...oooooo.', '..........']
    return [''.join(t.get(ch, ch) for ch in r) for r in rows]
COIN_B = {
 'copper': coin_B('U', 'U', 'u', 'a', 'a'),
 'gold':   coin_B('H', 'Y', 'y', 'a', 'a'),
 'silver': coin_B('T', 'I', 'i', 'j', 'j'),
}
# ostateczny kształt B: obrzeże z podniesionym rantem + herb na środku (inny dla każdego metalu), ta sama bryła
def coin_B(emb):
    base = ['...oooo...', '..oLLLLo..', '.oLMMMMDo.', 'oLMMMMMMDo', 'oLMMMMMMDo', 'oLMMMMMMDo', 'oLMMMMMMDo', '.oLMMMMDo.', '..oDDDDo..', '...oooo...']
    g = [list(r) for r in base]
    for (x, y), ch in emb.items(): g[y][x] = ch
    return [''.join(r) for r in g]
EMB = {'copper': {(4, 4): 'K', (5, 4): 'K', (4, 5): 'K', (5, 5): 'K', (3, 3): 'h'},
       'silver': {(4, 3): 'K', (5, 3): 'K', (3, 4): 'K', (6, 4): 'K', (3, 5): 'K', (6, 5): 'K', (4, 6): 'K', (5, 6): 'K', (4, 4): 'h'},
       # złota korona: trzy ząbki, obręcz, klejnot; błysk na rancie
       'gold':   {(2, 4): 'K', (4, 4): 'K', (5, 4): 'K', (7, 4): 'K', (2, 5): 'K', (3, 5): 'K', (4, 5): 'K', (5, 5): 'K', (6, 5): 'K', (7, 5): 'K',
                  (3, 6): 'K', (4, 6): 'K', (5, 6): 'K', (6, 6): 'K', (3, 2): 'h', (2, 2): 'h', (1, 3): 'h'}}
COIN_B = {m: coin_B(e) for m, e in EMB.items()}
PAL_B = {'copper': dict(L='#f0b070', M='#c47c3c', D='#86481e', K='#86481e', h='#f8c890'),
         'silver': dict(L='#ffffff', M='#c8d2e0', D='#76829a', K='#6a788e', h='#ffffff'),
         'gold':   dict(L='#fff4b0', M='#e8b830', D='#a2681a', K='#9a5a12', h='#fffbd8')}


# ------------------------------------------------------------------ MONETY 16x16 (jedna bryła, trzy metale): rant z błyskiem, rowek, pole z reliefem
CP16 = {'copper': dict(L='#f6b878', M='#d08040', N='#b86a30', D='#8a4a22', K='#5e2e12', H='#ffd8a8'),
        'silver': dict(L='#ffffff', M='#cdd6e4', N='#b2bdd0', D='#7a869e', K='#4a566e', H='#ffffff'),
        'gold':   dict(L='#fff6b0', M='#f2c442', N='#e4aa30', D='#b87822', K='#7a4612', H='#fffbd0')}
EMB16 = {
 'gold':   ['.K....K.', 'D.K..K.D', 'D..KK..D', 'D...K..D', '.D....D.', '..DDDD..'],  # wieniec laurowy z literą V
 'silver': ['..KKKK..', '.K....K.', '.K.KK.K.', '.K.KK.K.', '.K....K.', '..KKKK..'],
 'copper': ['........', '...KK...', '..KKKK..', '..KKKK..', '...KK...', '........'],
}
def coin16(metal):
    n = 16; C = 7.5; rows = [['.'] * n for _ in range(n)]
    for y in range(n):
        for x in range(n):
            dx, dy = x - C, y - C; d = math.hypot(dx, dy); t = lit(dx, dy)
            if d > 7.9: continue
            if d > 7.0: rows[y][x] = 'o'; continue
            if d > 5.9: rows[y][x] = 'L' if t > .68 else ('D' if t < .32 else 'M'); continue
            if d > 5.0: rows[y][x] = 'D' if t > .35 else 'K'; continue   # rowek: cień od światła
            ch = 'M'
            if d > 3.8 and t > .75: ch = 'L'
            elif d > 3.8 and t < .25: ch = 'N'
            rows[y][x] = ch
    # emblem: wypełnienie jasne, krawędzie prawa/dolna ciemne, 8x6 na środku (kol. 4-11, wiersze 5-10)
    emb = EMB16[metal]; ox = 4 + (8 - len(emb[0])) // 2; oy = 5 + (6 - len(emb)) // 2
    mask = {(ox + i, oy + j) for j, r in enumerate(emb) for i, v in enumerate(r) if v != '.'}
    for (x, y) in mask:
        rows[y][x] = emb[y - oy][x - ox]
    for (x, y) in mask:                       # relief: lewa/górna krawędź w ciemnym brązie, światło pod emblematem
        if metal != 'gold' and (((x - 1, y) not in mask) or ((x, y - 1) not in mask)): rows[y][x] = 'D'
        if metal != 'gold' and (x, y + 1) not in mask and rows[y + 1][x] in 'MNLD' and (x, y + 1) not in mask: rows[y + 1][x] = 'H' if rows[y + 1][x] != 'D' else 'D'
    return [''.join(r) for r in rows]
COIN16 = {m: coin16(m) for m in CP16}
PAL16 = {m: {'o': '#2a1a10', **CP16[m]} for m in CP16}

def coin_img(rows, pal=COINPAL, s=1):
    h, w = len(rows), len(rows[0]); im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); p = im.load()
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if ch in pal: p[x, y] = (*hx(pal[ch]), 255)
    return im

def pal_for(lab, m):
    return {**COINPAL, **PAL_B[m]} if lab == 'B' else COINPAL

def panel(w, h):
    """pergaminowy panel jak w HUD (jasne wnętrze, złota listwa)"""
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, w - 1, h - 1], fill=OUT + (255,))
    d.rectangle([1, 1, w - 2, h - 2], fill=GOLD[3]); d.rectangle([2, 2, w - 3, h - 3], fill=GOLD[2])
    d.rectangle([3, 3, w - 4, h - 4], fill=OUT + (255,)); d.rectangle([4, 4, w - 5, h - 5], fill=PARCH[2])
    return im

def sheet(kind, out, scale=3):
    bg = (60, 90, 40)
    cols = []
    comps = {'A': compass_A, 'B': compass_B}
    pad = 8; rows_ = []
    # wiersz kompasów: A (4 kierunki), B (4 kierunki)
    W = 2 * pad + 4 * (41 + pad) * 1
    img = Image.new('RGBA', (900, 700), bg + (255,)); d = ImageDraw.Draw(img)
    return img

def mock(out):
    S = 3
    cA = [compass_A(f) for f in ('up', 'right', 'down', 'left')]
    cB = [compass_B(f) for f in ('up', 'right', 'down', 'left')]
    old = None
    W = 4 * 150 + 40; H = 2 * 150 + 40 + 230
    sh = Image.new('RGBA', (W, 2 * 150 + 40 + 300), (52, 80, 36, 255))
    # kompasy x3, panel pergaminowy po lewej jak w grze
    for r, row in enumerate((cA, cB)):
        for i, im in enumerate(row):
            big = im.resize((im.width * S, im.height * S), Image.NEAREST)
            sh.alpha_composite(big, (20 + i * 150 + (150 - big.width) // 2 - 10, 20 + r * 150 + (150 - big.height) // 2))
    # monety x8 (kontekst: skala 2 w grze, tu 8 i 2)
    y0 = 2 * 150 + 50
    pn = panel(380, 70)
    x = 20
    for lab, cs in (('A', COIN_A), ('B', COIN_B)):
        for k, m in enumerate(('copper', 'silver', 'gold')):
            im = coin_img(cs[m], pal_for(lab, m)); big = im.resize((80, 80), Image.NEAREST)
            sh.alpha_composite(big, (x + k * 90, y0 + (0 if lab == 'A' else 100)))
        x2 = x + 3 * 90 + 20
        for k, m in enumerate(('copper', 'silver', 'gold')):
            im = coin_img(cs[m], pal_for(lab, m)).resize((20, 20), Image.NEAREST)
            sh.alpha_composite(panel(70, 36), (x2 + k * 76, y0 + (0 if lab == 'A' else 100)))
            sh.alpha_composite(im, (x2 + k * 76 + 6, y0 + (0 if lab == 'A' else 100) + 8))
    sh.save(out)
    print('zapisano', out)

if __name__ == '__main__':
    if sys.argv[1] == 'mock': mock(sys.argv[2])

def export_js(path):
    """src/ui/compassart.js: klatki kompasu A/B (4 kierunki) jako mapki znaków + dane monet"""
    import json
    def enc(im, pal):
        w, h = im.size; p = im.load(); rows = []
        for y in range(h):
            r = ''
            for x in range(w):
                px = p[x, y]
                if px[3] == 0: r += '.'; continue
                k = '#%02x%02x%02x' % px[:3]
                if k not in pal: pal[k] = chr(48 + len(pal)) if len(pal) < 10 else chr(55 + len(pal)) if len(pal) < 36 else chr(61 + len(pal))
                r += pal[k]
            rows.append(r)
        return rows
    out = {}
    for v, fn in (('A', compass_A),):
        pal = {}
        fr = {f: enc(fn(f), pal) for f in ('up', 'right', 'down', 'left')}
        out[v] = {'pal': {c: k for k, c in pal.items()}, 'frames': fr}
    free = iter('dDfHiIJKOtTvVxXZ0789')
    cp = {}
    def cenc(rows, pal):
        res = []
        for r in rows:
            o = ''
            for ch in r:
                if ch == '.': o += '.'; continue
                col = pal.get(ch)
                if col is None or ch == 'o': o += ch; continue
                if col not in cp: cp[col] = next(free)
                o += cp[col]
            res.append(o)
        return res
    coins = {m: cenc(COIN16[m], PAL16[m]) for m in COIN16}
    out['coins'] = {'pal': {c: k for k, c in cp.items()}, **coins}
    js = '// GENEROWANE przez tools/art/hud_compass.py (python3 hud_compass.py js src/ui/compassart.js) — nie edytuj ręcznie.\n'
    js += '// Kompas HUD (A/B): klatki 4 kierunków jako mapki znaków; coins: ikony monet 10x10 (A: tylko srebrnik, B: komplet).\nexport const COMPASS = ' + json.dumps({'A': out['A']}, ensure_ascii=False) + ';\nexport const COINGFX = ' + json.dumps(out['coins'], ensure_ascii=False) + ';\n'
    open(path, 'w').write(js)
    print('zapisano', path, len(js), 'B')

if __name__ == '__main__' and sys.argv[1] == 'js': export_js(sys.argv[2])
