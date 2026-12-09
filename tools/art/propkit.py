"""Wspolne narzedzia do rekwizytow miasta (latarnie, ploty, beczki, skrzynie, lawki, studnie).
Tylko koncepty: nic tu nie dotyka gry. Swiatlo z lewej-gory, rampy z epic.E, obrys selektywny."""
import math
import numpy as np
from epic import E
from lib import canvas, selective_outline, ramp
from wallkit import h2, fill, px, ashlar, moss, planks_v, planks_h, flame, SL, S, W, I, G, R, L
from props import BURLAP, ROPE
from nature import HAY

CLAY = ramp('#2a1618', '#52282a', '#7e4234', '#a45e42', '#c47e55', '#dea274')
WICK = ramp('#261a16', '#4a3524', '#74572f', '#9c7a3e', '#c4a054', '#e4c880')
WATER = ramp('#10223c', '#1d3f66', '#2f6290', '#5a95bd', '#9ac8e0', '#e0f2fa')
PITCH = ramp('#0e0c14', '#1a1620', '#2a2430', '#3c3644')
WAX = ramp('#4a0c18', '#7a1426', '#a8223a', '#d04a52')
APPLE = ramp('#4a1020', '#8e2234', '#c8403c', '#ee7a58')
TURNIP = ramp('#4a2a4a', '#8a4e84', '#c89ac4', '#f0e2ee')
CAB = ramp('#14301e', '#24542c', '#3f8038', '#78b454', '#b0d880')
FISH = ramp('#1c2a3c', '#3a5870', '#6a8ea4', '#a8c4d0', '#e0ecee')


def vshade(img, x0, x1, y0, y1, rmp, lo=1, hi=5, steps=None):
    """Pionowy walec: swiatlo z lewej (kolumny od jasnej do ciemnej)."""
    w = x1 - x0
    for x in range(x0, x1):
        f = (x - x0) / max(1, w - 1)
        t = hi if f < .14 else hi - 1 if f < .38 else hi - 2 if f < .66 else hi - 3 if f < .88 else hi - 4
        t = max(lo, t)
        for y in range(y0, y1):
            img[y, x] = rmp[t]


def box(img, x0, y0, x1, y1, rmp, t=3, edge=True):
    """Plaszczyzna czolowa [x0,x1)x[y0,y1): jasna gora i lewa, ciemny dol i prawa."""
    fill(img, x0, y0, x1, y1, rmp[t])
    if edge:
        fill(img, x0, y0, x1, y0 + 1, rmp[min(len(rmp) - 1, t + 1)])
        fill(img, x0, y0, x0 + 1, y1, rmp[min(len(rmp) - 1, t + 1)])
        fill(img, x0, y1 - 1, x1, y1, rmp[max(0, t - 2)])
        fill(img, x1 - 1, y0, x1, y1, rmp[max(0, t - 1)])


def disc(img, cx, cy, rx, ry, fn):
    for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
        for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
            if 0 <= y < img.shape[0] and 0 <= x < img.shape[1]:
                dx, dy = (x + .5 - cx) / rx, (y + .5 - cy) / ry
                if dx * dx + dy * dy <= 1:
                    c = fn(x, y, dx, dy)
                    if c is not None:
                        img[y, x] = c


def ball(img, cx, cy, r, rmp, seed=0):
    """Kulka z cieniowaniem (owoc, kula na filarze)."""
    def f(x, y, dx, dy):
        v = .62 - .5 * (dx * .6 + dy * .8)
        i = int(round(max(0, min(1, v)) * (len(rmp) - 1)))
        if dx * dx + dy * dy > .78:
            i = max(0, i - 1)
        return rmp[i]
    disc(img, cx, cy, r, r, f)


def finish(img, dark, light, spikes=False):
    selective_outline(img, img[..., 3] > 0, dark, light)
    return img


def band(img, x0, x1, y, rmp=None, hh=2):
    rmp = rmp or I
    for x in range(x0, x1):
        f = (x - x0) / max(1, x1 - x0 - 1)
        img[y, x] = rmp[4] if f < .3 else rmp[3] if f < .7 else rmp[2]
        if hh > 1:
            img[y + 1, x] = rmp[1]


def rivet(img, x, y, rmp=None):
    rmp = rmp or I
    px(img, x, y, rmp[4])


def glow(img, x, y, c):
    px(img, x, y, c)


def warm(img, x0, x1, y0, y1, frame=0):
    """Swiecace wnetrze (emisyjne: gold[2],[3])."""
    for y in range(y0, y1):
        for x in range(x0, x1):
            img[y, x] = G[2] if (x + y + frame) % 5 else G[3]


def rope(img, x0, x1, y, rmp=ROPE):
    for x in range(x0, x1):
        img[y, x] = rmp[2] if (x // 2) % 2 else rmp[1]
        img[y + 1, x] = rmp[1] if (x // 2) % 2 else rmp[2]
    img[y, x0] = rmp[3]


def stone_block(img, x0, y0, x1, y1, seed, tone=3):
    """Pojedynczy ciosany blok z fazowanymi krawedziami."""
    box(img, x0, y0, x1, y1, S, tone)
    for y in range(y0 + 1, y1 - 1):
        for x in range(x0 + 1, x1 - 1):
            n = h2(seed, x, y)
            if n > .9:
                img[y, x] = S[min(6, tone + 1)]
            elif n < .08:
                img[y, x] = S[max(1, tone - 1)]


def fire(img, cx, by, frame=0, h=8, w=2):
    """Plomien emisyjny (gold[2],[3]); rysowac PO obrysie. Podstawa w by, szczyt wyzej."""
    sway = (0, 1, 0, -1)[frame % 4]
    prof = [w, w, w, w - 1, w - 1, max(0, w - 2), 0, 0, 0][:h]
    for i, hw in enumerate(prof):
        ox = sway * (1 if i >= h // 2 else 0)
        y = by - i
        for dx in range(-hw, hw + 1):
            core = abs(dx) <= max(0, hw - 1) and i < h - 3
            px(img, cx + dx + ox, y, G[3] if core else G[2])
    px(img, cx + sway, by - h, G[2])
    if frame % 2:
        px(img, cx - w - 1, by - 1, G[2])
    else:
        px(img, cx + w + 1, by - 2, G[2])


def rock(img, x0, y0, x1, y1, seed, tone=3, gap=True):
    """Kamien z fazowanymi rogami i ciemna szpara (suchy mur)."""
    stone_block(img, x0, y0, x1, y1, seed, tone)
    for (cx, cy) in ((x0, y0), (x1 - 1, y0), (x0, y1 - 1), (x1 - 1, y1 - 1)):
        if h2(seed, cx, cy) > .35:
            img[cy, cx] = (0, 0, 0, 0)
    if gap:
        for x in range(x0, x1):
            if img[y1 - 1, x, 3]:
                img[y1 - 1, x] = S[0]


def recolor(img, src, dst):
    """Podmienia kolory rampy src na odpowiadajace z dst (np. cieply kamien zamiast zimnego)."""
    m = {tuple(int(v) for v in a): b for a, b in zip(src, dst)}
    H, Wd = img.shape[:2]
    for y in range(H):
        for x in range(Wd):
            k = tuple(int(v) for v in img[y, x])
            if img[y, x, 3] and k in m:
                img[y, x] = m[k]
    return img


STONEW = ramp('#1f1a22', '#3a3036', '#574a4a', '#776558', '#9a8468', '#bda68a', '#dccbb0')
