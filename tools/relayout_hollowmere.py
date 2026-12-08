"""Nowy uklad Hollowmere (zatwierdzony 8.12.2026): mapa 62x48, dwa rzedy domow, plac ze studnia, palisada z 4 bramami.
Przenosi tez NPC na zewnatrz, wrogow, ptaki i wyjscia z wnetrz. Uruchom z katalogu gry: python3 tools/relayout_hollowmere.py
Kopie sprzed: backup/przed_ukladem/ (tworzone, jesli ich nie ma)."""
import json, os, random, shutil

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
os.chdir(ROOT)
BK = 'backup/przed_ukladem'
FILES = ['data/maps/hollowmere.json', 'data/npcs.json', 'data/enemies.json', 'src/gfx/ambient_fx.js', 'src/main.js'] + \
        [f'data/maps/{n}_interior.json' for n in ('tavern', 'forge', 'farm', 'forester', 'guard', 'shop')]
os.makedirs(BK, exist_ok=True)
for f in FILES:
    dst = os.path.join(BK, f.replace('/', '__'))
    if not os.path.exists(dst):
        shutil.copy(f, dst)

MAN = json.load(open('assets/manifest.json'))['sprites']
W, H = 62, 48
T = 16
CX, CY = 512, 392
PL, PR, PT, PB = 64, 920, 128, 640
TRAKT = (368, 416)             # y od, do
PLAZA = (448, 576, 336, 448)   # x0, x1, y0, y1
LANE = (336, 704, 544, 576)

BUILD = {   # foot
    'house': (171, 352), 'tavern': (368, 352), 'smithy': (646, 352), 'guardhouse': (805, 352),
    'shop': (403, 544), 'farmhouse': (621, 544),
}
old = json.load(open(os.path.join(BK, 'data__maps__hollowmere.json')))
meta = {o['sprite']: o for o in old['objects'] if o['sprite'] in BUILD}   # name, text, enter, gate

# ---------------------------------------------------------------- teren
def is_path(x, y):
    px, py = x * T + 8, y * T + 8
    if TRAKT[0] <= py < TRAKT[1]: return True
    if CX - 16 <= px < CX + 16: return True
    if PLAZA[0] <= px < PLAZA[1] and PLAZA[2] <= py < PLAZA[3]: return True
    if LANE[0] <= px < LANE[1] and LANE[2] <= py < LANE[3]: return True
    return False
ground = [''.join('p' if is_path(x, y) else '.' for x in range(W)) for y in range(H)]

# ---------------------------------------------------------------- obiekty
objs = []
def add(sprite, x, y, **kw):
    o = {'sprite': sprite, 'at': [int(x), int(y)]}
    o.update(kw)
    objs.append(o)

