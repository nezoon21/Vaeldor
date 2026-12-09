"""Eksport NPC tła (tłum, bard, śpiący włóczęga, gracze w kości, pijak przy ladzie) -> assets/bg_*.png + assets/bg_manifest.json.
Osobny od export_game.py, żeby nie ruszać wspólnego manifestu. Uruchom z tools/art: python3 export_bg.py
Tagi tłumu (płeć, sezon) trafiają do manifestu i są czytane przez src/entities/crowd.js."""
import json
import os
import numpy as np
from PIL import Image
import hero as HR
import npc as NP
import townsfolk as TF
import sitting
import bg_folk as BG

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets')


def pack(nid, fr, tag=None, man=None):
    keys = list(fr.keys())
    sh = np.zeros((HR.H, HR.W * sum(len(fr[k]) for k in keys), 4), np.uint8)
    anims, col = {}, 0
    for (d, a) in keys:
        anims.setdefault(d, {})[a] = []
        for f in fr[(d, a)]:
            sh[:, col * HR.W:(col + 1) * HR.W] = f
            anims[d][a].append([col * HR.W, 0]); col += 1
    Image.fromarray(np.ascontiguousarray(sh)).save(os.path.join(OUT, f'bg_{nid}.png'))
    e = {'image': f'bg_{nid}.png', 'w': HR.W, 'h': HR.H, 'foot': list(NP.FOOT), 'base': [-6, -5, 12, 5], 'anims': anims}
    if tag:
        e['tag'] = tag
    man[nid] = e


def main():
    man = {}
    specs, tags = BG.crowd()
    TF.SPECS.update(specs); TF.SPECS.update(BG.TAVERN)
    for n in specs:
        pack(n, BG.crowd_frames(n), tags[n], man)
    fr = BG.bard_frames(); pack('bard', fr, None, man)
    fr = BG.sleeper_frames(); fr.update(BG.crowd_frames('sleeper')); pack('sleeper', fr, None, man)
    for n in ('dicer1', 'dicer2'):
        fr = BG.crowd_frames(n); fr.update(sitting.frames_for(n)); pack(n, fr, None, man)
    pack('leaner', BG.crowd_frames('leaner'), None, man)
    with open(os.path.join(OUT, 'bg_manifest.json'), 'w') as f:
        json.dump({'npcs': man}, f, ensure_ascii=False)
    print('ok', len(man), 'postaci tla')


if __name__ == '__main__':
    main()
