"""Eksport palisady do gry: assets/sprites/pal_*.png + wpisy w assets/manifest.json (reszta manifestu nietknieta).
Uruchom z tools/art: python3 export_palisade.py"""
import json, os
from PIL import Image
import palisade as P

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
SP = os.path.join(ROOT, 'assets', 'sprites')
MAN = os.path.join(ROOT, 'assets', 'manifest.json')
man = json.load(open(MAN))

def add(name, arr, foot, base, **kw):
    Image.fromarray(arr).save(os.path.join(SP, name + '.png'))
    h, w = arr.shape[:2]
    e = {'frames': [f'sprites/{name}.png'], 'w': w, 'h': h, 'foot': list(foot), 'kind': 'fence'}
    if base is not None:
        e['base'] = base
    e.update(kw)
    man['sprites'][name] = e

f = P.wall_front()
add('pal_front', f, (8, 56), [-8, -6, 16, 6], fade=[0, 46])
for i in range(4):
    add(f'pal_side{i}', P.wall_side(i), (8, 56), [-5, -16, 10, 16], fade=[0, 46])
add('pal_end', P.wall_end(), (8, 64), [-7, -7, 14, 7], fade=[0, 54])
add('pal_postL', P.post(), (12, 96), [-10, -8, 20, 8], fade=[0, 70])
add('pal_postR', P.post_right(), (12, 96), [-10, -8, 20, 8], fade=[0, 70])
add('pal_beam', P.beam(), (32, 96), None, fade=[0, 60], lights=[])
add('pal_tower', P.tower(), (20, 96), [-18, -8, 36, 8], fade=[0, 70])
open(MAN, 'w').write(json.dumps(man, ensure_ascii=False, indent=1))
print('ok', [k for k in man['sprites'] if k.startswith('pal_')])
