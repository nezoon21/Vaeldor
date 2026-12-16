"""Eksport kramów targowych (A pawilon, B wóz; po 3 zestawy towarów) do assets/sprites/market_*.png + manifest.
Uruchom z tools/art, potem python3 tools/pack_atlas.py."""
import json, os
import market_concepts as M

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
MAN = os.path.join(ROOT, 'assets', 'manifest.json')
man = json.load(open(MAN))
for kind, fn, half in (('a', M.stall_a, 30), ('b', M.stall_b, 40)):
    for goods in ('warzywa', 'piekarz', 'sukno'):
        im = fn(goods); im = im.crop(im.getbbox()); name = f'market_{kind}_{goods}'
        im.save(os.path.join(ROOT, 'assets', 'sprites', name + '.png'))
        man['sprites'][name] = {'frames': [f'sprites/{name}.png'], 'w': im.width, 'h': im.height, 'foot': [im.width // 2, im.height],
                                'base': [-half, -12, half * 2, 12], 'shadow': {'type': 'ellipse', 'dx': 3, 'dy': 0, 'rx': half + 4, 'ry': 3}}
open(MAN, 'w').write(json.dumps(man, ensure_ascii=False, indent=1))
print('ok')
