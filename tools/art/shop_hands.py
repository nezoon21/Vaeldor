"""Punkty dloni bohatera (24x40) dla klatek idle/walk/run: tu wisi koszyk (jak hands w hero_attack).
Liczone ze wzorow hero.pose/body_front/body_side (ta sama faza kroku). Lewy bok = odbicie prawego."""
import math
from hero import ANIMS, W


def hero_hands():
    out = {d: {} for d in ('down', 'up', 'right', 'left')}
    for a, n in ANIMS.items():
        run = a == 'run'
        k = 2 if run else 1
        for d in ('down', 'up', 'right'):
            lst = []
            for i in range(n):
                if d in ('down', 'up'):
                    if a == 'idle':
                        b, ar = i % 2, 0
                    else:
                        b = 1 if i % 2 == 0 else 0
                        ar = {1: -k, 3: k}.get(i % 4, 0)
                        if d == 'up':
                            ar = -ar
                    lst.append([18.3, 26 + b + ar])
                else:
                    if a == 'idle':
                        b, s, lean = i % 2, 0, 0
                        ang = 0
                    else:
                        b = 0 if i % 2 == 0 else 1
                        if run:
                            b = 1 - b
                        ph = i * math.pi / 2 + math.pi / 2
                        ang = math.sin(ph) * (.75 if run else .5)
                        lean = 1 if run else 0
                    sx, sy = 11.5 + lean, 18 + b
                    lst.append([sx + 9.2 * math.sin(ang), sy + 9.2 * math.cos(ang) - .5])
            out[d][a] = [[round(x, 2), round(y, 2)] for x, y in lst]
        out['left'][a] = [[round(W - x, 2), y] for x, y in out['right'][a]]
    return out
