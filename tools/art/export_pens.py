"""Eksport zagród do assets/sprites + wpisy w manifest.json + obiekty w hollowmere.json (ogrodzenia i zabudowa).
Idempotentne: usuwa wcześniej dodane obiekty z tagiem 'pen' i dopisuje na nowo. Uruchom z tools/art.
Kopie sprzed: backup/przed_zagrody/."""
import json
from PIL import Image
import farm_pens as FP

ROOT = '../..'
mf = json.load(open(f'{ROOT}/assets/manifest.json'))
SP = mf['sprites']
DEF = {   # nazwa: (kotwica stóp, baza [dx,dy,w,h], cień)
    'stable': ((38, 56), [-34, -36, 68, 36], {'type': 'building', 'x0': -34, 'x1': 34}),
    'coop':   ((16, 30), [-12, -8, 24, 8], {'type': 'ellipse', 'dx': 3, 'dy': 0, 'rx': 13, 'ry': 3}),
    'sty':    ((22, 28), [-17, -12, 34, 8], {'type': 'ellipse', 'dx': 3, 'dy': 0, 'rx': 20, 'ry': 3}),
    'trough': ((11, 10), [-9, -5, 18, 5], {'type': 'ellipse', 'dx': 2, 'dy': 0, 'rx': 10, 'ry': 2}),
    'bale':   ((8, 13), [-7, -6, 14, 6], {'type': 'ellipse', 'dx': 2, 'dy': 0, 'rx': 8, 'ry': 2}),
}
for name, fn in FP.SPRITES.items():
    img = fn()
    nm = 'pen_' + name
    Image.fromarray(img).save(f'{ROOT}/assets/sprites/{nm}.png')
    foot, base, sh = DEF[name]
    SP[nm] = {'frames': [f'sprites/{nm}.png'], 'w': img.shape[1], 'h': img.shape[0], 'foot': list(foot), 'base': base, 'shadow': sh}
json.dump(mf, open(f'{ROOT}/assets/manifest.json', 'w'), indent=1, ensure_ascii=False)

m = json.load(open(f'{ROOT}/data/maps/hollowmere.json'))
m['objects'] = [o for o in m['objects'] if not o.get('pen')]


def put(sprite, x, y, **kw):
    o = {'sprite': sprite, 'at': [x, y], 'pen': True}
    o.update(kw)
    m['objects'].append(o)


def fence(x0, y0, x1, y1, skip_h=()):
    for x in range(x0 + 8, x1, 16):
        put('fence_h', x, y0, kind='fence')
        if x not in skip_h:
            put('fence_h', x, y1, kind='fence')
    for y in range(y0 + 16, y1, 16):
        put('fence_v', x0, y, kind='fence')
        put('fence_v', x1, y, kind='fence')


fence(592, 592, 672, 656)            # kurnik (kury, kaczki)
put('pen_coop', 632, 616)
put('pen_trough', 656, 640)
fence(688, 592, 752, 656)            # chlewik
put('pen_sty', 720, 620)
put('pen_trough', 700, 648)
fence(768, 592, 944, 720)            # pastwisko: krowy, owce, kozy
put('pen_trough', 800, 640)
put('pen_bale', 912, 620)
put('pen_bale', 928, 628)
fence(592, 672, 752, 752, skip_h=(616, 632, 648, 664))   # wybieg przy stajni
put('pen_stable', 640, 752)
put('pen_trough', 716, 700)
put('pen_bale', 730, 690)
json.dump(m, open(f'{ROOT}/data/maps/hollowmere.json', 'w'), indent=1, ensure_ascii=False)
print(sum(1 for o in m['objects'] if o.get('pen')), 'obiektów zagród')
