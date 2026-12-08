"""Scena testowa Hollowmere (30x20 kafelkow): budynki A + natura/rekwizyty B, dzien i noc."""
import random
import numpy as np
import epic as EP
import buildings as BD
import nature as NT
import props as PR
import night as NG
from lib import canvas, paste, shadow_ellipse, shadow_rect, save

T = 16
TW, TH = 30, 20
SH = (16, 22, 36)


def compose(lit):
    corners = [[0] * (TW + 1) for _ in range(TH + 1)]
    def mark(a, b, c, d):
        for cy in range(b, d + 1):
            for cx in range(a, c + 1):
                corners[cy][cx] = 1
    mark(0, 11, TW, 13)                       # trakt
    mark(14, 9, 16, 11); mark(4, 9, 5, 11); mark(23, 9, 24, 11)
    mark(6, 13, 7, 17); mark(22, 13, 23, 17)
    sc = canvas(TW * T, TH * T)
    grass = [EP.grass_tile(s) for s in (1, 2, 3, 4)]
    cache = {}
    for ty in range(TH):
        for tx in range(TW):
            c = (corners[ty][tx], corners[ty][tx + 1], corners[ty + 1][tx], corners[ty + 1][tx + 1])
            if c == (0, 0, 0, 0):
                tile = grass[(tx * 7 + ty * 13) % 4]
            else:
                k = (c, (tx * 5 + ty * 11) % 4)
                if k not in cache:
                    cache[k] = EP.path_tile(c, 5 + k[1])
                tile = cache[k]
            sc[ty * T:(ty + 1) * T, tx * T:(tx + 1) * T] = tile

    emis = np.zeros(sc.shape[:2], bool)
    lights = []
    objs = []   # (sortY, img, x, y, shadow_ellipse | None, building_wall(x0,x1,base,top) | None, emissive)

    def building(fn, wall_tile_x, wall_off, base_row, tiles):
        img = fn(lit=lit)
        x = wall_tile_x * T - wall_off
        y = base_row * T - img.shape[0]
        objs.append((base_row * T, img, x, y, None, (wall_tile_x * T, (wall_tile_x + tiles) * T, base_row * T), True))

    building(BD.tavern, 10, 24, 9, 10)
    building(BD.house, 1, 5, 9, 7)
    building(BD.smithy, 21, 5, 9, 8)
    building(BD.shop, 4, 5, 18, 7)
    building(BD.farmhouse, 19, 5, 18, 7)

    def obj(img, bx, by, sh=None, em=False):
        x = bx - img.shape[1] // 2
        y = by - img.shape[0]
        objs.append((by, img, x, y, sh, None, em))

    rnd = random.Random(4)
    # drzewa na obrzezach
    for i, (bx, by) in enumerate(((14, 40), (40, 70), (440, 44), (468, 92), (12, 300), (470, 318), (250, 40), (262, 318))):
        kind = i % 4
        t = [NT.oak, NT.pine, NT.birch, NT.oak][kind](i)
        obj(t, bx, by, (bx + 5, by - 1, t.shape[1] * .32, 4.5))
    obj(NT.dead_tree(0), 214, 318, (219, 317, 10, 3))
    for bx, by, b in ((200, 140, True), (118, 300, False), (420, 170, False)):
        bu = NT.bush(rnd.randrange(9), b)
        obj(bu, bx, by, (bx + 4, by, 9, 3))
    for bx, by, s in ((380, 230, 'large'), (96, 236, 'medium'), (270, 300, 'small')):
        r = NT.rock(s, rnd.randrange(9))
        obj(r, bx, by, (bx + 4, by, r.shape[1] * .45, 2.5))
    obj(NT.boulder(1), 450, 250, (456, 250, 14, 4))
    obj(NT.stump(0), 60, 196, (65, 196, 9, 3))
    obj(NT.log(0), 340, 284, (346, 284, 13, 3))
    for _ in range(14):
        x, y = rnd.randrange(8, TW * T - 8), rnd.randrange(16, TH * T - 4)
        tx, ty = x // T, y // T
        if not any(corners[ty + a][tx + b] for a in (0, 1) for b in (0, 1)):
            obj(rnd.choice((NT.tall_grass, NT.mushrooms, lambda s: NT.flowers(rnd.choice('rywb'), s)))(rnd.randrange(3)), x, y)
    # rekwizyty
    obj(PR.well(), 296, 226, (302, 226, 16, 4))
    obj(PR.cart(), 410, 214, (416, 214, 20, 4))
    obj(PR.barrel_stack(), 196, 226, (202, 226, 12, 3))
    obj(PR.signpost(), 14, 210, (18, 210, 6, 2))
    for x in range(18 * T, 27 * T, T):
        objs.append((19 * T + 4, PR.fence_h(), x, 18 * T + 4 + 4 - 16, None, None, False))
    for lx in (72, 232, 376):
        lp = PR.lamp_post(0)
        obj(lp, lx, 11 * T + 2, (lx + 4, 11 * T + 2, 5, 2), em=True)
        lights.append((lx, 11 * T + 2 - lp.shape[0] + 8, 60, 1.15))
    hero = EP.hero()
    obj(hero, 248, 196, (250, 196, 6, 2))

    objs.sort(key=lambda o: o[0])
    for o in objs:
        if o[5]:
            x0, x1, base = o[5]
            shadow_rect(sc, x0 + 3, base, x1 + 3, base + 3, .5, SH)
            shadow_rect(sc, x1, base - 30, x1 + 3, base - 1, .45, SH)
        elif o[4]:
            shadow_ellipse(sc, *o[4], strength=.4, tint=SH)
    for o in objs:
        img, x, y = o[1], o[2], o[3]
        paste(sc, img, x, y)
        if lit and o[6]:
            m, ls = BD.emissive_lights(img, x, y)
            h, w = img.shape[:2]
            ys, xs = np.nonzero(m)
            for yy, xx in zip(ys, xs):
                if 0 <= y + yy < sc.shape[0] and 0 <= x + xx < sc.shape[1]:
                    emis[y + yy, x + xx] = True
            if o[5]:
                lights.extend(ls)
    return sc, emis, lights


if __name__ == '__main__':
    day, _, _ = compose(False)
    save(EP.grade(day), '/home/claude/art/review/wioska_dzien.png', 3)
    sc, emis, lights = compose(True)
    save(NG.light_frame(sc, emis, lights), '/home/claude/art/review/wioska_noc.png', 3)
    print('ok', len(lights), 'swiatel')
