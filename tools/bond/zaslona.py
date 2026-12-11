# Koncept: bestie naznaczone Zasłoną (gęstość pikseli jak bohater). python3 tools/bond/zaslona.py -> concept/wiez/zaslona_*.png
import numpy as np, os, sys, random, base64
from PIL import Image
ROOT = os.path.join(os.path.dirname(__file__), '..', '..'); OUT = os.path.join(ROOT, 'concept', 'wiez')
def hexc(h): return tuple(int(h[i:i+2], 16) for i in (1, 3, 5))
def H(*a):
    return [hexc(x) for x in a]
class Spr:
    def __init__(s, W, Hh): s.W, s.H = W, Hh; s.id = np.zeros((Hh, W), int); s.parts = [None]
    def mask(s, kind, *a):
        m = np.zeros((s.H, s.W), bool); yy, xx = np.mgrid[0:s.H, 0:s.W]
        if kind == 'e': cx, cy, rx, ry = a; m = ((xx + .5 - cx) / rx) ** 2 + ((yy + .5 - cy) / ry) ** 2 <= 1
        else:
            from PIL import ImageDraw
            im = Image.new('L', (s.W, s.H), 0); ImageDraw.Draw(im).polygon([(x, y) for x, y in a[0]], fill=255); m = np.array(im) > 0
        return m
    def add(s, kind, ramp, *a, far=False, flat=False):
        m = s.mask(kind, *a); s.parts.append((ramp, far, flat)); s.id[m] = len(s.parts) - 1
    def e(s, ramp, cx, cy, rx, ry, **k): s.add('e', ramp, cx, cy, rx, ry, **k)
    def p(s, ramp, pts, **k): s.add('p', ramp, pts, **k)
    def render(s, outline='#07050b', seed=3, glowpx=None):
        rnd = random.Random(seed); img = np.zeros((s.H, s.W, 4), np.uint8); id = s.id
        gm = np.zeros_like(id)
        for y in range(s.H):
            for x in range(s.W):
                i = id[y, x]
                if i: r, far, flat = s.parts[i]; gm[y, x] = (hash(id_(r)) % 997) * 4 + (1 if far else 0) + (2 if flat else 0) + 1
        pad = np.pad(gm, 1); ys, xs = np.nonzero(id); y0, y1 = ys.min(), ys.max()
        for y in range(s.H):
            for x in range(s.W):
                i = id[y, x]
                if not i: continue
                ramp, far, flat = s.parts[i]; g = gm[y, x]
                nu, nl, nd, nr = pad[y, x + 1], pad[y + 1, x], pad[y + 2, x + 1], pad[y + 1, x + 2]
                fy = (y - y0) / max(1, y1 - y0)
                if flat: t = 1 + ((x * 5 + y * 11) % 3 == 0)
                else:
                    t = 2 if fy < .5 else 1
                    if fy > .78: t = 0 if (x + y) % 3 else 1
                    if (x * 7 + y * 13) % 5 == 0: t = min(3, t + 1)
                    if (x + y * 3) % 7 == 0: t = max(0, t - 1)
                    if (nu == 0 or nl == 0): t = 3
                    elif nd == 0 or nr == 0: t = 0
                    if far: t = max(0, t - 1)
                img[y, x] = (*ramp[t], 255)
        o = hexc(outline); ids = id > 0; ap = np.pad(ids, 1)
        for y in range(s.H):
            for x in range(s.W):
                if not ids[y, x] and (ap[y, x + 1] or ap[y + 2, x + 1] or ap[y + 1, x] or ap[y + 1, x + 2]): img[y, x] = (*o, 255)
        return img
id_ = id
def put(img, pts, col, a=255):
    H, W = img.shape[:2]
    for x, y in pts:
        x, y = int(round(x)), int(round(y))
        if 0 <= x < W and 0 <= y < H and img[y, x, 3]: img[y, x] = (*hexc(col), a)
