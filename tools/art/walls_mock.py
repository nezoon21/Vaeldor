"""Makiety koncepcji muru: brama polnocna dzien (otwarta) i noc (zamknieta, straznik, pochodnie) + warianty.
Uruchom z tools/art: python3 walls_mock.py A|B wyjscie.png"""
import json, os, random, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import layout_plan as LP
import walls_a, walls_b, wallkit as K
from epic import E

ROOT = LP.ROOT
GU = json.load(open(os.path.join(ROOT, 'assets/manifest.json')))['npcs']['guard']
GIMG = Image.open(os.path.join(ROOT, 'assets', GU['image'])).convert('RGBA')
def guard(dx=0, dy=0, flip=False):
    im = GIMG.crop((0, 0, 24, 40)) if dy == 0 else GIMG.crop((48, 0, 72, 40))
    return im.transpose(Image.FLIP_LEFT_RIGHT) if flip else im
F2 = ImageFont.truetype('/System/Library/Fonts/Supplemental/Georgia.ttf', 13)

def A(arr): return Image.fromarray(arr)

def scene(mod, night, W=352, Hh=240, seed=3):
    rnd = random.Random(seed)
    gx = W // 2
    gy = 120                      # stopy muru
    img = LP.ground(W, Hh, lambda x, y: abs(x - gx) < 24)
    P = mod.PIECES
    pre = 'a_' if mod is walls_a else 'b_'
    layers = []   # (sortY, fn, emissive?)
    lights = []   # (x,y,r,strength)
    def put_im(im, x, y, fx=None, fy=None, key=None):
        fx = im.width // 2 if fx is None else fx
        fy = im.height if fy is None else fy
        layers.append((y if key is None else key, lambda g, im=im, x=x, y=y, fx=fx, fy=fy: g.alpha_composite(im, (round(x - fx), round(y - fy)))))
    def shadow_(x, y, w, h):
        def f(g):
            sh = Image.new('RGBA', g.size, (0, 0, 0, 0)); ImageDraw.Draw(sh).ellipse((x - w, y - h, x + w, y + h), fill=(20, 18, 40, 70)); g.alpha_composite(sh)
        layers.append((y - 100, f))
    # mur po obu stronach bramy
    var_seq = [0, 1, 0, 2, 3, 0, 1, 4, 0, 2, 0, 3]
    xs = list(range(8, gx - 64, 16)) + list(range(gx + 64 + 8, W, 16))
    for i, x in enumerate(xs):
        v = [0, 0, 1, 0, 2, 3, 0, 4, 1, 0][(i * 7 + 3) % 10]
        put_im(A(P[f'{pre}wall{v}']()), x, gy, 8, 56 if mod is walls_a else 64)
    # wieze na krancach
    tw = A(P[f'{pre}tower']())
    put_im(tw, 8, gy + 6, 22, 104)
    put_im(tw, W - 8, gy + 6, 22, 104)
    gate = A(P[f'{pre}gate']())
    door = A(P[f'{pre}doors_closed' if night else f'{pre}doors_open']())
    gate.alpha_composite(door) if False else None
    put_im(gate, gx, gy, 64, 112)
    layers.append((gy + 0.5, lambda g: g.alpha_composite(door, (gx - 64, gy - 112))))
    # oswietlenie: pochodnie na filarach, kosze, latarnie
    L = K.LIGHT_SET
    lanes = []
    if mod is walls_a:
        for (sx, sy, nm) in ((gx - 40, gy - 36, 'wall_torch'), (gx + 36, gy - 36, 'wall_torch')):
            put_im(A(L[nm](rnd.randrange(3))), sx, sy + 10, 5, 22, key=gy + 1)
            lights.append((sx, sy - 6, 74, 1.0))
        for sx, nm in ((gx - 80, 'brazier'), (gx + 84, 'brazier')):
            put_im(A(L[nm](rnd.randrange(3))), sx, gy + 30, 10, 30)
            lights.append((sx, gy + 12, 80, 1.1))
        put_im(A(L['post_lantern'](0)), gx - 40, gy + 62, 7, 44); lights.append((gx - 40, gy + 26, 70, 1.0))
    else:
        put_im(A(L['hang_lantern'](0)), gx - 20, gy - 50 + 22, 6, 22, key=gy + 1); lights.append((gx - 20, gy - 40, 76, 1.05))
        put_im(A(L['hang_lantern'](0)), gx + 20, gy - 50 + 22, 6, 22, key=gy + 1); lights.append((gx + 20, gy - 40, 76, 1.05))
        for sx in (gx - 74, gx + 78):
            put_im(A(L['pitch_pot'](rnd.randrange(3))), sx, gy + 34, 8, 34); lights.append((sx, gy + 12, 80, 1.1))
        put_im(A(L['post_lantern'](0)), gx + 40, gy + 62, 7, 44); lights.append((gx + 40, gy + 26, 70, 1.0))
    # swiatla okien wiez / sztandarow
    for lx in (8, W - 8):
        lights.append((lx, gy - 44, 40, 0.5))
    # strazniczy
    def guard_on_wall(x, flip=False):
        g = guard(0, 0, flip)
        if mod is walls_a:
            layers.append((gy - 0.4, lambda im, g=g, x=x: im.alpha_composite(g, (x - 12, gy - 56 + 9 - 40 + 1))))
        else:
            def f(im, g=g, x=x):
                tmp = Image.new('RGBA', im.size, (0, 0, 0, 0))
                tmp.alpha_composite(g, (x - 12, gy - 64 + 10))
                clip = Image.new('L', im.size, 0)
                ImageDraw.Draw(clip).rectangle((x - 5, gy - 64 + 13, x + 4, gy - 64 + 22), fill=255)
                tmp.putalpha(Image.fromarray(np.minimum(np.array(tmp)[..., 3], np.array(clip))))
                im.alpha_composite(tmp)
            layers.append((gy + 0.3, f))
    guard_on_wall(88, False)
    guard_on_wall(gx + 64 + 40, True)
    # strazniczy przy bramie i heros
    gd = guard(0, 0, False)
    def gfoot(x, y, flip=False, key=None):
        g = guard(0, 0, flip)
        shadow_(x, y, 7, 3)
        put_im(g, x, y, 12, 40, key=key)
    gfoot(gx - 46 + 4, gy + 40, False) if False else None
    if night:
        gfoot(gx - 18, gy + 26, False)    # straznik przed zamknieta bramą (wejscie przez niego)
        if True:
            pass
    else:
        gfoot(gx - 52, gy + 22, False)
        gfoot(gx + 52, gy + 22, True)
    # heros wchodzacy
    hero = Image.open(os.path.join(ROOT, 'assets/hero.png')).convert('RGBA').crop((0, 40, 24, 80))
    shadow_(gx + (0 if night else 8), gy + 78, 7, 3)
    put_im(hero, gx + (0 if night else 8), gy + 78, 12, 40)
    # drzewa
    for (tx, ty, nm) in ((22, 24, 'oak1'), (84, 14, 'pine1'), (270, 20, 'oak2'), (330, 34, 'birch1'), (200, 8, 'pine2'), (20, 205, 'oak0'), (330, 210, 'oak3'), (298, 168, 'birch0')):
        im, foot = LP.spr(nm)
        layers.append((ty, lambda g, im=im, foot=foot, tx=tx, ty=ty: g.alpha_composite(im, (tx - foot[0], ty - foot[1]))))
    # beczki i skrzynie (warianty mieszane)
    for (bx, by, nm) in ((gx - 82, gy + 62, 'barrel'), (gx - 70, gy + 66, 'crate'), (gx + 76, gy + 60, 'barrel_stack')):
        if nm in LP.MAN['sprites']:
            im, foot = LP.spr(nm)
            layers.append((by, lambda g, im=im, foot=foot, bx=bx, by=by: g.alpha_composite(im, (bx - foot[0], by - foot[1]))))
    for _, fn in sorted(layers, key=lambda t: t[0]):
        fn(img)
    if not night:
        return img
    # noc
    arr = np.array(img).astype(float)
    base = arr.copy()
    tint = np.array([0.34, 0.42, 0.72])
    L_ = np.zeros(arr.shape[:2])
    yy, xx = np.mgrid[0:arr.shape[0], 0:arr.shape[1]]
    for (lx, ly, r, s) in lights:
        d = np.sqrt((xx - lx) ** 2 + ((yy - ly) * 1.15) ** 2) / r
        L_ += np.clip(1 - d, 0, 1) ** 1.6 * s
    L_ = np.clip(L_, 0, 1.5)
    warm = np.array([1.35, 0.95, 0.55])
    out = base[..., :3] * (tint[None, None, :] * (1 - np.clip(L_, 0, 1)[..., None]) + warm[None, None, :] * L_[..., None] * 0.95)
    # emisja: piksele w kolorach zlota/plomienia zostaja jasne
    gold = [tuple(E['gold'][2][:3]), tuple(E['gold'][3][:3])]
    em = np.zeros(arr.shape[:2], bool)
    for c in gold:
        em |= (np.abs(base[..., :3] - np.array(c)).sum(axis=2) < 6)
    out[em] = base[em][:, :3] * 1.0
    res = np.dstack([np.clip(out, 0, 255), np.full(arr.shape[:2], 255)]).astype(np.uint8)
    return Image.fromarray(res)

