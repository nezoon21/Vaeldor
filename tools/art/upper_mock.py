"""Makiety pietra tawerny: python3 upper_mock.py A|B wyjscie.png [skala]"""
import sys
import numpy as np
from PIL import Image
from epic import E, T
from lib import canvas
import interior as IN
import forge_interior as FG
import hero as HR
import upper_kit as U

SC = {}


def base(wt, ht):
    return np.zeros((ht * T, wt * T, 4), np.uint8)


def put(dst, src, x, y):
    """alfa-kompozycja src na dst w lewym-gornym rogu (x,y)."""
    h, w = src.shape[:2]
    x0, y0 = max(0, x), max(0, y)
    x1, y1 = min(dst.shape[1], x + w), min(dst.shape[0], y + h)
    if x1 <= x0 or y1 <= y0:
        return
    s = src[y0 - y:y1 - y, x0 - x:x1 - x]
    m = s[:, :, 3:4] > 0
    dst[y0:y1, x0:x1] = np.where(m, s, dst[y0:y1, x0:x1])


class Scene:
    def __init__(self, wt, ht):
        self.wt, self.ht = wt, ht
        self.img = base(wt, ht)
        self.items = []     # (sortY, sprite, x, y)
        self.lights = []    # (x, y, r, strength, rgb)
        self.shafts = []

    def tiles(self, fn):
        for ty in range(self.ht):
            for tx in range(self.wt):
                t = fn(tx, ty)
                if t is not None:
                    put(self.img, t, tx * T, ty * T)

    def obj(self, spr, fx, fy, light=None):
        h, w = spr.shape[:2]
        self.items.append((fy, spr, int(fx - w / 2), int(fy - h)))
        if light:
            self.lights.append((fx + light[0], fy - h + light[1], light[2], light[3], light[4] if len(light) > 4 else (255, 190, 110)))

    def flat(self, spr, fx, fy):
        h, w = spr.shape[:2]
        self.items.append((-1, spr, int(fx - w / 2), int(fy - h)))

    def at(self, spr, x, y, order=-2):
        self.items.append((order, spr, x, y))

    def render(self, ambient=(.55, .5, .72), out='out.png', scale=3):
        items = sorted(self.items, key=lambda t: t[0])
        for _, s, x, y in items:
            put(self.img, s, x, y)
        a = self.img[:, :, :3].astype(float) / 255
        # emisyjne piksele (zlote 2-3) zostaja jasne
        gd = np.zeros(a.shape[:2], bool)
        for c in (E['gold'][2], E['gold'][3]):
            gd |= np.all(self.img[:, :, :3] == np.array(c[:3]), axis=2)
        H, W = a.shape[:2]
        yy, xx = np.mgrid[0:H, 0:W]
        L = np.zeros((H, W, 3))
        for lt in self.lights:
            x, y, r, s = lt[:4]; rgb = lt[4] if len(lt) > 4 else (255, 190, 110)
            d = np.sqrt((xx - x) ** 2 + ((yy - y) * 1.25) ** 2) / r
            f = np.clip(1 - d, 0, 1) ** 1.6 * s
            L += f[:, :, None] * (np.array(rgb) / 255)
        for (x0, y0, x1, y1, sl, s, rgb) in self.shafts:           # skosne smugi swiatla z okna
            for yv in range(y0, y1):
                k = (yv - y0) / max(1, y1 - y0)
                xa, xb = int(x0 + sl * (yv - y0)), int(x1 + sl * (yv - y0))
                f = (1 - .6 * k) * s
                L[yv, max(0, xa):min(W, xb)] += f * (np.array(rgb) / 255)
        amb = np.array(ambient)
        lit = a * (amb + L * 1.1)
        lit = np.where(gd[:, :, None], np.maximum(lit, a * 1.0), lit)
        # lekki bloom
        out_img = np.clip(lit, 0, 1)
        im = Image.fromarray((out_img * 255).astype(np.uint8)).convert('RGB')
        im = im.resize((W * scale, H * scale), Image.NEAREST)
        im.save(out)
        return im


def floors(wt, ht, rooms, wallfn, seed=0):
    fl = [IN.floor_tile(s) for s in range(4)]
    def fn(tx, ty):
        k = rooms(tx, ty)
        if k == 'F':
            return fl[(tx * 7 + ty * 13) % 4]
        return wallfn(tx, ty, k)
    return fn


def hero(sc, x, y):
    sc.obj(HR.frames()[('down', 'idle')][0], x, y)


