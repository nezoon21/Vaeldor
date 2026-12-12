"""Koncepcje miecza z zywiolami (szkic Anthony'ego 12.12.2026): glowny zywiol = aura + swiecace przeciecie w ostrzu,
wspomagajacy = efekty wokol (motyle, sakura, pioro kruka). Dwie bryly: A rozcieta klinga, B kiel.
python3 tools/art/sword_concepts.py  ->  concept/miecz/koncepcje_AB.png + .gif"""
import math, random
from PIL import Image, ImageDraw, ImageFont
W, H, S = 84, 66, 8
HERO = Image.open('assets/hero.png').convert('RGBA').crop((0, 80, 24, 120))
HAND = (23, 52)
ANG = math.radians(-40)
DX, DY = math.cos(ANG), math.sin(ANG)
EL = {'ogien': ((255, 240, 180), (255, 140, 36), (190, 50, 30)), 'lod': ((240, 253, 255), (100, 200, 255), (40, 96, 200)),
      'burza': ((255, 252, 210), (244, 206, 50), (130, 90, 250))}
STEEL = [(62, 66, 86), (112, 120, 144), (168, 178, 200), (230, 236, 248)]
OUT, GOLD, GOLDH, GRIP = (26, 18, 30), (190, 138, 48), (246, 208, 110), (86, 50, 40)

def uv(x, y):
    px, py = x + 0.5 - HAND[0], y + 0.5 - HAND[1]
    return px * DX + py * DY, -px * DY + py * DX          # u wzdluz klingi, v w poprzek (+ = dolna krawedz)

# ---- A: rozcieta klinga (szeroka, prosta, przez srodek biegnie otwarte, swiecace przeciecie, dwa zeby na czubku)
def shape_A(u, v):
    if 4.5 <= u <= 45:
        w = 3.9 if u < 8 else 3.4
        if u > 34: w = 3.4 - (u - 34) * 0.31
        a = abs(v)
        if 9 <= u <= 37 and a < 0.95: return 'core'
        if u > 38 and a < (u - 38) * 0.34: return None                                   # widelec na czubku
        if a <= w:
            if a > w - 1: return 'edge_hi' if v < 0 else 'edge_lo'
            if a < 1.8 and 8 <= u <= 36: return 'mid'
            return 'mid'
    if 3 <= u < 5.6 and abs(v) <= 7.2 - (u - 3) * 0.3: return 'goldh' if v < -1 else 'gold'
    if 1.4 <= u < 3 and 5.6 <= abs(v) <= 7.4: return 'gold'                              # zagiete jelce
    if -5 <= u < 3 and abs(v) <= 1.2: return 'grip' if int(u + 9) % 2 else 'gold_d'
    if (u + 6.2) ** 2 + v ** 2 <= 4.4: return 'gem' if (u + 6.2) ** 2 + v ** 2 <= 1.4 else 'gold'
    return None

# ---- B: kiel (wygieta, zeby na grzbiecie, pekniecie-blyskawica przez srodek)
def shape_B(u, v):
    if 4 <= u <= 45:
        t = (u - 4) / 41
        bend = -9 * t * t                                                               # wygina sie ku gorze
        vv = v - bend
        top = -(2.0 + 2.2 * math.sin(min(1, t * 1.1) * math.pi))
        bot = 1.9 + 1.5 * math.sin(t * math.pi)
        if u > 34: k = max(0, 1 - (u - 34) / 11); top *= k; bot *= k
        if 8 <= u <= 33: top -= max(0, 2.4 - ((u - 8) % 6.3) * 0.8)                       # zeby na grzbiecie
        crack = [0, 1.3, -0.4, 1.0, -1.2, 0.3][int(u / 3.2) % 6]
        if 8 <= u <= 39 and abs(vv - crack * 0.9) < 0.85: return 'core'
        if top <= vv <= bot:
            if vv > bot - 1.1: return 'edge_hi'
            if vv < top + 1.1: return 'edge_lo'
            return 'mid' if vv > crack else 'dark'
    if 2.4 <= u < 5 and abs(v) <= 5.2: return 'bone' if v < 0 else 'bone_d'
    if 4.6 <= u < 8 and 4.0 <= abs(v) <= 5.6 and abs(v) <= 5.6 - (u - 4.6) * 0.3: return 'bone'   # pazury jelca
    if -5 <= u < 2.4 and abs(v) <= 1.2: return 'grip' if int(u + 9) % 2 else 'bone_d'
    r = (u + 6.6) ** 2 + v ** 2
    if 1.6 <= r <= 6.8: return 'bone'
    if r < 1.6: return 'gem'
    return None

