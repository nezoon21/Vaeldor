"""Siedzenie i picie z kufla (24x40): bohater i mieszkancy (te same bryly co hero.py / townsfolk.py).

Szkielet: standardowa poza stojaca jest renderowana do Canvas bez nog i bez rak (filtr `skip`), tulow z glowa
przesuwa sie w dol na siedzisko, a nogi (udo + podudzie + but) i reka z kuflem sa dorysowywane z punktu dloni,
liczonego odwrotna kinematyka dwoch kosci od barku (tak samo jak w hero_attack.py poza dloni wedruje po luku).
Kierunki: right (left = odbicie), down (z przodu, np. lawa), up (plecy, tylko siedzenie).
Animacje: sit (puste rece, 2 klatki oddechu), hold (kufel w dloni, 2 klatki), drink (8 klatek: podniesienie,
lyk, odstawienie). Zakotwiczenie (12, 40) = srodek miednicy nad ziemia: prawy bok - stopy wysuniete w prawo.
Uzycie: from sitting import frames_for -> frames_for(None) = bohater, frames_for('drunk1') = mieszkaniec.
Podglad: python3 sitting.py [plik.png]
"""
import math
import sys
import numpy as np
import hero as HR
from hero import Canvas, ellipsoid, capsule, poly, rect, folds, render, PX, PY, W, H
import townsfolk as TF
from lib import clean_spikes, ramp

# kufel: ciemne klepki z mosieznym obreczem, piana; chwyt = pastelowy "skorzany" uchwyt
MUG_MATS = {
    'mug':  (ramp('#1c120f', '#3a2418', '#5a3a24', '#7c5232', '#a06c40'), 1, 4),
    'band': (ramp('#2a2018', '#5a4620', '#8e6e2c', '#c29a3c', '#e6c868'), 1, 3),
    'foam': (ramp('#6a5a4c', '#a8987c', '#d6c8a6', '#f0e6c8', '#fffaf0'), 1, 4),
    'ale':  (ramp('#3a1c0c', '#6a3a10', '#a8681c', '#d49028', '#f0b848'), 1, 3),
}


class SC(Canvas):
    skip = None

    def draw(self, mask, mat, val, z, dark=0.0):
        if self.skip is not None and self.skip(mat, z):
            return np.zeros((H, W), bool)
        return Canvas.draw(self, mask, mat, val, z, dark)


class Body:
    """Kto siedzi: bohater (spec None) albo mieszkaniec z townsfolk.SPECS."""

    def __init__(self, name=None):
        self.name = name
        self.spec = TF.SPECS[name] if name else None
        s = self.spec
        if s:
            sl = s['sleeves']
            self.upper = {'full': 'shirt', 'mail': 'vest', 'roll': 'shirt', 'bare': 'skin'}[sl]
            self.fore = 'shirt' if sl == 'full' else ('vest' if sl == 'mail' else 'skin')
            self.legmat = 'skirt' if s.get('skirt') else 'pants'
        else:
            self.upper, self.fore, self.legmat = 'cloak', 'cloak', 'pants'

    def __enter__(self):
        self.saved = dict(HR.MAT)
        if self.spec:
            HR.MAT.update(self.spec['mats'])
        HR.MAT.update(MUG_MATS)
        return self

    def __exit__(self, *a):
        HR.MAT.clear(); HR.MAT.update(self.saved)

    # --- standardowe bryly, bez nog i bez rak
    def skip_fn(self, view):
        legs = ('pants', 'boot', 'skirt')

        def sk(mat, z):
            if mat in legs:
                return True
            z = round(z, 2)
            if view == 'side':
                if self.spec:
                    return z in (6, 6.05, 6.1) and mat in ('shirt', 'vest', 'skin')   # blizsza reka
                return z in (6, 6.1) and mat in ('cloak', 'skin')
            if self.spec:
                zs = (9, 9.05, 9.1) if view == 'back' else (4, 4.05, 4.1, 5, 5.05)
                return z in zs and mat in ('shirt', 'vest', 'skin', 'belt', 'rag')
            return z in ((8, 8.1) if view == 'back' else (4, 4.1)) and mat in ('cloak', 'skin')
        return sk

    def base(self, view, b):
        c = SC()
        c.skip = self.skip_fn(view)
        if view == 'side':
            (TF.body_side(c, self.spec, b, None) if self.spec else HR.body_side(c, b, None))
        else:
            back = view == 'back'
            (TF.body_front(c, self.spec, b, back) if self.spec else HR.body_front(c, b, 0, 0, [(8, 0), (12, 0)], back))
        c.skip = None
        return c


# ---------------------------------------------------------------- operacje na Canvas

def shift(c, d):
    for a in (c.mat, c.val, c.z, c.part):
        fill = '' if a is c.mat else (-1e9 if a is c.z else (-1 if a is c.part else 0))
        a[:] = np.roll(a, d, axis=0)
        if d > 0: a[:d] = fill
        elif d < 0: a[d:] = fill