def sheet(mod, title, sub):
    pre = 'a_' if mod is walls_a else 'b_'
    d, n = scene(mod, False), scene(mod, True)
    S = 2
    W0 = d.width
    # pasek wariantow
    strip_h = 96
    out = Image.new('RGBA', (W0 * 2 + 30, d.height + strip_h * 1 + 46), (24, 18, 22, 255))
    out.alpha_composite(d, (10, 36)); out.alpha_composite(n, (W0 + 20, 36))
    dr = ImageDraw.Draw(out)
    dr.text((10, 8), title, font=F2, fill=(240, 210, 140)); dr.text((10 + W0 + 10, 8), sub, font=F2, fill=(190, 190, 220))
    y0 = d.height + 46
    P = mod.PIECES
    bg = Image.new('RGBA', (W0, strip_h - 6), (72, 112, 62, 255))
    x = 8
    for i in range(5):
        im = A(P[f'{pre}wall{i}']()); bg.alpha_composite(im, (x, 6)); x += 18
    x += 6
    for nm in ('side0', 'side1'):
        im = A(P[f'{pre}{nm}']()); bg.alpha_composite(im, (x, 6)); x += 18
    x += 10
    for nm, fn in K.LIGHT_SET.items():
        im = A(fn(1)); bg.alpha_composite(im, (x, 6 + 70 - im.height)); x += im.width + 10
    x += 16
    # nocne warianty swiatel (rozswietlone)
    out.alpha_composite(bg, (10, y0))
    # noc: te same swiatla z poswiata
    nb = Image.new('RGBA', (W0, strip_h - 6), (16, 20, 40, 255))
    arr = np.array(nb).astype(float)
    yy, xx = np.mgrid[0:arr.shape[0], 0:arr.shape[1]]
    x = 14
    spots = []
    for nm, fn in K.LIGHT_SET.items():
        im = A(fn(1)); nb.alpha_composite(im, (x, 6 + 70 - im.height)); spots.append((x + im.width / 2, 6 + 70 - im.height + 12)); x += im.width + 26
    arr = np.array(nb).astype(float)
    Lm = np.zeros(arr.shape[:2])
    for (lx, ly) in spots:
        Lm += np.clip(1 - np.sqrt((xx - lx) ** 2 + ((yy - ly) * 1.1) ** 2) / 44, 0, 1) ** 1.6
    arr[..., :3] = np.clip(arr[..., :3] + Lm[..., None] * np.array([150, 90, 30]), 0, 255)
    out.alpha_composite(Image.fromarray(arr.astype(np.uint8)), (10 + W0 + 10, y0))
    return out

if __name__ == '__main__':
    which = sys.argv[1]
    mod = walls_a if which == 'A' else walls_b
    t = ('A: Starozytny kamienny mur' if which == 'A' else 'B: Grod z kamienia i drewna')
    s = sheet(mod, t + ' - dzien, wrota otwarte', 'noc, wrota zamkniete, wejscie przez straznika')
    s = s.resize((s.width * 2, s.height * 2), Image.NEAREST)
    s.save(sys.argv[2]); print(s.size)
