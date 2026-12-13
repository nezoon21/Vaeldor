"""Bohater 24x40 (dokument swiata: 'Bohater: 24x40 px, animacje w 4 kierunkach').

Postac skladana z brył (elipsoidy, kapsuly, wielokaty) cieniowanych swiatlem z lewej-gory
(lib.LIGHT), kwantyzowanych do ramp z epic.E z lekkim ditheringiem. Dzieki temu klatki animacji
(stanie, chod, sprint) to te same bryly w innych pozycjach, a cieniowanie zostaje spojne.

Ten sam wyglad co epic.hero (16x32): ciemne wlosy, czerwona peleryna, skorzana tunika,
zelazne naramienniki, pas ze zlota klamra, miecz na plecach. Oczy bez bialego blysku.

Uzycie: from hero import frames  ->  {(kierunek, animacja): [klatki RGBA 40x24]}
Podglad: python3 hero.py [plik.png]
"""
import math
import sys
import numpy as np
from lib import canvas, BAYER4, LIGHT
from epic import E

W, H = 24, 40
FOOT = (12, 40)           # punkt stop w sprite (srodek, wiersz pod podeszwa)

HAIR, SKIN, LTH, CLK, IRN, GLD, PNT = E['hair'], E['skin'], E['leather'], E['cloak'], E['iron'], E['gold'], E['pants']
# zakresy rampy do cieniowania (lo, hi); [0] zostaje na obrys
MAT = {
    'hair':  (HAIR, 1, 4),
    'skin':  (SKIN, 2, 4),
    'tunic': (LTH, 1, 4),
    'boot':  (LTH, 0, 3),
    'cloak': (CLK, 1, 4),
    'iron':  (IRN, 1, 4),
    'gold':  (GLD, 1, 3),
    'pants': (PNT, 1, 3),
    'belt':  (LTH, 1, 2),
    'sheath': (LTH, 1, 3),
}

# --- warstwy sprzetu (gear.py): NAKED = nagie cialo w bieliznie (koszula, spodnie, buty) bez peleryny, naramiennikow i miecza,
# MODS = lista funkcji (c, g) dorysowujacych modul sprzetu do tego samego Canvas (g = geometria pozy)
LINEN = [(40, 30, 38, 255), (84, 70, 80, 255), (136, 118, 114, 255), (184, 168, 150, 255), (220, 206, 180, 255)]
MAT['shirt'] = (LINEN, 1, 4)
MAT['sleeve'] = (LINEN, 1, 4)
MAT['hand'] = (SKIN, 2, 4)
ALIAS = {'tunic': 'shirt', 'cloak': 'sleeve'}
NAKED = False
SEX = ['m']    # 'f' = cialo kobiece (wezsze ramiona i rece, talia, szersze biodra, biust, delikatniejsza twarz); ustawia export_gear (SEX=f)
MODS = []
LAST = {}      # po render(): 'mat' (nazwa materialu na piksel) i 'idx' (indeks w rampie) ostatniej klatki


def _run_mods(c, g):
    c.g = g
    for f in MODS:
        f(c, g)


YY, XX = np.mgrid[0:H, 0:W]
PX, PY = XX + .5, YY + .5
FWD = [lambda x, y: (x, y)]    # (x, y) modelu -> piksel wyjscia; ustawia bodies.py (ciala ras)


class Canvas:
    """Bufor czesci: material, jasnosc 0..1 i z (kolejnosc) dla kazdego piksela."""

    def __init__(self):
        self.mat = np.full((H, W), '', dtype=object)
        self.val = np.zeros((H, W))
        self.z = np.full((H, W), -1e9)
        self.part = np.full((H, W), -1)
        self.n = 0

    def draw(self, mask, mat, val, z, dark=0.0):
        m = mask & (z >= self.z)
        self.mat[m] = mat
        v = val if np.ndim(val) else np.full((H, W), val)
        self.val[m] = np.clip(v[m] - dark, 0, 1)
        self.z[m] = z
        self.part[m] = self.n
        self.n += 1
        return m