def crack(img, path, core, rim, spark=None, star=False, rnd=None):
    pts = []
    for (x0, y0), (x1, y1) in zip(path, path[1:]):
        n = int(max(abs(x1 - x0), abs(y1 - y0), 1))
        for k in range(n + 1): pts.append((x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n))
    for x, y in pts:
        for dx, dy in ((1, 0), (0, 1)): put(img, [(x + dx, y + dy)], rim)
    put(img, pts, core)
    if spark and rnd: put(img, [p for p in pts if rnd.random() < .22], spark)
def void_patch(img, poly, core, stars, rnd, rim=None):
    from PIL import ImageDraw
    im = Image.new('L', (img.shape[1], img.shape[0]), 0); ImageDraw.Draw(im).polygon(poly, fill=255); m = np.array(im) > 0
    m &= img[:, :, 3] > 0
    ys, xs = np.nonzero(m)
    for y, x in zip(ys, xs):
        edge = not (m[max(0,y-1), x] and m[min(m.shape[0]-1,y+1), x] and m[y, max(0,x-1)] and m[y, min(m.shape[1]-1,x+1)])
        c = hexc(core[0] if (y - ys.min()) < (ys.max() - ys.min()) * .5 else core[1]); img[y, x] = (*c, 255)
        if edge and rim: img[y, x] = (*hexc(rim), 255)
        elif rnd.random() < .09: img[y, x] = (*hexc(rnd.choice(stars)), 255)
def wolf(k=1.0, big=False, seed=1):
    rnd = random.Random(seed); W = int(46 * k) + (14 if big else 2); Hh = int(32 * k) + (16 if big else 2); ox, oy = (6 if big else 1), (12 if big else 1)
    S = Spr(W, Hh); f = lambda x, y: (ox + x * k, oy + y * k); F = lambda pts: [f(x, y) for x, y in pts]
    fur = H('#120f14', '#262027', '#403840', '#6a5e66'); pale = H('#241e24', '#4a4048', '#6e626a', '#9a8e94'); bone = H('#2a2620', '#524a3e', '#8a7e68', '#cfc4a8')
    # ogon, kończyny dalsze
    S.p(fur, F([(8, 15), (3, 16), (0.5, 21), (2, 23), (5, 20), (9, 18)]))
    S.p(fur, F([(21.6, 18), (25.4, 18), (24.8, 24), (25.6, 28), (22, 28), (22.6, 24)]), far=True); S.p(fur, F([(10, 18), (14, 19), (13.4, 24), (14.4, 28), (11, 28), (11.6, 25)]), far=True)
    S.e(fur, *f(18, 15), 10 * k, 5 * k); S.e(fur, *f(27, 15.5), 5 * k, 5.2 * k); S.e(fur, *f(11, 17), 5 * k, 5 * k); S.e(pale, *f(19, 19.5), 7 * k, 1.8 * k, flat=True)
    S.p(fur, F([(7, 18), (12.4, 19), (11, 23.4), (12.6, 26.4), (14.4, 28), (8.6, 28), (9.4, 26), (8, 23)])); S.p(fur, F([(25, 18), (29.4, 18), (28.4, 24), (29, 26.6), (31, 28), (24.6, 28), (25.4, 26), (25, 23)]))
    S.p(fur, F([(26, 11), (31, 8), (34, 11.5), (31, 17), (27, 17)]))
    S.e(fur, *f(34, 10.5), 4.4 * k, 3.5 * k); S.e(pale, *f(39.2, 12), 3.2 * k, 1.8 * k, flat=True)
    S.p(fur, F([(31, 8), (31, 2.4), (34.4, 7)])); S.p(fur, F([(34, 7), (36.6, 2.8), (37.4, 8.4)]))
    if big:   # grzywa ze szczecin i połamane rogi z kości
        S.p(fur, F([(12, 11), (14, 5), (16, 10), (18, 3.5), (20, 9.5), (22, 4), (24, 10), (27, 6), (28, 12)]))
        S.p(bone, F([(32, 7), (29, 1), (26, -3), (25, -1), (27.4, 3.4), (26, 4.4), (29, 6.6)]), flat=False); S.p(bone, F([(35.6, 6.4), (37.6, 0), (40.6, -3.6), (41.4, -2), (39, 2.6), (40.8, 3.6), (37.6, 7.4)]))
    img = S.render(seed=seed)
    crack(img, [(ox + a * k, oy + b * k) for a, b in [(15, 11), (16.5, 13.5), (15.5, 15), (18, 17.5), (17.6, 19.4)]], '#0d0516', '#4a2a78', '#a890e0' if big else None, rnd=rnd)
    crack(img, [(ox + a * k, oy + b * k) for a, b in [(10, 13), (12, 15), (11, 17.4)]], '#0d0516', '#4a2a78')
    crack(img, [(ox + a * k, oy + b * k) for a, b in [(31, 10.4), (32.4, 11.6), (31.6, 13)]], '#0d0516', '#4a2a78')
    if big:
        void_patch(img, [(ox + a * k, oy + b * k) for a, b in [(19, 10.4), (24, 11), (25.4, 14), (23, 17.6), (20.4, 15.6), (18.6, 13)]], ['#0b0616', '#160c2a'], ['#d8d0ff', '#8a70d0', '#ffffff'], rnd, rim='#5a3a98')
        crack(img, [(ox + a * k, oy + b * k) for a, b in [(8, 12.4), (10, 14.4), (9.6, 17), (11.6, 19)]], '#0d0516', '#5a3a98', '#d8d0ff', rnd=rnd)
    ex, ey = ox + 36 * k, oy + 9.2 * k
    put(img, [(ex, ey), (ex + 1, ey)], '#cbb8ff'); put(img, [(ex - 1, ey), (ex + 2, ey)], '#6a4aa8', 255) if big else None
    put(img, [(ox + 42.2 * k, oy + 11.6 * k)], '#05030a')
    return img
