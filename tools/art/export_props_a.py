"""Eksport rekwizytow wioski (zestaw A) do gry: assets/sprites/pa_*.png + wpisy w manifest.json (reszta nietknieta)
oraz podmiana wariantow w mapie hollowmere (beczki, skrzynie, 4 skrajne latarnie). Uruchom z tools/art."""
import json, os
from PIL import Image
import props_a as A

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
SP = os.path.join(ROOT, 'assets', 'sprites')
MAN = os.path.join(ROOT, 'assets', 'manifest.json')
MAP = os.path.join(ROOT, 'data', 'maps', 'hollowmere.json')
man = json.load(open(MAN))


def save(name, arr):
    Image.fromarray(arr).save(os.path.join(SP, name + '.png'))
    return arr.shape[1], arr.shape[0]


def add_static(name, arr, base):
    w, h = save(name, arr)
    man['sprites'][name] = {'frames': [f'sprites/{name}.png'], 'w': w, 'h': h, 'foot': [w // 2, h], 'base': base,
                            'shadow': {'type': 'ellipse', 'dx': 3, 'dy': 0, 'rx': w // 2, 'ry': 2.5}}


BAR = [-6, -5, 12, 5]
CRT = [-7, -6, 14, 6]
add_static('pa_barrel_rope', A.a_barrel_rope(), BAR)
add_static('pa_barrel_rain', A.a_barrel_rain(), BAR)
add_static('pa_barrel_apples', A.a_barrel_apples(), BAR)
add_static('pa_crate_veg', A.a_crate_veg(), CRT)
add_static('pa_crate_stack', A.a_crate_stack(), CRT)
add_static('pa_basket', A.a_basket(), CRT)
sz = [save(f'pa_torch_{f}', A.a_torch_post(f)) for f in range(3)]
w, h = sz[0]
man['sprites']['pa_torch'] = {'frames': [f'sprites/pa_torch_{f}.png' for f in range(3)], 'w': w, 'h': h, 'foot': [w // 2, h],
                              'base': [-4, -3, 8, 3], 'kind': 'lamp', 'emissiveAlways': True, 'lights': [[7, 6, 56, 1.1]],
                              'shadow': {'type': 'ellipse', 'dx': 4, 'dy': 0, 'rx': 5, 'ry': 2}}
open(MAN, 'w').write(json.dumps(man, ensure_ascii=False, indent=1))

m = json.load(open(MAP))
bi = ci = 0
EDGE = {(90, 364), (90, 432), (894, 364), (894, 432)}
for o in m['objects']:
    s = o.get('sprite')
    if s == 'barrel':
        o['sprite'] = ['pa_barrel_rope', 'pa_barrel_rain', 'pa_barrel_apples'][bi % 3]; bi += 1
    elif s == 'crate':
        o['sprite'] = ['pa_crate_veg', 'pa_crate_stack', 'pa_basket'][ci % 3]; ci += 1
    elif s == 'lamp' and tuple(o['at']) in EDGE:
        o['sprite'] = 'pa_torch'
open(MAP, 'w').write(json.dumps(m, ensure_ascii=False, indent=1))
print('barrels', bi, 'crates', ci)