def light(nx, ny, nz):
    l = nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]
    return np.clip(.42 + .62 * l, 0, 1)


def ellipsoid(cx, cy, rx, ry):
    dx, dy = (PX - cx) / rx, (PY - cy) / ry
    d2 = dx * dx + dy * dy
    m = d2 <= 1
    nz = np.sqrt(np.clip(1 - d2, 0, 1))
    return m, light(dx, dy, nz)


def capsule(x0, y0, x1, y1, r, r1=None):
    """Kapsula od (x0,y0) do (x1,y1), promien r (na koncu r1). Normalna jak walec wokol osi."""
    r1 = r if r1 is None else r1
    vx, vy = x1 - x0, y1 - y0
    L2 = vx * vx + vy * vy or 1e-6
    t = np.clip(((PX - x0) * vx + (PY - y0) * vy) / L2, 0, 1)
    qx, qy = x0 + t * vx, y0 + t * vy
    rr = r + (r1 - r) * t
    dx, dy = (PX - qx) / rr, (PY - qy) / rr
    d2 = dx * dx + dy * dy
    m = d2 <= 1
    nz = np.sqrt(np.clip(1 - d2, 0, 1))
    return m, light(dx, dy * .6 - .25, nz)


def poly(pts):
    """Wypelniony wielokat (punkty w pikselach) + cieniowanie walcowe w poziomie."""
    m = np.zeros((H, W), bool)
    n = len(pts)
    for i in range(n):
        (xa, ya), (xb, yb) = pts[i], pts[(i + 1) % n]
        cond = ((ya > PY) != (yb > PY))
        xint = xa + (PY - ya) * (xb - xa) / ((yb - ya) or 1e-9)
        m ^= cond & (PX < xint)
    xs = [p[0] for p in pts]
    cx, half = (min(xs) + max(xs)) / 2, (max(xs) - min(xs)) / 2 or 1
    dx = np.clip((PX - cx) / half, -1, 1)
    return m, light(dx * .9, -.15, np.sqrt(1 - dx * dx * .81))


def rect(x0, y0, x1, y1):
    m = (PX >= x0) & (PX < x1) & (PY >= y0) & (PY < y1)
    cx, half = (x0 + x1) / 2, (x1 - x0) / 2
    dx = np.clip((PX - cx) / half, -1, 1)
    return m, light(dx * .85, -.1, np.sqrt(1 - dx * dx * .72))


def folds(val, period=3.0, amp=.12, phase=0.0):
    return val + amp * np.sin((PX + phase) * math.tau / period)


# ---------------------------------------------------------------- pozy

def leg_down(c, x, lift, z, dark=0.0):
    """Noga w widoku z przodu/tylu: spodnie + but. lift = ile pikseli stopa w gorze."""
    top, bot = 26, 39 - lift
    m, v = rect(x, top, x + 4, bot - 2)
    c.draw(m, 'pants', v, z, dark)
    m, v = rect(x - .2, bot - 3.4, x + 4.2, bot + 1)
    c.draw(m, 'boot', v, z + .1, dark)


