"""HUD v6: panel gracza (lewy gorny). Czysty pixel art, 1 piksel HUD = 1 piksel sceny.
Uruchom: python3 panel6.py  -> tools/hud_mockup/out/panel6.png (natywnie) + stany
Swiatlo z lewej-gory, obrys kolorowy (najciemniejszy ton materialu), bez czerni.
"""
import math, os, random
import numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(__file__), 'out')
os.makedirs(OUT, exist_ok=True)


def hx(h):
    h = h.lstrip('#')
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), 255)


def ramp(*a):
    return [hx(x) for x in a]

IRON = ramp('#0f0c14', '#1f1c28', '#33303f', '#4c495c', '#6c6a80', '#9a9bb0', '#cfd0dc')
GOLD = ramp('#2a1406', '#4f2a0c', '#7e4a16', '#b07422', '#dca238', '#f5d46a', '#fff3c4')
HAIR = ramp('#1e1214', '#38201e', '#55322a', '#784833', '#9a6442', '#b98455')
SKIN = ramp('#3e1c22', '#6e3434', '#a0573f', '#c97e58', '#e6a578', '#f6cca0')
CAPE = ramp('#24080f', '#430e19', '#6e1a24', '#9a2a2e', '#c2443a')
LEAT = ramp('#1e120f', '#34201a', '#4e3222', '#6e4a2e', '#8e6640')
BLOOD = ramp('#2a0610', '#4e0c18', '#7c1424', '#a81e2c', '#d0343a', '#ee6050', '#ffa088', '#ffe0c8')
MOSS = ramp('#0e1e12', '#1a3a20', '#2c5e2c', '#47863a', '#72b24c', '#a8d870', '#e2f6a8')
ARC = ramp('#0c0a26', '#17184a', '#232c78', '#2f48aa', '#4a72d6', '#7ea6f2', '#c4dcff', '#ffffff')
VOID = ramp('#08060e', '#100b1c', '#18102a', '#22163a', '#30204e', '#46306a')
BONE = hx('#efe4cc')
INK = hx('#0b070b')

W, H = 200, 70


class Cv:
    def __init__(s, w, h):
        s.a = np.zeros((h, w, 4), np.uint8)
        s.w, s.h = w, h

    def p(s, x, y, c):
        if c is None:
            return
        x, y = int(x), int(y)
        if 0 <= x < s.w and 0 <= y < s.h:
            if c[3] == 255:
                s.a[y, x] = c
            else:
                al = c[3] / 255
                b = s.a[y, x].astype(float)
                s.a[y, x, :3] = (b[:3] * (1 - al) + np.array(c[:3]) * al).astype(np.uint8)
                s.a[y, x, 3] = max(int(b[3]), c[3])

    def g(s, x, y):
        if 0 <= x < s.w and 0 <= y < s.h:
            return tuple(int(v) for v in s.a[y, x])
        return (0, 0, 0, 0)

    def rect(s, x0, y0, x1, y1, c):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                s.p(x, y, c)

    def blit(s, o, ox, oy):
        for y in range(o.h):
            for x in range(o.w):
                c = tuple(int(v) for v in o.a[y, x])
                if c[3]:
                    s.p(ox + x, oy + y, c)


BAY = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16


def shade(rmp, v, x=0, y=0, dither=True):
    """v 0..1 -> kolor rampy z ditheringiem Bayera na przejsciach."""
    n = len(rmp) - 1
    f = max(0.0, min(0.9999, v)) * n
    i = int(f)
    fr = f - i
    if dither and i < n and fr > BAY[y % 4, x % 4] * 0.9 + 0.05 and abs(fr - 0.5) < 0.32:
        return rmp[i + 1]
    return rmp[i + (1 if fr > 0.78 and i < n else 0)]


LX, LY = -0.62, -0.78  # swiatlo z lewej-gory

