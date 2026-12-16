"""Mosty Hollowmere (15.12.2026): szlak północny z mostem C1 (rzędy 8-9) i droga wschodnia z mostem C2 (rzędy 37-38).
Idempotentny: ustawia kafle i usuwa drzewa/dekoracje z pasa szlaku. python3 tools/bridges_layout.py"""
import json
P = 'data/maps/hollowmere.json'
d = json.load(open(P)); g = [list(r) for r in d['ground']]
W = d['w']
for y in (8, 9):
    for x in range(41, W):
        g[y][x] = 'b' if g[y][x] in 'wb' else 'p'
d['ground'] = [''.join(r) for r in g]
def inband(o):
    x, y = o['at']; return 656 <= x <= 1408 and 114 <= y <= 176 if o.get('kind') == 'tree' else 656 <= x <= 1408 and 118 <= y <= 170
n0 = len(d['objects']) + len(d['decor'])
d['objects'] = [o for o in d['objects'] if not inband(o)]
d['decor'] = [o for o in d['decor'] if not inband(o)]
print('usunięto', n0 - len(d['objects']) - len(d['decor']))
json.dump(d, open(P, 'w'), ensure_ascii=False, indent=1)
