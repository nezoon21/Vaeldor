"""Eksport grafiki z generatorow do gry: assets/*.png + assets/manifest.json.

Uruchom z katalogu tools/art:  python3 export_game.py
(wymaga numpy i Pillow:  pip3 install numpy pillow)

Manifest opisuje kazdy sprite wedlug zasad silnika (src/engine/objects.js):
  foot   [x, y]        punkt stop w obrazku (y = wiersz pod ostatnim pikselem podstawy)
  base   [x, y, w, h]  prostokat kolizji wzgledem punktu stop (albo null)
  fade   [y0, y1]      wiersze obrazka, ktore robia sie polprzezroczyste nad postacia (dach, korona)
  door   [x0, x1]      zakres drzwi w obrazku (strefa wejscia dla walidatora)
  lights [[x, y, r, s]] swiatla nocne wzgledem lewego-gornego rogu obrazka (z emissive_lights)
  shadow {...}         cien rzucany dodawany przez scene (sprite'y go nie maja)
"""
import json
import os
import numpy as np
from PIL import Image

import epic
import buildings as B
import nature as N
import props as P
import hero as HR
import interior as IN
import shop_interior as SH
import shop_hands as SHH
import forge_interior as FG
import farm_interior as FM
import guardhouse as GH
import homes as HM

T = 16
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'assets')
os.makedirs(os.path.join(OUT, 'sprites'), exist_ok=True)

manifest = {'tile': T, 'sprites': {}}


def save_png(img, rel):
    Image.fromarray(np.ascontiguousarray(img)).save(os.path.join(OUT, rel))
    return rel


def opaque(img):
    return img[:, :, 3] > 0


def bottom_info(img, rows=3):
    """Srodek i szerokosc nieprzezroczystych kolumn w dolnych wierszach + y pod ostatnim pikselem."""
    a = opaque(img)
    ys = np.where(a.any(axis=1))[0]
    last = ys.max()
    band = a[max(0, last - rows + 1):last + 1].any(axis=0)
    xs = np.where(band)[0]
    return (xs.min() + xs.max() + 1) / 2, xs.max() - xs.min() + 1, last + 1


def add(name, imgs, foot, base, **kw):
    """imgs: obraz albo lista klatek. kw: night, fade, door, lights, shadow, flat, allowOnPath, kind."""
    if not isinstance(imgs, list):
        imgs = [imgs]
    frames = [save_png(im, f'sprites/{name}{"" if len(imgs) == 1 else "_" + str(i)}.png') for i, im in enumerate(imgs)]
    d = {'frames': frames, 'w': int(imgs[0].shape[1]), 'h': int(imgs[0].shape[0]),
         'foot': [int(round(foot[0])), int(foot[1])], 'base': base}
    night = kw.pop('night', None)
    if night is not None:
        d['night'] = save_png(night, f'sprites/{name}_night.png')
    for k, v in kw.items():
        if v is not None:
            d[k] = v
    manifest['sprites'][name] = d


def lights_of(img, r=24, s=.75):
    _, ls = B.emissive_lights(img, 0, 0, r, s)
    return [[round(x, 1), round(y, 1), round(rr, 1), round(ss, 2)] for x, y, rr, ss in ls]


