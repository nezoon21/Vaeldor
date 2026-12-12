#!/usr/bin/env python3
"""12.12.2026: farma Pella za południowym murem (decyzja Anthony'ego). Mapa rośnie o 18 kafelków w dół,
farma +240 px, pas lasu/traktu kopalnianego +288 px. Uruchomić raz z katalogu gry."""
import json, random, re
DY, DH = 240, 18
P = 'data/maps/hollowmere.json'
m = json.load(open(P))
assert m['h'] == 48, 'już przeniesione'

def farm(o):
    s, (x, y) = o['sprite'], o['at']
    if o.get('pen') or s.startswith('fence_') or s == 'farmhouse': return True
    if s == 'oak2' and (x, y) == (860, 606): return True
    if s in ('cart', 'pa_barrel_apples', 'pa_basket', 'sack'): return 560 < x < 960 and 420 < y < 760
    return s == 'lamp' and (x, y) in ((584, 468), (582, 600))

for o in m['objects']:
    if farm(o): o['at'][1] += DY
    elif o['at'][1] > 660: o['at'][1] += DH * 16
for d in m['decor']:
    if d['at'][1] > 660: d['at'][1] += DH * 16

# ziemia: wydłużamy trakt, ścieżka do farmy wędruje razem z nią
g = [list(r) for r in m['ground']]
tail = g[-1]
g += [list(tail) for _ in range(DH)]
for ty in (34, 35):
    for tx in range(33, 44): g[ty][tx] = '.'
for ty in (34 + DY // 16, 35 + DY // 16):
    for tx in range(31, 44): g[ty][tx] = 'p'
m['ground'] = [''.join(r) for r in g]
m['h'] = 48 + DH
for r in m['regions']:
    if r['name'] == 'region.mine_road': r['rect'][1] += DH

# trochę zieleni w miejscu po farmie
rnd = random.Random(12)
for s, x, y in (('oak1', 640, 470), ('birch2', 700, 455), ('oak3', 870, 480), ('birch0', 850, 580), ('oak0', 610, 590), ('pine1', 760, 600)):
    m['objects'].append({'sprite': s, 'at': [x, y], 'kind': 'tree'})
for x, y in ((668, 520), (810, 545), (730, 585), (900, 520)):
    m['objects'].append({'sprite': 'bush0', 'at': [x, y]})
kinds = sorted({d['sprite'] for d in m['decor']})
for _ in range(70):
    m['decor'].append({'sprite': rnd.choice(kinds), 'at': [rnd.randint(570, 900), rnd.randint(450, 610)]})
# zieleń także po bokach nowego pola i przy murze od południa
for _ in range(220):
    m['decor'].append({'sprite': rnd.choice(kinds), 'at': [rnd.randint(20, 960), rnd.randint(670, 1045)]})
for s, x, y in (('oak2', 60, 760), ('birch1', 150, 820), ('oak0', 250, 780), ('pine2', 90, 900), ('birch3', 330, 870), ('oak3', 200, 960), ('pine1', 390, 940),
                ('oak1', 410, 790), ('birch0', 975, 780), ('oak2', 978, 870), ('pine2', 970, 960)):
    m['objects'].append({'sprite': s, 'at': [x, y], 'kind': 'tree'})
json.dump(m, open(P, 'w'), ensure_ascii=False, indent=1)

def edit(path, fn):
    s = open(path).read(); t = fn(s); assert t != s, path; open(path, 'w').write(t)

def npcs(s):
    n = json.loads(s)
    for r in n['farmer']['routine']:
        if r.get('map') == 'hollowmere' or any(560 < st['at'][0] and st['at'][1] > 440 for st in r.get('cycle', {}).get('stops', [])):
            if r.get('map') == 'farm_interior': continue
            for st in r.get('cycle', {}).get('stops', []):
                st['at'][1] += DY
                for v in st.get('via', []): v[1] += DY
            for k in ('at',):
                if k in r: r[k][1] += DY
    return json.dumps(n, ensure_ascii=False, indent=1) + '\n'
edit('data/npcs.json', npcs)

def enemies(s):
    e = json.loads(s)
    for sp in e['spawns']:
        if sp.get('map', 'hollowmere') == 'hollowmere' and sp['at'][1] > 660: sp['at'][1] += DH * 16
    return json.dumps(e, ensure_ascii=False, indent=1) + '\n'
edit('data/enemies.json', enemies)

def crowd(s):
    c = json.loads(s)
    for r in c['routes']:
        for p in r['pts']:
            if p[1] >= 740: p[1] += DH * 16
    return json.dumps(c, ensure_ascii=False, indent=1) + '\n'
edit('data/crowd.json', crowd)

edit('data/maps/farm_interior.json', lambda s: re.sub(r'612,(\s*)562', lambda k: f'612,{k[1]}{562 + DY}', s))

def fauna(s):
    def line(l):
        if not re.match(r"\s*\['(hen|rooster|duck|pig|cow|sheep|goat|horse|donkey)'", l): return l
        return re.sub(r'\[(\d{3}), (\d{3})(, \d+, \d+\]|\])|\[(\d{3}), (\d{3}), (\d{3}), (\d{3})\]',
                      lambda k: (f'[{k[1]}, {int(k[2]) + DY}{k[3]}' if k[1] else f'[{k[4]}, {int(k[5]) + DY}, {k[6]}, {int(k[7]) + DY}]'), l)
    return '\n'.join(line(l) for l in s.split('\n'))
edit('src/entities/fauna.js', fauna)

edit('src/ui/worldmap.js', lambda s: s.replace(
    "if (!f || f.w !== w || f.h !== h) f = m.fog[world.id] = { w, h, b: new Array(w * h).fill(0) };",
    "if (f && f.w === w && f.h < h) { f.b = f.b.concat(new Array(w * (h - f.h)).fill(0)); f.h = h; }   // mapa urosła w dół\n    if (!f || f.w !== w || f.h !== h) f = m.fog[world.id] = { w, h, b: new Array(w * h).fill(0) };"))
