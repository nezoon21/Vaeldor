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
    elif anim == 'maul':                                       # drewniany mlot do wbijania slupkow, oburacz
        hd = ((19.6, 10.2), (20.0, 5.6), (17.8, 32.2), (19.4, 25.0))[i]
        hh = ((15.4, 21.6), (15.0, 17.6), (14.2, 28.4), (14.8, 24.8))[i]
        kw = dict(rhand=(hh[0] + 1.0, hh[1] - 1.0, 18.6, hh[1] + 1.2), lhand=(hh[0] - 1.4, hh[1] + 1.0, 8.2, 23.6), rag=False)
        b = (0, 0, 1, 0)[i]
        hand = (19.0, 32.0)
        prop = ('maul', hh[0], hh[1], hd[0], hd[1], i)
    elif anim == 'sharpen':                                    # ostrzy kose o brusek: sierp w prawej, kamien w lewej
        sx = (3.4, 1.2, -1.0, 1.2)[i]
        kw = dict(rhand=(15.0 + sx, 24.4, 18.8, 22.4), lhand=(9.4, 24.8, 6.2, 22.6), rag=False)
        b = (0, 0, 1, 0)[i]
        hand = (9.5, 21.0)
        prop = ('sickle', 15.0 + sx, 24.4, i)
    elif anim == 'thatch':                                     # na drabinie, plecami do widza: wciska snop slomy w strzeche
        hy = (12.0, 9.4, 7.0, 9.8)[i]
        kw = dict(rhand=(19.6, hy, 19.6, 14.4), lhand=(7.4, 12.2 - (i == 2) * 2.4, 5.0, 15.0), rag=False)
        b = (0, 0, 0, 1)[i]
        hand = (19.6, hy - 6.5)
        prop = ('sheaf', 19.6, hy, i)
    TF.body_front(c, s, b, anim == 'thatch', None, (0, 0), **kw)
    img = render(c)
    clean_spikes(img)
    return img, hand, prop


def _maul(img, hx, hy, ex, ey):
    """Drewniany mlot (kijanka): dlugie drzewce od dloni (hx,hy) do (ex,ey), na koncu klocek z zelaznymi obreczami."""
    FB._line(img, hx - (ex - hx) * .3, hy - (ey - hy) * .3, ex, ey, (W_[4], W_[2]))
    dx, dy = ex - hx, ey - hy
    ln = max(.01, (dx * dx + dy * dy) ** .5)
    nx, ny, ux, uy = -dy / ln, dx / ln, dx / ln, dy / ln
    for a in range(-4, 5):                                    # klocek 9 px szeroki, 6 px gruby, ciemny obrys
        for b in range(-1, 5):
            edge = a in (-4, 4) or b in (-1, 4)
            col = W_[0] if edge else W_[5] if (a < -1 and b < 2) else W_[4] if a < 2 else W_[3]
            if not edge and a in (-2, 2):
                col = STEEL[4] if a == -2 else STEEL[2]           # zelazne obreczy
            FB._put(img, ex + nx * a * .8 + ux * (b - 1), ey + ny * a * .8 + uy * (b - 1), col)


def _stake(img, x, top):
    for y in range(top, 40):                                  # slupek: 3 px szerokosci, jasna lewa krawedz
        FB._put(img, x - 1, y, W_[4]); FB._put(img, x, y, W_[3]); FB._put(img, x + 1, y, W_[1])
    FB._put(img, x - 1, top, W_[5]); FB._put(img, x, top, W_[4])


def _prop(img, prop):
    kind = prop[0]
    if kind == 'spoon':                                       # warzecha: trzonek w gore od dloni
        _, hx, hy, dx = prop
        FB._line(img, hx, hy + .5, hx - 1 - dx * .6, hy - 9, (STRAW[5], STRAW[3]))
        FB._put(img, hx - 1 - dx * .6, hy - 9.5, STRAW[4])
    elif kind == 'hammer':
        _, hx, hy, ex, ey = prop
        FB._hammer(img, hx, hy, ex, ey)
    elif kind == 'maul':
        _, hx, hy, ex, ey, i = prop
        _stake(img, 19, (32, 32, 33, 32)[i])
        _maul(img, hx, hy, ex, ey)
    elif kind == 'sickle':                                    # brusek w lewej rece, sierp: reczka z drewna i krzywe ostrze
        _, hx, hy, i = prop
        for yy in range(21, 25):                                  # kamien: jasnoszary z ciemnym obrysem
            for xx in range(6, 13):
                edge = yy in (21, 24) or xx in (6, 12)
                FB._put(img, xx, yy, STEEL[0] if edge else STEEL[4] if (yy == 22 and xx < 10) else STEEL[3] if yy == 22 else STEEL[2])
        FB._line(img, hx, hy, hx + 3.4, hy - 1.0, (W_[4], W_[2]))
        for k in range(0, 10):                                    # ostrze: 2 px gruboci, na koncu zagiete w gore
            bx = hx - 1 - k; by = hy - .6 + (0 if k < 6 else -(k - 5) * .55)
            FB._put(img, bx, by, STEEL[5] if k % 3 else STEEL[4]); FB._put(img, bx, by + 1, STEEL[2])
            FB._put(img, bx, by - 1, STEEL[0])
    elif kind == 'sheaf':                                     # snop slomy z boku (odcina sie od kapelusza ciemnym obrysem)
        _, hx, hy, i = prop
        cx, cy = 19.6, hy - 2.6
        for yy in range(-4, 3):
            w = 3.6 if yy > -3 else 2.6
            for xx in range(-4, 5):
                if abs(xx) > w + .4:
                    continue
                edge = abs(xx) > w - .6 or yy in (-4, 2)
                k = STRAW[0] if edge else STRAW[2] if xx > 1 else STRAW[3] if (xx + yy) % 3 else STRAW[4]
                FB._put(img, cx + xx, cy + yy, k)
        for xx in range(-3, 4):
            FB._put(img, cx + xx, cy + 1, W_[1])               # wiaz
        for xx in (-2, 0, 2):                                 # sterczace zdzbla u gory
            FB._put(img, cx + xx, cy - 5 + (xx == 0), STRAW[4])
    elif kind == 'quill':                                     # pioro: biale ze stalowa stalka
        _, hx, hy = prop
        FB._line(img, hx, hy, hx + 3.5, hy - 5, (CREAM[4],))
        FB._put(img, hx + 4, hy - 6, CREAM[3]); FB._put(img, hx + 3, hy - 6, CREAM[4]); FB._put(img, hx + 4, hy - 5, CREAM[2])


FRAMES = (('cook', 4), ('repair', 4), ('count', 4))
WORK = (('maul', 'down', 4), ('sharpen', 'down', 4), ('thatch', 'up', 4))   # prace na dworze (tylko farmer)


def frames(s, work=False):
    import townsfolk as TF
    out = {}
    if work:
        for anim, d, n in WORK:
            fr, hs = [], []
            for i in range(n):
                img, hand, prop = _body(TF, s, anim, i)
                _prop(img, prop)
                fr.append(img); hs.append([round(float(hand[0]), 2), round(float(hand[1]), 2)])
            out[(d, anim)] = fr
            HANDS[(d, anim)] = hs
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
