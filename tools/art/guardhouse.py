"""Strażnica Hollowmere (Sera Valk): niski kamienny budynek z łupkowym dachem, kratą w oknie, dzwonem na wsporniku,
granatowym sztandarem, stojakiem z włóczniami, tarczą i listem gończym przy drzwiach. 6 kafli podstawy (styl buildings.py).
Podgląd: python3 guardhouse.py plik.png  (dzień i noc obok siebie)."""
import sys
import numpy as np
import buildings as B
from buildings import (rect, px, stone_wall, shade, beam, shingles, moss, eave, ridge, gable_trim, chimney,
                       window, door, lantern, _finish, W_, I, S, SLATE, CREAM, GD, GL, STRAW)
from lib import canvas, dither_pick, ramp
from epic import E, T

NAVY = ramp('#080c1e', '#10204a', '#1c3478', '#2c4c9a', '#4a6cba')
STEEL = ramp('#14121c', '#2a2a38', '#4a4c5c', '#7a7e90', '#aeb2c2', '#d8dcea')
BRASS = E['fl_y']


def _banner(img, x0, y0, w=11, h=26):
    """Sztandar na drążku: granat, złoty lamowany brzeg, godło (kruk nad mieczem), rozcięty dół."""
    rect(img, x0 - 2, y0, x0 + w + 1, y0 + 1, I[3]); px(img, x0 - 2, y0, I[4]); px(img, x0 - 3, y0, GD[1]); px(img, x0 + w + 1, y0, GD[1])
    for y in range(y0 + 2, y0 + h):
        for x in range(x0, x0 + w):
            if y > y0 + h - 5 and abs(x - (x0 + w / 2 - .5)) < (y - (y0 + h - 5)) * .8:
                continue                                           # rozcięcie na dole (jaskółczy ogon)
            t = (x - x0) / w
            c = dither_pick(NAVY, .82 - t * .45 - (y - y0) * .004, x, y, 1, 4)
            if (x - x0) % 4 == 0 and y % 2 == 0:
                c = NAVY[2]                                         # fałdy
            if x in (x0, x0 + w - 1) or y == y0 + 2:
                c = BRASS[3] if t < .5 else BRASS[2]
            img[y, x] = c
    cx = x0 + w // 2
    for k in range(-3, 4):                                           # kruk: skrzydła
        px(img, cx + k, y0 + 7 - abs(k) // 2 + (1 if abs(k) == 3 else 0), CREAM[4] if k <= 0 else CREAM[3])
    rect(img, cx - 1, y0 + 7, cx, y0 + 10, CREAM[3]); px(img, cx, y0 + 6, CREAM[4])
    rect(img, cx, y0 + 12, cx, y0 + 20, STEEL[4]); rect(img, cx - 2, y0 + 15, cx + 2, y0 + 15, BRASS[3])   # miecz


def _spear_rack(img, x0, ybase):
    """Stojak: poziome żerdzie na dwóch słupkach, trzy włócznie opierające się o ścianę, tarcza na ścianie."""
    for x in (x0, x0 + 17):
        for y in range(ybase - 20, ybase):
            px(img, x, y, W_[3]); px(img, x + 1, y, W_[1])
    for yy in (ybase - 16, ybase - 8):
        rect(img, x0 - 1, yy, x0 + 19, yy + 1, W_[4]); rect(img, x0 - 1, yy + 2, x0 + 19, yy + 2, W_[1])
    for k, sx in enumerate((x0 + 4, x0 + 9, x0 + 14)):
        top = ybase - 31 - (k % 2) * 3
        for y in range(top + 6, ybase - 1):
            px(img, sx, y, STRAW[4]); px(img, sx + 1, y, STRAW[2])
        for j in range(6):                                             # grot z żeberkiem
            w = (0, 1, 1, 2, 1, 0)[j]
            rect(img, sx - w + (0 if w else 0), top + j, sx + 1 + w, top + j, STEEL[5] if j < 3 else STEEL[3])
        px(img, sx, top - 1, STEEL[5]); px(img, sx + 1, top + 5, STEEL[1])
        rect(img, sx - 1, top + 6, sx + 2, top + 6, BRASS[2])
    return
    cx, cy, r = x0 + 9, ybase - 54, 7
    for y in range(cy - r, cy + r + 1):
        for x in range(cx - r, cx + r + 1):
            d = ((x - cx) ** 2 + (y - cy) ** 2) ** .5
            if d <= r:
                t = (x - (cx - r)) / (2 * r)
                c = dither_pick(NAVY, .85 - t * .5 - (y - cy + r) * .012, x, y, 1, 4)
                if d > r - 1.2:
                    c = STEEL[4] if t < .5 else STEEL[2]
                img[y, x] = c
    for k in range(-5, 6):
        px(img, cx + k, cy, NAVY[2]); px(img, cx, cy + k, NAVY[2])
    rect(img, cx - 1, cy - 1, cx + 1, cy + 1, STEEL[4]); px(img, cx - 1, cy - 1, STEEL[5])


def _bell(img, x, y):
    """Dzwon alarmowy na żelaznym wsporniku (nad drzwiami)."""
    rect(img, x - 7, y, x, y + 1, I[3]); rect(img, x - 7, y + 1, x - 7, y + 8, I[2])
    for k in range(4):
        px(img, x - 6 + k, y + 5 - k // 2 + 1, I[2])
    rect(img, x - 1, y + 2, x - 1, y + 3, I[2])
    for yy in range(y + 4, y + 11):
        hw = 2 + (yy - y - 4) * 0.45
        for xx in range(int(x - hw), int(x + hw) + 1):
            t = (xx - (x - hw)) / (2 * hw + 1)
            px(img, xx, yy, BRASS[2] if t < .3 else BRASS[1] if t < .7 else BRASS[0])
    rect(img, int(x - 4), y + 11, int(x + 4), y + 11, BRASS[1]); px(img, x, y + 12, I[3])


def _poster(img, x0, y0):
    """List gończy: pergamin z przybitym gwoździem, plama atramentu zamiast twarzy (rozbójnik z traktu), czerwona pieczęć."""
    rect(img, x0, y0, x0 + 9, y0 + 12, CREAM[3]); rect(img, x0, y0, x0 + 9, y0, CREAM[4]); rect(img, x0 + 9, y0, x0 + 9, y0 + 12, CREAM[2])
    rect(img, x0 + 2, y0 + 2, x0 + 7, y0 + 2, CREAM[0])
    rect(img, x0 + 3, y0 + 4, x0 + 6, y0 + 7, W_[2]); px(img, x0 + 4, y0 + 5, W_[0]); px(img, x0 + 5, y0 + 5, W_[0])
    rect(img, x0 + 2, y0 + 9, x0 + 7, y0 + 9, CREAM[1]); rect(img, x0 + 3, y0 + 10, x0 + 6, y0 + 10, CREAM[1])
    px(img, x0 + 7, y0 + 11, E['cloak'][2]); px(img, x0 + 4, y0, I[3])


def _barred(img, wx, wy, lit, seed):
    window(img, wx, wy, 12, 11, lit, shutters=False, box=False, panes=(2, 2), seed=seed)
    for k in range(4):                                               # pionowe pręty kraty
        rect(img, wx + 1 + k * 3, wy, wx + 1 + k * 3, wy + 10, STEEL[3]); px(img, wx + 1 + k * 3, wy, STEEL[5])
    rect(img, wx - 2, wy - 1, wx + 13, wy - 1, S[5]); rect(img, wx - 2, wy + 11, wx + 13, wy + 12, S[5])
    rect(img, wx - 2, wy, wx - 2, wy + 10, S[4]); rect(img, wx + 13, wy, wx + 13, wy + 10, S[2])


def guardhouse(lit=False):
    """Koszary dla 30 ludzi (12.12.2026): 10 kafli, parter i piętro z sypialnią, drzwi na środku."""
    ov = 5
    BW = 10 * T
    W = BW + 2 * ov
    top, roof_h, wall_h = 16, 44, 86
    H = top + roof_h + wall_h
    img = canvas(W, H)
    B.BASE_X['guardhouse'] = ov
    wy0 = top + roof_h
    x0, x1 = ov, ov + BW - 1
    mid = wy0 + 36                                                    # podział pięter
    stone_wall(img, x0, wy0, x1, H - 1, 23, row_h=4)
    shade(img, x0, wy0, x1, wy0 + 5, 1, fade='down')
    for p in (x0, x1 - 3, x0 + 48, x1 - 51):                          # rogi i pilastry z ciosów
        for y in range(wy0, H - 1):
            for x in range(p, p + 4):
                px(img, x, y, S[4] if (x == p) else S[3] if (y // 4 + x) % 2 else S[2])
    beam(img, x0, wy0, x1, wy0 + 2)                                  # oczep pod dachem
    beam(img, x0, mid, x1, mid + 3)                                  # belka stropowa między piętrami
    shade(img, x0, mid + 4, x1, mid + 7, 1, fade='down')
    for k, wx in enumerate((x0 + 9, x0 + 28, x0 + 62, x0 + 86, x0 + 120, x0 + 139)):
        _barred(img, wx, wy0 + 14, lit and k % 3 != 1, 4 + k)        # okna sypialni
    dx = x0 + 71
    dh = B.DOOR_H['guardhouse']
    dy = H - 5 - dh
    door(img, dx, dy, 18, dh, frame='stone')
    rect(img, dx - 3, dy - 3, dx + 21, dy - 2, W_[4]); rect(img, dx - 3, dy - 1, dx + 21, dy - 1, W_[1])
    for k in range(4):
        px(img, dx + 3 + k * 4, H - 14, STEEL[3])
    rect(img, dx - 4, H - 6, dx + 22, H - 5, S[5])                   # próg z ciosu
    _spear_rack(img, x0 + 5, H - 6); _spear_rack(img, x0 + 26, H - 6)
    _banner(img, x0 + 55, mid + 6); _banner(img, x0 + 95, mid + 6)
    for k, wx in enumerate((x0 + 115, x0 + 138)):
        _barred(img, wx, H - 30, lit, 11 + k)
    _poster(img, x0 + 98 + 12, H - 40)
    lantern(img, dx + 20, H - 46, lit); lantern(img, dx - 9, H - 46, lit)
    _bell(img, dx + 13, wy0 - 1)
    rm = lambda x, y: True
    shingles(img, rm, top, wy0 - 4, 0, W - 1, seed=17, rmp=SLATE, rh=5, sw=6)
    moss(img, rm, 6, W - 6, top + 8, wy0 - 8, 8, 9)
    ridge(img, 0, W - 1, top, SLATE)
    eave(img, 0, W - 1, wy0 - 4, SLATE)
    gable_trim(img, 0, top, wy0 - 1, True)
    gable_trim(img, W - 1, top, wy0 - 1, False)
    chimney(img, W - 30, 0, 9, top + 10, 5)
    return _finish(img)


if __name__ == '__main__':
    from PIL import Image
    import epic
    day, lit = guardhouse(False), guardhouse(True)
    sc = np.zeros((day.shape[0] + 20, (day.shape[1] + 20) * 2, 4), np.uint8)
    g = [epic.grass_tile(s) for s in (1, 2, 3, 4)]
    for ty in range(sc.shape[0] // T + 1):
        for tx in range(sc.shape[1] // T + 1):
            t = g[(tx * 7 + ty * 13) % 4]
            sc[ty * T:(ty + 1) * T, tx * T:(tx + 1) * T] = t[:min(T, sc.shape[0] - ty * T), :min(T, sc.shape[1] - tx * T)]
    for i, im in enumerate((day, lit)):
        ox = 10 + i * (day.shape[1] + 20)
        m = im[..., 3] > 0
        sc[8:8 + im.shape[0], ox:ox + im.shape[1]][m] = im[m]
    Image.fromarray(sc).resize((sc.shape[1] * 4, sc.shape[0] * 4), Image.NEAREST).save(sys.argv[1] if len(sys.argv) > 1 else 'guardhouse.png')
