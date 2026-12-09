"""Podglad zestawow sprzetu: python3 gear_preview.py wyjscie.png [A B ...]"""
import sys
import numpy as np
import gear
import epic
from lib import canvas, paste, save

def sheet(names, poses, scale=6):
    rows = []
    for n in names:
        fr = [gear.dressed(n, d, a, i) for d, a, i in poses]
        w = 24 * len(fr) + 8
        bg = canvas(w, 48)
        g = [epic.grass_tile(s) for s in (1, 2, 3, 4)]
        for ty in range(0, 48, 16):
            for tx in range(0, w, 16):
                bg[ty:ty + 16, tx:tx + 16] = g[(tx // 16 * 7 + ty // 16 * 13) % 4][:min(16, 48 - ty), :min(16, w - tx)]
        for k, f in enumerate(fr):
            paste(bg, f, 4 + k * 24, 4)
        rows.append(bg)
    return np.concatenate(rows, axis=0)

if __name__ == '__main__':
    names = sys.argv[2:] or ['A', 'B']
    poses = [('down', 'idle', 0), ('up', 'idle', 0), ('right', 'idle', 0), ('right', 'walk', 1), ('down', 'walk', 1), ('left', 'run', 1)]
    save(sheet(names, poses), sys.argv[1], 6)
