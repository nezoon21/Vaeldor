"""Ekran tytułowy Vaeldoru, koncepcja A (dopracowana): noc / zachód słońca, śnieżna góra w oddali,
dwa logo (obecne z sierpami i nowe: D jako łuk, O jako medalion).
Uruchom z tools/art:  python3 title_a2.py <katalog_wyjścia>
Warstwy rysowane w kolejności od tyłu; kod gotowy do rozbicia na PNG-i paralaksy.
"""
import sys, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from title_scene import (W, H, FONT, BAYER, hx, new, vgrad, px, rect, tri, disc, stars, fog, horn,
                         ornament_line, save)

NIGHT = dict(
    sky=[(0, '#050816'), (50, '#0c1233'), (110, '#18204e'), (160, '#2a3470'), (190, '#4a5a98')],
    stars=260, star_cols=('#f0f4ff', '#b8c4f0', '#fff0c8', '#8a96d8'),
    moon=['#f6faff', '#dce8f8', '#b0c0e0', '#8496c0'], halo=('#6a7ab8', '#3e4e8c'),
    cloud=('#2c3878', '#3e4c8c'),
    snow=['#f2f6ff', '#bccbea', '#7080b8', '#424e8c'], rock=['#3c4478', '#252c5c', '#161c42'],
    far=('#2a3068', '#5a6ca8'), near=('#1c2250', '#44548c'),
    fogs=('#4a5a98', '#34407a', '#242c60'),
    castle=('#0c1026', '#1c2450', '#6a7cb8'), cliff=('#0c1026', '#1c2450'),
    vgnd='#141a3c', house=('#2a366a', '#4a5c96', '#46285a'),
    pine_b=('#1c2656', '#121a42', '#4a5c98'), pine_f=('#070a1c', '#04061a', '#26305e'),
    ground='#05071a', river=('#2a3670', '#8a9cd8'),
    glow=('#ffd070', '#f0a040'), fly=('#c8f090', '#f4ffb0', '#6aa860'), vig=0.66, sun=False)
SUNSET = dict(
    sky=[(0, '#141638'), (40, '#2a2058'), (90, '#5a2e72'), (125, '#a04870'), (155, '#e0705a'), (178, '#f4a05a'), (190, '#ffd08a')],
    stars=90, star_cols=('#e8e4ff', '#b8b8ee', '#ffe8b0', '#8a8ad0'),
    moon=['#fff2e0', '#f0d8c8', '#d0b0b8', '#a88898'], halo=('#a48ab8', '#7a5aa0'),
    cloud=('#8a4a7a', '#d0706a'),
    snow=['#fff4e0', '#ffc8a8', '#c47a9a', '#6a4a8a'], rock=['#6a4a7a', '#3e2a5a', '#281a42'],
    far=('#6a3a72', '#d07a78'), near=('#3e2458', '#8a4a76'),
    fogs=('#e08a68', '#9a5a7a', '#5a3a72'),
    castle=('#1c1434', '#3a2a5e', '#9a7ab8'), cliff=('#1c1434', '#2e2250'),
    vgnd='#2c2046', house=('#4a3868', '#6a5490', '#7a2e48'),
    pine_b=('#3a2652', '#2a1a40', '#6a4a8a'), pine_f=('#140e24', '#0e0a1a', '#3c2c58'),
    ground='#0e0a1a', river=('#c8706a', '#ffd090'),
    glow=('#ffe08a', '#f2a838'), fly=('#d8f070', '#fff2a0', '#a8d850'), vig=0.62, sun=True)


WIN = []
STARS = []


def glow(img, x, y, r, c1, c2, st=1.0):
    if r >= 3: WIN.append([x, y, r])
    for yy in range(y - r, y + r + 1):
        for xx in range(x - r, x + r + 1):
            d = math.hypot(xx - x, yy - y)
            if d <= r and (1 - d / r) * st > BAYER[yy % 4, xx % 4] * 0.9 + 0.1: px(img, xx, yy, c2)
    px(img, x, y, c1)