# ------------------------------------------------------------------ pixel font 3x5
FONT = {
    '0': ['111', '101', '101', '101', '111'], '1': ['01', '11', '01', '01', '01'],
    '2': ['111', '001', '111', '100', '111'], '3': ['111', '001', '011', '001', '111'],
    '4': ['101', '101', '111', '001', '001'], '5': ['111', '100', '111', '001', '111'],
    '6': ['111', '100', '111', '101', '111'], '7': ['111', '001', '010', '010', '010'],
    '8': ['111', '101', '111', '101', '111'], '9': ['111', '101', '111', '001', '111'],
    '/': ['001', '001', '010', '100', '100'],
}


def text_w(t):
    return sum(len(FONT[ch][0]) + 1 for ch in t) - 1


def text(cv, t, x, y, col, sh=None):
    for ch in t:
        g = FONT[ch]
        for yy, row in enumerate(g):
            for xx, b in enumerate(row):
                if b == '1' and sh:
                    for dx in (-1, 0, 1):
                        for dy in (-1, 0, 1):
                            cv.p(x + xx + dx, y + yy + dy, sh)
        for yy, row in enumerate(g):
            for xx, b in enumerate(row):
                if b == '1':
                    cv.p(x + xx, y + yy, col)
        x += len(g[0]) + 1