def sword(shape, el, f):
    hi, mid, lo = EL[el]
    cells = {(x, y): k for y in range(H) for x in range(W) if (k := shape(*uv(x, y)))}
    blade = {p for p, k in cells.items() if uv(*p)[0] > 4.5}
    cols = {'edge_hi': STEEL[3], 'edge_lo': STEEL[1], 'mid': STEEL[2], 'dark': STEEL[0], 'gold': GOLD, 'goldh': GOLDH,
            'gold_d': (120, 84, 36), 'grip': GRIP, 'gem': mid, 'bone': (218, 204, 170), 'bone_d': (140, 122, 100)}
    img = Image.new('RGBA', (W, H)); P = img.load()
    for p, k in cells.items():
        u, v = uv(*p)
        if k == 'core':
            band = (u - f * 4) % 40 < 5                                                 # jasny impuls plynie ku czubkowi
            c = hi if abs(v - (0 if shape is shape_A else 99)) < 0.55 or band else mid
        else:
            c = cols[k]
            if u > 4.5:                                                                   # stal barwiona zywiolem, krawedzie mocniej
                m = 0.5 if k.startswith('edge') else 0.22
                c = tuple(int(c[i] * (1 - m) + mid[i] * m) for i in range(3))
        P[p] = c + (255,)
    for (x, y) in list(cells):                                                            # obrys
        for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if q not in cells and 0 <= q[0] < W and 0 <= q[1] < H:
                P[q] = OUT + (255,) if uv(*q)[0] <= 4.5 else tuple((c + 2 * m) // 3 for c, m in zip(lo, mid)) + (255,)
                if uv(*q)[0] > 4.5: blade.add(q)
    return img, blade

def aura(blade, el, f, style):
    hi, mid, lo = EL[el]
    img = Image.new('RGBA', (W, H)); P = img.load()
    for y in range(H):
        for x in range(W):
            if (x, y) in blade: continue
            u, v = uv(x, y)
            if u < 3: continue
            d = min((math.hypot(x - a, y - b) for a, b in blade if abs(a - x) < 9 and abs(b - y) < 9), default=99)
            if d > 7: continue
            if style == 'A':                                                              # gladka poswiata + plomyki w gore
                n = math.sin(x * 1.3 + f * 1.25) * math.sin(y * 0.9 + f * 1.9)
                if d <= 1.0: P[x, y] = hi + (235,)
                elif d <= 2.2: P[x, y] = mid + (190,)
                elif d <= 3.2 + n * 1.2: P[x, y] = mid + (80,)
                elif d <= 4.8 + n: P[x, y] = lo + (40,)
            else:                                                                         # zebata aura jak na szkicu
                saw = ((u - f * 0.9) % 5.4) / 5.4
                R = 1.2 + 3.0 * saw
                if d <= 1.0: P[x, y] = mid + (220,)
                elif d <= R - 0.9: P[x, y] = lo + (110,)
                elif d <= R + 0.25: P[x, y] = hi + (255,) if saw > 0.55 else mid + (255,)
    return img

def stamp(P, x, y, rows, pal, flip=False):
    for j, row in enumerate(rows):
        for i, ch in enumerate(row[::-1] if flip else row):
            X, Y = int(x) + i, int(y) + j
            if ch in pal and 0 <= X < W and 0 <= Y < H: P[X, Y] = pal[ch] + (255,)

FLY = [['oo.....oo', 'oAao.oaAo', 'oAwAkAwAo', '.oaAkAao.', '..oakao..', '.oaokoao.', '.oo...oo.'],
       ['..oo.oo..', '.oAAoAAo.', '.oAwkwAo.', '.oaAkAao.', '..oakao..', '..oaoao..', '...o.o...']]
FLOWER = [['..pp...', '.pPPp..', 'ppPyPpp', 'pPyYyPp', '.ppyPpp', '.pPppPp', '..p..p.'], ['..p..', '.pPp.', 'pPyPp', '.pPp.', '..p..']]
PETAL = [['pP.', '.pp'], ['.P', 'pp']]
FEATHER = [['.......ooo.', '.....ooLLLo', '....oLLLsBo', '...oLLLsBBo', '..oLLsBBBo.', '..oLsBBBo..', '.oBsBBoo...', '.osBoo.....', '.so........', 's..........'],
           ['...ooooo...', '.ooLLLLLoo.', 'sLLLLLLLLLo', 'sssssssssso', '.ooBBBBBBo.', '...ooooooo.']]

def extras(kind, f, n=10):
    front, back = Image.new('RGBA', (W, H)), Image.new('RGBA', (W, H))
    mx, my = HAND[0] + DX * 28, HAND[1] + DY * 28
    ph = 2 * math.pi * f / n
    if kind == 'motyle':
        for i, (rx, ry, off) in enumerate([(20, 15, 0.3), (18, 18, 2.5), (22, 11, 4.4)]):
            a = ph + off
            x, y = mx + math.cos(a) * rx - 4, my + math.sin(a) * ry - 3
            P = (back if math.sin(a) < -0.35 else front).load()
            pal = {'o': (40, 20, 66), 'A': (190, 130, 255), 'a': (120, 80, 220), 'w': (255, 236, 255), 'k': (30, 16, 40)}
            stamp(P, x, y, FLY[(f + i) % 2], pal)
            for t in range(1, 4):                                                         # pylek za motylem
                b = a - t * 0.22; q = (int(mx + math.cos(b) * rx), int(my + math.sin(b) * ry + t))
                if 0 <= q[0] < W and 0 <= q[1] < H: front.putpixel(q, (220, 190, 255, 230 - t * 55))
    elif kind == 'sakura':
        pal = {'p': (228, 110, 160), 'P': (255, 196, 216), 'y': (255, 236, 150), 'Y': (240, 170, 60)}
        for i, (ox, oy, big) in enumerate([(-17, -13, 0), (13, -2, 0), (2, 9, 1)]):
            stamp(front.load(), mx + ox + math.sin(ph + i * 2) * 1.6, my + oy + math.cos(ph + i) * 1.6, FLOWER[big], pal)
        for i in range(11):                                                               # platki spadaja i wiruja
            t = (f / n + i * 0.37) % 1
            x = mx - 20 + (i * 17) % 42 + math.sin(t * 6.3 + i) * 3; y = my - 20 + t * 38
            stamp(front.load(), x, y, PETAL[(i + f) % 2], pal, flip=i % 3 == 0)
    else:
        pal = {'o': (18, 12, 28), 'B': (56, 44, 84), 'L': (132, 112, 186), 's': (214, 206, 236)}
        for i, (ox, oy) in enumerate([(-19, -14), (11, -1), (-1, 7), (10, -20)]):
            t = (f / n + i * 0.27) % 1
            stamp(front.load(), mx + ox + math.sin(t * 6.3 + i) * 3, my + oy + t * 7, FEATHER[1 if (f + i * 2) % 6 < 2 else 0], pal, flip=i % 2 == 1)
        rnd = random.Random(f * 31)
        for _ in range(9):                                                                # cienisty pyl
            q = (int(mx + rnd.uniform(-18, 16)), int(my + rnd.uniform(-16, 14)))
            if 0 <= q[0] < W and 0 <= q[1] < H: back.putpixel(q, (60, 40, 90, 220))
    return front, back

def cell(shape, style, el, kind, f):
    bg = Image.new('RGBA', (W, H), (24, 22, 34, 255))
    d = ImageDraw.Draw(bg); d.ellipse((HAND[0] - 18, H - 7, HAND[0] + 4, H - 3), fill=(12, 10, 18, 255))
    sw, blade = sword(shape, el, f)
    front, back = extras(kind, f)
    hero = Image.new('RGBA', (W, H)); hero.paste(HERO, (HAND[0] - 19, HAND[1] - 27))
    a = ImageDraw.Draw(hero)                                                              # wyciagniete ramie do rekojesci
    a.line((HAND[0] - 8, HAND[1] - 3, HAND[0] - 1, HAND[1] + 1), fill=(60, 34, 40, 255), width=4)
    a.line((HAND[0] - 8, HAND[1] - 3, HAND[0] - 2, HAND[1]), fill=(216, 208, 196, 255), width=2)
    for layer in (back, aura(blade, el, f, style), hero, sw): bg.alpha_composite(layer)
    hand = bg.load()                                                                      # dlon na rekojesci
    for x, y, c in [(0, -1, (240, 190, 150)), (1, -1, (240, 190, 150)), (0, 0, (214, 150, 112)), (1, 0, (240, 190, 150)), (0, 1, (170, 110, 88))]:
        hand[HAND[0] - 1 + x, HAND[1] + y] = c + (255,)
    bg.alpha_composite(front)
    return bg.resize((W * S, H * S), Image.NEAREST)

font = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf', 26)
COMBOS = [('ogien', 'motyle', 'Ogień + motyle'), ('lod', 'sakura', 'Lód + sakura'), ('burza', 'piora', 'Burza + pióra kruka')]
ROWS = [(shape_A, 'A', 'A: Rozcięta klinga, gładka aura'), (shape_B, 'B', 'B: Kieł, zębata aura jak na szkicu')]
def sheet(f):
    out = Image.new('RGBA', (W * S * 3 + 16, (H * S + 44) * 2 + 8), (12, 10, 18, 255))
    d = ImageDraw.Draw(out)
    for r, (shape, style, name) in enumerate(ROWS):
        y = r * (H * S + 44)
        d.text((10, y + 8), name, font=font, fill=(246, 208, 110))
        for c, (el, kind, label) in enumerate(COMBOS):
            x = c * (W * S + 8)
            out.paste(cell(shape, style, el, kind, f), (x, y + 44))
            d.text((x + 10, y + 52), label, font=font, fill=(220, 216, 236))
    return out.convert('RGB')
sheet(2).save('concept/miecz/koncepcje_AB.png')
frames = [sheet(f).resize((912, 0 + ((H * S + 44) * 2 + 8) // 2), Image.NEAREST) for f in range(10)]
frames[0].save('concept/miecz/koncepcje_AB.gif', save_all=True, append_images=frames[1:], duration=110, loop=0)