def owl(k=1.0, big=False, seed=5):
    rnd = random.Random(seed); W = int(26 * k) + (28 if big else 2); Hh = int(32 * k) + (14 if big else 2); ox, oy = (14 if big else 1), (6 if big else 1)
    S = Spr(W, Hh); f = lambda x, y: (ox + x * k, oy + y * k); F = lambda pts: [f(x, y) for x, y in pts]
    pl = H('#14111a', '#2a2530', '#46404e', '#766c80'); lt = H('#2a2430', '#544a5c', '#7c7088', '#b0a4bc'); bone = H('#2a2620', '#524a3e', '#8a7e68', '#cfc4a8')
    if big:   # rozpostarte skrzydła z postrzępionymi lotkami
        for sg in (-1, 1):
            c = 13
            pts = [(c + sg * 5, 14), (c + sg * 12, 9), (c + sg * 21, 11), (c + sg * 25, 16), (c + sg * 22, 17.4), (c + sg * 24.4, 21), (c + sg * 19.6, 20.6), (c + sg * 20, 25), (c + sg * 15.6, 22.4), (c + sg * 14, 26.4), (c + sg * 10, 21), (c + sg * 5, 20)]
            S.p(pl, F(pts), far=False)
    S.p(pl, F([(9, 24), (8, 30), (10.4, 30), (11, 25)]), far=True); S.p(pl, F([(15, 24), (16, 30), (13.6, 30), (13, 25)]), far=True)
    S.e(pl, *f(13, 19), 6.4 * k, 8 * k); S.e(lt, *f(13, 21), 3.8 * k, 5 * k, flat=True)
    S.e(pl, *f(13, 9), 6.4 * k, 5.4 * k); S.p(pl, F([(7.6, 6), (6.6, 0.4), (10.6, 4.4)])); S.p(pl, F([(18.4, 6), (19.4, 0.4), (15.4, 4.4)]))
    S.e(lt, *f(10.4, 9.4), 2.7 * k, 2.8 * k, flat=True); S.e(lt, *f(15.6, 9.4), 2.7 * k, 2.8 * k, flat=True)
    S.p(bone, F([(13, 11.6), (14.4, 13), (13, 14.8), (11.6, 13)]), flat=False)
    img = S.render(seed=seed)
    cx = ox + 13 * k
    crack(img, [(cx + a * k, oy + b * k) for a, b in [(0.4, 14), (-0.8, 16.6), (0.6, 19), (-0.6, 21.6), (0.4, 24)]], '#0d0516', '#4a2a78', '#c8c0ff' if big else None, rnd=rnd)
    crack(img, [(ox + a * k, oy + b * k) for a, b in [(7.6, 6.4), (8.6, 8), (8, 9.6)]], '#0d0516', '#4a2a78')
    if big:
        for sg in (-1, 1):
            void_patch(img, [(ox + (13 + sg * a) * k, oy + b * k) for a, b in [(10, 12.4), (14.6, 11.6), (17, 14), (14.4, 17.4), (11.6, 16)]], ['#0b0616', '#160c2a'], ['#d8d0ff', '#8a70d0', '#ffffff'], rnd, rim='#5a3a98')
    if big:
        for sg in (-1, 1):
            for dy, ln in ((10, 17), (13, 20), (16, 22), (19, 21)):
                for t in range(4, ln):
                    put(img, [(ox + (13 + sg * (5 + t)) * k, oy + (dy + t * .22) * k)], '#0c0a12') if t % 4 else None
    ey = oy + 9.4 * k
    put(img, [(ox + 10.4 * k, ey), (ox + 10.4 * k + 1, ey)], '#cbb8ff'); put(img, [(ox + 15.6 * k, ey), (ox + 15.6 * k + 1, ey)], '#6a4aa8' if not big else '#cbb8ff')
    return img
