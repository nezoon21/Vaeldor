"""Ekran tytułowy Vaeldoru: szkice dwóch koncepcji (natywnie 480x270, zrzut x3).
A) Zmierzch nad Hollowmere (zamek, księżyc, sosny, świetliki)
B) Zasłona Próżni (dwie korony na niebie, zorze, sylwetka bohatera)
Uruchom z tools/art:  python3 title_scene.py [wyjście_dir]
Rysowane warstwami (sky/stars/moon/far/castle/...), żeby ten sam kod dał potem warstwy do paralaksy.
"""
import sys, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont

W, H = 480, 270
FONT = '/private/tmp/claude-501/s/222242661408/scratchpad/grenze800.ttf'
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0


def hx(h):
    h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], dtype=np.uint8)


def new(): return np.zeros((H, W, 3), np.uint8)


def vgrad(img, y0, y1, stops):
    """Pionowy gradient z ditheringiem Bayera między stopniami. stops: [(y, '#hex'), ...]."""
    ys = [s[0] for s in stops]; cs = [hx(s[1]) for s in stops]
    for y in range(max(0, y0), min(H, y1)):
        for i in range(len(ys) - 1):
            if ys[i] <= y <= ys[i + 1]:
                t = (y - ys[i]) / max(1, ys[i + 1] - ys[i]); break
        else:
            i = 0 if y < ys[0] else len(ys) - 2; t = 0 if y < ys[0] else 1
        for x in range(W):
            img[y, x] = cs[i + 1] if t > BAYER[y % 4, x % 4] else cs[i]


def px(img, x, y, c):
    if 0 <= x < W and 0 <= y < H: img[y, x] = hx(c) if isinstance(c, str) else c


def rect(img, x0, y0, x1, y1, c):
    c = hx(c) if isinstance(c, str) else c
    img[max(0, y0):min(H, y1 + 1), max(0, x0):min(W, x1 + 1)] = c


def tri(img, cx, ybase, half, h, c):
    """Stożkowy dach / trójkąt, szczyt w (cx, ybase-h)."""
    c = hx(c) if isinstance(c, str) else c
    for i in range(h + 1):
        hw = int(half * i / h)
        rect(img, cx - hw, ybase - h + i, cx + hw, ybase - h + i, c)


def disc(img, cx, cy, r, f):
    for y in range(int(cy - r), int(cy + r) + 1):
        for x in range(int(cx - r), int(cx + r) + 1):
            d = math.hypot(x - cx, y - cy)
            if d <= r:
                c = f(x, y, d)
                if c is not None: px(img, x, y, c)


def stars(img, rng, ymax, n, cols=('#e8e4ff', '#b8b8ee', '#ffe8b0', '#8a8ad0')):
    for _ in range(n):
        y = int(ymax * rng.random() ** 0.8); x = rng.randrange(W)
        px(img, x, y, rng.choice(cols))
        if rng.random() < 0.07:
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)): px(img, x + dx, y + dy, '#8a8ad0')


def fog(img, y_c, thick, col, rng, amp=0.0, strength=1.0, seed=0):
    """Pasmo mgły: piksele dobierane ditheringiem wg profilu i faktury falowej."""
    c = hx(col)
    for y in range(max(0, y_c - thick), min(H, y_c + thick)):
        prof = 1 - abs(y - y_c) / thick
        for x in range(W):
            wob = 0.5 + 0.5 * math.sin(x * 0.045 + seed) * math.sin(x * 0.013 + seed * 2)
            v = prof * (0.45 + 0.55 * wob) * strength
            if v > BAYER[y % 4, x % 4] * 0.9 + 0.12: img[y, x] = c


