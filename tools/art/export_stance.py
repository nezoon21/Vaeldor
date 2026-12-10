"""Eksport postaw z bronia (hero_stance.py) -> assets/hero_stance.png + wpis 'hero_stance' w assets/manifest.json.
Osobny skrypt, zeby nie przebudowywac calego manifestu (export_game.py tez go woła na koncu)."""
import json
import os
import numpy as np
from PIL import Image
import hero as HR
import hero_stance as HST

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))


def run(manifest=None):
    img, meta = HST.sheet(HST.frames())
    Image.fromarray(np.ascontiguousarray(img)).save(os.path.join(ROOT, 'assets', 'hero_stance.png'))
    entry = {'image': 'hero_stance.png', 'w': HR.W, 'h': HR.H, 'order': HST.ORDER, 'rows': meta}
    if manifest is not None:
        manifest['hero_stance'] = entry
        return entry
    p = os.path.join(ROOT, 'assets', 'manifest.json')
    m = json.load(open(p, encoding='utf-8'))
    m['hero_stance'] = entry
    with open(p, 'w', encoding='utf-8') as f:
        json.dump(m, f, ensure_ascii=False, indent=1)
    return entry


if __name__ == '__main__':
    run()
    print('ok')