def snow_peak(img, cx, top, base, half, P, rng, seed=0):
    """Śnieżna góra: lewa ściana jasna (światło z lewej-góry), prawa w cieniu, żleby, linia śniegu."""
    snow = [hx(c) for c in P['snow']]; rock = [hx(c) for c in P['rock']]
    r2 = random.Random(seed); ph = [r2.random() * 6 for _ in range(4)]
    prof = {}
    for x in range(cx - half, cx + half + 1):
        t = abs(x - cx) / half
        y = top + (base - top) * (t ** 0.85) + 5 * t * math.sin(x * 0.21 + ph[0]) + 3 * math.sin(x * 0.53 + ph[1]) * t
        prof[x] = int(y)
    ridge_x = lambda y: cx + 5 * math.sin(y * 0.16 + ph[2]) + (y - top) * 0.10
    gullies = [(-0.55, 0.9), (-0.25, 0.8), (0.3, 0.7), (0.55, 0.9)]
    snowline = lambda x: top + (base - top) * 0.52 + 9 * math.sin(x * 0.19 + ph[3]) + 5 * math.sin(x * 0.47)
    for x, y0 in prof.items():
        if not 0 <= x < W: continue
        for y in range(max(0, y0), min(H, base + 1)):
            lit = x < ridge_x(y)
            depth = (y - top) / (base - top)
            above = y < snowline(x) + (4 if (x * 13 + y * 7) % 5 == 0 else 0)
            if above:
                k = 0 if lit else 2
                if lit and (y - y0) > 7 and (y + x // 2) % 6 < 2: k = 1
                if lit and (y - y0) <= 1: k = 0
                if not lit and (x - ridge_x(y)) < 3: k = 1
                if lit and x - (cx - half) < 3: k = 1
            else:
                k = 0 if lit else 1
                if (y - snowline(x)) < 5 and (x + y) % 2 == 0: k = 0
                if lit and (x * 5 + y * 3) % 9 < 2: k = 1
            # żleby: ciemne skosy od szczytu
            for g, ln in gullies:
                gx = cx + g * (y - top) * (half / (base - top)) * 1.1 + 2 * math.sin(y * 0.4 + g * 9)
                if abs(x - gx) < 0.9 and depth < ln and y > y0 + 5 and above:
                    k = 1 if lit else 3
            c = (snow[k] if above else rock[min(k, 2)])
            img[y, x] = c
    # mgła u podstawy (perspektywa powietrzna)
    return


def rec_stars(rng, ymax, n, cols):
    for _ in range(n):
        y = int(ymax * rng.random() ** 0.8); x = rng.randrange(W)
        c = rng.choice(cols); big = rng.random() < 0.07
        STARS.append([x, y, c, 1 if big else 0])


def make_scene(P, mode, snap=None):
    rng = random.Random(7 if mode == 'night' else 8); img = new(); WIN.clear(); STARS.clear()
    S = snap or (lambda n, im: None)
    vgrad(img, 0, 200, P['sky'])
    if snap: rec_stars(rng, 130, P['stars'], P['star_cols'])
    else: stars(img, rng, 130, P['stars'], cols=P['star_cols'])
    # halo księżyca liczone w warstwie 'moon'; niebo = sam gradient
    S('sky', img)
    # ----- księżyc / słońce
    if mode == 'night':
        mx, my, mr = 100, 72, 44
    else:
        mx, my, mr = 112, 156, 34
    for y in range(my - 90, my + 90):
        for x in range(mx - 90, mx + 90):
            d = math.hypot(x - mx, y - my)
            if mr < d < mr + 38 and (1 - (d - mr) / 38) ** 1.7 * (0.62 if mode == 'sunset' else 0.5) > BAYER[y % 4, x % 4]:
                px(img, x, y, P['halo'][0] if d < mr + 14 else P['halo'][1])
    ramp = P['moon']
    def disc_c(x, y, d):
        sh = ((x - mx) * 0.55 + (y - my) * 0.7) / mr
        if mode == 'sunset':
            return '#fff6d0' if sh < -0.3 else '#ffe29a' if sh < 0.25 else '#ffc060'
        i = 0 if sh < -0.45 else 1 if sh < 0.05 else 2 if sh < 0.5 else 3
        if i in (1, 2) and (x + y) % 2 == 0 and abs(sh - (-0.45 if i == 1 else 0.05)) < 0.12: i -= 1
        for (cx, cy, r) in ((mx + 13, my - 10, 9), (mx - 17, my + 14, 7), (mx + 21, my + 19, 5), (mx - 6, my - 25, 4), (mx + 4, my + 6, 3)):
            if math.hypot(x - cx, y - cy) < r: return ramp[min(3, i + 1)]
        return ramp[i]
    disc(img, mx, my, mr, disc_c)
    if mode == 'sunset':  # drugi, blady księżyc wysoko po prawej
        disc(img, 410, 44, 9, lambda x, y, d: '#fff0e0' if (x - 410) * 0.6 + (y - 44) * 0.7 < 0 else '#d8b8c0')
        disc(img, 414, 41, 8, lambda x, y, d: None)
    S('moon', img)
    # ----- chmury (kilka pasm, jasny skraj od dołu)
    cl = P['cloud']
    for (cx, cy, ln, th) in ((300, 40, 160, 6), (50, 34, 80, 4), (210, 94, 130, 5), (420, 112, 90, 4), (130, 118, 90, 4), (350, 70, 110, 4)):
        for x in range(cx - ln // 2, cx + ln // 2):
            t = (x - cx) / (ln / 2)
            hh = th * (1 - abs(t) ** 1.7) * (0.75 + 0.25 * math.sin(x * 0.2 + cy))
            for y in range(int(cy - hh), int(cy + hh * 0.6) + 1):
                if hh > 0.8:
                    if abs(y - cy) < hh * 0.55 or BAYER[y % 4, x % 4] > 0.5: px(img, x, y, cl[1] if y > cy + hh * 0.2 and mode == 'sunset' else cl[0])
    S('clouds', img)
    # ----- ŚNIEŻNA GÓRA (główna) i towarzyszące
    snow_peak(img, 200, 108, 204, 82, P, rng, seed=2)
    snow_peak(img, 392, 98, 204, 90, P, rng, seed=5)
    snow_peak(img, 292, 46, 206, 130, P, rng, seed=1)
    fog(img, 196, 18, P['fogs'][0], rng, strength=0.85, seed=1)
    S('peaks', img)
    # ----- dalekie wzgórza
    def ridge(base, amp, seed, col, hi):
        r2 = random.Random(seed); ph = [r2.random() * 6 for _ in range(3)]
        for x in range(W):
            y = int(base - amp * (0.5 + 0.28 * math.sin(x * 0.021 + ph[0]) + 0.18 * math.sin(x * 0.047 + ph[1]) + 0.08 * math.sin(x * 0.11 + ph[2])))
            for yy in range(y, 222): px(img, x, yy, col)
            px(img, x, y, hi)
    ridge(214, 40, 3, P['far'][0], P['far'][1]); ridge(220, 30, 9, P['near'][0], P['near'][1])
    fog(img, 206, 12, P['fogs'][1], rng, strength=0.8, seed=3)
    S('hills', img)
    # ----- zamek na skale (prawa strona)
    dk, md, rm = [hx(c) for c in P['castle']]
    bx = 412
    for y in range(150, 232):
        hw = 40 + (y - 150) // 2
        rect(img, bx - hw + (y - 150) // 5, y, bx + hw, y, dk)
        px(img, bx - hw + (y - 150) // 5, y, md)
    for k in range(120): px(img, bx - 44 + rng.randrange(0, 90), 152 + rng.randrange(0, 76), md)
    def tower(cx, w, top, base, roof_h, win, flag=True):
        rect(img, cx - w // 2, top, cx + w // 2, base, dk)
        rect(img, cx - w // 2, top, cx - w // 2, base, rm); rect(img, cx - w // 2 + 1, top, cx - w // 2 + 1, base, md)
        rect(img, cx - w // 2 - 1, top, cx + w // 2 + 1, top + 1, dk); rect(img, cx - w // 2 - 1, top, cx - w // 2 - 1, top + 1, md)
        tri(img, cx, top + 1, w // 2 + 3, roof_h, dk)
        for i in range(roof_h): px(img, cx - int((w // 2 + 3) * (i / roof_h)), top + 1 - roof_h + i, rm)
        for (wx, wy) in win:
            rect(img, cx + wx, top + wy, cx + wx, top + wy + 2, P['glow'][0]); px(img, cx + wx + 1, top + wy + 1, P['glow'][1]); WIN.append([cx + wx, top + wy + 1, 2])
        if flag:
            for k in range(3): px(img, cx, top - roof_h - 1 - k, dk)
            for k in range(4): px(img, cx + 1 + k, top - roof_h - 2 + (k // 2), '#8a2030')
    rect(img, bx - 48, 170, bx + 40, 194, dk); rect(img, bx - 48, 170, bx - 48, 194, md)
    for x in range(bx - 48, bx + 41, 4): rect(img, x, 167, x + 1, 169, dk)
    for (wx, wy) in ((-30, 180), (-18, 183), (-2, 180), (14, 184), (28, 180)): rect(img, bx + wx, wy, bx + wx, wy + 1, P['glow'][0])
    tower(bx - 40, 12, 134, 196, 16, [(0, 14), (-2, 32)])
    tower(bx + 34, 12, 128, 196, 18, [(1, 12), (-1, 30)])
    tower(bx - 8, 22, 100, 196, 32, [(-4, 14), (3, 26), (0, 42), (-5, 46)])
    tower(bx + 12, 10, 124, 196, 14, [(0, 10)])
    tower(bx - 24, 8, 146, 196, 10, [(0, 8)], flag=False)
    for (x, y, r) in ((bx - 8, 112, 4), (bx - 4, 142, 3)): glow(img, x, y, r, P['glow'][0], P['glow'][1], 0.55)
    fog(img, 214, 12, P['fogs'][1], rng, strength=0.95, seed=4)
    S('castle', img)
    # ----- dolina z wioską Hollowmere, rzeką i lampionami
    for y in range(216, 270): rect(img, 0, y, W - 1, y, P['vgnd'])
    rv = [hx(c) for c in P['river']]
    for y in range(228, 262):
        cxr = 236 + 42 * math.sin(y * 0.09) + (y - 228) * 0.3; hw = 6 + (y - 228) * 0.85
        for x in range(int(cxr - hw), int(cxr + hw)):
            c = rv[0]
            if (x * 3 + y * 5) % 11 < 2 and y % 2 == 0: c = rv[1]
            px(img, x, y, c)
    for i, hx0 in enumerate([164, 181, 200, 220, 252, 270, 289, 306]):
        yy = 224 + rng.randrange(-5, 5); ww = rng.randrange(10, 17); hh = rng.randrange(7, 12)
        wall, wl, roof = [hx(c) for c in P['house']]
        rect(img, hx0, yy, hx0 + ww, yy + hh, wall); rect(img, hx0, yy, hx0, yy + hh, wl)
        tri(img, hx0 + ww // 2, yy, ww // 2 + 3, 8, roof); px(img, hx0 + ww // 2 - 2, yy - 6, wl)
        glow(img, hx0 + 3, yy + 4, 4, P['glow'][0], P['glow'][1], 0.7); rect(img, hx0 + 3, yy + 3, hx0 + 4, yy + 5, P['glow'][0])
        if i % 2 == 0: rect(img, hx0 + ww - 4, yy + 4, hx0 + ww - 3, yy + 5, P['glow'][1])
        if i % 3 == 0:
            for k in range(9): px(img, hx0 + ww - 3 + (k // 3), yy - 8 - k * 2, P['fogs'][0] if k % 2 else P['fogs'][1])
        if i % 2 == 1:  # lampion przy domu
            rect(img, hx0 - 3, yy + 6, hx0 - 3, yy + 10, '#201830'); glow(img, hx0 - 3, yy + 5, 3, P['glow'][0], P['glow'][1], 0.8)
    # kaplica ze strzelistą wieżą
    wall, wl, roof = [hx(c) for c in P['house']]
    rect(img, 232, 214, 240, 236, wall); rect(img, 232, 214, 232, 236, wl); tri(img, 236, 214, 7, 16, roof)
    for k in range(5): px(img, 236, 197 - k, roof)
    glow(img, 236, 222, 4, P['glow'][0], P['glow'][1], 0.9); rect(img, 235, 221, 236, 225, P['glow'][0])
    fog(img, 244, 8, P['fogs'][2], rng, strength=0.7, seed=2)
    S('valley', img)
    # ----- sosny
    def pine2(cx, base, h, body, edge, rimc, mid, rng):
        body, edge, rimc, mid = hx(body), hx(edge), hx(rimc), hx(mid)
        n = max(4, h // 8); top = base - h
        rect(img, cx - 1, base - h // 6, cx, base, edge)
        for i in range(n):
            y0 = top + int(i * (h * 0.94) / n); y1 = top + int((i + 1.55) * (h * 0.94) / n)
            wmax = 2 + int((i + 1) / n * h * 0.34)
            for y in range(y0, min(y1, base) + 1):
                t = (y - y0) / max(1, y1 - y0); hw = int(wmax * (0.25 + 0.75 * t))
                if t > 0.85: hw -= rng.randrange(0, 3) + (1 if (y + cx) % 2 else 0)
                for x in range(cx - hw, cx + hw + 1):
                    if 0 <= x < W and 0 <= y < H:
                        c = body
                        if x < cx - hw * 0.1 and t < 0.55 and BAYER[y % 4, x % 4] > 0.45 + 0.4 * (x - (cx - hw)) / max(1, hw): c = mid
                        if x > cx + hw * 0.4 and t > 0.4: c = edge
                        img[y, x] = c
                if hw > 1: px(img, cx - hw, y, rimc)
            for k in range(-wmax, wmax + 1, 3): px(img, cx + k, min(y1, base) + rng.randrange(0, 2), body)
        for y in range(top - 3, top + 2): px(img, cx, y, body)
    pb = P['pine_b']
    for cx in range(-10, W + 10, 12):
        if 150 < cx < 320 and cx % 2 == 0: continue
        pine2(cx + rng.randrange(-4, 5), 252 + rng.randrange(0, 4), 44 + rng.randrange(0, 22), pb[0], pb[1], pb[2], pb[2], rng)
    fog(img, 252, 14, P['fogs'][2], rng, strength=1.0, seed=6)
    S('pines_b', img)
    pf = P['pine_f']
    for cx, hh in ((22, 160), (62, 122), (102, 94), (-8, 130), (142, 66), (338, 70), (384, 112), (444, 134), (480, 164), (414, 90)):
        pine2(cx, 266, hh, pf[0], pf[1], pf[2], pf[2], rng)
    for y in range(256, 270): rect(img, 0, y, W - 1, y, P['ground'])
    for x in range(0, W, 2): rect(img, x, 252 - rng.randrange(0, 5), x, 256, P['ground'])
    S('pines_f', img)
    if snap: return img
    for _ in range(80):
        x = rng.randrange(W); y = rng.randrange(160, 262)
        c = rng.choice(P['fly']); glow(img, x, y, 2, c, P['fly'][2], 0.5)
    # ----- winieta
    for y in range(H):
        for x in range(W):
            e = max(0, (abs(x - W / 2) / (W / 2)) ** 3 * 0.6 + (y / H) ** 6 * 0.5)
            if e > BAYER[y % 4, x % 4] * 0.8 + 0.1: img[y, x] = (img[y, x] * P['vig']).astype(np.uint8)
    return img


# ============================================================ LOGA
def _shade(img, a, ramp_top, ramp_bot):
    ys, xs = np.where(a); y0, y1 = ys.min(), ys.max(); x0, x1 = xs.min(), xs.max()
    out = img.copy(); ol = a.copy()
    for _ in range(2):
        n = ol.copy(); n[1:] |= ol[:-1]; n[:-1] |= ol[1:]; n[:, 1:] |= ol[:, :-1]; n[:, :-1] |= ol[:, 1:]; ol = n
    sh = np.zeros_like(ol); sh[3:, 2:] = ol[:-3, :-2]
    out[sh & ~ol] = hx('#0c0814'); out[ol & ~a] = hx('#1c0e14')
    stops = [(0.0, ramp_top[0]), (0.34, ramp_top[1]), (0.5, ramp_top[2]), (0.52, ramp_bot[0]), (0.78, ramp_bot[1]), (1.0, ramp_bot[2])]
    # gradient względem wysokości liter (nie całej maski), żeby medalion i łuk nie rozciągały go
    for y in range(y0, y1 + 1):
        t = min(1, max(0, (y - LOGO_TOP) / max(1, LOGO_BASE - LOGO_TOP)))
        col = hx(stops[0][1])
        for st, c in stops:
            if t >= st: col = hx(c)
        out[y][a[y]] = col
    up = np.zeros_like(a); up[1:] = a[:-1]; lf = np.zeros_like(a); lf[:, 1:] = a[:, :-1]
    dn = np.zeros_like(a); dn[:-1] = a[1:]; rt = np.zeros_like(a); rt[:, :-1] = a[:, 1:]
    out[a & (~up | ~lf)] = hx('#fff4d0'); out[a & (~dn | ~rt) & ~(~up | ~lf)] = hx('#7a3a1a')
    return out, (x0, x1, y0, y1)


LOGO_TOP = LOGO_BASE = 0


def logo_v1(img, cy=134):
    """Obecne logo: font + sierpy."""
    global LOGO_TOP, LOGO_BASE
    font = ImageFont.truetype(FONT, 70)
    m = Image.new('L', (W, H), 0); d = ImageDraw.Draw(m)
    text = 'VAELDOR'; tr = 2
    wd = [d.textlength(ch, font=font) for ch in text]; tw = sum(wd) + tr * 6; x = (W - tw) / 2
    for ch, w_ in zip(text, wd): d.text((x, cy), ch, font=font, fill=255, anchor='ls'); x += w_ + tr
    a = np.array(m) > 110; ys, xs = np.where(a); LOGO_TOP, LOGO_BASE = ys.min(), ys.max()
    out, (x0, x1, y0, y1) = _shade(img, a, ('#ffffff', '#ffe6b0', '#ffd28a'), ('#ec9a48', '#c4601e', '#8a3a14'))
    for fl, hxp in ((-1, x0 - 15), (1, x1 + 15)): horn(out, hxp, y0 + 22, fl, ('#fff6d8', '#e8c890', '#b08a58', '#6a4a30'))
    ornament_line(out, y1 + 12, x0 - 6, x1 + 6, '#c4803a', '#7a4a2a')
    return out


def logo_v2(img, cy=134, bow=True):
    """Nowe logo: D = łuk (cięciwa + wygięte ramię z owiniętym chwytem), O = medalion z klejnotem i uchem."""
    global LOGO_TOP, LOGO_BASE
    font = ImageFont.truetype(FONT, 70)
    m = Image.new('L', (W, H), 0); d = ImageDraw.Draw(m)
    text = 'VAELDOR'; tr = 2
    wd = [d.textlength(ch, font=font) for ch in text]; tw = sum(wd) + tr * 6; x = (W - tw) / 2
    pos = {}
    for i, (ch, w_) in enumerate(zip(text, wd)):
        pos[i] = (x, w_)
        if ch not in ('DO' if bow else 'O'): d.text((x, cy), ch, font=font, fill=255, anchor='ls')
        x += w_ + tr
    a = np.array(m) > 110; ys, xs = np.where(a); top, base = ys.min(), ys.max()
    LOGO_TOP, LOGO_BASE = top, base
    mid = (top + base) / 2; hgt = base - top
    if bow:
        # ---- D: łuk
        xl, wdD = pos[4]; xl = int(xl); xr = int(xl + wdD) - 1
        stx = xl + 3
        for y in range(top - 3, base + 4):
            a[y, stx:stx + 3] = True                                  # cięciwa 3 px
        for i in range(0, 200):
            t = -1.06 + 2.12 * i / 199
            yy = mid + t * hgt / 2
            xx = stx + 2 + (xr - stx - 6) * (1 - abs(t) ** 2.3) + (3 * (abs(t) - 1) * 6 if abs(t) > 1 else 0)
            th = 1.6 + 3.6 * (1 - abs(t) ** 1.6)
            for dy in range(-4, 5):
                for dx in range(-5, 6):
                    if dx * dx + dy * dy <= th * th: a[int(yy) + dy, int(xx) + dx] = True
        # zaczepy cięciwy (nakładki na końcach łuku)
        for sy in (top - 3, base + 3):
            a[sy - 1:sy + 2, stx - 2:stx + 6] = True
    # ---- O: medalion
    ox, wO = pos[5]; ocx = int(ox + wO / 2); ocy = int(mid); R = int(hgt / 2 + 4)
    yy_, xx_ = np.ogrid[:H, :W]
    a |= (xx_ - ocx) ** 2 + (yy_ - ocy) ** 2 <= R * R
    # ucho medalionu
    uy = ocy - R - 4
    ring = ((xx_ - ocx) ** 2 + (yy_ - uy) ** 2 <= 16) & ((xx_ - ocx) ** 2 + (yy_ - uy) ** 2 >= 4)
    a |= ring
    ys2, xs2 = np.where(a); LOGO_TOP_ = ys2.min()
    out, (x0, x1, y0, y1) = _shade(img, a, ('#ffffff', '#ffe6b0', '#ffd28a'), ('#ec9a48', '#c4601e', '#8a3a14'))
    # ---- wnętrze medalionu: granatowe z blaskiem, runa-gwiazda, kontur wewnętrzny
    ri = R - 6
    for y in range(ocy - ri - 1, ocy + ri + 2):
        for x in range(ocx - ri - 1, ocx + ri + 2):
            dd = math.hypot(x - ocx, y - ocy)
            if dd <= ri:
                t = dd / ri
                c = '#1a1438' if t > 0.8 else '#2a2060' if t > 0.55 else '#3a3484' if t > 0.3 else '#5a50b0'
                if abs(t - 0.55) < 0.06 and (x + y) % 2 == 0: c = '#2a2060' if t > 0.55 else '#3a3484'
                px(out, x, y, c)
            elif dd <= ri + 1.2:
                px(out, x, y, '#4a2410' if (x - ocx) + (y - ocy) > 0 else '#2a1408')
    # klejnot-gwiazda w środku (czterokątna iskra) + 4 małe punkty
    for k in range(-6, 7):
        w_ = max(0, 2 - abs(k) // 2)
        for j in range(-w_, w_ + 1):
            px(out, ocx + k, ocy + j, '#ffe49a' if abs(k) < 4 else '#d89a30'); px(out, ocx + j, ocy + k, '#ffe49a' if abs(k) < 4 else '#d89a30')
    px(out, ocx, ocy, '#ffffff'); px(out, ocx - 1, ocy - 1, '#ffffff')
    for (dx, dy) in ((-8, -8), (8, -8), (-8, 8), (8, 8)):
        if math.hypot(dx, dy) < ri - 1: px(out, ocx + dx, ocy + dy, '#a8a0f0')
    # wypukłość: jasny łuk przy górnej-lewej krawędzi pierścienia, ciemny przy dolnej-prawej
    for ang in range(0, 360, 3):
        r_ = R - 1; x = int(ocx + r_ * math.cos(math.radians(ang))); y = int(ocy + r_ * math.sin(math.radians(ang)))
        px(out, x, y, '#fff4d0' if 180 < ang < 290 else '#7a3a1a' if (ang < 90 or ang > 340) else tuple(out[y, x]))
    if bow:
        # ---- chwyt łuku: owinięte skórzane pasy w środku
        gx = int(stx + 2 + (xr - stx - 6)) - 1
        for y in range(int(mid) - 8, int(mid) + 9):
            for x in range(gx - 4, gx + 6):
                if a[y, x]:
                    px(out, x, y, '#5a2e18' if (y // 2) % 2 == 0 else '#8a5230')
        for y in range(int(mid) - 8, int(mid) + 9): px(out, gx - 4, y, '#b88050') if a[y, gx - 4] else None
        # ostrze strzały na cięciwie? zostaw: lekki odblask na cięciwie
        for y in range(top - 2, base + 3, 4): px(out, stx + 1, y, '#fffbe8')
    ornament_line(out, y1 + 12, x0 + 2, x1 - 2, '#c4803a', '#7a4a2a')
    return out


def export_layers(out, logo_fn=None):
    """Noc: warstwy RGBA (różnica kolejnych migawek) + logo + dane (gwiazdy, okna) do assets/title/."""
    import json, os
    os.makedirs(out, exist_ok=True)
    frames = {}; order = []
    def snap(n, im): order.append(n); frames[n] = im.copy()
    make_scene(NIGHT, 'night', snap=snap)
    prev = None
    for n in order:
        fr = frames[n]
        rgba = np.zeros((H, W, 4), np.uint8)
        if prev is None: rgba[..., :3] = fr; rgba[..., 3] = 255
        else:
            ch = (fr != prev).any(axis=2); rgba[..., :3] = fr; rgba[..., 3] = np.where(ch, 255, 0)
        Image.fromarray(rgba).save(f'{out}/{n}.png'); prev = fr
    lg = logo_v1(prev)
    ch = (lg != prev).any(axis=2); rgba = np.zeros((H, W, 4), np.uint8); rgba[..., :3] = lg; rgba[..., 3] = np.where(ch, 255, 0)
    Image.fromarray(rgba).save(f'{out}/logo.png')
    lm = logo_v2(prev, bow=False); ch2 = (lm != prev).any(axis=2); r2 = np.zeros((H, W, 4), np.uint8); r2[..., :3] = lm; r2[..., 3] = np.where(ch2, 255, 0)
    Image.fromarray(r2).save(f'{out}/logo_med.png')
    ys2 = np.where(ch2.any(axis=1))[0]
    lb = logo_v2(prev, bow=True); ch3 = (lb != prev).any(axis=2); r3 = np.zeros((H, W, 4), np.uint8); r3[..., :3] = lb; r3[..., 3] = np.where(ch3, 255, 0)
    Image.fromarray(r3).save(f'{out}/logo_bow.png'); ys3 = np.where(ch3.any(axis=1))[0]
    Image.fromarray(lm).resize((W * 3, H * 3), Image.NEAREST).save(f'{out}/_med_preview.png')
    ys = np.where(ch.any(axis=1))[0]
    json.dump({'order': order, 'stars': STARS, 'windows': WIN, 'logo': [int(ys.min()), int(ys.max())], 'logo_med': [int(ys2.min()), int(ys2.max())], 'logo_bow': [int(ys3.min()), int(ys3.max())], 'palette': list(NIGHT['star_cols']),
               'fog': list(NIGHT['fogs']), 'fly': list(NIGHT['fly']), 'glow': list(NIGHT['glow'])}, open(f'{out}/title.json', 'w'))
    Image.fromarray(prev).save(f'{out}/_preview.png')


if __name__ == '__main__':
    if len(sys.argv) > 2 and sys.argv[1] == 'export':
        export_layers(sys.argv[2]); print('export ok'); sys.exit()
    o = sys.argv[1] if len(sys.argv) > 1 else '.'
    for name, P in (('noc', NIGHT), ('zachod', SUNSET)):
        bg = make_scene(P, 'night' if name == 'noc' else 'sunset')
        save(bg, f'{o}/bg_{name}.png')
        save(logo_v1(bg), f'{o}/tytul_{name}_logo1.png'); save(logo_v2(bg), f'{o}/tytul_{name}_logo2.png')
    print('ok')