# ---------------------------------------------------------------- budynki
# top = gorna krawedz dachu (bez komina), roof = dolna krawedz okapu, door = drzwi (x0, x1) w obrazku.
# Liczby przepisane z buildings.py (house/tavern/smithy/shop/farmhouse).
BUILD = {
    'tavern':    dict(fn=B.tavern, tiles=10, top=30, roof=70, door=(71, 97)),
    'house':     dict(fn=B.house, tiles=7, top=14, roof=54, door=(52, 70)),
    'smithy':    dict(fn=B.smithy, tiles=8, top=22, roof=60, door=(37, 55)),
    'shop':      dict(fn=B.shop, tiles=7, top=14, roof=52, door=(85, 103)),
    'farmhouse': dict(fn=B.farmhouse, tiles=7, top=12, roof=54, door=(44, 61)),
    'guardhouse': dict(fn=GH.guardhouse, tiles=10, top=16, roof=60, door=(76, 94), depth=56),
}
def chimney_top(img):
    """Najwyzszy szeroki (>= 6 px) pas nieprzezroczysty = czapa komina. Zwraca [x srodka, y]."""
    a = img[:, :, 3] > 0
    for y in range(a.shape[0]):
        xs = np.where(a[y])[0]
        if len(xs) >= 6:
            runs, start = [], xs[0]
            for i in range(1, len(xs) + 1):
                if i == len(xs) or xs[i] != xs[i - 1] + 1:
                    runs.append((start, xs[i - 1])); start = xs[i] if i < len(xs) else 0
            r = max(runs, key=lambda t: t[1] - t[0])
            if r[1] - r[0] >= 5:
                return [int((r[0] + r[1]) // 2), int(y)]
    return None


for name, b in BUILD.items():
    day, lit = b['fn'](False), b['fn'](True)
    bx = B.BASE_X[name]
    BW = b['tiles'] * T
    H = day.shape[0]
    # ZALOZENIE: glebokosc podstawy = wysokosc sprite'a - gora dachu - 24 px. Postac stojaca za domem
    # chowa sie wtedy pod dachem (ktory przezroczystnieje), a glowa wystaje nad kalenice jak w 3/4.
    depth = b.get('depth') or H - b['top'] - 24 - B.EXTRA[name]
    add(name, day, (bx + BW / 2, H), [-BW // 2, -depth, BW, depth], night=lit, kind='building',
        fade=[0, b['roof']], door=list(b['door']), lights=lights_of(lit), wallX=[bx, bx + BW], smoke=chimney_top(day),
        shadow={'type': 'building', 'x0': -BW // 2, 'x1': BW // 2})

# ---------------------------------------------------------------- natura

TREE_K = 1.3   # drzewa wyzsze o 30% (proporcje wzgledem bohatera 40 px), skalowanie najblizszym sasiadem


def scale_nn(img, k):
    im = Image.fromarray(np.ascontiguousarray(img))
    return np.array(im.resize((round(im.width * k), round(im.height * k)), Image.NEAREST))


def tree(name, img, base=(6, 3), fade_keep=14):
    img = scale_nn(img, TREE_K)
    base = (round(base[0] * 1.3), base[1])
    fade_keep = round(fade_keep * 1.3)
    cx, w, h = bottom_info(img)
    add(name, img, (cx, h), [-base[0] // 2, -base[1], base[0], base[1]], kind='tree',
        fade=[0, int(h - fade_keep)],
        shadow={'type': 'ellipse', 'dx': 5, 'dy': -1, 'rx': round(img.shape[1] * .32, 1), 'ry': 4.5})


for s in range(4):
    tree(f'oak{s}', N.oak(s))
for s in range(3):
    tree(f'pine{s}', N.pine(s), fade_keep=12)
for s in range(4):
    tree(f'birch{s}', N.birch(s), base=(5, 3), fade_keep=16)
tree('dead_tree0', N.dead_tree(0), fade_keep=10)


def solid(name, img, bw, bh, shadow=None, cx=None, **kw):
    cx0, w, h = bottom_info(img)
    cx = cx0 if cx is None else cx
    add(name, img, (cx, h), [-bw // 2, -bh, bw, bh], shadow=shadow, **kw)


for s in range(4):
    bu = N.bush(s * 2 + 1, s % 2 == 0)
    solid(f'bush{s}', bu, 14, 5, {'type': 'ellipse', 'dx': 3, 'dy': 0, 'rx': 9, 'ry': 3})
for size, (bw, bh) in (('small', (8, 4)), ('medium', (12, 5)), ('large', (18, 7))):
    for s in range(2):
        r = N.rock(size, s * 3 + 1)
        solid(f'rock_{size}{s}', r, bw, bh, {'type': 'ellipse', 'dx': 3, 'dy': 0, 'rx': round(r.shape[1] * .45, 1), 'ry': 2.5})
solid('boulder0', N.boulder(1), 24, 8, {'type': 'ellipse', 'dx': 4, 'dy': 0, 'rx': 14, 'ry': 4})
solid('stump0', N.stump(0), 14, 5, {'type': 'ellipse', 'dx': 4, 'dy': 0, 'rx': 9, 'ry': 3})
solid('log0', N.log(0), 26, 5, {'type': 'ellipse', 'dx': 4, 'dy': 0, 'rx': 13, 'ry': 3})

# drobne dekoracje plaskie (bez kolizji, pod postaciami)
for s in range(3):
    for nm, fn in (('tallgrass', N.tall_grass), ('mushrooms', N.mushrooms)):
        img = fn(s)
        cx, w, h = bottom_info(img)
        add(f'{nm}{s}', img, (cx, h), None, flat=True)
    for k in 'rywb':
        img = N.flowers(k, s)
        cx, w, h = bottom_info(img)
        add(f'flowers_{k}{s}', img, (cx, h), None, flat=True)

# ---------------------------------------------------------------- rekwizyty
solid('well', P.well(), 26, 10, {'type': 'ellipse', 'dx': 4, 'dy': 0, 'rx': 16, 'ry': 4}, allowOnPath=True, kind='well')
solid('cart', P.cart(), 38, 7, {'type': 'ellipse', 'dx': 4, 'dy': 0, 'rx': 20, 'ry': 4}, cx=23)
solid('barrel_stack', P.barrel_stack(), 24, 8, {'type': 'ellipse', 'dx': 4, 'dy': 0, 'rx': 12, 'ry': 3})
solid('signpost', P.signpost(), 4, 3, {'type': 'ellipse', 'dx': 4, 'dy': 0, 'rx': 6, 'ry': 2}, kind='sign')
solid('barrel', P.barrel(), 12, 5, {'type': 'ellipse', 'dx': 3, 'dy': 0, 'rx': 7, 'ry': 2.5})
solid('crate', P.crate(), 14, 6, {'type': 'ellipse', 'dx': 3, 'dy': 0, 'rx': 8, 'ry': 2.5})
solid('sack', P.sack(), 12, 4, {'type': 'ellipse', 'dx': 3, 'dy': 0, 'rx': 7, 'ry': 2})
for nm, fn in (('fence_h', P.fence_h), ('fence_v', P.fence_v), ('fence_post', P.fence_post)):
    img = fn()
    _, _, h = bottom_info(img)
    bw = 16 if nm == 'fence_h' else 6
    add(nm, img, (8, h), [-bw // 2, -4, bw, 4] if nm != 'fence_v' else [-3, -16, 6, 16], kind='fence')

# latarnia: plomien w 3 klatkach (wariant C: plama swiatla stoi, migocze tylko plomien)
lamps = [P.lamp_post(i) for i in range(3)]
cx, w, h = bottom_info(lamps[0])
add('lamp', lamps, (cx, h), [-4, -3, 8, 3], kind='lamp', emissiveAlways=True,
    lights=[[7, 9, 60, 1.15]], shadow={'type': 'ellipse', 'dx': 4, 'dy': 0, 'rx': 5, 'ry': 2})

# ---------------------------------------------------------------- wnetrze tawerny
ROOM_W = 18                     # szerokosc sali w kafelkach (z murami bocznymi)
WALL_ARGS = dict(windows=(108, 140), shelves=(20,), board=70, sconces=(62, 100, 170))
wall_day, wall_lit = IN.back_wall(ROOM_W - 2, lit=False, **WALL_ARGS), IN.back_wall(ROOM_W - 2, lit=True, **WALL_ARGS)
add('tavern_wall', wall_day, (wall_day.shape[1] / 2, wall_day.shape[0]), [-wall_day.shape[1] // 2, -10, wall_day.shape[1], 10],
    night=wall_lit, kind='wall', emissiveAlways=True, lights=lights_of(wall_lit, 26, .7))
ROOM_ARGS = dict(windows=(56,), sconces=(100,))
room_day, room_lit = IN.back_wall(8, lit=False, **ROOM_ARGS), IN.back_wall(8, lit=True, **ROOM_ARGS)
add('room_wall', room_day, (room_day.shape[1] / 2, room_day.shape[0]), [-room_day.shape[1] // 2, -10, room_day.shape[1], 10],
    night=room_lit, kind='wall', emissiveAlways=True, lights=lights_of(room_lit, 26, .7))
fires = [IN.fireplace(i) for i in range(3)]
add('fireplace', fires, (24, 56), [-24, -14, 48, 14], kind='fireplace', emissiveAlways=True,
    lights=[[24, 46, 120, 1.5], [24, 50, 50, .6]])
solid('bar_counter', IN.bar_counter(), 96, 14, {'type': 'ellipse', 'dx': 3, 'dy': 0, 'rx': 50, 'ry': 3}, kind='bar')
solid('keg_rack', IN.keg_rack(), 46, 8, None)
for s_ in range(2):
    tb = IN.round_table(s_)
    cx, w, h = bottom_info(tb)
    add(f'table{s_}', tb, (16, h), [-12, -8, 24, 8], kind='table', emissiveAlways=True,
        lights=[[12 + s_ % 3, 2, 36, .8]], shadow={'type': 'ellipse', 'dx': 2, 'dy': -2, 'rx': 14, 'ry': 4})
solid('bed', IN.bed(), 32, 22, {'type': 'ellipse', 'dx': 2, 'dy': 0, 'rx': 17, 'ry': 3}, kind='bed')
solid('chest', IN.chest(), 20, 8, {'type': 'ellipse', 'dx': 1, 'dy': 0, 'rx': 11, 'ry': 2.5}, kind='chest')
solid('stairs', IN.stairs(), 30, 10, None, kind='stairs')
solid('stool', IN.stool(), 8, 4, {'type': 'ellipse', 'dx': 2, 'dy': 0, 'rx': 5, 'ry': 2})
solid('bench', IN.bench(), 36, 5, {'type': 'ellipse', 'dx': 2, 'dy': 0, 'rx': 19, 'ry': 2.5})
for nm, img in (('rug', IN.rug()), ('door_mat', IN.door_mat())):
    add(nm, img, (img.shape[1] / 2, img.shape[0]), None, flat=True)


# ---------------------------------------------------------------- sklep Maeve (shop_interior.py)
_fr, _tag = SH.st_fruit()
_wd, _wl = SH.shop_wall(16, False), SH.shop_wall(16, True)
add('shop_wall', _wd, (_wd.shape[1] / 2, _wd.shape[0]), [-_wd.shape[1] // 2, -10, _wd.shape[1], 10],
    night=_wl, kind='wall', emissiveAlways=True, lights=lights_of(_wl, 26, .7))
solid('st_fruit', _fr, 52, 10, {'type': 'ellipse', 'dx': 2, 'dy': 0, 'rx': 28, 'ry': 3}, kind='stall', tag=list(_tag), cx=24)  # cx=24: sprite poszerzony o tabliczke z prawej
solid('st_bread', SH.st_bread(), 38, 10, None, kind='stall', tag=list(SH.TAGS['st_bread']))
solid('st_goods', SH.st_goods(), 46, 10, None, kind='stall', tag=list(SH.TAGS['st_goods']))
solid('st_clothes', SH.st_clothes(), 52, 10, None, kind='stall', tag=list(SH.TAGS['st_clothes']))
solid('st_arms', SH.st_arms(), 40, 10, None, kind='stall', tag=list(SH.TAGS['st_arms']))
_kr = SH.kredens()
add('kredens', _kr, (_kr.shape[1] / 2, _kr.shape[0]), [-10, -48, 20, 48], kind='cupboard')
_ct = SH.counter()
add('shop_counter', _ct, (_ct.shape[1] / 2, _ct.shape[0]), [-56, -14, 112, 14], kind='counter',
    shadow={'type': 'ellipse', 'dx': 3, 'dy': 0, 'rx': 58, 'ry': 3})
_bs = SH.basket_stack()
add('basket_stack', _bs, (_bs.shape[1] / 2, _bs.shape[0]), [-12, -6, 24, 6], kind='baskets',
    shadow={'type': 'ellipse', 'dx': 2, 'dy': 0, 'rx': 14, 'ry': 2.5})
add('basket_front', SH.basket_front(), (6, 8), None, flat=True)
add('basket_back', SH.basket_back(), (6, 12), None, flat=True)
add('door_bell', [SH.door_bell_img(i) for i in range(3)], (4, 10), None, flat=True)

# ---------------------------------------------------------------- kuznia Brogana (forge_interior.py)
_fd, _fl = FG.forge_wall(False), FG.forge_wall(True)
add('forge_wall', _fd, (_fd.shape[1] / 2, _fd.shape[0]), [-_fd.shape[1] // 2, -10, _fd.shape[1], 10],
    night=_fl, kind='wall', emissiveAlways=True, lights=lights_of(_fl, 26, .5))
add('hearth', [FG.hearth(i) for i in range(6)], (32, 80), [-26, -16, 52, 16], kind='hearth', emissiveAlways=True,
    lights=[[32, 56, 130, 1.5], [32, 62, 60, .7]])
add('anvil', [FG.anvil(False), FG.anvil(True)], (16, 30), [-11, -7, 22, 7], kind='anvil', emissiveAlways=True,
    shadow={'type': 'ellipse', 'dx': 2, 'dy': 0, 'rx': 14, 'ry': 3})
add('quench_tub', FG.tub(), (14, 28), [-12, -6, 24, 6], kind='tub', shadow={'type': 'ellipse', 'dx': 2, 'dy': 0, 'rx': 14, 'ry': 3})
add('bellows', [np.ascontiguousarray(FG.bellows(i)[:, ::-1]) for i in range(3)], (18, 44), [-16, -7, 32, 7], kind='bellows',
    shadow={'type': 'ellipse', 'dx': 2, 'dy': 0, 'rx': 17, 'ry': 3})
add('grindstone', [FG.grindstone(0), FG.grindstone(1)], (16, 34), [-12, -6, 24, 6], kind='grindstone',
    shadow={'type': 'ellipse', 'dx': 2, 'dy': 0, 'rx': 14, 'ry': 3})
add('weapon_rack', FG.weapon_rack(), (22, 48), [-20, -6, 40, 6], kind='rack', rack='weapons')
add('pole_rack', FG.pole_rack(), (22, 56), [-20, -6, 40, 6], kind='rack', rack='shields')
add('armor_stand', FG.armor_stand(), (15, 56), [-10, -5, 20, 5], kind='rack', rack='armor')
_fc = FG.counter()
add('forge_counter', _fc, (_fc.shape[1] / 2, _fc.shape[0]), [-48, -14, 96, 14], kind='counter',
    shadow={'type': 'ellipse', 'dx': 3, 'dy': 0, 'rx': 50, 'ry': 3})
add('coal_bin', FG.coal_bin(), (15, 24), [-14, -6, 28, 6], kind='bin', shadow={'type': 'ellipse', 'dx': 2, 'dy': 0, 'rx': 15, 'ry': 3})
add('ingots', FG.ingots(), (13, 16), [-12, -4, 24, 4], kind='ingots')
add('soot_patch', FG.soot_patch(), (22, 18), None, flat=True)

# ---------------------------------------------------------------- dom farmera Pella (farm_interior.py)
_wd, _wl = FM.farm_wall(False), FM.farm_wall(True)
add('farm_wall', _wd, (_wd.shape[1] / 2, _wd.shape[0]), [-_wd.shape[1] // 2, -10, _wd.shape[1], 10],
    night=_wl, kind='wall', emissiveAlways=True, lights=lights_of(_wl, 26, .5))
add('farm_stove', [FM.farm_stove(i) for i in range(4)], (22, 66), [-18, -7, 36, 7], kind='stove', emissiveAlways=True,
    lights=[[22, 58, 90, 1.2], [22, 62, 40, .6]], shadow={'type': 'ellipse', 'dx': 2, 'dy': 0, 'rx': 21, 'ry': 3})
add('farm_bench', FM.farm_bench(), (26, 34), [-24, -7, 48, 7], kind='bench', shadow={'type': 'ellipse', 'dx': 2, 'dy': 0, 'rx': 25, 'ry': 3})
_fc2 = FM.farm_counter()
add('farm_counter', _fc2, (_fc2.shape[1] / 2, _fc2.shape[0]), [-46, -9, 92, 9], kind='counter',
    shadow={'type': 'ellipse', 'dx': 3, 'dy': 0, 'rx': 48, 'ry': 3})
add('harvest_crate', [FM.harvest_crate(i) for i in range(4)], (13, 35), [-11, -6, 22, 6], kind='crate',
    shadow={'type': 'ellipse', 'dx': 2, 'dy': 0, 'rx': 13, 'ry': 3})
add('pantry', FM.pantry(), (18, 62), [-16, -6, 32, 6], kind='cupboard', shadow={'type': 'ellipse', 'dx': 2, 'dy': 0, 'rx': 17, 'ry': 3})
add('farm_bed', [FM.farm_bed(i) for i in range(3)], (18, 40), [-16, -22, 32, 22], kind='farmbed',
    shadow={'type': 'ellipse', 'dx': 2, 'dy': 0, 'rx': 17, 'ry': 3})
add('dog_sleep', [FM.dog_sleep(i) for i in range(2)], (15, 15), [-12, -5, 24, 5], kind='dog')
add('grain_bin', FM.grain_bin(), (18, 30), [-16, -7, 32, 7], kind='bin', shadow={'type': 'ellipse', 'dx': 2, 'dy': 0, 'rx': 18, 'ry': 3})
add('seed_sacks', FM.seed_sacks(), (22, 22), [-20, -5, 40, 5], kind='seeds')
add('churn', FM.churn(), (15, 36), [-12, -6, 24, 6], kind='churn', shadow={'type': 'ellipse', 'dx': 2, 'dy': 0, 'rx': 14, 'ry': 3})

# ---------------------------------------------------------------- chata leśnika i strażnica (homes.py)
_w1, _w1l = HM.cabin_wall(False), HM.cabin_wall(True)
add('cabin_wall', _w1, (_w1.shape[1] / 2, _w1.shape[0]), [-_w1.shape[1] // 2, -10, _w1.shape[1], 10], night=_w1l, kind='wall',
    emissiveAlways=True, lights=lights_of(_w1l, 26, .5))
add('cabin_hearth', [HM.cabin_hearth(i) for i in range(4)], (26, 56), [-24, -8, 48, 8], kind='stove', emissiveAlways=True,
    lights=[[26, 48, 90, 1.2], [26, 52, 40, .6]], shadow={'type': 'ellipse', 'dx': 2, 'dy': 0, 'rx': 25, 'ry': 3})
add('cabin_bench', HM.cabin_bench(), (30, 30), [-28, -7, 56, 7], kind='bench', shadow={'type': 'ellipse', 'dx': 2, 'dy': 0, 'rx': 29, 'ry': 3})
add('pelt_frame', HM.pelt_frame(), (19, 52), [-14, -4, 28, 4], kind='frame')
add('bow_rack', HM.bow_rack(), (17, 52), [-14, -4, 28, 4], kind='rack')
add('cabin_bed', [HM.cabin_bed(i) for i in range(3)], (19, 40), [-17, -22, 34, 22], kind='farmbed', shadow={'type': 'ellipse', 'dx': 2, 'dy': 0, 'rx': 18, 'ry': 3})
add('cat_sleep', [HM.cat_sleep(i) for i in range(2)], (10, 11), [-8, -3, 16, 3], kind='cat')
add('trap_pile', HM.trap_pile(), (16, 18), [-14, -3, 28, 3], kind='traps')
add('firewood', HM.firewood(), (20, 34), [-18, -5, 36, 5], kind='firewood', shadow={'type': 'ellipse', 'dx': 2, 'dy': 0, 'rx': 20, 'ry': 3})
_w2, _w2l = HM.guard_wall(False), HM.guard_wall(True)
add('guard_wall', _w2, (_w2.shape[1] / 2, _w2.shape[0]), [-_w2.shape[1] // 2, -10, _w2.shape[1], 10], night=_w2l, kind='wall',
    emissiveAlways=True, lights=lights_of(_w2l, 26, .5))
_gd = HM.guard_desk()
add('guard_desk', _gd, (_gd.shape[1] / 2, _gd.shape[0]), [-34, -9, 68, 9], kind='counter', emissiveAlways=True,
    lights=[[10, 8, 36, .5]], shadow={'type': 'ellipse', 'dx': 3, 'dy': 0, 'rx': 36, 'ry': 3})
add('guard_stove', [HM.guard_stove(i) for i in range(4)], (16, 52), [-14, -7, 28, 7], kind='stove', emissiveAlways=True,
    lights=[[16, 46, 70, 1.0]], shadow={'type': 'ellipse', 'dx': 2, 'dy': 0, 'rx': 15, 'ry': 3})
add('guard_cell', HM.cell(), (26, 64), [-24, -8, 48, 8], kind='cell', shadow={'type': 'ellipse', 'dx': 2, 'dy': 0, 'rx': 26, 'ry': 3})
add('guard_bunk_full', HM.bunk(1), (22, 50), [-20, -22, 40, 22], kind='farmbed', shadow={'type': 'ellipse', 'dx': 2, 'dy': 0, 'rx': 21, 'ry': 3})
add('guard_bunk', [HM.bunk(i) for i in range(3)], (22, 50), [-20, -22, 40, 22], kind='farmbed', shadow={'type': 'ellipse', 'dx': 2, 'dy': 0, 'rx': 21, 'ry': 3})
add('dummy', HM.dummy(), (12, 46), [-6, -4, 12, 4], kind='dummy')

# ---------------------------------------------------------------- teren
tiles = np.zeros((T * 10, T * 16, 4), np.uint8)
for s_ in range(4):
    tiles[7 * T:8 * T, s_ * T:(s_ + 1) * T] = FM.farm_floor_tile(s_)
    tiles[8 * T:9 * T, s_ * T:(s_ + 1) * T] = HM.cabin_floor_tile(s_)
    tiles[9 * T:10 * T, s_ * T:(s_ + 1) * T] = HM.guard_floor_tile(s_)
for s in range(4):
    tiles[6 * T:7 * T, s * T:(s + 1) * T] = FG.forge_floor_tile(s)
for s in range(4):
    tiles[5 * T:6 * T, s * T:(s + 1) * T] = IN.floor_tile(s)
tiles[5 * T:6 * T, 4 * T:5 * T] = IN.wall_tile()
for s in range(8):
    tiles[0:T, s * T:(s + 1) * T] = epic.grass_tile(s + 1)
for v in range(4):
    for idx in range(1, 16):
        c = ((idx >> 3) & 1, (idx >> 2) & 1, (idx >> 1) & 1, idx & 1)
        tiles[(v + 1) * T:(v + 2) * T, idx * T:(idx + 1) * T] = epic.path_tile(c, 5 + v)
save_png(tiles, 'tiles.png')
manifest['tiles'] = {
    'image': 'tiles.png',
    'grass': [[s * T, 0] for s in range(8)],
    # path[v][idx]: idx = TL*8 + TR*4 + BL*2 + BR (1 = rog jest sciezka)
    'path': [[[i * T, (v + 1) * T] for i in range(16)] for v in range(4)],
    'floor': [[s * T, 5 * T] for s in range(4)],
    'wall': [[4 * T, 5 * T]],
    'forge': [[s * T, 6 * T] for s in range(4)],
    'farm': [[s * T, 7 * T] for s in range(4)],
    'cabin': [[s * T, 8 * T] for s in range(4)],
    'guard': [[s * T, 9 * T] for s in range(4)],
}

# ---------------------------------------------------------------- bohater 24x40
fr = HR.frames()
sheet = HR.sheet(fr)
save_png(sheet, 'hero.png')
anims = {}
for r, d in enumerate(HR.DIRS):
    anims[d] = {}
    c0 = 0
    for a, n in HR.PLAYER_ANIMS.items():
        anims[d][a] = [[(c0 + i) * HR.W, r * HR.H] for i in range(n)]
        c0 += n
manifest['hero'] = {'image': 'hero.png', 'w': HR.W, 'h': HR.H, 'foot': list(HR.FOOT),
                    'base': [-5, -5, 10, 5], 'anims': anims, 'hands': SHH.hero_hands()}

# ---------------------------------------------------------------- bohater: klatki ataku i gardu (hero_attack.py)
import hero_attack as HA
_img, _meta = HA.sheet(HA.frames())
save_png(_img, 'hero_attack.png')
manifest['hero_attack'] = {'image': 'hero_attack.png', 'w': HR.W, 'h': HR.H, 'ps': HA.PS, 'rows': _meta}

# ---------------------------------------------------------------- bohater siedzacy: sit / hold / drink (sitting.py)
import sitting as SIT
_sf = SIT.frames_for(None)
_keys = list(_sf.keys())
_sh = np.zeros((HR.H, HR.W * sum(len(_sf[k]) for k in _keys), 4), np.uint8)
_an, _col = {}, 0
for (_d, _a) in _keys:
    _an.setdefault(_d, {})[_a] = []
    for _f in _sf[(_d, _a)]:
        _sh[:, _col * HR.W:(_col + 1) * HR.W] = _f
        _an[_d][_a].append([_col * HR.W, 0])
        _col += 1
save_png(_sh, 'hero_sit.png')
manifest['hero_sit'] = {'image': 'hero_sit.png', 'w': HR.W, 'h': HR.H, 'anims': _an}

# ---------------------------------------------------------------- bohater: dodatkowe animacje (hero_extra.py): kucanie, skok, emotki, bukłak, ogień, deszcz
import hero_extra as HEX
_xf = HEX.frames()
_xk = list(_xf.keys())
_xs = np.zeros((HR.H, HR.W * sum(len(_xf[k]) for k in _xk), 4), np.uint8)
_xa, _col = {}, 0
for (_d, _a) in _xk:
    _xa.setdefault(_d, {})[_a] = []
    for _f in _xf[(_d, _a)]:
        _xs[:, _col * HR.W:(_col + 1) * HR.W] = _f
        _xa[_d][_a].append([_col * HR.W, 0])
        _col += 1
save_png(_xs, 'hero_extra.png')
manifest['hero_extra'] = {'image': 'hero_extra.png', 'w': HR.W, 'h': HR.H, 'anims': _xa, 'frame_time': HEX.FRAMES}
_sl = HEX.sleep_frames()
save_png(np.concatenate(_sl, axis=1), 'hero_sleep.png')
manifest['hero_sleep'] = {'image': 'hero_sleep.png', 'w': 36, 'h': 40, 'n': len(_sl)}

# ---------------------------------------------------------------- NPC 24x40 (npc.py)
import npc as NP
manifest['npcs'] = {}
import townsfolk as TF
for nid, fr in (('innkeeper', NP.innkeeper_frames()),) + tuple((n, TF.frames(n)) for n in TF.SPECS):
    keys = list(fr.keys())
    sh = np.zeros((HR.H, HR.W * sum(len(fr[k]) for k in keys), 4), np.uint8)
    anims, col = {}, 0
    for (d, a) in keys:
        anims.setdefault(d, {})[a] = []
        for f in fr[(d, a)]:
            sh[:, col * HR.W:(col + 1) * HR.W] = f
            anims[d][a].append([col * HR.W, 0])
            col += 1
    save_png(sh, f'npc_{nid}.png')
    manifest['npcs'][nid] = {'image': f'npc_{nid}.png', 'w': HR.W, 'h': HR.H, 'foot': list(NP.FOOT),
                             'base': [-6, -5, 12, 5], 'anims': anims}
    if nid == 'smith':
        import forge_brogan
        manifest['npcs'][nid]['hands'] = {}
        for (_d, _a), _h in forge_brogan.HANDS.items():
            manifest['npcs'][nid]['hands'].setdefault(_d, {})[_a] = _h
    if nid in ('farmer', 'forester', 'guard'):
        import farm_pell
        manifest['npcs'][nid]['hands'] = {}
        for (_d, _a), _h in farm_pell.HANDS.items():
            manifest['npcs'][nid]['hands'].setdefault(_d, {})[_a] = _h
    if nid == 'shopkeeper':
        import shop_maeve
        manifest['npcs'][nid]['hands'] = {}
        for (_d, _a), _h in shop_maeve.HANDS.items():
            manifest['npcs'][nid]['hands'].setdefault(_d, {})[_a] = _h

# ---------------------------------------------------------------- przeciwnicy (enemies.py): wilk 46x28, rozbojnik 24x40
import enemies as EN
for nid, fr, w, h, foot, base, shadow in (
        ('wolf', EN.wolf_frames(), EN.WW, EN.WH, EN.WOLF_FOOT, [-9, -6, 18, 6], [10, 3]),
        ('bandit', EN.bandit_frames('bandit'), HR.W, HR.H, NP.FOOT, [-5, -5, 10, 5], [6.5, 2.5]),
        ('bandit_shield', EN.bandit_frames('bandit_shield'), HR.W, HR.H, NP.FOOT, [-5, -5, 10, 5], [6.5, 2.5]),
        ('archer', EN.bandit_frames('archer'), HR.W, HR.H, NP.FOOT, [-5, -5, 10, 5], [6.5, 2.5])):
    sh, anims = EN.sheet(fr, w, h)
    save_png(sh, f'npc_{nid}.png')
    manifest['npcs'][nid] = {'image': f'npc_{nid}.png', 'w': w, 'h': h, 'foot': list(foot),
                             'base': base, 'anims': anims, 'shadow': shadow}

import export_stance as EXS
EXS.run(manifest)          # postawy z bronia

with open(os.path.join(OUT, 'manifest.json'), 'w') as f:
    json.dump(manifest, f, ensure_ascii=False, indent=1)
import ui as UI
UI.build()                     # ramki i ozdoby interfejsu -> assets/ui
print('ok:', len(manifest['sprites']), 'sprite\'ow ->', OUT)
# palisada ma osobny eksport (dopisuje pal_* do manifestu); bez tego ponowny eksport usuwa mury z mapy
import subprocess, sys
subprocess.run([sys.executable, 'export_palisade.py'], cwd=os.path.dirname(os.path.abspath(__file__)), check=True)
