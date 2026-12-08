"""Szkic ukladu Hollowmere z prawdziwych assetow: przed (obecna mapa) i po (nowy uklad, palisada).
Budynki w 'po' skalowane x1.5 (przyblizenie wariantu B proporcji; finalna grafika bedzie od watku proporcji).
Uruchom z katalogu tools/art: python3 layout_plan.py [wyjscie.png]"""
import json, os, random, sys
from PIL import Image, ImageDraw, ImageFont
import numpy as np
import palisade as PAL

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
A = os.path.join(ROOT, 'assets')
MAN = json.load(open(os.path.join(A, 'manifest.json')))
TILES = Image.open(os.path.join(A, 'tiles.png')).convert('RGBA')
T = 16
FONT = ImageFont.truetype('/System/Library/Fonts/Supplemental/Georgia.ttf', 15)
FONTB = ImageFont.truetype('/System/Library/Fonts/Supplemental/Georgia Bold.ttf', 22)

_cache = {}
def spr(name, scale=1.0):
    k = (name, scale)
    if k in _cache:
        return _cache[k]
    s = MAN['sprites'][name]
    im = Image.open(os.path.join(A, s['frames'][0])).convert('RGBA')
    foot = s['foot']
    if scale != 1.0:
        im = im.resize((round(im.width * scale), round(im.height * scale)), Image.NEAREST)
        foot = [round(foot[0] * scale), round(foot[1] * scale)]
    _cache[k] = (im, foot)
    return _cache[k]

def ground(w, h, pathfn):
    cols, rows = w // T, h // T
    P = [[bool(pathfn(x * T + 8, y * T + 8)) for x in range(cols)] for y in range(rows)]
    isP = lambda x, y: 0 <= x < cols and 0 <= y < rows and P[y][x]
    corner = lambda cx, cy: 1 if (isP(cx - 1, cy - 1) or isP(cx, cy - 1) or isP(cx - 1, cy) or isP(cx, cy)) else 0
    def hs(x, y):
        hh = (x * 374761393 + y * 668265263) & 0xFFFFFFFF
        hh = ((hh ^ (hh >> 13)) * 1274126177) & 0xFFFFFFFF
        return hh ^ (hh >> 16)
    img = Image.new('RGBA', (w, h))
    for y in range(rows):
        for x in range(cols):
            v = hs(x, y)
            idx = corner(x, y) * 8 + corner(x + 1, y) * 4 + corner(x, y + 1) * 2 + corner(x + 1, y + 1)
            if idx == 0:
                sx, sy = MAN['tiles']['grass'][(x * 7 + y * 13 + v % 3) % 8]
            else:
                sx, sy = MAN['tiles']['path'][(x * 5 + y * 11) % 4][idx]
            img.alpha_composite(TILES.crop((sx, sy, sx + T, sy + T)), (x * T, y * T))
    return img

