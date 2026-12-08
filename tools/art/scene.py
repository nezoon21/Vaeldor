"""Scena wzorcowa: sprawdzian stylu przed przeniesieniem go do gry."""
import random
import sys
from lib import canvas, paste, shadow_ellipse, shadow_rect, save
import assets as A

T = 16
TW, TH = 20, 12
OUT = sys.argv[1] if len(sys.argv) > 1 else 'scene.png'

# rogi terenu: 1 = sciezka
corners = [[0] * (TW + 1) for _ in range(TH + 1)]
def mark(cx0, cy0, cx1, cy1):
    for cy in range(cy0, cy1 + 1):
        for cx in range(cx0, cx1 + 1):
            corners[cy][cx] = 1
mark(0, 8, TW, 10)        # trakt
mark(6, 6, 7, 8)          # dojscie do drzwi tawerny
mark(14, 10, 15, TH)      # odnoga na poludnie

scene = canvas(TW * T, TH * T)
grass = [A.grass_tile(s) for s in (1, 2, 3, 4)]
cache = {}
for ty in range(TH):
    for tx in range(TW):
        c = (corners[ty][tx], corners[ty][tx + 1], corners[ty + 1][tx], corners[ty + 1][tx + 1])
        if c == (0, 0, 0, 0):
            tile = grass[(tx * 7 + ty * 13) % 4]
        else:
            var = (tx * 5 + ty * 11) % 4
            key = (c, var)
            if key not in cache:
                cache[key] = A.path_tile(c, seed=5 + var)
            tile = cache[key]
        scene[ty * T:(ty + 1) * T, tx * T:(tx + 1) * T] = tile

rnd = random.Random(9)
# kwiaty na trawie
spots = []
for _ in range(7):
    cx0, cy0 = rnd.randrange(10, TW * T - 16), rnd.randrange(10, TH * T - 16)
    kind = rnd.choice('rywb')
    for _ in range(rnd.randint(3, 5)):
        spots.append((cx0 + rnd.randint(-8, 8), cy0 + rnd.randint(-6, 6), kind))
for x, y, kind in spots:
    tx, ty = x // T, y // T
    if any(corners[ty + dy][tx + dx] for dy in (0, 1) for dx in (0, 1)):
        continue
    paste(scene, A.flower(kind, rnd.randrange(9)), x, y)

objs = []
tav = A.tavern()
objs.append((96, tav, 3 * T - 5, 96 - tav.shape[0], None))
for (bx, by, s) in ((268, 92, 1), (300, 186, 2), (22, 186, 3), (214, 62, 4)):
    t = A.tree(s)
    objs.append((by, t, bx - 24, by - t.shape[0] + 4, (bx + 4, by - 1, 15, 5)))
b = A.bush(3)
objs.append((100, b, 148, 84, (161, 100, 10, 3)))
b2 = A.bush(8, berries=False)
objs.append((170, b2, 60, 155, (73, 171, 10, 3)))
for (rx, ry, s) in ((206, 168, 4), (126, 176, 6), (300, 120, 7)):
    r = A.rock(s)
    objs.append((ry, r, rx, ry - r.shape[0], (rx + 9, ry, 7, 2.5)))
p = A.player_down()
objs.append((150, p, 120 - 8, 150 - 32, (121, 150, 5, 1.6, 0.25, (0, 0, 0))))

objs.sort(key=lambda o: o[0])
# cien domu: pas pod fundamentem i po prawej stronie
hx0 = 3 * T; hx1 = 3 * T + 8 * T
shadow_rect(scene, hx0 + 3, 96, hx1 + 3, 99, 0.5, (46, 74, 58))
shadow_rect(scene, hx1, 96 - 44 + 6, hx1 + 3, 95, 0.5, (46, 74, 58))
for _, img, x, y, sh in objs:
    if sh:
        shadow_ellipse(scene, *sh)
for _, img, x, y, sh in objs:
    paste(scene, img, x, y)

save(scene, OUT, 4)
save(scene, OUT.replace('.png', '_1x.png'), 1)
print('ok', OUT)
