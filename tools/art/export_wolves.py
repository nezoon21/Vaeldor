"""Eksport wilków v2 (szary/czarny/biały) -> assets/npc_wolf*.png + manifest.json. Uruchom z tools/art: python3 export_wolves.py"""
import json, os
import numpy as np
from PIL import Image
import enemies as EN
import wolf2 as W

OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'assets'))
mp = os.path.join(OUT, 'manifest.json')
manifest = json.load(open(mp))
for nid, var in (('wolf', 'grey'), ('wolf_black', 'black'), ('wolf_white', 'white')):
    sh, anims = EN.sheet(W.frames(var), EN.WW, EN.WH)
    Image.fromarray(np.ascontiguousarray(sh)).save(os.path.join(OUT, f'npc_{nid}.png'))
    manifest['npcs'][nid] = {'image': f'npc_{nid}.png', 'w': EN.WW, 'h': EN.WH, 'foot': list(EN.WOLF_FOOT), 'base': [-9, -6, 18, 6], 'anims': anims, 'shadow': [10, 3]}
json.dump(manifest, open(mp, 'w'), ensure_ascii=False, indent=1)
print('ok')
