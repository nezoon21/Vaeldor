"""Eksport pietra tawerny (koncepcja A) do assets/: sprite'y + kafelki partycji. Nie rusza reszty assetow.
Uruchom z tools/art:  python3 export_upper.py"""
import json, os
import numpy as np
from PIL import Image
import buildings as B
import interior as IN
import forge_interior as FG
import upper_kit as U

T = 16
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'assets')
man = json.load(open(os.path.join(OUT, 'manifest.json')))


def save(img, rel):
    Image.fromarray(np.ascontiguousarray(img)).save(os.path.join(OUT, rel)); return rel


def bottom(img):
    a = img[:, :, 3] > 0
    ys = np.where(a.any(axis=1))[0]; last = ys.max()
    xs = np.where(a[max(0, last - 2):last + 1].any(axis=0))[0]
    return (xs.min() + xs.max() + 1) / 2, last + 1


def add(name, imgs, foot, base, **kw):
    if not isinstance(imgs, list): imgs = [imgs]
    fr = [save(im, f'sprites/{name}{"" if len(imgs) == 1 else "_" + str(i)}.png') for i, im in enumerate(imgs)]
    d = {'frames': fr, 'w': int(imgs[0].shape[1]), 'h': int(imgs[0].shape[0]), 'foot': [int(round(foot[0])), int(foot[1])], 'base': base}
    night = kw.pop('night', None)
    if night is not None: d['night'] = save(night, f'sprites/{name}_night.png')
    d.update({k: v for k, v in kw.items() if v is not None})
    man['sprites'][name] = d


def solid(name, img, bw, bh, shadow=None, **kw):
    cx, h = bottom(img)
    add(name, img, (cx, h), [-bw // 2, -bh, bw, bh], shadow=shadow, **kw)


def lights_of(img, r=24, s=.75):
    _, ls = B.emissive_lights(img, 0, 0, r, s)
    return [[round(x, 1), round(y, 1), round(rr, 1), round(ss, 2)] for x, y, rr, ss in ls]


SH = lambda rx: {'type': 'ellipse', 'dx': 2, 'dy': 0, 'rx': rx, 'ry': 3}

# sciany tylne pokoi (3 warianty szerokosci/ozdob), wersja dzienna i z zapalonymi oknami
ROOMS = {
    'up_wall1': (5, dict(windows=(32,), sconces=(8,), curt=(32,), pics=((60, 9, 11, 14, 'land'),))),
    'up_wall2': (6, dict(windows=(40,), sconces=(8, 84), curt=(40,), pics=((8, 9, 12, 15, 'port'), (74, 9, 12, 15, 'land')))),
    'up_wall3': (5, dict(windows=(52,), sconces=(70,), hooks=(4,), pics=())),
}
for nm, (w, kw) in ROOMS.items():
    d, l = U.wall_face(w, lit=False, **kw), U.wall_face(w, lit=True, **kw)
    add(nm, d, (d.shape[1] / 2, d.shape[0]), [-d.shape[1] // 2, -10, d.shape[1], 10], night=l, kind='wall',
        emissiveAlways=True, lights=lights_of(l, 26, .7))

for i in (1, 2, 3):
    img = U.doorway(32, 34, str(i))
    add(f'doorway{i}', img, (16, 34), None, fade=[0, 9], kind='doorway')
solid('canopy_bed', U.canopy_bed(), 42, 26, SH(22), kind='bed2')
solid('wardrobe', U.wardrobe(), 24, 8, SH(13), kind='wardrobe')
solid('washstand', U.washstand(), 26, 8, SH(14), kind='washstand')
d = U.desk(); cx, h = bottom(d)
add('desk', d, (cx, h), [-16, -10, 32, 10], kind='desk', emissiveAlways=True, lights=[[3, 2, 40, .6]], shadow=SH(18))
solid('standing_clock', U.standing_clock(), 14, 6, SH(9), kind='clock')
fr = [U.candelabra(i) for i in range(2)]; cx, h = bottom(fr[0])
add('candelabra', fr, (cx, h), [-6, -4, 12, 4], kind='lamp', emissiveAlways=True, lights=[[9, 6, 64, .95]], shadow=SH(8))
solid('bed_guest', IN.bed(), 32, 22, {'type': 'ellipse', 'dx': 2, 'dy': 0, 'rx': 17, 'ry': 3}, kind='bed2')
r = U.runner(128, 16); add('runner', r, (64, 16), None, flat=True)
add('stair_hole', U.stair_hole(), (24, 44), None, kind='stairs')
b = U.balustrade(288, 24); add('balustrade', b, (144, 24), None, flat=True)

# hol pietra (pokoje ukryte za drzwiami)
HW = dict(windows=(310,), curt=(310,), sconces=(72, 120, 216, 264), pics=())
d, l = U.wall_face(29, lit=False, **HW), U.wall_face(29, lit=True, **HW)
add('hall_wall', d, (d.shape[1] / 2, d.shape[0]), [-d.shape[1] // 2, -10, d.shape[1], 10], night=l, kind='wall',
    emissiveAlways=True, lights=lights_of(l, 26, .7))
for i in (1, 2, 3, 4, 5, 6):
    add(f'door_side{i}', U.door_side(str(i)), (10, 40), [-8, -6, 16, 6], kind='door_side')
solid('bookcase', U.bookcase(), 36, 8, None, kind='bookcase')
solid('armchair', U.armchair(), 24, 8, SH(14), kind='armchair')
add('big_rug', U.big_rug(), (64, 72), None, flat=True)
solid('plant_pot', U.plant_pot(), 12, 5, SH(9), kind='plant')

# kafelki: wiersz 10 = part_front x2, part_top x2, void x3
tp = os.path.join(OUT, 'tiles.png')
tiles = np.array(Image.open(tp).convert('RGBA'))
if tiles.shape[0] < 11 * T:
    tiles = np.concatenate([tiles, np.zeros((11 * T - tiles.shape[0], tiles.shape[1], 4), np.uint8)])
tl = [U.part_front(0), U.part_front(1), U.part_top(0), U.part_top(1), U.void_tile(0), U.void_tile(1), U.void_tile(2), U.ceil_tile(0), U.ceil_tile(1), U.ceil_tile(2)]
for i, t in enumerate(tl):
    tiles[10 * T:11 * T, i * T:(i + 1) * T] = t
save(tiles, 'tiles.png')
man['tiles']['part_front'] = [[i * T, 10 * T] for i in range(2)]
man['tiles']['part_top'] = [[i * T, 10 * T] for i in range(2, 4)]
man['tiles']['void'] = [[i * T, 10 * T] for i in range(4, 7)]
man['tiles']['ceil'] = [[i * T, 10 * T] for i in range(7, 10)]
json.dump(man, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=1)
print('ok')