def door_exit(name):
    s = MAN[name]
    fx, fy = BUILD[name]
    left = fx - s['foot'][0]
    d = s['door']
    return [left + (d[0] + d[1]) // 2, fy + 18]

for nm, (x, y) in BUILD.items():
    o = dict(meta[nm]); o['at'] = [x, y]
    objs.append(o)
# interior: wyjscia z wnetrz
EXITS = {'tavern': 'tavern', 'forge': 'smithy', 'farm': 'farmhouse', 'forester': 'house', 'guard': 'guardhouse', 'shop': 'shop'}
exit_at = {k: door_exit(v) for k, v in EXITS.items()}

# studnia, lampy, znaki
add('well', CX, 396, name='obj.well', text='text.well')
for x, y in ((440, 336), (584, 336), (440, 468), (584, 468), (212, 364), (700, 364), (340, 432), (690, 432),
             (442, 158), (582, 158), (442, 600), (582, 600), (90, 364), (90, 432), (894, 364), (894, 432)):
    add('lamp', x, y, name='obj.lamp')
signs = [('text.sign_forest', CX + 44, 84), ('text.sign_west', 28, 356), ('text.sign_east', 960, 356), ('text.sign_mine', CX - 44, 700)]
for tx, x, y in signs:
    add('signpost', x, y, name='obj.sign', text=tx)
# rekwizyty przy budynkach
add('barrel_stack', 250, 350); add('crate', 440, 350); add('barrel', 426, 353)
add('barrel', 722, 350); add('sack', 738, 352)
add('barrel_stack', 322, 566); add('crate', 470, 604); add('sack', 486, 602)
# palisada
def front(x, y): add('pal_front', x, y, kind='fence')
def side(x, y, i): add(f'pal_side{(i) % 4}', x, y, kind='fence')
left_edge, right_edge = CX - 44 - 10, CX + 44 + 10        # krawedzie podstaw slupow bramy
for yy in (PT, PB):
    x = PL + 8
    while x + 8 <= left_edge:
        front(x, yy); x += 16
    front(left_edge - 8, yy)
    x = PR - 8
    while x - 8 >= right_edge:
        front(x, yy); x -= 16
    front(right_edge + 8, yy)
    add('pal_postL', CX - 44, yy, kind='fence'); add('pal_postR', CX + 44, yy, kind='fence')
    add('pal_beam', CX, yy, kind='fence')
for xx, post in ((PL, 'pal_end'), (PR, 'pal_end')):
    y = PT + 24; i = 0
    while y <= CY - 44 - 8:
        side(xx, y, i); y += 16; i += 1
    y = CY + 44 + 8 + 16
    while y <= PB - 8:
        side(xx, y, i); y += 16; i += 1
    add(post, xx, CY - 44, kind='fence'); add(post, xx, CY + 44, kind='fence')
for x, y in ((PL, PT + 8), (PR, PT + 8), (PL, PB), (PR, PB)):
    add('pal_tower', x, y, kind='fence')
# zagroda Pella
YX0, YX1, YY0, YY1 = 712, 888, 448, 560
for x in range(YX0 + 8, YX1 + 1, 16):
    add('fence_h', x, YY0, kind='fence')
    if not (760 <= x <= 792):
        add('fence_h', x, YY1, kind='fence')
for y in range(YY0 + 16, YY1, 16):
    add('fence_v', YX0, y, kind='fence'); add('fence_v', YX1, y, kind='fence')
add('cart', 850, 522, name='obj.cart', text='text.cart'); add('barrel', 736, 486); add('crate', 866, 474); add('sack', 740, 524)
# poludniowo-zachodnia parcela (pod przyszla dzialke gracza)
add('log0', 290, 520); add('rock_small0', 220, 548)
for i, (x, y) in enumerate(((130, 500), (180, 590), (262, 470), (310, 604))):
    add(f'bush{(i % 3) + 1}', x, y)
# drzewa wewnatrz
for sp, x, y in (('birch0', 100, 200), ('birch1', 880, 200), ('oak1', 150, 592), ('oak2', 860, 606)):
    add(sp, x, y, kind='tree')

# las wokol (poza palisada), z wolnymi drogami
rnd = random.Random(20261208)
TREES = ['oak0', 'oak1', 'oak2', 'oak3', 'pine0', 'pine1', 'pine2', 'birch0', 'birch1', 'birch2', 'birch3']
def outside(x, y):
    return not (PL - 36 <= x <= PR + 36 and PT - 48 <= y <= PB + 64)
for gy in range(52, H * T - 6, 34):
    for gx in range(12, W * T - 6, 36):
        x, y = gx + rnd.randint(-10, 10), gy + rnd.randint(-8, 8)
        if not outside(x, y): continue
        if abs(x - CX) < 40 or abs(y - CY) < 44: continue
        if any(abs(x - sx) < 36 and abs(y - sy) < 24 for _, sx, sy in signs): continue
        dens = 0.85 if y < 130 else 0.6 if y < 700 else 0.7
        if rnd.random() > dens: continue
        add(rnd.choice(TREES), x, y, kind='tree')
for x, y in ((40, 640), (950, 620), (700, 722), (260, 730)):
    add('boulder0' if x % 2 else 'rock_small1', x, y)

decor = []
DEC = ['tallgrass0', 'tallgrass1', 'tallgrass2', 'flowers_r0', 'flowers_y1', 'flowers_b2', 'flowers_w0', 'mushrooms1']
def free(x, y):
    return not is_path(int(x // T), int(y // T))
for _ in range(120):
    x, y = rnd.randint(20, W * T - 20), rnd.randint(30, H * T - 10)
    if not free(x, y): continue
    if PL - 4 <= x <= PR + 4 and PT - 4 <= y <= PB + 4 and any(abs(x - bx) < 90 and -6 < by - y < 120 for bx, by in BUILD.values()):
        continue
    decor.append({'sprite': rnd.choice(DEC), 'at': [x, y]})

m = {'id': 'hollowmere', 'w': W, 'h': H, 'legend': old['legend'], 'ground': ground,
     'regions': [{'name': 'region.forest_edge', 'rect': [0, 0, W, 7]}, {'name': 'region.mine_road', 'rect': [0, 41, W, 7]}],
     'defaultRegion': old['defaultRegion'], 'spawn': [348, 372], 'objects': objs, 'decor': decor}
for k in old:
    if k not in m: m[k] = old[k]
json.dump(m, open('data/maps/hollowmere.json', 'w'), ensure_ascii=False, indent=1)

# ---------------------------------------------------------------- wyjscia z wnetrz
for k, at in exit_at.items():
    p = f'data/maps/{k}_interior.json'
    j = json.load(open(p))
    for e in j['exits']:
        if e['to'] == 'hollowmere': e['at'] = at
    json.dump(j, open(p, 'w'), ensure_ascii=False, indent=1)

# ---------------------------------------------------------------- NPC na zewnatrz
n = json.load(open('data/npcs.json'))
for r in n['guard']['routine']:
    if r.get('at') == [704, 258]: r['at'] = [850, 440]
for r in n['forester']['routine']:
    if r.get('at') == [432, 152]: r['at'] = [CX + 50, 100]
for r in n['beggar']['routine']:
    if r.get('at') == [352, 226]: r['at'] = [320, 362]
n['traveler']['routine'][0]['walk']['pts'] = [[40, 392], [500, 392], [950, 392]]
n['wanderess']['routine'][0]['walk']['pts'] = [[950, 408], [500, 408], [60, 408]]
json.dump(n, open('data/npcs.json', 'w'), ensure_ascii=False, indent=1)

# wrogowie
e = json.load(open('data/enemies.json'))
pos = [('wolf', 80, 62), ('wolf', 300, 80), ('wolf', 700, 62), ('wolf', 880, 84), ('wolf', 140, 722), ('wolf', 600, 732),
       ('bandit', 720, 716), ('bandit', 860, 702)]
e['spawns'] = [{'type': t, 'map': 'hollowmere', 'at': [x, y]} for t, x, y in pos]
json.dump(e, open('data/enemies.json', 'w'), ensure_ascii=False, indent=1)

# ptaki i wyjscie ze sklepu
s = open(os.path.join(BK, 'src__gfx__ambient_fx.js')).read()
a = '[[262, 300], [468, 352], [318, 462], [120, 340], [650, 272], [440, 120]]'
assert a in s
open('src/gfx/ambient_fx.js', 'w').write(s.replace(a, '[[180, 480], [700, 480], [130, 300], [600, 220], [880, 300], [470, 610]]'))
import re
s = open('src/main.js').read()
s2 = re.sub(r"at: \[\d+, \d+\], facing: 'down', fromShop: true", f"at: {exit_at['shop']}, facing: 'down', fromShop: true", s)
assert s2 != s or str(exit_at['shop']) in s
open('src/main.js', 'w').write(s2)
print('ok', len(objs), 'obiektow', exit_at)
