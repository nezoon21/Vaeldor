"""Eksport zwierząt (koncepcja A) do concept/zwierzeta/export/<gatunek>_<wariant>.png: poziomy pas klatek,
kolejność w data/animals_sheets.json (anim -> [indeksy klatek]), rozmiar klatki = rozmiar siatki gatunku.
Nie rusza assets/ ani manifest.json (wpięcie do gry osobno). Uruchom: python3 export_animals.py"""
import json, os
import numpy as np
from PIL import Image
import animals_a as A, animals_a2 as B

OUT = '../../concept/zwierzeta/export'
os.makedirs(OUT, exist_ok=True)
index = {}

def save(name, anims):
    frames, amap = [], {}
    for an, fr in anims.items():
        amap[an] = list(range(len(frames), len(frames) + len(fr)))
        frames += fr
    h = max(f.shape[0] for f in frames); w = max(f.shape[1] for f in frames)
    sh = np.zeros((h, w * len(frames), 4), np.uint8)
    for k, f in enumerate(frames):
        sh[h - f.shape[0]:, k * w:k * w + f.shape[1]] = f          # wyrównanie do dołu (stopy)
    Image.fromarray(sh).save(f'{OUT}/{name}.png')
    index[name] = {'w': w, 'h': h, 'frames': len(frames), 'anims': amap, 'foot': [w // 2, h]}

for c in ('ginger', 'black', 'grey', 'calico', 'tux'):
    f = A.cat_frames(c); save(f'cat_{c}', {'walk': f['walk'], 'idle': f['idle'], 'sit': f['sit'], 'sleep': f['sleep']})
for c in ('brown', 'white', 'speckled', 'black'):
    save(f'hen_{c}', {'walk': [A.hen_frame(c, 'walk', i) for i in range(4)], 'idle': [A.hen_frame(c, 'idle', i) for i in range(2)], 'peck': [A.hen_frame(c, 'peck', i) for i in range(2)]})
save('rooster', {'walk': [A.hen_frame('x', 'walk', i, True) for i in range(4)], 'idle': [A.hen_frame('x', 'idle', i, True) for i in range(2)], 'peck': [A.hen_frame('x', 'peck', i, True) for i in range(2)]})
for c in ('bay', 'chestnut', 'grey', 'black', 'pinto'):
    save(f'horse_{c}', {'walk': [A.horse_frame(c, 'walk', i) for i in range(4)], 'idle': [A.horse_frame(c, 'idle', i) for i in range(2)], 'graze': [A.horse_frame(c, 'graze', i) for i in range(2)]})
for sp, vs in B.VARIANTS.items():
    for v in vs:
        save(f'{sp}_{v}', {'walk': [B.quad(sp, v, 'walk', i) for i in range(4)], 'idle': [B.quad(sp, v, 'idle', i) for i in range(2)], 'busy': [B.quad(sp, v, 'busy', i) for i in range(2)]})
for sp, vs in B.BVAR.items():
    for v in vs:
        an = {'walk': [B.bird(sp, v, 'walk', i) for i in range(4)], 'idle': [B.bird(sp, v, 'idle', i) for i in range(2)], 'peck': [B.bird(sp, v, 'peck', i) for i in range(2)]}
        if sp in ('pigeon', 'sparrow'): an['fly'] = [B.bird(sp, v, 'fly', i) for i in range(2)]
        save(f'{sp}_{v}', an)
for v in ('brown', 'grey', 'white', 'dark'):
    save(f'mouse_{v}', {'walk': [B.mouse(v, 'walk', i) for i in range(4)], 'idle': [B.mouse(v, 'idle', i) for i in range(2)]})
    save(f'rat_{v}', {'walk': [B.mouse(v, 'walk', i, True) for i in range(4)], 'idle': [B.mouse(v, 'idle', i, True) for i in range(2)]})
save('bee', {'fly': [B.bee(0), B.bee(1)]})
json.dump(index, open('../../concept/zwierzeta/export/index.json', 'w'), indent=1)
print(len(index), 'pasów')