def shard(rnd, n):
    im = np.zeros((6, 5, 4), np.uint8)
    return im
def paste(bg, spr, cx, fy, S=3, shadow=True, lift=0):
    h, w = spr.shape[:2]; x0 = int(cx * S - w * S / 2); y0 = int((fy - h) * S - lift * S)
    up = np.kron(spr, np.ones((S, S, 1), np.uint8))
    if shadow:
        sh = Image.new('RGBA', (int(w * S * .9), int(5 * S)), (0, 0, 0, 0)); a = np.zeros((int(5 * S), int(w * S * .9)), np.uint8)
        yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]; a[(((xx - a.shape[1] / 2) / (a.shape[1] / 2)) ** 2 + ((yy - a.shape[0] / 2) / (a.shape[0] / 2)) ** 2) <= 1] = 110
        sx, sy = int(cx * S - a.shape[1] / 2), int(fy * S - a.shape[0] / 2)
        reg = bg[sy:sy + a.shape[0], sx:sx + a.shape[1], :3].astype(float); al = (a / 255.)[..., None]; bg[sy:sy + a.shape[0], sx:sx + a.shape[1], :3] = (reg * (1 - al)).astype(np.uint8)
    for y in range(up.shape[0]):
        for x in range(up.shape[1]):
            if up[y, x, 3] and 0 <= y0 + y < bg.shape[0] and 0 <= x0 + x < bg.shape[1]: bg[y0 + y, x0 + x, :3] = up[y, x, :3]
