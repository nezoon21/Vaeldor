"""Eksport samych wariantów rozbójnika (bandit_shield, archer) -> assets/npc_*.png + wpisy w manifest.json.
Nie rusza reszty zasobów (pełny eksport: export_game.py). Uruchom z tools/art: python3 export_enemies.py"""
import json, os
import numpy as np
from PIL import Image
import hero as HR
import npc as NP
import enemies as EN

OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'assets'))
mp = os.path.join(OUT, 'manifest.json')
manifest = json.load(open(mp))
for nid in ('bandit_shield', 'archer'):
    sh, anims = EN.sheet(EN.bandit_frames(nid), HR.W, HR.H)
    Image.fromarray(np.ascontiguousarray(sh)).save(os.path.join(OUT, f'npc_{nid}.png'))
    manifest['npcs'][nid] = {'image': f'npc_{nid}.png', 'w': HR.W, 'h': HR.H, 'foot': list(NP.FOOT), 'base': [-5, -5, 10, 5], 'anims': anims, 'shadow': [6.5, 2.5]}
json.dump(manifest, open(mp, 'w'), ensure_ascii=False, indent=1)
print('ok')