# ------------------------------------------------------------------ A
def build_A():
    wt, ht = 20, 14
    sc = Scene(wt, ht)
    wl = [IN.wall_tile(s) for s in range(3)]
    pf = [U.part_front(s) for s in range(2)]
    pt = [U.part_top(s) for s in range(2)]
    vd = [U.void_tile(s) for s in range(3)]
    fl = [IN.floor_tile(s) for s in range(4)]
    cols_wall = {0, 6, 13, 19}
    doors = {3, 4, 9, 10, 15, 16}

    def fn(tx, ty):
        if tx == 0 or tx == 19:
            return wl[(tx + ty) % 3]
        if ty <= 2:
            return pt[0] if tx in (6, 13) else fl[0]
        if ty == 8:
            return fl[1] if tx in doors else pf[tx % 2]
        if ty == 13:
            return vd[tx % 3]
        if tx in (6, 13) and ty < 8:
            return pt[tx % 2]
        return fl[(tx * 7 + ty * 13) % 4]
    sc.tiles(fn)
    # sciany tylne pokoi
    R = [(1, 5, dict(windows=(32,), sconces=(8,), curt=(32,), pics=((60, 9, 11, 14, 'land'),))),
         (7, 6, dict(windows=(40,), sconces=(8, 84), curt=(40,), pics=((8, 9, 12, 15, 'port'), (74, 9, 12, 15, 'land')))),
         (14, 5, dict(windows=(52,), sconces=(70,), hooks=(4,), pics=()))]
    for (x0, w, kw) in R:
        d = U.wall_face(w, lit=False, **kw)
        sc.at(d, x0 * T, 0)
        sc.lights.append((x0 * T + kw['windows'][0] + 8, 26, 34, .5, (150, 170, 255)))
        sc.shafts.append((x0 * T + kw['windows'][0] - 2, 40, x0 * T + kw['windows'][0] + 16, 120, .55, .16, (170, 190, 255)))
        for sx in kw.get('sconces', ()):
            sc.lights.append((x0 * T + sx, 20, 38, .65))
    # plakietki i drzwi
    for i, dx in enumerate((3, 9, 15)):
        sc.at(U.doorway(32, 34, str(i + 1)), dx * T, 8 * T - 18)
    # R1
    sc.obj(IN.bed(), 38, 98); sc.obj(U.washstand(), 84, 78); sc.obj(IN.chest(), 84, 120); sc.obj(IN.stool(), 60, 116)
    sc.flat(IN.rug(), 54, 118)
    # R2
    sc.obj(U.canopy_bed(), 142, 96); sc.obj(U.wardrobe(), 196, 82)
    sc.obj(U.desk(), 190, 124, light=(-12, 4, 44, .6))
    sc.flat(IN.rug(), 150, 122); sc.obj(IN.stool(), 160, 126)
    # R3
    sc.obj(IN.bed(), 252, 98); sc.obj(IN.chest(), 258, 124)
    sc.obj(FG.weapon_rack(), 296, 90); sc.obj(U.desk(), 286, 124, light=(-12, 4, 40, .55)) if False else None
    sc.obj(IN.round_table(1), 280, 122, light=(12, 2, 40, .6)); sc.obj(IN.stool(), 258, 114)
    # korytarz
    for x in (16, 144, 272):
        sc.flat(U.runner(128, 16), x + 64, 184)
    sc.obj(U.standing_clock(), 34, 168)
    for x in (100, 204, 304 - 30):
        sc.obj(U.candelabra(), x, 168, light=(0, 6, 58, .85))
    sc.obj(U.stair_hole(), 270, 208)
    for x in range(1 * T, 19 * T, 96):
        sc.at(U.balustrade(min(96, 19 * T - x), 24), x, 196, order=300)
    sc.lights.append((96, 214, 120, .4, (255, 160, 70)))
    hero(sc, 100, 190)
    return sc