def lift_head(c, dy):
    ys, xs = np.where(c.z >= 8)
    keep = [(y, x, c.mat[y, x], c.val[y, x], c.z[y, x], c.part[y, x]) for y, x in zip(ys, xs)]
    for y, x, *_ in keep:
        clear_px(c, y, x)
    for y, x, mt, v, z, p in keep:
        c.mat[y - dy, x] = mt; c.val[y - dy, x] = v; c.z[y - dy, x] = z; c.part[y - dy, x] = p


def clear_px(c, y, x):
    c.mat[y, x] = ''; c.val[y, x] = 0; c.z[y, x] = -1e9; c.part[y, x] = -1


def clip_cloth(c, y0, keep_x):
    for y in range(max(0, y0), H):
        for x in range(W):
            if c.mat[y, x] and not keep_x(x):
                clear_px(c, y, x)


def ik(S, T, l1, l2, bend=1):
    dx, dy = T[0] - S[0], T[1] - S[1]
    d = max(1e-3, min(math.hypot(dx, dy), l1 + l2 - .02))
    a = (l1 * l1 - l2 * l2 + d * d) / (2 * d)
    h = math.sqrt(max(l1 * l1 - a * a, 0))
    ux, uy = dx / d, dy / d
    return (S[0] + ux * a - uy * h * bend, S[1] + uy * a + ux * h * bend)


def limb(c, body, S, T, z, bend=1, up=2.0, lo=1.8, hz=None):
    """Reka od barku S do dloni T: rekaw, przedramie, dlon (skora)."""
    E_ = ik(S, T, 5.0, 5.0, bend)
    m, v = capsule(S[0], S[1], E_[0], E_[1], up, up - .2)
    c.draw(m, body.upper, v, z)
    m, v = capsule(E_[0], E_[1], T[0] - (T[0] - E_[0]) * .12, T[1] - (T[1] - E_[1]) * .12, lo, lo - .3)
    c.draw(m, body.fore, v - .05, z + .05)
    m, v = ellipsoid(T[0], T[1], 1.55, 1.55)
    c.draw(m, 'skin', v, z + .1 if hz is None else hz)
    return E_