def pine(img, cx, base, h, body, edge, rng, rim=None, sway=0.0):
    """Sosna: pień + piętra z postrzępionym dołem. Światło z lewej: jasny skraj `rim`."""
    body = hx(body); edge = hx(edge); rim = hx(rim) if rim else None
    n = max(4, h // 8); top = base - h
    rect(img, cx - 1, base - h // 6, cx, base, edge)
    for i in range(n):
        y0 = top + int(i * (h * 0.94) / n); y1 = top + int((i + 1.55) * (h * 0.94) / n)
        wmax = 2 + int((i + 1) / n * h * 0.34)
        for y in range(y0, min(y1, base) + 1):
            t = (y - y0) / max(1, y1 - y0)
            hw = int(wmax * (0.25 + 0.75 * t))
            if t > 0.85: hw -= rng.randrange(0, 3) + (1 if (y + cx) % 2 else 0)
            sx = int(sway * (base - y) * 0.02)
            for x in range(cx - hw + sx, cx + hw + sx + 1):
                if 0 <= x < W and 0 <= y < H:
                    img[y, x] = body
            if rim is not None and hw > 1: px(img, cx - hw + sx, y, rim)
        # postrzępiony spód piętra
        for k in range(-wmax, wmax + 1, 3):
            px(img, cx + k, min(y1, base) + rng.randrange(0, 2), body)
    for y in range(top - 3, top + 2): px(img, cx, y, body)


def horn(img, cx, cy, flip, ramp, R=17, off=7, inner=15, tilt=0.0):
    """Sierp (róg): koło minus przesunięte koło. flip=-1 lewy. Światło z lewej-góry."""
    ox, oy = cx + flip * off, cy - off * 0.55
    for y in range(int(cy - R - 2), int(cy + R + 3)):
        for x in range(int(cx - R - 2), int(cx + R + 3)):
            d = math.hypot(x - cx, y - cy)
            if d <= R and math.hypot(x - ox, y - oy) > inner:
                if (x - cx) * flip > R * 0.25 and y > cy - 2: continue
                sh = ((x - cx) * 0.6 + (y - cy) * 0.8) / R + (0.3 if flip > 0 else 0)
                dep = (R - d) / R
                c = ramp[0] if (sh < -0.5 and dep < 0.35) else ramp[1] if sh < 0.2 else ramp[2] if sh < 0.6 else ramp[3]
                px(img, x, y, c)
    # ciemny obrys
    m = np.zeros((H, W), bool)
    for y in range(int(cy - R - 3), int(cy + R + 4)):
        for x in range(int(cx - R - 3), int(cx + R + 4)):
            if 0 <= x < W and 0 <= y < H and tuple(img[y, x]) == tuple(hx(ramp[0])): pass
    return img


def logo(img, text, cy, ramp_top, ramp_bot, tracking=2, size=70):
    """Logo: gradient pion. + fazowanie + ciemny kontur + cień. Zwraca (x0,x1,y0,y1)."""
    font = ImageFont.truetype(FONT, size)
    m = Image.new('L', (W, H), 0); d = ImageDraw.Draw(m)
    widths = [d.textlength(ch, font=font) for ch in text]
    tw = sum(widths) + tracking * (len(text) - 1)
    x = (W - tw) / 2
    for ch, wd in zip(text, widths):
        d.text((x, cy), ch, font=font, fill=255, anchor='ls'); x += wd + tracking
    a = np.array(m) > 110
    ys, xs = np.where(a); y0, y1 = ys.min(), ys.max(); x0, x1 = xs.min(), xs.max()
    out = img.copy()
    # kontur 2 px + cień
    ol = a.copy()
    for _ in range(2):
        n = ol.copy(); n[1:] |= ol[:-1]; n[:-1] |= ol[1:]; n[:, 1:] |= ol[:, :-1]; n[:, :-1] |= ol[:, 1:]; ol = n
    sh = np.zeros_like(ol); sh[3:, 2:] = ol[:-3, :-2]
    out[sh & ~ol] = hx('#0c0814')
    out[ol & ~a] = hx('#1c0e14')
    # gradient
    stops = [(0.0, ramp_top[0]), (0.34, ramp_top[1]), (0.5, ramp_top[2]), (0.52, ramp_bot[0]), (0.78, ramp_bot[1]), (1.0, ramp_bot[2])]
    for y in range(y0, y1 + 1):
        t = (y - y0) / max(1, y1 - y0)
        col = hx(stops[0][1])
        for st, c in stops:
            if t >= st: col = hx(c)
        out[y][a[y]] = col
    # fazowanie: jasna krawędź z lewej/góry, ciemna z prawej/dołu
    up = np.zeros_like(a); up[1:] = a[:-1]; lf = np.zeros_like(a); lf[:, 1:] = a[:, :-1]
    dn = np.zeros_like(a); dn[:-1] = a[1:]; rt = np.zeros_like(a); rt[:, :-1] = a[:, 1:]
    out[a & (~up | ~lf)] = hx('#fff4d0')
    out[a & (~dn | ~rt) & ~(~up | ~lf)] = hx('#7a3a1a')
    # cienka kreska wewnętrzna na dolnych 2/5 (efekt wypukłego metalu)
    return out, (x0, x1, y0, y1)


def ornament_line(img, cy, x0, x1, c1, c2):
    mid = (x0 + x1) // 2
    for x in range(x0, x1 + 1):
        t = abs(x - mid) / (mid - x0)
        if t < 0.04: continue
        c = c1 if t < 0.7 else c2
        if (x + (0 if t < 0.5 else 1)) % 2 == 0 or t < 0.5: px(img, x, cy, c)
    for dx in (-1, 0, 1):  # romb środkowy
        for dy in range(-(2 - abs(dx)), (2 - abs(dx)) + 1): px(img, mid + dx, cy + dy, '#f0a03a')
    px(img, mid - 1, cy - 1, '#ffe49a'); px(img, mid, cy - 2, '#ffe49a')
    for off in (-(mid - x0) // 2, (mid - x0) // 2):
        for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)): px(img, mid + off + dx, cy + dy, '#d88a30')
    for off in (-(mid - x0) + 1, (mid - x0) - 1): px(img, mid + off, cy, '#ffd070')


# ============================================================ KONCEPCJA A
def scene_a():
    rng = random.Random(7); img = new()
    vgrad(img, 0, 190, [(0, '#0e1230'), (40, '#1c1846'), (90, '#3e2660'), (130, '#7a3a68'), (160, '#c05a58'), (180, '#e8905a'), (190, '#f2b070')])
    stars(img, rng, 120, 150)
    # księżyc, światło z lewej-góry
    mx, my, mr = 112, 78, 46
    for y in range(my - 80, my + 80):
        for x in range(mx - 80, mx + 80):
            d = math.hypot(x - mx, y - my)
            if mr < d < mr + 34 and (1 - (d - mr) / 34) ** 1.6 * 0.5 > BAYER[y % 4, x % 4]: px(img, x, y, '#a48ab8' if d < mr + 14 else '#7a5aa0')
    ramp = ['#ffe9c0', '#f0d4a8', '#d8b894', '#b8946e']
    def moonc(x, y, d):
        sh = ((x - mx) * 0.55 + (y - my) * 0.7) / mr
        i = 0 if sh < -0.45 else 1 if sh < 0.05 else 2 if sh < 0.5 else 3
        if (i in (1, 2)) and ((x + y) % 2 == 0) and abs(sh - (-0.45 if i == 1 else 0.05)) < 0.12: i -= 1
        for (cx, cy, r) in ((mx + 14, my - 10, 9), (mx - 18, my + 14, 7), (mx + 22, my + 20, 5), (mx - 6, my - 26, 4), (mx + 4, my + 6, 3)):
            dd = math.hypot(x - cx, y - cy)
            if dd < r: return ramp[min(3, i + 1)] if (x - cx) + (y - cy) < r * 0.2 else ramp[max(0, i - 0)] if dd > r - 1 else ramp[min(3, i + 1)]
        return ramp[i]
    disc(img, mx, my, mr, moonc)
    # chmury
    for (cx, cy, ln, th, col) in ((300, 52, 150, 6, '#6a4a82'), (60, 38, 70, 4, '#5a4478'), (230, 100, 120, 5, '#8a4e76'), (390, 120, 80, 4, '#9a5a78'), (150, 124, 90, 4, '#8a4e76')):
        for x in range(cx - ln // 2, cx + ln // 2):
            t = (x - cx) / (ln / 2)
            hh = th * (1 - abs(t) ** 1.7) * (0.7 + 0.3 * math.sin(x * 0.2))
            for y in range(int(cy - hh), int(cy + hh * 0.6) + 1):
                if hh > 0.8 and (y - cy) / (hh * 0.8 + 0.1) < 1: px(img, x, y, col) if (abs(y - cy) < hh * 0.55 or BAYER[y % 4, x % 4] > 0.5) else None
    # dalekie góry (2 grzbiety)
    def ridge(base, amp, seed, col, hi):
        r2 = random.Random(seed); ph = [r2.random() * 6 for _ in range(3)]
        for x in range(W):
            y = int(base - amp * (0.5 + 0.28 * math.sin(x * 0.021 + ph[0]) + 0.18 * math.sin(x * 0.047 + ph[1]) + 0.08 * math.sin(x * 0.11 + ph[2])))
            for yy in range(y, 200): px(img, x, yy, col)
            px(img, x, y, hi)
    ridge(196, 70, 3, '#5a3068', '#a45a74'); ridge(204, 52, 9, '#3e2458', '#7a4670')
    fog(img, 184, 14, '#c06a68', rng, strength=0.7, seed=1)
    # zamek na skale (prawa strona), światło księżyca z lewej
    dk, md, rm = '#1c1434', '#34265a', '#7a62a8'
    bx = 408
    for y in range(150, 215):  # skała
        hw = 38 + (y - 150) // 2
        rect(img, bx - hw + (y - 150) // 5, y, bx + hw, y, dk)
    for k in range(60): px(img, bx - 40 + rng.randrange(0, 80), 150 + rng.randrange(0, 60), md)
    def tower(cx, w, top, base, roof_h, win):
        rect(img, cx - w // 2, top, cx + w // 2, base, dk)
        rect(img, cx - w // 2, top, cx - w // 2, base, rm); rect(img, cx - w // 2 + 1, top, cx - w // 2 + 1, base, md)
        tri(img, cx, top + 1, w // 2 + 3, roof_h, dk)
        for i in range(roof_h): px(img, cx - int((w // 2 + 3) * (i / roof_h)), top + 1 - roof_h + i, rm)
        for (wx, wy) in win: rect(img, cx + wx, top + wy, cx + wx, top + wy + 1, '#f6d466')
        px(img, cx, top - roof_h - 1, dk); px(img, cx + 1, top - roof_h, '#8a2030'); px(img, cx + 2, top - roof_h, '#8a2030')
    rect(img, bx - 44, 168, bx + 38, 190, dk); rect(img, bx - 44, 168, bx + 38, 168, md)  # mur
    for x in range(bx - 44, bx + 39, 4): rect(img, x, 165, x + 1, 167, dk)  # krenelaż
    tower(bx - 34, 12, 128, 190, 16, [(0, 14), (-2, 30)])
    tower(bx + 30, 12, 122, 190, 18, [(1, 12), (-1, 28)])
    tower(bx - 6, 20, 96, 190, 30, [(-4, 14), (3, 24), (0, 40), (-5, 44)])
    tower(bx + 12, 10, 120, 190, 14, [(0, 10)])
    for (x, y) in ((bx - 14, 175), (bx + 2, 178), (bx + 16, 174), (bx - 26, 180), (bx + 24, 180)): rect(img, x, y, x, y + 1, '#f6d466')
    fog(img, 196, 12, '#7a4670', rng, strength=0.9, seed=4)
    # wioska Hollowmere w dolinie (lewy-środek), okna świecą
    vy = 212
    for y in range(205, 270): rect(img, 0, y, W - 1, y, '#2c2046')
    for i, hx0 in enumerate(range(176, 300, 20)):
        yy = vy + rng.randrange(-3, 4); ww = rng.randrange(12, 16); hh = rng.randrange(8, 11)
        rect(img, hx0, yy, hx0 + ww, yy + hh, '#4a3868'); rect(img, hx0, yy, hx0, yy + hh, '#6a5490')
        tri(img, hx0 + ww // 2, yy, ww // 2 + 3, 8, '#6a2e48'); px(img, hx0 + ww // 2 - 2, yy - 6, '#8a4a62')
        rect(img, hx0 + 3, yy + 3, hx0 + 4, yy + 4, '#f6d466'); rect(img, hx0 + ww - 4, yy + 4, hx0 + ww - 3, yy + 5, '#e8a838')
        if i % 2 == 0:
            for k in range(9): px(img, hx0 + ww - 3 + (k // 3), yy - 8 - k * 2, '#a088b0' if k % 2 else '#806898')
    fog(img, 222, 14, '#6a3e78', rng, strength=0.95, seed=2)
    # sosny: tył (jaśniejsze, mgliste) i przód (czarne, ramujące)
    for cx in range(-10, W + 10, 13):
        if 175 < cx < 300: continue
        pine(img, cx + rng.randrange(-4, 5), 232 + rng.randrange(0, 5), 46 + rng.randrange(0, 20), '#3a2652', '#2a1a40', rng, rim='#5e3e82')
    fog(img, 236, 16, '#5a3a72', rng, strength=1.0, seed=6)
    for cx, hh in ((24, 150), (62, 118), (100, 92), (-8, 120), (140, 70), (330, 74), (380, 108), (440, 128), (476, 150), (410, 84)):
        pine(img, cx, 262, hh, '#140e24', '#0e0a1a', rng, rim='#34284e')
    # podłoże i trawa, świetliki
    for y in range(256, 270): rect(img, 0, y, W - 1, y, '#0e0a1a')
    for x in range(0, W, 2): rect(img, x, 252 - rng.randrange(0, 5), x, 256, '#161028')
    for _ in range(70):
        x = rng.randrange(W); y = rng.randrange(150, 262)
        c = rng.choice(('#d8f070', '#fff2a0', '#a8d850'))
        px(img, x, y, c)
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if rng.random() < 0.5: px(img, x + dx, y + dy, '#5a6a30')
    # lekka winieta
    for y in range(H):
        for x in range(W):
            e = max(0, (abs(x - W / 2) / (W / 2)) ** 3 * 0.6 + (y / H) ** 6 * 0.5)
            if e > BAYER[y % 4, x % 4] * 0.8 + 0.1: img[y, x] = (img[y, x] * 0.62).astype(np.uint8)
    # logo
    img, (x0, x1, y0, y1) = logo(img, 'VAELDOR', 134, ('#ffffff', '#ffe6b0', '#ffd28a'), ('#ec9a48', '#c4601e', '#8a3a14'))
    cy = 134
    for fl, hxp in ((-1, x0 - 15), (1, x1 + 15)):
        horn(img, hxp, y0 + 22, fl, ('#fff6d8', '#e8c890', '#b08a58', '#6a4a30'))
    ornament_line(img, y1 + 12, x0 - 6, x1 + 6, '#c4803a', '#7a4a2a')
    return img


# ============================================================ KONCEPCJA B
def crown(img, cx, cy, w, h, ramp, gems, cracked=False, tilt=0):
    """Korona: obręcz + 5 zębów z kulkami, klejnoty, światło z lewej-góry. ramp: 5 odcieni jasny->ciemny."""
    before = img.copy()
    rp = [hx(c) for c in ramp]
    pts = 5
    for i in range(pts):
        px0 = cx - w // 2 + i * (w // (pts - 1))
        tip = cy - h + (4 if i % 2 else 0) + (tilt * (i - 2))
        for y in range(int(tip), cy):
            t = (y - tip) / max(1, cy - tip)
            hw = int(2 + t * (w / pts / 2 - 0.5))
            for x in range(px0 - hw, px0 + hw + 1):
                px(img, x, y, rp[1] if x < px0 - hw // 2 else rp[2] if x < px0 + hw // 2 else rp[3])
            px(img, px0 - hw, y, rp[0])
        rect(img, px0 - 1, int(tip) - 3, px0 + 0, int(tip) - 2, rp[0]); px(img, px0 + 1, int(tip) - 2, rp[2])
        px(img, px0 - 1, int(tip) - 3, '#ffffff')
    band = cy
    rect(img, cx - w // 2 - 2, band, cx + w // 2 + 2, band + h // 3, rp[2])
    rect(img, cx - w // 2 - 2, band, cx + w // 2 + 2, band, rp[0])
    rect(img, cx - w // 2 - 2, band + 1, cx + w // 2 + 2, band + 1, rp[1])
    rect(img, cx - w // 2 - 2, band + h // 3, cx + w // 2 + 2, band + h // 3, rp[4])
    rect(img, cx - w // 2 - 2, band + h // 3 - 1, cx + w // 2 + 2, band + h // 3 - 1, rp[3])
    for k, g in enumerate(gems):
        gx = cx - w // 2 + 4 + k * ((w - 8) // max(1, len(gems) - 1))
        rect(img, gx - 1, band + 3, gx + 1, band + 5, g); px(img, gx - 1, band + 3, '#ffffff')
    if cracked:
        x = cx + 4
        for y in range(cy - h + 6, band + h // 3 + 1):
            px(img, x, y, '#16101e'); x += rng_c.choice((-1, 0, 1, 1))
    m = (img != before).any(axis=2); d = m.copy()
    d[1:] |= m[:-1]; d[:-1] |= m[1:]; d[:, 1:] |= m[:, :-1]; d[:, :-1] |= m[:, 1:]
    img[d & ~m] = hx(ramp[4])


rng_c = random.Random(3)


def scene_b():
    rng = random.Random(11); img = new()
    vgrad(img, 0, 270, [(0, '#05030c'), (60, '#0c0820'), (130, '#1a1038'), (190, '#2a1a58'), (230, '#14102c')])
    stars(img, rng, 190, 360)
    # zorze: 3 wstęgi, dithering, fiolet/turkus/róż
    for (base, amp, ph, col, thick, ext) in ((70, 30, 0.0, ('#241450', '#46288a', '#7a4ec0'), 40, 70), (100, 22, 1.7, ('#0e2c48', '#17606e', '#3aa8a0'), 34, 60), (50, 26, 3.1, ('#341048', '#661e6e', '#a8408a'), 26, 46)):
        for x in range(W):
            cy = base + amp * math.sin(x * 0.014 + ph) + 10 * math.sin(x * 0.037 + ph * 2)
            sway = 1 + 0.35 * math.sin(x * 0.09 + ph)
            for y in range(int(cy - ext * sway), int(cy + thick * 0.5)):
                t = (y - (cy - ext * sway)) / (ext * sway + thick * 0.5)  # 0 góra -> 1 dół
                a = (math.sin(t * math.pi * 0.5) ** 1.6) * (0.6 + 0.4 * math.sin(x * 0.045 + ph * 3) * math.sin(y * 0.05)) * (1 if t < 0.9 else (1 - t) * 10)
                if a > BAYER[y % 4, x % 4] * 0.95 + 0.04:
                    k = 0 if a < 0.35 else 1 if a < 0.6 else 2
                    px(img, x, y, col[k])
    # DWIE KORONY nad logo: złota (jasna, cała) i srebrno-błękitna (pęknięta, mroczna)
    for (cx, cy, rr, c1) in ((192, 52, 46, '#7a5a20'), (288, 46, 46, '#2a5a98')):
        for y in range(cy - rr, cy + rr):
            for x in range(cx - rr, cx + rr):
                d = math.hypot(x - cx, (y - cy) * 1.2)
                if d < rr and (1 - d / rr) ** 1.5 * 0.7 > BAYER[y % 4, x % 4]: px(img, x, y, c1)
    crown(img, 192, 52, 46, 26, ('#fff2b0', '#f6d466', '#d89a30', '#9a6020', '#5a3414'), ('#e04a4a', '#4a90e0', '#e04a4a'))
    crown(img, 288, 46, 46, 26, ('#f0f6ff', '#a8c4e8', '#6a8ac8', '#46609a', '#26305a'), ('#6af0e0', '#a46ae0', '#6af0e0'), cracked=True, tilt=1)
    # odłamki: pływające wyspy ziemi, rozbity kontynent
    def shard(cx, cy, w, h, col, hi):
        for y in range(h):
            hw = int(w / 2 * (1 - y / h) ** 0.8 + (2 if y < 3 else 0))
            rect(img, cx - hw, cy + y, cx + hw, cy + y, col)
            px(img, cx - hw, cy + y, hi)
        for x in range(cx - w // 2, cx + w // 2): px(img, x, cy, '#2e5a44'); px(img, x, cy - 1, '#3e7a4c') if (x * 7) % 3 else None
        px(img, cx + 1, cy + h, col); px(img, cx, cy + h + 2, col)
    for (cx, cy, w, h) in ((60, 118, 44, 20), (410, 130, 56, 24), (130, 156, 26, 12), (350, 150, 22, 10), (440, 92, 20, 10), (24, 80, 18, 9)):
        shard(cx, cy, w, h, '#1c1634', '#4a3e78')
    # morze mgły Próżni
    for y in range(190, 270):
        for x in range(W):
            pass
    vgrad(img, 196, 270, [(196, '#2a1a58'), (230, '#1a1238'), (270, '#0a0618')])
    for (yc, th, col, st, sd) in ((204, 14, '#5a3aa0', 0.9, 1), (222, 18, '#3a2a78', 1.0, 2), (240, 16, '#24184e', 1.0, 3)):
        fog(img, yc, th, col, rng, strength=st, seed=sd)
    # klif z bohaterem (lewa strona), ruiny łuku po prawej
    cliff = '#0e0a1a'; rim = '#3a2e5e'
    for y in range(206, 270):
        edge = 205 + max(0, (y - 206)) // 6 if False else 0
    def ctop(x): return int(212 + 6 * math.sin(x * 0.05) + (x / 235) ** 2 * 58)
    for x in range(0, 236):
        top = ctop(x)
        for y in range(top, 270): px(img, x, y, cliff)
        px(img, x, top, rim); px(img, x, top + 1, '#1c1630')
        if rng.random() < 0.6: px(img, x, top - 1, '#1c3a30')
        if rng.random() < 0.15: px(img, x, top - 2, '#2e5a44')
    for _ in range(90): px(img, rng.randrange(0, 200), rng.randrange(222, 268), '#1c1630')
    # sylwetka bohatera widziana z tyłu (tylko sylwetka, światło medalionu)
    hx0 = 104; hy0 = ctop(104) + 1
    body = '#150e26'; cl = '#2a1e48'; hi = '#4a3a78'
    def hrow(y, l, r): rect(img, hx0 + l, hy0 - y, hx0 + r, hy0 - y, body); px(img, hx0 + l, hy0 - y, cl if y % 3 else hi)
    for y in range(0, 12): hrow(y, -7 - y // 4, 7 + y // 3 + (y // 2 if y > 6 else 0))   # poły peleryny
    for y in range(12, 30): hrow(y, -6 + (y - 12) // 9, 6 + (y - 12) // 6)                 # plecy
    for y in range(30, 36): hrow(y, -7, 7)                                                    # barki
    for y in range(36, 46): hrow(y, -4 - (1 if y < 41 else 0) + (y - 41 if y > 43 else 0), 4 + (1 if y < 41 else 0) - (y - 41 if y > 43 else 0))  # kaptur
    for k in range(18): px(img, hx0 + 9 + k, hy0 - 6 - k // 5 - (k % 4 == 0), body)         # wiatr w pelerynie
    for k in range(10): px(img, hx0 + 8 + k, hy0 - 3 - k // 4, body)
    rect(img, hx0 - 9, hy0 - 40, hx0 - 9, hy0 - 6, '#8aa4d8'); rect(img, hx0 - 10, hy0 - 38, hx0 - 8, hy0 - 38, '#e8f0ff')  # miecz na plecach
    for dx, dy in ((0, 0), (1, 0), (0, 1), (1, 1)): px(img, hx0 + 6 + dx, hy0 - 29 + dy, '#ffd070')  # blask medalionu
    for dx, dy in ((-1, 0), (2, 0), (0, -1), (0, 2), (5, 0), (8, 0)): px(img, hx0 + 6 + dx, hy0 - 29 + dy, '#8a5a20')
    # ruiny po prawej: łuk Zasłony
    ax = 396
    for y in range(176, 270):
        rect(img, ax - 30, y, ax - 22, y, cliff); rect(img, ax + 22, y, ax + 30, y, cliff)
        px(img, ax - 30, y, rim); px(img, ax + 22, y, rim) if y > 190 else None
    for i in range(45):
        a = math.pi * (i / 44)
        x = int(ax - 26 * math.cos(a)); y = int(184 - 30 * math.sin(a))
        rect(img, x - 4, y - 2, x + 4, y + 3, cliff); px(img, x - 4, y - 2, rim)
    for k in range(30):  # kamienie runiczne
        px(img, ax - 29 + rng.randrange(0, 7), 190 + rng.randrange(0, 70), '#1f7f8c')
    # światło w łuku: fioletowa Zasłona
    for y in range(160, 262):
        for x in range(ax - 22, ax + 22):
            t = (y - 160) / 100
            if (0.5 + 0.5 * math.sin(x * 0.4 + y * 0.12)) * (0.3 + t * 0.4) > BAYER[y % 4, x % 4] + 0.3: px(img, x, y, '#6a3aa8' if t < 0.6 else '#3a2a78')
    for y in range(255, 270): rect(img, 0, y, W - 1, y, '#07040e')
    for x in range(190, W):
        for y in range(256, 270): px(img, x, y, '#07040e')
    # drobny pył gwiezdny / iskry Próżni
    for _ in range(60):
        px(img, rng.randrange(W), rng.randrange(120, 250), rng.choice(('#a46ae0', '#6af0e0', '#ffd070')))
    # winieta
    for y in range(H):
        for x in range(W):
            e = max(0, (abs(x - W / 2) / (W / 2)) ** 3 * 0.55 + (y / H) ** 6 * 0.4)
            if e > BAYER[y % 4, x % 4] * 0.8 + 0.1: img[y, x] = (img[y, x] * 0.6).astype(np.uint8)
    img, (x0, x1, y0, y1) = logo(img, 'VAELDOR', 134, ('#ffffff', '#f2eaff', '#d8c8f4'), ('#e8b858', '#b8782a', '#6a3a1a'))
    for fl, hxp in ((-1, x0 - 17), (1, x1 + 17)):
        horn(img, hxp, y0 + 24, fl, ('#ffffff', '#c8b8f0', '#8a74c8', '#4a3a88'), R=20, off=9, inner=19)
    ornament_line(img, y1 + 12, x0 - 6, x1 + 6, '#c4803a', '#7a4a2a')
    return img


def save(img, path, scale=3):
    Image.fromarray(img).resize((W * scale, H * scale), Image.NEAREST).save(path)


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '.'
    save(scene_a(), f'{out}/tytul_A_zmierzch.png'); save(scene_b(), f'{out}/tytul_B_zasłona.png')
    print('ok')