def shadow(img, x, y, w, h):
    sh = Image.new('RGBA', img.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).ellipse((x - w // 2, y - h // 2, x + w // 2, y + h // 2), fill=(20, 18, 40, 70))
    img.alpha_composite(sh)

def draw_objs(img, objs):
    for fy, fn in sorted(objs, key=lambda o: o[0]):
        fn(img)

def put(img, name, fx, fy, scale=1.0, sh=None):
    im, foot = spr(name, scale)
    def f(g):
        if sh:
            shadow(g, fx, fy - 2, sh[0], sh[1])
        g.alpha_composite(im, (round(fx - foot[0]), round(fy - foot[1])))
    return (fy, f)

def putimg(arr, fx, fy, fw=None, fh=None):
    im = Image.fromarray(arr)
    fx0 = im.width // 2 if fw is None else fw
    fy0 = im.height if fh is None else fh
    return (fy, lambda g: g.alpha_composite(im, (round(fx - fx0), round(fy - fy0))))

def label(img, xy, text, bold=False):
    d = ImageDraw.Draw(img)
    f = FONTB if bold else FONT
    x, y = xy
    for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
        d.text((x + dx, y + dy), text, font=f, fill=(20, 12, 8, 255))
    d.text(xy, text, font=f, fill=(255, 226, 150, 255))


def render_json(path):
    """Prawdziwa mapa z JSON-a (kafelki, obiekty, dekoracje) przez manifest."""
    m = json.load(open(path))
    W, H = m['w'] * T, m['h'] * T
    g = m['ground']
    img = ground(W, H, lambda x, y: g[y // T][x // T] == 'p')
    objs = []
    for o in m['decor']:
        if o['sprite'] in MAN['sprites']:
            im, foot = spr(o['sprite'])
            x, y = o['at']
            img.alpha_composite(im, (round(x - foot[0]), round(y - foot[1])))
    for o in m['objects']:
        sp = o['sprite']
        x, y = o['at']
        if sp == 'tree':
            sp = 'oak%d' % ((x // 16 + y // 16) % 4)
        if sp not in MAN['sprites']:
            continue
        big = sp in ('tavern', 'house', 'smithy', 'shop', 'farmhouse', 'guardhouse')
        objs.append(put(img, sp, x, y, 1.0, (100, 14) if big else ((22, 8) if MAN['sprites'][sp].get('kind') == 'tree' else None)))
    draw_objs(img, objs)
    return img

# ---------------------------------------------------------------- PRZED
def before():
    m = json.load(open(os.path.join(ROOT, 'data/maps/hollowmere.json')))
    W, H = m['w'] * T, m['h'] * T
    g = m['ground']
    img = ground(W, H, lambda x, y: g[y // T][x // T] == 'p')
    objs = []
    for o in m['objects']:
        s = o['sprite']
        x, y = o['at']
        if s == 'tree':
            objs.append(put(img, 'oak%d' % ((x // 16 + y // 16) % 4), x, y, 1.0, (22, 8)))
        elif s in MAN['sprites']:
            big = s in ('tavern', 'house', 'smithy', 'shop', 'farmhouse', 'guardhouse')
            objs.append(put(img, s, x, y, 1.0, (100, 14) if big else None))
    draw_objs(img, objs)
    return img

# ---------------------------------------------------------------- PO
S = 1.5
MW, MH = 1280, 896
PL, PR, PT, PB = 64, 1216, 160, 736          # palisada: lewa, prawa, gora, dol
CX = 672                                      # os drogi N-S i placu
TY0, TY1 = 416, 464                           # trakt (3 kafelki)
CY = 440
NEW = {                                       # stopy budynkow (x, y)
    'house':      (202, 400),   # chata lesnika
    'tavern':     (484, 400),
    'smithy':     (832, 400),
    'guardhouse': (1055, 400),
    'shop':       (541, 660),
    'farmhouse':  (852, 660),
}
YARD = (976, 520, 1184, 660)                  # zagroda Pella (plot)

def path_new(x, y):
    if TY0 <= y < TY1:
        return True
    if CX - 16 <= x < CX + 16:
        return True
    if 592 <= x < 752 and 376 <= y < 504:    # plac
        return True
    if 676 <= y < 708 and 440 <= x < 960:    # zaulek przed drzwiami dolnego rzedu
        return True
    return False

def after():
    img = ground(MW, MH, path_new)
    objs = []
    # las wokol (poza palisada)
    rnd = random.Random(7)
    inside = lambda x, y: PL - 56 < x < PR + 56 and PT - 70 < y < PB + 90
    pts = 0
    while pts < 230:
        x, y = rnd.randrange(8, MW - 8), rnd.randrange(30, MH - 4)
        if inside(x, y):
            continue
        if abs(x - CX) < 40 or abs(y - CY) < 44:   # drogi
            continue
        if rnd.random() < 0.6 and (y > 130 and y < 770 and (x < 40 or x > MW - 40)) is False and 120 < y < 780:
            continue
        objs.append(put(img, rnd.choice(('oak0', 'oak1', 'oak2', 'pine0', 'pine1', 'birch0', 'birch1')), x, y, 1.3, (26, 8)))
        pts += 1
    # budynki
    for nm, (x, y) in NEW.items():
        objs.append(put(img, nm, x, y, S, (int(110 * S), 16)))
    # studnia na skrzyzowaniu, lampy, tablica
    objs.append(put(img, 'well', CX, 450, 1.4, (50, 10)))
    for x, y in ((600, 380), (744, 380), (600, 500), (744, 500), (300, 412), (1000, 412), (420, 476), (950, 476)):
        objs.append(put(img, 'lamp', x, y, 1.3))
    objs.append(put(img, 'signpost', 710, 372, 1.3))
    # palisada: polnoc i poludnie (front), z bramami
    gap = 56
    for x in range(PL, PR + 1, 16):
        if abs(x - CX) < gap:
            continue
        objs.append(putimg(PAL.wall_front(), x + 8, PT, 8, 56))
        objs.append(putimg(PAL.wall_front(), x + 8, PB, 8, 56))
    # wschod i zachod (bok), z bramami
    for y in range(PT + 16, PB, 16):
        if abs(y - CY) < gap - 8:
            continue
        for xx in (PL, PR):
            objs.append(putimg(PAL.wall_side((y // 16) % 4), xx + 8, y, 8, 56))
    objs.append(putimg(PAL.gate(), CX, PT + 8, 56, 96))                # brama polnocna
    objs.append(putimg(PAL.gate(), CX, PB + 8, 56, 96))                # brama poludniowa
    objs.append(putimg(PAL.gate(), PL, CY + 4, 56, 96))                # zachodnia (ten sam sprite, dla szkicu)
    objs.append(putimg(PAL.gate(), PR, CY + 4, 56, 96))                # wschodnia
    for x, y in ((PL, PT), (PR, PT), (PL, PB), (PR, PB)):
        objs.append(putimg(PAL.tower(), x, y + 6, 20, 96))
    # zagroda Pella: plot
    x0, y0, x1, y1 = YARD
    for x in range(x0, x1 + 1, 16):
        objs.append(put(img, 'fence_h', x + 8, y0 + 16))
        if not (x0 + 60 < x < x0 + 92):          # furtka
            objs.append(put(img, 'fence_h', x + 8, y1 + 16))
    for y in range(y0 + 16, y1 + 16, 16):
        objs.append(put(img, 'fence_v', x0 + 8, y + 16))
        objs.append(put(img, 'fence_v', x1 + 8, y + 16))
    objs.append(put(img, 'cart', 1120, 612, 1.1, (40, 8)))
    objs.append(put(img, 'barrel', 1000, 560, 1.2))
    objs.append(put(img, 'crate', 1150, 560, 1.2))
    # targ przy sklepie i kowalu
    objs.append(put(img, 'barrel_stack', 460, 662, 1.3))
    objs.append(put(img, 'crate', 590, 664, 1.3))
    objs.append(put(img, 'sack', 560, 672, 1.3))
    objs.append(put(img, 'barrel', 780, 404, 1.3))
    objs.append(put(img, 'crate', 892, 408, 1.3))
    # parcela do kupienia (przyszla dzialka gracza), SW
    for x in range(160, 400, 16):
        objs.append(put(img, 'fence_h', x + 8, 520))
    objs.append(put(img, 'signpost', 280, 540, 1.2))
    objs.append(put(img, 'log0', 330, 640, 1.2))
    for x, y in ((140, 600), (200, 680), (380, 700), (420, 560)):
        objs.append(put(img, 'bush%d' % (x % 4), x, y, 1.3))
    # znaki za bramami
    objs.append(put(img, 'signpost', CX + 40, PT - 36, 1.3))
    objs.append(put(img, 'signpost', CX + 40, PB + 60, 1.3))
    objs.append(put(img, 'signpost', PL - 50, CY - 20, 1.3))
    objs.append(put(img, 'signpost', PR + 50, CY - 20, 1.3))
    draw_objs(img, objs)
    # opisy
    lab = {'house': 'Chata lesnika', 'tavern': 'Tawerna', 'smithy': 'Kuznia', 'guardhouse': 'Strazница',
           'shop': 'Sklep', 'farmhouse': 'Dom Pella'}
    lab['guardhouse'] = 'Strażnica'; lab['house'] = 'Chata leśnika'; lab['smithy'] = 'Kuźnia'
    lab['farmhouse'] = 'Dom farmera'; lab['shop'] = 'Sklep'
    for nm, (x, y) in NEW.items():
        label(img, (x - 40, y + 30 if y < 500 else y + 8), lab[nm])
    label(img, (CX - 60, 380), 'PLAC · studnia')
    label(img, (CX - 30, PT - 128), 'BRAMA PÓŁNOCNA → Szepczący Las', True) if False else None
    label(img, (CX + 40, PT + 10), 'Brama północna')
    label(img, (CX + 40, PB - 36), 'Brama południowa')
    label(img, (PL + 14, CY + 56), 'Brama zachodnia')
    label(img, (PR - 150, CY + 56), 'Brama wschodnia')
    label(img, (200, 560), 'wolna parcela (przyszła działka)')
    label(img, (YARD[0] + 14, YARD[1] + 20), 'zagroda Pella')
    return img

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'uklad_przed_po.png')
    b = render_json(os.path.join(ROOT, 'backup/przed_ukladem/data__maps__hollowmere.json'))
    a = render_json(os.path.join(ROOT, 'data/maps/hollowmere.json'))
    gap = 30
    sheet = Image.new('RGBA', (b.width + a.width + gap * 3, max(b.height, a.height) + 70), (28, 20, 18, 255))
    sheet.alpha_composite(b, (gap, 60))
    sheet.alpha_composite(a, (b.width + gap * 2, 60))
    label(sheet, (gap, 18), 'PRZED: obecna mapa 46x34 kafelków', True)
    label(sheet, (b.width + gap * 2, 18), 'PO: nowy układ 62x48, palisada z 4 bramami (z gry)', True)
    sheet.convert('RGB').save(out)
    a.convert('RGB').save(out.replace('.png', '_po.png'))
    print(out)