# ------------------------------------------------------------------ B
def build_B():
    wt, ht = 20, 13
    sc = Scene(wt, ht)
    wl = [IN.wall_tile(s) for s in range(3)]
    pt = [U.part_top(s) for s in range(2)]
    fl = [IN.floor_tile(s + 8) for s in range(4)]

    def fn(tx, ty):
        if tx == 0 or tx == 19 or ty == 12:
            return wl[(tx + ty) % 3]
        if ty <= 2:
            return fl[0]
        if tx == 11 and ty < 8:
            return wl[ty % 3]
        return fl[(tx * 7 + ty * 13) % 4]
    sc.tiles(fn)
    d = U.roof_face(18, dormers=(52, 172, 252))
    sc.at(d, T, 0)
    for wx in (52, 172, 252):
        sc.lights.append((T + wx + 7, 30, 40, .5, (150, 170, 255)))
        sc.shafts.append((T + wx - 4, 44, T + wx + 18, 150, .9, .2, (180, 196, 255)))
    # dormitorium
    for x in (36, 84, 132):
        sc.obj(U.bunk(), x + 14, 92)
    for x in (44, 96):
        sc.obj(U.cot(), x + 16, 148)
    sc.obj(U.folding_screen(), 150, 142)
    sc.obj(IN.chest(), 150, 112) if False else sc.obj(IN.chest(), 176 - 8, 70)
    sc.obj(U.lantern_floor(), 76, 124, light=(7, 5, 60, .9)) if False else None
    # srodek
    sc.obj(U.stair_hole(), 206, 204)
    sc.flat(IN.rug(), 210, 140)
    sc.obj(IN.round_table(0), 210, 130, light=(12, 2, 56, .9))
    sc.obj(IN.stool(), 190, 134); sc.obj(IN.stool(), 234, 134)
    # kwatera wlasciciela
    sc.obj(U.bed_big(), 262, 92); sc.obj(U.desk(), 300, 118, light=(-12, 4, 44, .6))
    sc.obj(U.tankard_shrine(), 235, 80, light=(-6, 24, 34, .7))
    sc.obj(U.standing_clock(), 296, 78) if False else None
    # skladzik
    sc.obj(U.hanging_rack(), 262, 172, light=(0, 24, 40, .3))
    sc.obj(U.crate_stack(), 292, 190); sc.obj(U.sack_pile(), 240, 192)
    sc.obj(U.ladder(), 300, 160)
    sc.obj(U.lantern_floor(), 160, 190, light=(7, 5, 56, .8))
    sc.obj(U.spinning_wheel(), 40, 204); sc.obj(U.clothesline(), 118, 200)
    sc.obj(IN.chest(), 84, 150) if False else None
    sc.obj(IN.chest(), 76, 150); sc.obj(IN.chest(), 128, 150)
    sc.obj(U.sack_pile(), 150, 206) if False else None
    hero(sc, 168, 150)
    return sc


def build_hall():
    import forge_interior  # noqa
    wt, ht = 22, 13
    sc = Scene(wt, ht)
    wl = [IN.wall_tile(s) for s in range(3)]
    ce = [U.ceil_tile(s) for s in range(3)]
    pf = [U.part_front(s) for s in range(2)]
    fl = [IN.floor_tile(s) for s in range(4)]

    def fn(tx, ty):
        if tx in (0, 21) or ty == 12:
            return wl[(tx + ty) % 3]
        if 1 <= tx <= 5:
            return ce[(tx + ty) % 3]
        if tx == 6:
            return pf[ty % 2]
        return fl[(tx * 7 + ty * 13) % 4]
    sc.tiles(fn)
    sc.at(U.wall_face(14, windows=(20,), curt=(20,), sconces=(56, 140), pics=((126, 9, 11, 14, 'land'),), lit=False), 7 * T, 0)
    sc.lights += [(7 * T + 28, 26, 36, .5, (150, 170, 255)), (7 * T + 28, 22, 40, .6)]
    sc.shafts.append((7 * T + 18, 40, 7 * T + 36, 120, .5, .15, (170, 190, 255)))
    for i, fy in enumerate((62, 126, 190)):
        sc.at(U.door_side(str(i + 1)), 6 * T - 2, fy - 40)
        sc.lights.append((6 * T + 20, fy - 22, 26, .5))
    sc.obj(IN.fireplace(0), 7 * T + 96, 48, light=(0, 40, 130, 1.3))
    sc.obj(U.armchair(), 7 * T + 60, 92); sc.obj(U.armchair(), 7 * T + 132, 92)
    sc.flat(U.big_rug(), 7 * T + 96, 112)
    sc.obj(U.bookcase(), 7 * T + 170, 52); sc.obj(U.bookcase(), 7 * T + 208, 52)
    sc.obj(IN.round_table(0), 7 * T + 190, 120, light=(12, 2, 56, .8)); sc.obj(U.armchair(), 7 * T + 190, 142)
    sc.obj(IN.stool(), 7 * T + 218, 128)
    sc.obj(U.plant_pot(), 7 * T + 4, 62); sc.obj(U.plant_pot(), 21 * T - 14, 70)
    sc.obj(U.standing_clock(), 7 * T + 78 + 10, 175) if False else None
    sc.obj(IN.bench(), 7 * T + 34, 74)
    sc.obj(U.candelabra(), 7 * T + 14, 140, light=(0, 6, 60, .8)); sc.obj(U.candelabra(), 7 * T + 150, 188, light=(0, 6, 60, .8))
    sc.obj(U.stair_hole(), 19 * T + 4, 192)
    sc.obj(IN.round_table(1), 7 * T + 70, 176, light=(12, 2, 44, .6)); sc.obj(IN.stool(), 7 * T + 50, 182); sc.obj(IN.stool(), 7 * T + 94, 182)
    hero(sc, 7 * T + 100, 140)
    return sc


if __name__ == '__main__':
    which = sys.argv[1]
    out = sys.argv[2]
    scale = int(sys.argv[3]) if len(sys.argv) > 3 else 3
    sc = {'A': build_A, 'B': build_B, 'H': build_hall}[which]()
    sc.render(out=out, scale=scale)


