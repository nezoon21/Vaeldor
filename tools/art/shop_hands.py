"""Punkty dloni bohatera (24x40) dla klatek idle/walk/run: tu wisi koszyk (jak hands w hero_attack).
Liczone ze wzorow hero.pose/body_front/body_side (ta sama faza kroku). Lewy bok = odbicie prawego."""
import math
from hero import PLAYER_ANIMS as ANIMS, W


def hero_hands():
    out = {d: {} for d in ('down', 'up', 'right', 'left')}
    for a, n in ANIMS.items():
        run = a == 'run'
        k = 2 if run else 1
        for d in ('down', 'up', 'right'):
            lst = []
            for i in range(n):
                ph = i * 2 * math.pi / n
                b = (i * 2 // n) % 2 if a == 'idle' else (1 if (i * 4 // n) % 2 == 0 else 0)
                if d in ('down', 'up'):
                    ar = 0 if a == 'idle' else -round(math.sin(ph) * k * 2) / 2
                    if d == 'up':
                        ar = -ar
                    lst.append([18.3, 26 + b + ar])
                else:
                    ang, lean = 0, 0
                    if a != 'idle':
                        b = 1 - b if not run else b
                        ang = math.sin(ph + math.pi / 2) * (1.15 if run else .75)
                        lean = 3 if run else 1
                    sx, sy = 11.5 + lean, 18 + b
                    lst.append([sx + 9.2 * math.sin(ang), sy + 9.2 * math.cos(ang) - .5])
            out[d][a] = [[round(x, 2), round(y, 2)] for x, y in lst]
        out['left'][a] = [[round(W - x, 2), y] for x, y in out['right'][a]]
    return out
