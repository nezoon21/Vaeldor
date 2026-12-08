"""Eksport samego farmera Pella (assets/npc_farmer.png + wpis w manifest.json): odswieza arkusz bez ruszania reszty assetow.
Uruchom z tools/art: python3 export_farmer.py. Pelny eksport (export_game.py) robi to samo przy okazji."""
import json, os
import numpy as np
from PIL import Image
import hero as HR
import npc as NP
import townsfolk as TF
import farm_pell

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets')
fr = TF.frames('farmer')
keys = list(fr.keys())
sh = np.zeros((HR.H, HR.W * sum(len(fr[k]) for k in keys), 4), np.uint8)
anims, col = {}, 0
for (d, a) in keys:
    anims.setdefault(d, {})[a] = []
    for f in fr[(d, a)]:
        sh[:, col * HR.W:(col + 1) * HR.W] = f
        anims[d][a].append([col * HR.W, 0])
        col += 1
Image.fromarray(np.ascontiguousarray(sh)).save(os.path.join(OUT, 'npc_farmer.png'))
mp = os.path.join(OUT, 'manifest.json')
m = json.load(open(mp))
e = m['npcs']['farmer']
e['anims'] = anims
e['hands'] = {}
for (d, a), h in farm_pell.HANDS.items():
    e['hands'].setdefault(d, {})[a] = h
json.dump(m, open(mp, 'w'), ensure_ascii=False, indent=1)
print('ok', len(keys), 'animacji')