def main():
    bgi = np.array(Image.open(os.path.join(ROOT, 'concept', 'Hollowmere_noc.png')).convert('RGB'))
    S = 3; X0, Y0, CW, CH = 300, 390, 480, 330   # kadr 160x110 pikseli gry
    hero = bgi[480:600, 700:790].copy()
    def scene(wolfs, owls, ow_lift, name):
        bg = bgi[Y0:Y0 + CH, X0:X0 + CW].copy()
        for spr, cx, fy, lift in wolfs + owls: paste(bg, spr, cx, fy, S, lift=lift)
        return bg
    cur = np.array(Image.open(os.path.join(OUT, 'obecne_1x.png')).convert('RGBA')) if os.path.exists(os.path.join(OUT, 'obecne_1x.png')) else None
    wA, oA, wB, oB = wolf(1.0, False), owl(1.0, False), wolf(1.55, True), owl(1.5, True)
    panels = []
    for lab, ws, os_ in (('cur', None, None), ('A', (wA, 100, 68), (oA, 55, 69, 4)), ('B', (wB, 98, 70), (oB, 44, 68, 18))):
        bg = bgi[Y0:Y0 + CH, X0:X0 + CW].copy()
        if lab == 'cur':
            if cur is not None:
                for nm, cx, fy, lift in (('predator', 98, 74, 0), ('scout', 50, 76, 10)):
                    pass
        else:
            paste(bg, ws[0], ws[1], ws[2], S); paste(bg, os_[0], os_[1], os_[2], S, lift=os_[3])
        panels.append(bg)
    return panels, wA, oA, wB, oB
def bbox(im):
    a = im[:, :, 3] > 0; ys, xs = np.nonzero(a); return im[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
def composite():
    from PIL import ImageDraw
    bgi = np.array(Image.open(os.path.join(ROOT, 'concept', 'Hollowmere_noc.png')).convert('RGB')); S = 3; X0, Y0, CW, CH = 300, 336, 480, 384
    cp = bbox(np.array(Image.open(os.path.join(OUT, 'obecne_predator.png')).convert('RGBA'))); co = bbox(np.array(Image.open(os.path.join(OUT, 'obecne_scout.png')).convert('RGBA')))
    cfg = [('OBECNE', (cp, 98, 86, 0), (co, 46, 88, 10)), ('A: MŁODE, DZIKIE (Znamię)', (wolf(1.0, False), 100, 86, 0), (owl(1.0, False), 50, 87, 5)), ('B: LEGENDARNE (nagroda za więź)', (wolf(1.55, True), 96, 89, 0), (owl(1.5, True), 40, 87, 14))]
    pan = []
    for lab, w, o in cfg:
        bg = bgi[Y0:Y0 + CH, X0:X0 + CW].copy()
        paste(bg, w[0], w[1], w[2], S); paste(bg, o[0], o[1], o[2], S, lift=o[3]); pan.append(bg)
    from PIL import ImageFont
    ft = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf', 15); sheet = Image.new('RGB', (CW * 3 + 40, CH + 40), (14, 12, 20)); d = ImageDraw.Draw(sheet)
    for i, (pn, c) in enumerate(zip(pan, cfg)):
        sheet.paste(Image.fromarray(pn), (i * (CW + 20), 36)); d.text((i * (CW + 20) + 8, 10), c[0], fill=(230, 220, 200), font=ft)
    sheet.save(os.path.join(OUT, 'zaslona_porownanie.png'))
    z = []
    for sp in (wolf(1.0, False), wolf(1.55, True), owl(1.0, False), owl(1.5, True)): z.append(Image.fromarray(sp).resize((sp.shape[1] * 6, sp.shape[0] * 6), Image.NEAREST))
    Wd = sum(i.width for i in z) + 20 * 5; Hd = max(i.height for i in z) + 40; zz = Image.new('RGB', (Wd, Hd), (30, 26, 38)); x = 20
    for im in z: zz.paste(im, (x, 20), im); x += im.width + 20
    zz.save(os.path.join(OUT, 'zaslona_zblizenie.png'))
if __name__ == '__main__':
    panels, wA, oA, wB, oB = main()
    for nm, im in (('wolfA', wA), ('owlA', oA), ('wolfB', wB), ('owlB', oB)): Image.fromarray(im).save(os.path.join(OUT, f'z_{nm}.png'))
    for i, p in enumerate(panels): Image.fromarray(p).save(os.path.join(OUT, f'z_panel{i}.png'))
    composite(); print('ok', wA.shape, wB.shape, oA.shape, oB.shape)