def mug_side(c, R, tilt, z, handle_side=-1, front=False):
    """Kufel z boku: R = srodek krawedzi, tilt = przechylenie ku twarzy (stopnie), 4x5 px."""
    th = math.radians(tilt)
    up = (-math.sin(th), -math.cos(th))
    perp = (math.cos(th), -math.sin(th))
    cx, cy = R[0] - up[0] * 2.5, R[1] - up[1] * 2.5
    hw, hl = 2.1, 2.55
    pts = [(cx + perp[0] * sx * hw + up[0] * sy * hl, cy + perp[1] * sx * hw + up[1] * sy * hl)
           for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    m, v = poly(pts)
    c.draw(m, 'mug', folds(v, 1.6, .1) * .6 + .1 - (np.clip((PX - cx) * perp[0] + (PY - cy) * perp[1], -2, 2) * 0.03), z)
    # obrecz
    bp = [(cx + perp[0] * sx * (hw + .05) + up[0] * sy, cy + perp[1] * sx * (hw + .05) + up[1] * sy)
          for sx, sy in ((-1, .1), (1, .1), (1, 1.1), (-1, 1.1))]
    m, v = poly(bp)
    c.draw(m, 'band', v * .5 + .35, z + .02)
    # piana na krawedzi
    fp = [(R[0] + perp[0] * sx * (hw - .1) - up[0] * (0.2 - sy), R[1] + perp[1] * sx * (hw - .1) - up[1] * (0.2 - sy))
          for sx, sy in ((-1, 0), (1, 0), (1, 1.4), (-1, 1.4))]
    m, v = poly(fp)
    c.draw(m, 'foam', v * .5 + .5, z + .03)
    # uchwyt po stronie pijacego
    hx, hy = cx + perp[0] * handle_side * (hw + .8), cy + perp[1] * handle_side * (hw + .8)
    m, v = capsule(hx - up[0] * 1.0, hy - up[1] * 1.0, hx + up[0] * 1.2, hy + up[1] * 1.2, .65)
    c.draw(m, 'mug', v * .5 + .1, z - .02)
    return (cx, cy), up


# ---------------------------------------------------------------- poza bokiem (prawo)
# (R, tilt) dla klatek picia: reka trzyma kufel, punkt dloni liczony z osi kufla
DRINK = [((19.6, 22.0), 0), ((19.0, 20.0), 12), ((18.0, 18.0), 28), ((17.0, 16.6), 46),
         ((16.6, 16.0), 60), ((17.4, 17.8), 34), ((18.8, 20.4), 12), ((19.6, 22.0), 0)]
HOLD_R = (19.6, 22.0)


def side_legs(c, body, d):
    lm = body.legmat
    hy = 26 + d + 3.3
    # dalsza noga (ciemniejsza, o kilka pikseli dalej), potem blizsza
    for (kx, z, dark) in ((21.6, 1.0, .25), (20.0, 4.0, 0)):
        m, v = capsule(10.8, hy, kx - .8, hy + .3, 2.1, 1.9)
        c.draw(m, lm, v + .06, z, dark)
        m, v = capsule(kx - .6, hy + 1.0, kx - .2, 36.2, 1.9, 1.7)
        c.draw(m, lm, v, z - .01, dark)
        m, v = rect(kx - 2.2, 34.4, kx + 1.6, 37.0)
        c.draw(m, 'boot', v, z + .1, dark)
        m, v = capsule(kx - .8, 38.1, kx + 2.1, 38.4, 1.6, 1.3)
        c.draw(m, 'boot', v, z + .1, dark)
        m, v = capsule(kx - 1.3, 37.6, kx - .6, 38.3, 1.5, 1.4)
        c.draw(m, 'boot', v, z + .12, dark)
        if lm == 'skirt':
            m, v = poly([(kx - 2.2, hy + 1), (kx + 1.6, hy + 1), (kx + 2.0, 36.6), (kx - 2.4, 36.6)])
            c.draw(m, 'skirt', folds(v, 3, .12), z + .05, dark)


def pose_side(body, i, anim, k):
    with body:
        d = 3
        c = body.base('side', i % 2)
        shift(c, d)
        clip_cloth(c, 33, lambda x: x <= 8)
        side_legs(c, body, 0)
        if anim == 'drink' and k in (3, 4):
            lift_head(c, 1)
        S = (11.7, 18.2 + d + (i % 2))
        # reka dalsza (wypoczywa na udzie, za tulowiem nie widac; tu lekko widoczna na kolanie)
        c_far = None
        if anim == 'sit':
            T = (16.8, 29.6 + (i % 2) * .0)
            limb(c, body, S, T, 6.0, bend=1)
        else:
            if anim == 'hold':
                R, tilt = HOLD_R, 0
            else:
                R, tilt = DRINK[k]
            th = math.radians(tilt)
            up = (-math.sin(th), -math.cos(th))
            ctr = (R[0] - up[0] * 2.5, R[1] - up[1] * 2.5)
            T = (ctr[0] + up[0] * -.9 - .6, ctr[1] + up[1] * -.9)
            if anim == 'hold' or tilt < 70:
                mug_side(c, R, tilt, 6.15)
            limb(c, body, S, T, 6.0, bend=1, hz=6.3)
            # druga reka podpiera sie na udzie
            m, v = capsule(S[0] - .6, S[1], 15.2, 28.0, 1.9, 1.7)
            c.draw(m, body.upper, v, 1.4, .3)
        img = render(c)
    clean_spikes(img)
    return img


# ---------------------------------------------------------------- poza przodem / tylem
def front_legs(c, body, d, back=False):
    lm = body.legmat
    if back:
        return
    for sx, cxk in ((1, 15.9), (-1, 8.1)):
        z = 4.0 if sx == 1 else 4.01
        m, v = capsule(12 + sx * 2.4, 26 + d + 1.8, cxk + sx * .6, 31.6 + d, 2.2, 2.4)     # udo ku widzowi
        c.draw(m, lm, v + .16, z, 0)
        m, v = ellipsoid(cxk + sx * .6, 31.0 + d, 2.6, 2.1)                                # kolano (jasne z gory)
        c.draw(m, lm, v + .26, z + .05, 0)
        m, v = rect(cxk + sx * .6 - 1.8, 32.6 + d, cxk + sx * .6 + 1.8, 37.0)             # podudzie
        c.draw(m, lm, v - .1, z - .02, .22)
        m, v = rect(cxk + sx * .6 - 2.2, 36.2, cxk + sx * .6 + 2.2, 39.9)
        c.draw(m, 'boot', v, z + .1, 0)
        if lm == 'skirt':
            m, v = poly([(cxk + sx * .6 - 2.4, 28 + d), (cxk + sx * .6 + 2.4, 28 + d), (cxk + sx * .6 + 2.6, 36.8), (cxk + sx * .6 - 2.6, 36.8)])
            c.draw(m, 'skirt', folds(v, 3, .12), z + .06, 0)


def mug_front(c, ctr, z, tilt_in=0.0):
    cx, cy = ctr
    m, v = rect(cx - 2.1, cy - 2.5, cx + 2.1, cy + 2.5)
    c.draw(m, 'mug', folds(v, 1.6, .1) * .6 + .1 - np.clip((PX - cx) * .05, -1, 1), z)
    m, v = rect(cx - 2.2, cy + .2, cx + 2.2, cy + 1.3)
    c.draw(m, 'band', v * .5 + .35, z + .02)
    m, v = rect(cx - 2.0, cy - 3.0, cx + 2.0, cy - 1.7)
    c.draw(m, 'foam', v * .5 + .5, z + .03)
    m, v = capsule(cx + 2.9, cy - 1.0, cx + 2.9, cy + 1.2, .65)       # uchwyt po prawej
    c.draw(m, 'mug', v * .5 + .1, z - .02)


FRONT_DRINK = [(17.0, 25.0), (16.6, 22.0), (15.8, 18.6), (14.6, 16.2), (14.2, 15.4), (15.4, 17.6), (16.4, 21.4), (17.0, 25.0)]


def pose_front(body, i, anim, k, view='front'):
    back = view == 'back'
    with body:
        d = -1 if not back else 3
        c = body.base(view, i % 2)
        shift(c, d)
        if not back:
            # apron/tabard i peleryna nie zasłaniają kolan: ucinamy środek poniżej uda
            clip_cloth(c, 29, lambda x: x <= 6 or x >= 18)
        else:
            clip_cloth(c, 35, lambda x: False)
        front_legs(c, body, d, back)
        if anim == 'drink' and k in (3, 4):
            lift_head(c, 1)
        bob = i % 2
        sL, sR = (6.8, 17.2 + 0.0), (17.4, 17.4)
        sL = (6.6, 17.6 + d + bob); sR = (17.4, 17.6 + d + bob)
        if back:
            # z tylu: ramiona opuszczone wzdłuż tułowia, łokcie na udach
            for S in (sL, sR):
                T = (S[0] + (1.4 if S is sR else -1.4), 27.6 + d + 1)
                limb(c, body, S, T, 9.0, bend=0)
        else:
            T = (8.0, 28.4 + d + 1)
            limb(c, body, sL, T, 4.0, bend=-1, up=2.0, lo=1.8)
            if anim == 'sit':
                limb(c, body, sR, (16.0, 28.4 + d + 1), 4.0, bend=1)
            else:
                P = (17.0, 25.0) if anim == 'hold' else FRONT_DRINK[k]
                ctr = (P[0], P[1] - 1.2)
                hand = (P[0] - .6, P[1] + .6)
                limb(c, body, sR, hand, 4.2, bend=1, hz=6.1)
                mug_front(c, ctr, 6.0)
                # reka na wierzchu kufla: palce
                m, v = ellipsoid(hand[0] - .1, hand[1] - .6, 1.3, 1.1)
                c.draw(m, 'skin', v + .1, 6.4)
        img = render(c)
    clean_spikes(img)
    return img


def frames_for(name=None):
    body = Body(name)
    out = {}
    out[('right', 'sit')] = [pose_side(body, i, 'sit', 0) for i in range(2)]
    out[('right', 'hold')] = [pose_side(body, i, 'hold', 0) for i in range(2)]
    out[('right', 'drink')] = [pose_side(body, 0, 'drink', k) for k in range(8)]
    for a in ('sit', 'hold', 'drink'):
        out[('left', a)] = [np.ascontiguousarray(f[:, ::-1]) for f in out[('right', a)]]
    out[('down', 'sit')] = [pose_front(body, i, 'sit', 0) for i in range(2)]
    out[('down', 'hold')] = [pose_front(body, i, 'hold', 0) for i in range(2)]
    out[('down', 'drink')] = [pose_front(body, 0, 'drink', k) for k in range(8)]
    out[('up', 'sit')] = [pose_front(body, i, 'sit', 0, 'back') for i in range(2)]
    return out


if __name__ == '__main__':
    from PIL import Image
    names = [None, 'drunk1', 'drunk2']
    rows = []
    for n in names:
        fr = frames_for(n)
        rows.append([f for k in (('right', 'sit'), ('right', 'hold'), ('right', 'drink'), ('down', 'sit'), ('down', 'drink'), ('up', 'sit')) for f in fr[k]])
    cols = max(len(r) for r in rows)
    img = np.zeros(((H + 4) * len(rows), (W + 4) * cols, 4), np.uint8)
    img[..., :3] = (44, 30, 32); img[..., 3] = 255
    for r, row in enumerate(rows):
        for i, f in enumerate(row):
            m = f[..., 3] > 0
            img[r * (H + 4) + 2:r * (H + 4) + 2 + H, 2 + i * (W + 4):2 + i * (W + 4) + W][m] = f[m]
    out = sys.argv[1] if len(sys.argv) > 1 else 'sitting_preview.png'
    sc = int(sys.argv[2]) if len(sys.argv) > 2 else 4
    Image.fromarray(img).resize((img.shape[1] * sc, img.shape[0] * sc), Image.NEAREST).save(out)
    print('ok', out, img.shape)