def body_front(c, b, arm_l, arm_r, legs, back=False, run=False, arm_pos=None, arm_pos_l=None, sheath=None, up_z=None):
    """Widok z przodu (back=False) albo z tylu (back=True). b = bob (0/1), arm_* = wychylenie dloni."""
    # peleryna za postacia (z przodu widac ja po bokach), z tylu zakrywa plecy
    flare = 1.0 if run else 0.0
    cl = [(6.5, 16 + b), (17.5, 16 + b), (19.5 + flare, 33), (4.5 - flare, 33)]
    m, v = poly(cl)
    if NAKED:
        pass
    elif back:
        c.draw(m, 'cloak', folds(v, 3.4, .2) - .12 * (PY > 30), 6)
    else:
        c.draw(m, 'cloak', v - .25, 0)
    # nogi
    for i, (lx, lift) in enumerate(legs):
        leg_down(c, lx, lift, 1 + i * .01)
    # tulow (tunika) z poszerzonym dolem
    fem = SEX[0] == 'f'
    if fem:     # klepsydra: ramiona 8.1-15.9, talia 8.9-15.1 (y 22-23), biodra 7.1-16.9
        m, v = poly([(8.1, 16 + b), (15.9, 16 + b), (15.7, 19.5 + b), (14.7, 22.8 + b), (16.4, 25.8 + b), (16.6, 28 + b), (7.4, 28 + b), (7.6, 25.8 + b), (9.3, 22.8 + b), (8.3, 19.5 + b)])
        c.draw(m, 'tunic', folds(v, 4, .05), 3)
        m, v = poly([(7.6, 25 + b), (16.4, 25 + b), (17.6, 29.5), (6.4, 29.5)])
        c.draw(m, 'tunic', v - .08, 3.05)
        if not back:   # biust: dwie miekkie bryly + cien pod spodem
            for bx in (10.2, 13.8):
                m, v = ellipsoid(bx, 19.4 + b, 2.1, 1.7)
                c.draw(m, 'tunic', v + .16, 3.02)
            for x in range(9, 16):
                if c.mat[21 + b, x] == 'tunic': c.val[21 + b, x] = max(0, c.val[21 + b, x] - .45)
    else:
        m, v = rect(7.6, 16 + b, 16.4, 28 + b)
        c.draw(m, 'tunic', folds(v, 4, .05), 3)
        m, v = poly([(7.4, 25 + b), (16.6, 25 + b), (17.4, 29.5), (6.6, 29.5)])
        c.draw(m, 'tunic', v - .08, 3.05)
    if not back:
        # dekolt i sznurowanie
        for y in range(17 + b, (20 if fem else 21) + b):
            w = (20 if fem else 21) + b - y
            for x in range(12 - w // 2 - 1, 12 + w // 2 + 1):
                if 0 <= x < W and abs(x + .5 - 12) <= w / 2:
                    c.mat[y, x] = 'skin'; c.val[y, x] = .35
        c.mat[21 + b, 11] = 'tunic'; c.val[21 + b, 11] = .1
        c.mat[22 + b, 12] = 'tunic'; c.val[22 + b, 12] = .1
    # pas ze sprzaczka
    m, v = rect(7.6, 24 + b, 16.4, 26 + b) if not fem else poly([(8.3, 24 + b), (15.7, 24 + b), (16.3, 26 + b), (7.7, 26 + b)])
    c.draw(m, 'belt', v, 3.2)
    if not back:
        m, v = rect(10.5, 23.6 + b, 13.5, 26.4 + b)
        c.draw(m, 'gold', v, 3.3)
        c.mat[24 + b, 11] = 'belt'; c.val[24 + b, 11] = 0
        c.mat[25 + b, 12] = 'belt'; c.val[25 + b, 12] = 0
        # sakiewka przy pasie
        m, v = ellipsoid(15.2, 27.3 + b, 1.5, 1.7)
        c.draw(m, 'sheath', v, 3.4)
    # rece (rekawy w kolorze peleryny, ktora opada na ramiona) i dlonie
    hpos = []
    for sx, d, sgn in (((7.3, arm_l, -1), (16.7, arm_r, 1)) if fem else ((6.6, arm_l, -1), (17.4, arm_r, 1))):
        hx, hy = sx + sgn * (1.3 if fem else .9), 26 + b + d
        if arm_pos is not None and sgn == 1:
            hx, hy = arm_pos
        if arm_pos_l is not None and sgn == -1:
            hx, hy = arm_pos_l
        m, v = capsule(sx, 18 + b, hx, hy - 1.5, *((1.6, 1.3) if fem else (1.9, 1.6)))
        zc = 2 if back else 4
        if up_z and hy < 18: zc = up_z - (6 if back else 0)      # uniesiona ręka przed głową (ulty włóczni)
        c.draw(m, 'cloak', v, zc + (6 if back else 0))
        m, v = ellipsoid(hx, hy, *((1.35, 1.45) if fem else (1.55, 1.6)))
        c.draw(m, 'hand', v, zc + 6.1 if back else zc + .1)
        hpos.append((hx, hy))
    # naramienniki
    for sx in (7.2, 16.8) if not NAKED else ():
        m, v = ellipsoid(sx, 17.4 + b, 2.3, 1.9)
        c.draw(m, 'iron', v, 12 if back else 5)
    if NAKED:
        pass
    elif arm_pos is not None and not sheath:
        pass                                  # miecz jest w dloni: brak pochwy na plecach
    elif back:
        # pochwa miecza po skosie przez plecy i rekojesc nad prawym ramieniem
        m, v = capsule(16.5, 13 + b, 8.5, 30, 1.25)
        c.draw(m, 'sheath', v, 11)
        for t in np.linspace(0, 1, 9):
            x, y = 16.5 + (8.5 - 16.5) * t, 13 + b + (30 - 13 - b) * t
            if int(t * 8) in (2, 6):
                c.mat[int(y), int(x)] = 'gold'; c.val[int(y), int(x)] = .6
        m, v = capsule(17.6, 7 + b, 16.6, 12 + b, .9)
        c.draw(m, 'iron', v, 11.5)
        m, v = capsule(15.2, 12.3 + b, 18.8, 11.3 + b, .8)
        c.draw(m, 'gold', v, 11.6)
        m, v = ellipsoid(17.8, 6.4 + b, 1.2, 1.1)
        c.draw(m, 'gold', v, 11.7)
    else:
        # rekojesc miecza wystaje za glowa nad prawym ramieniem
        m, v = capsule(19.0, 3 + b, 18.2, 12 + b, .9)
        c.draw(m, 'iron', v - .1, .5)
        m, v = ellipsoid(19.1, 2.6 + b, 1.2, 1.1)
        c.draw(m, 'gold', v, .6)
    # szyja
    m, v = rect(10, 13 + b, 14, 17 + b) if not fem else rect(10.4, 13 + b, 13.6, 17 + b)
    c.draw(m, 'skin', v - .3, 2.5 if not back else 7)
    head_front(c, b, back)
    _run_mods(c, dict(view='back' if back else 'front', b=b, hands=hpos, legs=list(legs), run=run, armed=arm_pos is not None))


def head_front(c, b, back):
    def P(x, y, mat, v):
        x, y = FWD[0](x, y + b)
        c.mat[y, x] = mat; c.val[y, x] = v
    fem = SEX[0] == 'f'
    if not back:
        m, v = ellipsoid(12, 10.6 + b, 4.9, 5.1) if not fem else ellipsoid(12, 10.4 + b, 4.6, 4.9)
        if fem:   # wezszy podbrodek
            m &= ~((PY > 13.2 + b) & (np.abs(PX - 12) > 3.6 - (PY - 13.2 - b) * .9))
        c.draw(m, 'skin', v + .12, 8)
        # wlosy: czapa z przedzialkiem na prawo, kosmyki grzywki, boki zakrywaja uszy
        hm, hv = ellipsoid(12, 8.2 + b, 6.1, 5.7)
        fringe = {7: 3.4, 8: 2.6, 9: 2.2, 10: 1.6, 11: .6, 12: 0, 13: .9, 14: 1.8, 15: 2.6, 16: 3.4}
        fr = np.zeros((H, W))
        for x, d in fringe.items():
            fr[:, x] = d
        cap = hm & (PY < 7.0 + b + fr)
        side = hm & ((PX < 7.6) | (PX > 16.4)) & (PY < 13.6 + b)
        hv2 = folds(hv, 2.2, .16, .4) + .12 * (PY < 6 + b) * (PX < 11)
        c.draw(cap | side, 'hair', hv2, 9)
        # brwi, oczy (bez bialego blysku), nos, usta
        if fem:   # cienkie, wyzej uniesione brwi, rzesy wychodzace na zewnatrz
            P(9, 10, 'hair', .3); P(14, 10, 'hair', .3)
            P(8, 11, 'hair', 0); P(15, 11, 'hair', 0)
        else:
            P(9, 10, 'hair', .15); P(10, 10, 'hair', .05)
            P(13, 10, 'hair', .05); P(14, 10, 'hair', .1)
        for y in (11, 12):
            P(9, y, 'hair', 0); P(14, y, 'hair', 0)
        P(10, 12, 'skin', .45)
        P(13, 12, 'skin', .3)
        P(12, 13, 'skin', .0)           # cien nosa
        P(11, 13, 'skin', .9)           # swiatlo na grzbiecie nosa
        if fem:   # pelniejsze usta: ciemna linia + jasna dolna warga, rumieniec
            P(11, 14, 'skin', .1); P(12, 14, 'skin', .15); P(11, 15, 'skin', .6)
        else:
            P(11, 15, 'skin', .0); P(12, 15, 'skin', .05)
        P(8, 13, 'skin', .95)           # swiatlo na policzku od lewej
    else:
        m, v = ellipsoid(12, 9.8 + b, 5.6, 5.6)
        hv = folds(v, 2.0, .2, .3) + .12 * (PY < 6 + b) * (PX < 11)
        c.draw(m, 'hair', hv, 13)
        # kosmyki na karku
        for x in (8, 10, 13, 15):
            c.mat[15 + b, x] = 'hair'; c.val[15 + b, x] = .25; c.z[15 + b, x] = 13
            c.part[15 + b, x] = c.part[14 + b, x]


def body_side(c, b, ph, run=False, lean_px=None, arm=None, stance=None, flare=0.0, lifts=None, sheath=None, arm2=None, arm_z=6, stride=None, swing=None):
    """Widok z prawego boku. ph = faza kroku (radiany) albo None (stanie)."""
    s = 0 if ph is None else math.sin(ph)
    stride = stride or (3.2 if run else 2.3)
    lean = int(round(lean_px)) if lean_px is not None else (1 if run else 0)
    hipx, hipy = 11.8, 26 + (b if stance else 0)
    # peleryna z tylu (po lewej), faluje
    tail = 4.0 - (1.5 if run else .6) * abs(s) - (2.2 if run else 0) - flare
    m, v = poly([(9.5 + lean, 15.5 + b), (13.5 + lean, 16 + b), (12.5, 32), (tail, 33 - (2 if run else 0)), (7.0 + lean * .5, 19 + b)])
    if not NAKED:
        c.draw(m, 'cloak', folds(v, 3, .1) - .2, 0)
    feet = []
    # nogi: dalsza (ciemniejsza) i blizsza
    for k, sign, z, dark in ((0, -1, 1, .22), (1, 1, 4, 0)):
        off = sign * s * stride
        lift = max(0, -sign * math.cos(ph) * (2.2 if run else 1.4)) if ph is not None else 0
        if stance:
            off, lift = stance[0 if k == 0 else 1], (lifts[k] if lifts else 0)
        fx, fy = hipx + off, 37 - lift
        feet.append((fx, fy))
        m, v = capsule(hipx, hipy, fx, fy - 1, 2.0, 1.8)
        c.draw(m, 'pants', v, z, dark)
        m, v = capsule(fx - .6, fy, fx + 1.6, fy + .6, 1.6, 1.3)
        c.draw(m, 'boot', v, z + .1, dark)
        m, v = rect(fx - 1.8, fy - 3.5, fx + 1.8, fy - .5)
        c.draw(m, 'boot', v, z + .05, dark)
    # dalsza reka (za tulowiem)
    a = -s * (.75 if run else .5) if ph is not None else .1
    sx, sy = 11.5 + lean, 18 + b
    AR0, AR1 = (1.5, 1.25) if SEX[0] == 'f' else (1.8, 1.5)
    if arm2:
        m, v = capsule(sx, sy, sx, sy + 1, AR0, AR1)
    elif arm:
        m, v = capsule(sx, sy, sx - 3.2, sy + 7.6, AR0, AR1)          # druga reka odchylona do tylu dla rownowagi
    else:
        m, v = capsule(sx, sy, sx + 8.5 * math.sin(-a), sy + 8.5 * math.cos(a), AR0, AR1)
    c.draw(m, 'cloak', v, 1.5, .25)
    if arm2:     # chwyt oburacz: dalsza reka siega do rekojesci (arm2 = (x, y) dloni)
        m, v = capsule(sx, sy + .5, arm2[0], arm2[1], 1.7, 1.45)
        c.draw(m, 'cloak', v, 5.2, .18)
        m, v = ellipsoid(arm2[0], arm2[1], 1.4, 1.5)
        c.draw(m, 'hand', v, 5.3, .12)
    fem = SEX[0] == 'f'
    # tulow
    if fem:   # profil: biust z przodu, wcieta talia, wypukle biodra z tylu
        m, v = poly([(9.4 + lean, 16 + b), (14.4 + lean, 16 + b), (14.5 + lean, 22 + b), (14.2 + lean, 23.5 + b), (15.0 + lean, 28 + b), (8.5 + lean, 28 + b), (8.7 + lean, 25.5 + b), (9.4 + lean, 22.5 + b)])
        c.draw(m, 'tunic', v, 3)
        m, v = ellipsoid(14.4 + lean, 19.4 + b, 1.7, 1.7)
        c.draw(m, 'tunic', v + .06, 3.02)
        m, v = poly([(8.6 + lean, 25 + b), (15.0 + lean, 25 + b), (15.8, 29.5), (7.8, 29.5)])
        c.draw(m, 'tunic', v - .08, 3.05)
    else:
        m, v = rect(9 + lean, 16 + b, 15 + lean, 28 + b)
        c.draw(m, 'tunic', v, 3)
        m, v = poly([(8.8 + lean, 25 + b), (15.2 + lean, 25 + b), (16, 29.5), (8, 29.5)])
        c.draw(m, 'tunic', v - .08, 3.05)
    m, v = rect(9 + lean, 24 + b, 15 + lean, 26 + b)
    c.draw(m, 'belt', v, 3.2)
    m, v = rect(14.2 + lean, 23.6 + b, 15.8 + lean, 26.4 + b)
    c.draw(m, 'gold', v, 3.3)
    # pochwa miecza po skosie na plecach, rekojesc nad lewym ramieniem
    if (not arm or sheath) and not NAKED:
        m, v = capsule(10.4 + lean, 7.5 + b, 9.0 + lean, 13 + b, .85)
        c.draw(m, 'iron', v, 2.7)
        m, v = capsule(7.2 + lean, 12.6 + b, 11.0 + lean, 13.6 + b, .8)
        c.draw(m, 'gold', v, 2.8)
    # blizsza reka
    a = s * (swing or (.75 if run else .5)) if ph is not None else 0
    if arm:
        ang, ln = math.radians(arm[0]), arm[1]
        hx, hy = sx + ln * math.cos(ang), sy + ln * math.sin(ang) * .9
        c.hand = (hx, hy)
        m, v = capsule(sx, sy, hx - .6 * math.cos(ang), hy - .6 * math.sin(ang), AR0 + .1, AR1 + .1)
    else:
        m, v = capsule(sx, sy, sx + 8.5 * math.sin(a), sy + 8.5 * math.cos(a) - 1, AR0 + .1, AR1 + .1)
    az = arm_z
    c.draw(m, 'cloak', v, az)
    if not arm:
        hx, hy = sx + 9.2 * math.sin(a), sy + 9.2 * math.cos(a) - .5
    m, v = ellipsoid(hx, hy, 1.5, 1.6)
    c.draw(m, 'hand', v, az + .1)
    if not NAKED:
        m, v = ellipsoid(11.5 + lean, 17.6 + b, 2.8, 2.3)
        c.draw(m, 'iron', v, 7)
    # szyja i glowa z profilu
    m, v = rect(10.5 + lean, 13 + b, 14 + lean, 17 + b)
    c.draw(m, 'skin', v - .3, 2.5)
    hx0 = 12.8 + lean
    m, v = ellipsoid(hx0, 10.6 + b, 4.6, 5.1) if not fem else ellipsoid(hx0, 10.4 + b, 4.4, 4.9)
    c.draw(m, 'skin', v + .12, 8)
    m, v = ellipsoid(hx0 + 4.2, 12.2 + b, 1.0, 1.1) if not fem else ellipsoid(hx0 + 4.0, 12.0 + b, .8, .9)       # nos
    c.draw(m, 'skin', v + .1, 8.1)
    hm, hv = ellipsoid(hx0 - 1.0, 8.6 + b, 5.6, 5.5)
    keep = (PY < 6.8 + b) | (PX < hx0 - .3) | ((PY < 8.2 + b) & (PX < hx0 + 3.6))
    m = hm & keep & (PY < 14.6 + b)
    c.draw(m, 'hair', folds(hv, 2.4, .14) + .12 * (PY < 6 + b), 9)
    def P(x, y, mat, v):
        x, y = FWD[0](x + lean, y + b)
        if not (0 <= x < c.mat.shape[1] and 0 <= y < c.mat.shape[0]): return
        c.mat[y, x] = mat; c.val[y, x] = v
    P(15, 9, 'hair', .1); P(16, 9, 'hair', .05)
    P(15, 10, 'hair', 0); P(15, 11, 'hair', 0)
    P(16, 14, 'skin', .0)
    if fem:
        P(16, 10, 'hair', 0); P(16, 15, 'skin', .55)    # rzesa, dolna warga
    P(12, 10, 'skin', .25); P(12, 11, 'skin', .1); P(13, 11, 'skin', .35)   # ucho
    P(17, 12, 'skin', .1)
    _run_mods(c, dict(view='side', b=b, lean=lean, hand=(hx, hy), sh=(sx, sy), feet=feet, hx0=hx0, run=run, armed=bool(arm)))


# ---------------------------------------------------------------- rasteryzacja

def render(c):
    img = canvas(W, H)
    mats = np.array([[(ALIAS.get(n, n) if NAKED else n) for n in row] for row in c.mat], dtype=object)
    idx = np.full((H, W), -1, dtype=int)
    for y in range(H):
        for x in range(W):
            mname = mats[y, x]
            if not mname:
                continue
            rmp, lo, hi = MAT[mname]
            f = lo + c.val[y, x] * (hi - lo)
            i = int(math.floor(f))
            if f - i > BAYER4[y % 4, x % 4] * .9 + .05 and i < hi:
                i += 1
            img[y, x] = rmp[max(lo, min(hi, i))]
            idx[y, x] = max(lo, min(hi, i))
    # kontur wewnetrzny: tam gdzie czesc z przodu styka sie z czescia z tylu, tylna ciemnieje
    out = img.copy()
    omat = mats.copy()
    for y in range(H):
        for x in range(W):
            if not mats[y, x]:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < W and 0 <= ny < H and mats[ny, nx] and c.part[ny, nx] != c.part[y, x] \
                        and c.z[ny, nx] > c.z[y, x] + .5 and mats[ny, nx] != mats[y, x] \
                        and not (mats[ny, nx] in ('skin', 'hand') and ny > 20):   # dlon nie wycina ciemnej dziury w tunice
                    rmp, lo, hi = MAT[mats[y, x]]
                    k = max(0, lo - 1) if mats[y, x] not in ('skin', 'hand') else 1
                    out[y, x] = rmp[k]
                    idx[y, x] = k
                    break
    img = out
    # obrys zewnetrzny selektywny: ciemny kolor rampy, po stronie swiatla o stopien jasniejszy
    a = img[:, :, 3] > 0
    out = img.copy()
    omat = np.full((H, W), '', dtype=object)
    omat[a] = mats[a]
    for y in range(H):
        for x in range(W):
            if a[y, x]:
                continue
            best = None
            for dx, dy in ((-1, 0), (0, -1), (1, 0), (0, 1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < W and 0 <= ny < H and a[ny, nx]:
                    rmp = MAT[mats[ny, nx]][0]
                    lit_side = dx > 0 or dy > 0       # piksel obrysu na lewo/nad bryla
                    k = 1 if (lit_side and mats[ny, nx] not in ('pants', 'boot')) else 0
                    col = rmp[k]
                    if best is None or sum(col[:3]) < sum(best[:3]):
                        best = col; bk = (mats[ny, nx], k)
            if best is not None:
                out[y, x] = best
                omat[y, x] = bk[0]; idx[y, x] = bk[1]
    LAST['mat'] = omat; LAST['idx'] = idx
    return out


def pose(direction, anim, i, n=None):
    """n = liczba klatek cyklu (domyślnie jak u wrogów: ANIMS; bohater ma PLAYER_ANIMS, płynniejszy)."""
    n = n or ANIMS[anim]
    smooth = n > ANIMS[anim]
    ph = i * 2 * math.pi / n
    c = Canvas()
    if direction in ('down', 'up'):
        back = direction == 'up'
        if anim == 'idle':
            b = (i * 2 // n) % 2
            body_front(c, b, 0, 0, [(8, 0), (12, 0)], back)
        else:
            run = anim == 'run'
            k = 2 if run else 1
            b = 1 if (i * 4 // n) % 2 == 0 else 0        # nizej przy kontakcie stopy
            sw = round(math.sin(ph) * k * 2) / 2
            legs = [(8, max(0, sw)), (12, max(0, -sw))]
            al, ar = sw, -sw
            if back:
                al, ar = -al, -ar
            body_front(c, b, al, ar, legs, back, run)
    else:
        if anim == 'idle':
            body_side(c, (i * 2 // n) % 2, None, flare=(0, .5, .9, .5)[i % 4] if smooth else 0.0)
        else:
            run = anim == 'run'
            b = 0 if (i * 4 // n) % 2 == 0 else 1
            body_side(c, b if not run else 1 - b, ph + math.pi / 2, run, lean_px=(3 if run else 1) if smooth else None,
                      stride=(4.2 if run else 3.2) if smooth else None, swing=(1.15 if run else .75) if smooth else None,
                      flare=abs(math.cos(ph)) * (1.6 if run else .8) if smooth else 0.0)
    img = render(c)
    # bryly stoja na ziemi: nic ponizej wiersza 39
    return img


ANIMS = {'idle': 2, 'walk': 4, 'run': 4}
PLAYER_ANIMS = {'idle': 4, 'walk': 8, 'run': 8}
DIRS = ('down', 'up', 'right', 'left')


def frames():
    out = {}
    for d in ('down', 'up', 'right'):
        for a, n in PLAYER_ANIMS.items():
            out[(d, a)] = [pose(d, a, i, n) for i in range(n)]
    for a in PLAYER_ANIMS:
        out[('left', a)] = [np.ascontiguousarray(f[:, ::-1]) for f in out[('right', a)]]
    return out


def sheet(fr):
    """Arkusz: wiersz = kierunek, kolumny = idle(2) walk(4) run(4)."""
    cols = sum(PLAYER_ANIMS.values())
    img = canvas(W * cols, H * len(DIRS))
    for r, d in enumerate(DIRS):
        c0 = 0
        for a, n in PLAYER_ANIMS.items():
            for i in range(n):
                img[r * H:(r + 1) * H, (c0 + i) * W:(c0 + i + 1) * W] = fr[(d, a)][i]
            c0 += n
    return img


if __name__ == '__main__':
    from lib import save
    import epic
    fr = frames()
    sh = sheet(fr)
    out = sys.argv[1] if len(sys.argv) > 1 else 'hero_preview.png'
    # podglad na trawie, x4
    bg = canvas(sh.shape[1] + 48, sh.shape[0])
    g = [epic.grass_tile(s) for s in (1, 2, 3, 4)]
    for ty in range(0, bg.shape[0], 16):
        for tx in range(0, bg.shape[1], 16):
            bg[ty:ty + 16, tx:tx + 16] = g[(tx // 16 * 7 + ty // 16 * 13) % 4][:bg.shape[0] - ty, :bg.shape[1] - tx]
    from lib import paste
    paste(bg, sh, 0, 0)
    paste(bg, epic.hero(), sh.shape[1] + 16, 8)
    save(bg, out, 4)
    print('ok', sh.shape)