# ------------------------------------------------------------------ portret
def portrait(lowhp=False):
    """Popiersie bohatera 3/4 w prawo, 35x35, tlo = Zaslona Prozni. Bez ditheringu: czyste klastry."""
    S = 37
    c = Cv(S, 35)
    rnd = random.Random(7)
    for y in range(S):
        for x in range(S):
            d = math.hypot(x + .5 - 8, y + .5 - 33)
            v = 0.66 - d / 44
            c.p(x, y, shade(VOID, v, x, y, dither=(d > 20)))
    for (x, y, k) in [(4, 6, 1), (29, 3, 0), (31, 12, 1), (3, 15, 0), (8, 2, 0), (30, 19, 0)]:
        c.p(x, y, hx('#a89ad8') if k else hx('#5a4a8a'))
    cmask = np.zeros((S, S), bool)
    mat = {}

    def fill(x, y, col, key):
        if 0 <= x < S and 0 <= y < S:
            c.p(x, y, col)
            cmask[y, x] = True
            mat[(x, y)] = key

    def sh(r, v):
        return shade(r, v, dither=False)

    # rekojesc miecza za prawym barkiem (owijka skorzana co 2 px)
    for y in range(7, 27):
        for x in (28, 29):
            band = (y // 2) % 2
            fill(x, y, LEAT[(3 if band else 2) - (x - 28)], 'leat')
    for y, row in enumerate(['.ddd.', 'dfgfd', 'dffdd', '.ddd.']):
        for x, ch in enumerate(row):
            if ch != '.':
                fill(26 + x, 3 + y, {'d': GOLD[2], 'f': GOLD[4], 'g': GOLD[6]}[ch], 'gold')
    for x in range(25, 34):
        fill(x, 25, IRON[5] if x < 28 else IRON[4], 'iron')
        fill(x, 26, IRON[2], 'iron')
    # peleryna
    for y in range(25, S):
        for x in range(S):
            v = 0.62 - abs(x - 17.5) / 34 + (0.2 if (x % 6) in (1, 2) else 0) - (y - 25) / 30
            fill(x, y, sh(CAPE, v), 'cape')
    # tulow
    for y in range(26, S):
        hw = 6.5 + (y - 26) * 0.45
        for x in range(S):
            if abs(x + .5 - 19) <= hw:
                v = 0.6 - (x - 15) / 22
                fill(x, y, sh(LEAT, v), 'leat')
    # szyja
    for y in range(21, 29):
        for x in range(16, 23):
            v = 0.55 if x < 19 else 0.38
            if y < 25:
                v -= 0.18
            fill(x, y, sh(SKIN, v), 'skin')
    for y in range(27, 31):
        w2 = 2.6 - (y - 27) * 0.8
        for x in range(S):
            if abs(x + .5 - 19.5) <= w2:
                fill(x, y, SKIN[2] if x < 19 else SKIN[1], 'skin')
    # twarz
    FX, FY, RX, RY = 20.0, 15.5, 7.0, 8.6
    face = np.zeros((S, S), bool)
    for y in range(S):
        for x in range(S):
            fx, fy = x + .5, y + .5
            ex, ey = (fx - FX) / RX, (fy - FY) / RY
            if ey > 0:
                ex /= (1 - ey * 0.38)
            if ex * ex + ey * ey <= 1:
                face[y, x] = True
    for y in range(S):
        for x in range(S):
            if face[y, x]:
                nx = (x + .5 - FX) / RX
                ny = (y + .5 - FY) / RY
                v = 0.86 - max(0, nx) * 0.4 - max(0, ny - 0.35) * 0.5 + min(0, nx) * 0.1
                fill(x, y, sh(SKIN, v), 'skin')
    # wlosy
    HCX, HCY, HR = 16.0, 11.5, 10.2
    fringe = {12: 17, 13: 15, 14: 13, 15: 11, 16: 12, 17: 13, 18: 11, 19: 10, 20: 12, 21: 11,
              22: 10, 23: 12, 24: 11, 25: 10, 26: 11, 27: 9}
    for y in range(S):
        for x in range(S):
            fx, fy = x + .5, y + .5
            d = math.hypot((fx - HCX) / HR, (fy - HCY) / HR)
            inside = d <= 1.0 or (x <= 14 and fy < 22 - (14 - x) * 0.55 and d < 1.22)
            if not inside:
                continue
            if face[y, x]:
                if x not in fringe or y >= fringe[x]:
                    continue
            nx, ny = (fx - HCX) / HR, (fy - HCY) / HR
            nz = math.sqrt(max(0.05, 1 - nx * nx - ny * ny))
            v = 0.42 + 0.62 * (-(nx * LX + ny * LY) * 0.6 + nz * 0.4) - 0.1
            # kosmyki: pasy ukosne co 3 px (klastry, nie szum)
            ang = math.atan2(fy - (HCY - 8), fx - (HCX - 4))
            dist = math.hypot(fy - (HCY - 8), fx - (HCX - 4))
            f = (ang * 2.6 + dist * 0.06) % 1.0
            v += 0.2 if f < 0.3 else (-0.22 if f > 0.82 else 0)
            fill(x, y, sh(HAIR, v), 'hair')
    # kosmyki odstajace (sylwetka)
    for (x, y, k) in [(9, 2, 3), (10, 1, 3), (14, 0, 4), (15, 1, 4), (20, 0, 3), (21, 1, 3), (24, 2, 2),
                      (5, 7, 2), (4, 9, 1), (4, 12, 1), (5, 17, 1), (6, 20, 1), (27, 8, 2), (28, 7, 1),
                      (12, 18, 2), (12, 19, 1), (28, 10, 1)]:
        fill(x, y, HAIR[k], 'hair')
    # ucho
    for (x, y, k) in [(13, 16, 3), (13, 17, 2), (14, 16, 2), (13, 18, 2), (14, 17, 1), (14, 18, 3), (13, 19, 1)]:
        fill(x, y, SKIN[k], 'skin')
    # brwi, oczy (blizsze 2 px, dalsze 2 px weziej), blysk Zaslony
    eye, glint = hx('#2a1618'), hx('#9ee6ea')
    for (x, y) in [(17, 14), (18, 14), (19, 14), (23, 14), (24, 14)]:
        fill(x, y, HAIR[1], 'hair')
    fill(17, 15, SKIN[3], 'skin')
    fill(18, 16, eye, 'eye'); fill(19, 16, glint, 'eye'); fill(18, 15, SKIN[2], 'skin'); fill(19, 15, SKIN[2], 'skin')
    fill(23, 16, eye, 'eye'); fill(24, 16, glint, 'eye'); fill(23, 15, SKIN[2], 'skin')
    fill(18, 17, SKIN[3], 'skin'); fill(19, 17, SKIN[4], 'skin')
    # nos
    fill(25, 17, SKIN[4], 'skin'); fill(26, 18, SKIN[4], 'skin'); fill(26, 19, SKIN[3], 'skin')
    fill(25, 19, SKIN[2], 'skin'); fill(24, 19, SKIN[2], 'skin'); fill(22, 18, SKIN[4], 'skin')
    fill(27, 18, SKIN[3], 'skin'); fill(27, 19, SKIN[2], 'skin')
    fill(26, 21, SKIN[3], 'skin'); fill(26, 22, SKIN[2], 'skin')
    # usta
    for (x, k) in [(21, 2), (22, 1), (23, 1), (24, 2)]:
        fill(x, 21, SKIN[k], 'skin')
    fill(22, 22, SKIN[4], 'skin'); fill(23, 22, SKIN[3], 'skin')
    # cien zuchwy
    for (x, y) in [(15, 21), (16, 22), (17, 23), (18, 23), (19, 24), (20, 24), (21, 24), (25, 22), (24, 23)]:
        fill(x, y, SKIN[1], 'skin')
    # naramienniki
    for (pcx, pcy, rx, ry, big) in [(6.0, 30.0, 8.5, 6.0, 1), (31.0, 29.5, 6.5, 5.2, 0)]:
        for y in range(S):
            for x in range(S):
                fx, fy = x + .5, y + .5
                dx, dy = (fx - pcx) / rx, (fy - pcy) / ry
                if dx * dx + dy * dy <= 1 and fy < pcy + ry * 0.7:
                    nz = math.sqrt(max(0.05, 1 - dx * dx - dy * dy))
                    v = 0.36 + 0.66 * (-(dx * LX + dy * LY) * 0.6 + nz * 0.45) - 0.08
                    lame = (y - int(pcy - ry)) % 4
                    if lame == 0:
                        v -= 0.3
                    elif lame == 1:
                        v += 0.12
                    fill(x, y, sh(IRON, v), 'iron')
        y = int(pcy + ry * 0.7)
        for x in range(int(pcx - rx + 1), int(pcx + rx)):
            fill(x, y, GOLD[2], 'gold')
            fill(x, y + 1, IRON[2] if (x % 3) else IRON[4], 'iron')
    # pas przez piers
    for i in range(14):
        x, y = 11 + i, 35 - i
        if 27 <= y < S:
            fill(x, y, LEAT[0], 'leat'); fill(x + 1, y, LEAT[4], 'leat'); fill(x + 2, y, LEAT[2], 'leat')
    fill(19, 30, GOLD[4], 'gold'); fill(20, 30, GOLD[2], 'gold')  # sprzaczka
    # obrys kolorowy
    dark = {'hair': HAIR[0], 'skin': SKIN[0], 'iron': IRON[0], 'cape': CAPE[0], 'leat': LEAT[0],
            'gold': GOLD[0], 'eye': SKIN[0]}
    edge = []
    for y in range(S):
        for x in range(S):
            if cmask[y, x]:
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    xx, yy = x + dx, y + dy
                    if 0 <= xx < S and 0 <= yy < S and not cmask[yy, xx]:
                        edge.append((x, y))
                        break
    for (x, y) in edge:
        c.p(x, y, dark[mat[(x, y)]])
    # obrysy wewnetrzne
    for y in range(1, S):
        for x in range(S):
            m, up = mat.get((x, y)), mat.get((x, y - 1))
            if m == 'skin' and up == 'hair' and (x, y) not in edge:
                c.p(x, y, SKIN[1])
            if m in ('leat', 'cape') and up in ('iron', 'gold'):
                c.p(x, y, IRON[0])
    for y in range(S):
        for x in range(1, S):
            if mat.get((x, y)) == 'skin' and mat.get((x - 1, y)) == 'hair' and x > 14 and y > 13:
                c.p(x, y, SKIN[2])
    # chlodne swiatlo Zaslony od tylu: krawedz wlosow z lewej
    for (x, y) in edge:
        pass
    out = Cv(35, 35)
    out.a = c.a[:, 2:37].copy()
    c = out
    if lowhp:
        a = c.a.astype(float)
        g = a[..., :3].mean(axis=2, keepdims=True)
        a[..., :3] = a[..., :3] * 0.55 + g * 0.25 + np.array([60, 0, 8]) * 0.35
        c.a = np.clip(a, 0, 255).astype(np.uint8)
    return c


# ------------------------------------------------------------------ medalion
def medallion(cv, cx, cy, port, lowhp=False):
    """Pierscien: obrys, zelazna obrecz z nitami i rytami, rowek, zlota faza, wneka portretu."""
    R = 25.5
    for y in range(int(cy - R - 1), int(cy + R + 2)):
        for x in range(int(cx - R - 1), int(cx + R + 2)):
            fx, fy = x + .5 - cx, y + .5 - cy
            d = math.hypot(fx, fy)
            if d > R:
                continue
            nx, ny = (fx / d, fy / d) if d else (0, 0)
            lit = -(nx * LX + ny * LY)  # -1..1, 1 = zwrocone do swiatla
            if d > 24.5:
                cv.p(x, y, INK)
            elif d > 21.5:  # zelazna obrecz, zaokraglona: najjasniej w srodku pasa
                t = (d - 21.5) / 3
                prof = 1 - abs(t - 0.4) * 1.6
                v = 0.32 + 0.30 * lit * prof + 0.12 * prof
                if d > 24.0:
                    v -= 0.12
                cv.p(x, y, shade(IRON, v, x, y))
            elif d > 20.5:
                cv.p(x, y, IRON[0])
            elif d > 19.5:  # zlota faza zewnetrzna (lapie swiatlo z lewej-gory)
                cv.p(x, y, shade(GOLD, 0.52 + 0.42 * lit, x, y))
            elif d > 18.5:  # wewnetrzna faza (odwrotnie: lit od dolu-prawej) = wypukla listwa
                cv.p(x, y, shade(GOLD, 0.42 - 0.34 * lit, x, y))
            elif d > 17.5:
                cv.p(x, y, INK)
            else:
                px, py = int(x - (cx - 17.5)), int(y - (cy - 17.5))
                col = port.g(px, py)
                if col[3]:
                    # cien rzucany przez obrecz na wnetrze (gora-lewa) + winieta
                    k = 1.0
                    if d > 16.0 and lit > 0.2:
                        k = 0.62
                    elif d > 16.5:
                        k = 0.75
                    cv.p(x, y, (int(col[0] * k), int(col[1] * k), int(col[2] * k), 255))
    # ryty runiczne w obreczy co 15 stopni (kreska wgleboiona + jasny pikselek pod spodem)
    for i in range(24):
        a = math.radians(i * 15 + 7.5)
        if i % 3 == 1:
            continue
        x, y = cx + math.cos(a) * 23 - .5, cy + math.sin(a) * 23 - .5
        cv.p(round(x), round(y), IRON[1])
    # nity w 8 kierunkach
    for i in range(8):
        a = math.radians(i * 45 + 22.5)
        x, y = round(cx + math.cos(a) * 23 - 1), round(cy + math.sin(a) * 23 - 1)
        cv.p(x, y, IRON[6]); cv.p(x + 1, y, IRON[4]); cv.p(x, y + 1, IRON[4]); cv.p(x + 1, y + 1, IRON[2])
    if lowhp:  # pekniecie zlotej listwy - sygnal zagrozenia
        for (x, y) in [(int(cx + 13), int(cy + 12)), (int(cx + 14), int(cy + 13)), (int(cx + 14), int(cy + 12))]:
            cv.p(x, y, INK)


def crown(cv, cx, top):
    """Zlamana korona nad medalionem (Noc Dwoch Koron): pekniecie przez srodek, prawa polowa osiadla o 1 px."""
    rows = [
        '.........o.........',
        '........oBo........',
        '..o.....oGo.....o..',
        '.oRo...oGgFo...oRo.',
        '.oFo...oGgFo...oFo.',
        '.oGFo.oGgFFDo.oGFo.',
        'oGgFFooGgFFDooGFFDo',
        'oGgggFFgggFFFFFFFDo',
        'oFFFFFFFFFFFFFFFFDo',
        'oDRDDDBDDDDDBDDDRDo',
        'oDDDDDDDDDDDDDDDDDo',
        '.ooooooooooooooooo.',
    ]
    cols = {'o': GOLD[0], 'G': GOLD[6], 'g': GOLD[5], 'F': GOLD[4], 'D': GOLD[2],
            'R': hx('#d0343a'), 'B': hx('#9ee6ea')}
    w = len(rows[0])
    x0 = cx - w // 2
    crack = {1: 9, 2: 9, 3: 10, 4: 10, 5: 9, 6: 9, 7: 10, 8: 10, 9: 11, 10: 11, 11: 11}
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch == '.':
                continue
            right = x > crack.get(y, 9)
            col = cols[ch]
            if x == crack.get(y, -5) and y >= 3:
                col = INK
            cv.p(x0 + x, top + y + (1 if right and y < 11 else 0), col)
    for x in range(x0 + 1, x0 + w + 1):
        cv.p(x, top + len(rows) + (1 if x > x0 + 10 else 0), (11, 7, 11, 140))


def diamond(cv, cx, cy, r, level):
    for y in range(cy - r - 1, cy + r + 2):
        for x in range(cx - r - 1, cx + r + 2):
            d = abs(x + .5 - cx) + abs(y + .5 - cy)
            if d > r + .5:
                continue
            if d > r - .5:
                cv.p(x, y, INK)
            elif d > r - 2:
                lit = ((x + .5 - cx) * LX + (y + .5 - cy) * LY) * -1
                cv.p(x, y, shade(GOLD, 0.55 + lit * 0.12, x, y))
            elif d > r - 2.5:
                cv.p(x, y, GOLD[0])
            else:
                cv.p(x, y, shade(VOID, 0.45 - (y - cy) / 14, x, y))
    s = str(level)
    text(cv, s, cx - text_w(s) // 2, cy - 2, BONE, None)


# ------------------------------------------------------------------ paski
def housing(cv, x0, x1, y0, ch_h, end):
    """Oprawa paska: obrys, zelazna gorna faza, kanal ch_h, dolna faza, obrys."""
    y1 = y0 + ch_h + 3
    for x in range(x0, x1 + 1):
        cv.p(x, y0, INK)
        cv.p(x, y0 + 1, shade(IRON, 0.62 - (x - x0) / (x1 - x0) * 0.18, x, y0))
        cv.p(x, y1 - 1, IRON[1])
        cv.p(x, y1, INK)
        for y in range(y0 + 2, y1 - 1):
            cv.p(x, y, VOID[1] if y > y0 + 2 else VOID[0])
    return (y0 + 2, y1 - 2)


def fill_liquid(cv, x0, x1, ya, yb, frac, lag, rmp, seed=1, sparkle=False, tint_top=None):
    n = x1 - x0 + 1
    fe = x0 + int(round(n * frac)) - 1
    le = x0 + int(round(n * lag)) - 1
    hgt = yb - ya + 1
    rnd = random.Random(seed)
    for x in range(x0, x1 + 1):
        for y in range(ya, yb + 1):
            t = (y - ya) / max(1, hgt - 1)
            if x <= fe:
                # profil cylindra: jasny pas przy gorze, ciemne dno
                v = 0.86 - t * 0.62
                if y == ya:
                    v = 0.8
                if y == ya + 1:
                    v = 0.97 if (x - x0) < n * 0.55 else 0.9
                
                cv.p(x, y, shade(rmp, v, x, y, dither=False))
            elif x <= le:
                v = 0.55 - t * 0.3
                c = shade(BLOOD if rmp is BLOOD else rmp, v, x, y)
                g = (c[0] + c[1] + c[2]) / 3
                cv.p(x, y, (int(c[0] * .35 + 236 * .65), int(c[1] * .35 + 150 * .65), int(c[2] * .35 + 96 * .65), 255))
    # menisk: jasny przedni brzeg
    if 0 < frac < 1:
        for y in range(ya, yb + 1):
            cv.p(fe, y, rmp[-1] if y < yb else rmp[-3])
            cv.p(fe - 1, y, rmp[-2] if y < yb - 1 else rmp[-4])
    if sparkle:
        for fx in (0.22, 0.51, 0.78):
            x = x0 + int((fe - x0) * fx)
            y = ya + 2
            cv.p(x, y, rmp[-1]); cv.p(x - 1, y, rmp[-3]); cv.p(x + 1, y, rmp[-3]); cv.p(x, y - 1, rmp[-3]); cv.p(x, y + 1, rmp[-4])
    return fe


def ticks(cv, x0, x1, ya, yb, parts):
    for i in range(1, parts):
        x = x0 + round((x1 - x0 + 1) * i / parts)
        cv.p(x, ya, (11, 7, 11, 150))
        cv.p(x, ya + 1, (11, 7, 11, 90))


def stud(cv, x, y):
    cv.p(x, y, GOLD[6]); cv.p(x + 1, y, GOLD[4]); cv.p(x, y + 1, GOLD[3]); cv.p(x + 1, y + 1, GOLD[1])


def spear_tip(cv, x0, yc, gem):
    """Zloty grot (lisc) na koncu paska HP: grzbiet, faza swiatla, rubin w oprawie."""
    rows = [
        'ooo...............',
        'oGFoo.............',
        'oGgFFoo...........',
        'oFgGFFFoo.........',
        'oDFoRRoFFoo.......',
        'oDFoRgroGgFoo.....',
        'oDFoRrroggggGFoo..',
        'oDDoRrroFFFFDDDDoo',
        'oDDooooDDDDDoo....',
        'oDDDDDDDDDoo......',
        'oODDDDDoo.........',
        'oOOoo.............',
        'ooo...............',
    ]
    cols = {'o': INK, 'F': GOLD[4], 'G': GOLD[6], 'g': GOLD[5], 'D': GOLD[2], 'O': GOLD[1],
            'R': gem[0], 'r': gem[1]}
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch != '.':
                c = cols[ch]
                if ch == 'g' and y == 5 and x == 5:
                    c = gem[2]
                cv.p(x0 + x, yc - 6 + y, c)


def cap(cv, x0, y0, h, gem):
    """Zakonczenie malego paska: zaokraglona zelazna glowica z kamieniem w zlotej oprawie."""
    rows = {
        9: ['ooo....', 'oIIoo..', 'oIGGGo.', 'oGgsGDo', 'oGssrDo', 'oGsrrDo', 'oDGDDo.', 'oIDoo..', 'oooo...'],
    }[h]
    cols = {'o': INK, 'I': IRON[3], 'G': GOLD[4], 'g': gem[2], 's': gem[0], 'r': gem[1], 'D': GOLD[2]}
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch != '.':
                cv.p(x0 + x, y0 + y, cols[ch])


# ------------------------------------------------------------------ calosc
def panel(hp=0.72, lag=0.84, st=0.7, mp=0.85, level=1, hpn=(81, 112), mpn=(68, 80)):
    cv = Cv(W, H)
    MCX, MCY = 31, 37
    lowhp = hp < 0.25
    # --- HP
    hx0, hx1, hy0 = 46, 176, 22
    ya, yb = housing(cv, hx0, hx1, hy0, 8, 'tip')
    fe = fill_liquid(cv, hx0, hx1, ya, yb, hp, lag, BLOOD, seed=3)
    ticks(cv, 56, hx1, ya, yb, 4)
    for i in range(1, 4):
        stud(cv, 56 + round((hx1 - 56 + 1) * i / 4) - 1, hy0)
    spear_tip(cv, hx1 + 1, hy0 + 6, (hx('#d0343a'), hx('#7c1424'), hx('#ffa088')))
    s = '%d/%d' % hpn
    tx = hx1 - 3 - text_w(s)
    cv.rect(tx - 2, ya, hx1 - 1, yb, VOID[0])
    cv.p(tx - 2, ya, VOID[1]); cv.p(tx - 2, yb, VOID[1])
    text(cv, s, tx, ya + 2, BONE, None)
    # --- Kondycja (segmenty)
    sx0, sx1, sy0 = 52, 140, 36
    ya2, yb2 = housing(cv, sx0, sx1, sy0, 5, 'cap')
    segs = 10
    segw = (sx1 - sx0 + 1) / segs
    for i in range(segs):
        a = sx0 + round(i * segw)
        b = sx0 + round((i + 1) * segw) - 2
        part = max(0.0, min(1.0, st * segs - i))
        if part <= 0:
            continue
        fill_liquid(cv, a, b, ya2, yb2, part, part, MOSS, seed=i)
        cv.p(b + 1, ya2, VOID[0])
    for i in range(1, segs):
        x = sx0 + round(i * segw) - 1
        for y in range(ya2, yb2 + 1):
            cv.p(x, y, VOID[0])
    cap(cv, sx1 + 1, sy0, 9, (MOSS[3], MOSS[1], MOSS[6]))
    # --- Mana
    mx0, mx1, my0 = 50, 156, 46
    ya3, yb3 = housing(cv, mx0, mx1, my0, 5, 'cap')
    fill_liquid(cv, mx0, mx1, ya3, yb3, mp, mp, ARC, seed=5, sparkle=False)
    ticks(cv, 56, mx1, ya3, yb3, 4)
    cap(cv, mx1 + 1, my0, 9, (ARC[4], ARC[2], ARC[7]))
    s = '%d/%d' % mpn
    text(cv, s, mx1 + 10, my0 + 3, hx('#c4dcff'), ARC[0])
    # --- zlote kolnierze: paski wychodza z medalionu jak ostrza z pochwy
    for (y0, hgt) in [(hy0, 12), (sy0, 9), (my0, 9)]:
        yc = y0 + hgt / 2
        ex = int(MCX + math.sqrt(max(0, 25.5 ** 2 - (yc - MCY) ** 2)))
        for y in range(y0 - 1, y0 + hgt + 1):
            prof = [INK, GOLD[5], GOLD[4], GOLD[2], INK]
            for i, col in enumerate(prof):
                c2 = col
                if y in (y0 - 1, y0 + hgt):
                    c2 = INK
                elif y == y0 and col not in (INK,):
                    c2 = GOLD[6]
                elif y == y0 + hgt - 1 and col not in (INK,):
                    c2 = GOLD[1]
                cv.p(ex - 1 + i, y, c2)
    for x in range(56, hx1 + 1):
        cv.p(x, hy0 + 1, shade(GOLD, 0.7 - (x - 56) / (hx1 - 56) * 0.25, x, hy0))
    # --- medalion na wierzchu
    medallion(cv, MCX, MCY, portrait(lowhp), lowhp)
    crown(cv, MCX, 0)
    diamond(cv, MCX, MCY + 25, 6, level)
    return cv


def save(cv, name, scale=1):
    im = Image.fromarray(cv.a)
    if scale > 1:
        im = im.resize((im.width * scale, im.height * scale), Image.NEAREST)
    im.save(os.path.join(OUT, name))


if __name__ == '__main__':
    p = panel()
    save(p, 'panel6.png')
    save(p, 'panel6_x6.png', 6)
    low = panel(hp=0.18, lag=0.34, st=0.25, mp=0.4, hpn=(20, 112), mpn=(32, 80))
    save(low, 'panel6_low.png')
    save(portrait(), 'portrait_x10.png', 10)
