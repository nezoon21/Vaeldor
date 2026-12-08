"""Maeve Ashdown: animacje sklepowe (nakladka na townsfolk.py, te same bryly 24x40).

  sweep  (down, 4)  zamiata miotla: obie rece na kiju, miotla wymiata po podlodze
  tidy   (up, 4)    uklada towar na polce: obie rece w gorze, w prawej sloik/bochenek
  weigh  (down, 3)  wazy towar nad szalka (reka z jablkiem w gore i w dol)
  angry  (down, 2)  oburzona: piesc w gorze (grozi palcem), druga reka na biodrze
Dlon prawej reki kazdej klatki trafia do HANDS[(kierunek, animacja)] -> manifest (npcs.shopkeeper.hands),
skad silnik bierze punkt, w ktorym trzeba narysowac przedmiot (jak hands w hero_attack).
Uruchamiane z townsfolk.frames('shopkeeper'); HANDS wypelnia sie przy tej okazji.
"""
import numpy as np
import hero as HR
from hero import Canvas, render
from lib import clean_spikes, ramp
import shop_interior as SI

HANDS = {}
STRAW = SI.STRAW


def _put(img, x, y, c):
    if 0 <= x < img.shape[1] and 0 <= y < img.shape[0]:
        img[y, x] = c


def _body(TF, s, anim, d, i):
    c = Canvas()
    b = i % 2
    back = d == 'up'
    kw, hand, prop = {}, None, None
    if anim == 'sweep':
        hx = (15.6, 13.6, 10.6, 13.6)[i]; hy = 26.4
        hx += 2.2
        kw = dict(rhand=(hx, hy - 1.0, 19.4, 22.4), lhand=(7.6, 25.8, 6.2, 22.6), rag=False)   # jedna reka na kiju, druga na biodrze
        hand = (hx, hy - 1.0)
        prop = ('broom', hx, hy - 1.0, hx + .4, hy - 7.0)
    elif anim == 'tidy':
        k = (0, -1.6, -.6, -2.2)[i]
        kw = dict(rhand=(17.2, 12.8 + k, 18.6, 17.6), lhand=(6.8, 13.6 - k * .5, 5.4, 18.0), rag=False)
        hand = (17.2, 12.8 + k)
        prop = ('jar', 17.2, 12.8 + k)
        b = 0
    elif anim == 'weigh':
        k = (0, -3.2, -1.0)[i]
        kw = dict(rhand=(15.8, 24.2 + k, 17.8, 23.4), lhand=(10.0, 26.4, 7.0, 23.4), rag=False)
        hand = (15.8, 24.2 + k)
        prop = ('apple', 15.8, 24.2 + k)
        b = 0
    elif anim == 'angry':
        k = (0, -1.4)[i]
        kw = dict(rhand=(19.8, 12.6 + k, 19.8, 18.2), lhand=(7.6, 25.8, 6.2, 22.6), rag=False)
        hand = (19.8, 12.6 + k)
        b = 0
    TF.body_front(c, s, b, back, None, (0, 0), **kw)
    img = render(c)
    clean_spikes(img)
    return img, hand, prop


def _prop(img, prop):
    """Przedmiot w dloni rysowany na gotowej klatce (miotla, sloik, jablko)."""
    kind = prop[0]
    if kind == 'broom':
        _, hx, hy, lx, ly = prop
        x0, y0 = lx, ly - 4
        fx, fy = hx + 3.4, 37.5
        n = 40
        for t in np.linspace(0, 1, n):
            x = x0 + (fx - x0) * t; y = y0 + (fy - y0) * t
            if abs(x - hx) < 2.0 and abs(y - hy) < 2.0 or abs(x - lx) < 2.0 and abs(y - ly) < 2.0:
                continue
            _put(img, int(round(x)), int(round(y)), SI.W_[4]); _put(img, int(round(x)) + 1, int(round(y)), SI.W_[2])
        bx, by = int(round(fx)), 37
        for yy in range(by - 1, by + 3):                       # glowica miotly: slomiane wlosie
            half = 2 + (yy - by + 1)
            for xx in range(bx - half, bx + half + 1):
                _put(img, xx, yy, STRAW[5] if xx < bx - 1 else STRAW[4] if xx < bx + 2 else STRAW[2])
        for xx in range(bx - 3, bx + 4):
            _put(img, xx, by - 1, SI.ROPE[1])
    elif kind == 'jar':
        _, hx, hy = prop
        x, y = int(round(hx)) - 2, int(round(hy)) - 3
        for yy in range(y, y + 4):
            for xx in range(x, x + 4):
                _put(img, xx, yy, SI.JAM[3] if xx == x else SI.JAM[2] if xx < x + 3 else SI.JAM[1])
        for xx in range(x - 1, x + 5):
            _put(img, xx, y - 1, SI.CREAM[3])
    elif kind == 'apple':
        _, hx, hy = prop
        SI.ball(img, hx, hy - 2.2, 2.1, SI.APPLE)


def frames(s):
    """Doklada klatki sklepowe do slownika klatek Maeve; wymaga ustawionych HR.MAT (robi to townsfolk.frames)."""
    import townsfolk as TF
    out = {}
    for anim, d, n in (('sweep', 'down', 4), ('tidy', 'up', 4), ('weigh', 'down', 3), ('angry', 'down', 2)):
        fr, hs = [], []
        for i in range(n):
            img, hand, prop = _body(TF, s, anim, d, i)
            if prop:
                _prop(img, prop)
            fr.append(img); hs.append([round(float(hand[0]), 2), round(float(hand[1]), 2)])
        out[(d, anim)] = fr
        HANDS[(d, anim)] = hs
    return out


if __name__ == '__main__':
    import sys
    from PIL import Image
    import townsfolk as TF
    fr = TF.frames('shopkeeper')
    keys = [('down', 'idle'), ('down', 'sweep'), ('up', 'tidy'), ('down', 'weigh'), ('down', 'angry'), ('right', 'walk')]
    cols = sum(len(fr[k]) for k in keys)
    img = np.zeros((HR.H + 4, (HR.W + 4) * cols, 4), np.uint8)
    img[..., :3] = (44, 30, 32); img[..., 3] = 255
    i = 0
    for k in keys:
        for j, f in enumerate(fr[k]):
            m = f[..., 3] > 0
            img[2:2 + HR.H, 2 + i * (HR.W + 4):2 + i * (HR.W + 4) + HR.W][m] = f[m]
            if k in HANDS:
                hx, hy = HANDS[k][j]
                img[2 + int(hy), 2 + i * (HR.W + 4) + int(hx)] = (255, 0, 255, 255)
            i += 1
    out = sys.argv[1] if len(sys.argv) > 1 else '/tmp/maeve_preview.png'
    Image.fromarray(img).resize((img.shape[1] * 6, img.shape[0] * 6), Image.NEAREST).save(out)
    print('ok', out)
