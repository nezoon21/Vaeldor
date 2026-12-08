"""Pell Marrow: animacje domu farmera (nakladka na townsfolk.py, bryly 24x40, wszystko przodem 'down': stoi ZA piecem,
warsztatem i lada, jak Brogan za kowadlem).

  cook   (down, 4)  miesza w garnku drewniana warzecha: reka krazy, warzecha wystaje ponad rant garnka
  repair (down, 4)  naprawia narzedzia: mlotek unosi sie i opada, w lewej rece glowica motyki przy blacie
  count  (down, 4)  liczy plony: pioro prowadzone po ksiedze, druga reka na blacie, lekkie kiwniecie glowa
Punkt efektu kazdej klatki (HANDS): cook = warzecha przy garnku (para), repair = uderzenie mlotka (wiorki), count = czubek piora.
Gra bierze stad miejsce efektow (manifest npcs.farmer.hands). Wywolywane z townsfolk.frames('farmer').
"""
import numpy as np
import hero as HR
from hero import Canvas, render
from lib import clean_spikes
import forge_interior as FI
import forge_brogan as FB
from shop_interior import CREAM, STRAW, W_

HANDS = {}
STEEL = FI.STEEL


def _body(TF, s, anim, i):
    c = Canvas()
    b, kw, hand, prop = 0, {}, (12, 30), None
    if anim == 'cook':
        dx, dy = ((0, 0), (1.6, -.8), (0, -1.4), (-1.6, -.6))[i]
        kw = dict(rhand=(15.6 + dx, 20.8 + dy, 18.8, 22.0), lhand=(7.8, 26.0, 6.2, 22.6), rag=False)
        b = (0, 0, 1, 0)[i]
        hand = (15.6 + dx, 20.8 + dy)
        prop = ('spoon', 15.6 + dx, 20.8 + dy, dx)
    elif anim == 'repair':
        up = ((19.8, 11.6, 21.8, 16.0), (20.4, 18.6, 22.2, 21.4), (18.8, 24.4, 21.8, 23.6), (19.6, 17.0, 22.0, 19.8))[i]
        ends = ((20.6, 3.0), (17.8, 19.6), (17.9, 29.2), (20.4, 10.4))[i]
        kw = dict(rhand=up, lhand=(8.6, 26.4, 5.0, 23.4), rag=False)
        b = (0, 0, 1, 0)[i]
        hand = ends
        prop = ('hammer', up[0], up[1], ends[0], ends[1])
    elif anim == 'count':
        sx = (0, 1.5, 3.0, 1.5)[i]
        kw = dict(rhand=(13.4 + sx, 26.2, 17.8, 23.4), lhand=(8.6, 27.0, 5.6, 23.6), rag=False)
        b = (0, 0, 1, 0)[i]
        hand = (13.4 + sx, 26.2)
        prop = ('quill', 13.4 + sx, 26.2)
    TF.body_front(c, s, b, False, None, (0, 0), **kw)
    img = render(c)
    clean_spikes(img)
    return img, hand, prop


def _prop(img, prop):
    kind = prop[0]
    if kind == 'spoon':                                       # warzecha: trzonek w gore od dloni
        _, hx, hy, dx = prop
        FB._line(img, hx, hy + .5, hx - 1 - dx * .6, hy - 9, (STRAW[5], STRAW[3]))
        FB._put(img, hx - 1 - dx * .6, hy - 9.5, STRAW[4])
    elif kind == 'hammer':
        _, hx, hy, ex, ey = prop
        FB._hammer(img, hx, hy, ex, ey)
    elif kind == 'quill':                                     # pioro: biale ze stalowa stalka
        _, hx, hy = prop
        FB._line(img, hx, hy, hx + 3.5, hy - 5, (CREAM[4],))
        FB._put(img, hx + 4, hy - 6, CREAM[3]); FB._put(img, hx + 3, hy - 6, CREAM[4]); FB._put(img, hx + 4, hy - 5, CREAM[2])


FRAMES = (('cook', 4), ('repair', 4), ('count', 4))


def frames(s):
    import townsfolk as TF
    out = {}
    for anim, n in FRAMES:
        fr, hs = [], []
        for i in range(n):
            img, hand, prop = _body(TF, s, anim, i)
            if prop:
                _prop(img, prop)
            fr.append(img); hs.append([round(float(hand[0]), 2), round(float(hand[1]), 2)])
        out[('down', anim)] = fr
        HANDS[('down', anim)] = hs
    return out
