#!/usr/bin/env python3
"""12.12.2026: układ C. Te same pomysły co B (strumień, most, koło, sad), ale mapa 88×84, mury szersze,
domy w rzędach wzdłuż ulic, bez nachodzenia na siebie i na mury (sprawdzane na końcu). Uruchomić raz."""
import json, math, random, re
rnd = random.Random(33)
W, H, T = 88, 84, 16
P = 'data/maps/hollowmere.json'
m = json.load(open(P))
assert m['w'] == 62, 'układ C już zbudowany'
def dseg(px, py, a, b):
    ax, ay = a; bx, by = b; dx, dy = bx - ax, by - ay
    t = max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy or 1)))
    return math.hypot(px - ax - t * dx, py - ay - t * dy)
dline = lambda x, y, pts: min(dseg(x, y, a, b) for a, b in zip(pts, pts[1:]))


POLY = [(192, 176), (1056, 176), (1056, 272), (1152, 272), (1152, 944), (960, 944), (960, 1040), (256, 1040), (256, 928), (192, 928)]
ROADS = [
    ([(0, 622), (192, 608), (400, 604), (640, 608), (900, 604), (1152, 608), (1408, 614)], 20),
    ([(640, 0), (640, 176), (630, 300), (640, 608), (640, 860), (632, 1040), (640, 1344)], 18),
    ([(272, 396), (1040, 396)], 13),
    ([(272, 820), (1080, 820)], 13),
    ([(232, 1200), (900, 1200)], 12),
]
STREAM = [(1228, -10), (1208, 200), (1240, 380), (1222, 600), (1244, 820), (1200, 1060), (1180, 1360)]
PLAZA = (544, 552, 744, 668)
FIELDS = [(232, 296, 'h'), (312, 376, 'g'), (392, 456, 'P'), (472, 552, 'h')]
ground = []
for ty in range(H):
    row = ''
    for tx in range(W):
        x, y = tx * T + 8, ty * T + 8
        road = any(dline(x, y, p) < r for p, r in ROADS) or (PLAZA[0] <= x < PLAZA[2] and PLAZA[1] <= y < PLAZA[3])
        water = dline(x, y, STREAM) < 23
        c = 'b' if water and road else 'w' if water else 'p' if road else '.'
        if c == '.' and 1216 <= y < 1324:
            for x0, x1, k in FIELDS:
                if x0 <= x < x1: c = k
        if c == '.' and 864 <= y < 992:                    # warzywniki w murach
            for x0, x1 in ((704, 768), (784, 848), (864, 912)):
                if x0 <= x < x1: c = 'g' if x0 != 784 else 'P'
        row += c
    ground.append(row)
m['w'], m['h'] = W, H
m['ground'] = ground
m['legend'] = {'.': 'grass', 'p': 'path', 'w': 'water', 'b': 'bridge', 'h': 'field_wheat', 'g': 'field_greens', 'P': 'field_pumpkin'}

objs = []
def put(sprite, x, y, **kw):
    o = {'sprite': sprite, 'at': [x, y]}; o.update(kw); objs.append(o); return o
old = {o['sprite']: o for o in m['objects'] if o['sprite'] in ('tavern', 'smithy', 'guardhouse', 'shop', 'farmhouse')}
old['house'] = [o for o in m['objects'] if o['sprite'] == 'house' and o.get('enter')][0]
NEW = {'tavern': (458, 572), 'house': (452, 372), 'smithy': (1316, 580), 'shop': (822, 572), 'guardhouse': (990, 792), 'farmhouse': (824, 1180)}
SMITH_D = (1316 - old['smithy']['at'][0], 580 - old['smithy']['at'][1])
MOVE = {}
for k, (x, y) in NEW.items():
    o = old[k]; MOVE[o['enter']['to']] = (x - o['at'][0], y - o['at'][1]); o['at'] = [x, y]; objs.append(o)
HOUSES = [(300, 372), (812, 372), (968, 372), (300, 572), (990, 572), (300, 792), (448, 792), (780, 792)]
for x, y in HOUSES: put('house', x, y)
put('well', 712, 566)
for x, y in ((372, 386), (560, 386), (716, 386), (890, 386), (368, 634), (560, 672), (728, 672), (900, 634), (376, 808), (560, 808), (716, 808), (878, 808),
             (608, 200), (672, 200), (608, 1020), (672, 1020), (760, 1190)):
    put('lamp', x, y)
for x, y in ((216, 564), (216, 660), (1128, 564), (1128, 660)): put('pa_torch', x, y)
for s, x, y in (('barrel_stack', 348, 578), ('pa_barrel_rope', 524, 580), ('pa_crate_veg', 746, 570), ('sack', 890, 570), ('cart', 566, 664), ('cart', 724, 660),
                ('pa_barrel_apples', 508, 586), ('pa_basket', 898, 582), ('barrel_stack', 1094, 790), ('log0', 372, 788), ('pa_crate_stack', 1374, 592),
                ('cart', 420, 1184), ('pa_barrel_apples', 752, 1188), ('sack', 894, 1188), ('signpost', 680, 92), ('signpost', 34, 588), ('signpost', 1384, 588), ('signpost', 606, 1326)):
    put(s, x, y)
def fence(x0, y0, x1, y1, skip=()):
    for x in range(x0 + 8, x1, 16):
        put('fence_h', x, y0, kind='fence', pen=True)
        if x not in skip: put('fence_h', x, y1, kind='fence', pen=True)
    for y in range(y0 + 16, y1, 16):
        put('fence_v', x0, y, kind='fence', pen=True); put('fence_v', x1, y, kind='fence', pen=True)
def pen(s, x, y): put(s, x, y, pen=True)
fence(936, 1088, 1016, 1152, skip=(976,)); pen('pen_coop', 976, 1112); pen('pen_trough', 1000, 1136)
fence(1040, 1088, 1104, 1152, skip=(1064,)); pen('pen_sty', 1072, 1116); pen('pen_trough', 1052, 1144)
fence(344, 1088, 520, 1168); pen('pen_trough', 376, 1112); pen('pen_bale', 488, 1092); pen('pen_bale', 504, 1102)
fence(936, 1184, 1096, 1264, skip=(960, 976, 992, 1008)); pen('pen_stable', 984, 1264); pen('pen_trough', 1060, 1212); pen('pen_bale', 1074, 1202)
for x in (312, 384, 456, 528):
    for y in (892, 956, 1012):
        put(f'oak{rnd.randrange(4)}', x + rnd.randrange(-3, 4), y, kind='tree')

SIZE = {'tavern': (192, 150), 'house': (122, 104), 'smithy': (138, 112), 'shop': (122, 106), 'guardhouse': (170, 146), 'farmhouse': (122, 102)}
rects = [(o['sprite'], o['at'][0] - SIZE[o['sprite']][0] // 2, o['at'][1] - SIZE[o['sprite']][1], o['at'][0] + SIZE[o['sprite']][0] // 2, o['at'][1]) for o in objs if o['sprite'] in SIZE]
def hit(a, b): return a[0] < b[2] and b[0] < a[2] and a[1] < b[3] and b[1] < a[3]
for i, a in enumerate(rects):
    ra = a[1:]
    for b in rects[i + 1:]: assert not hit(ra, b[1:]), ('domy', a, b)
    for p, q in zip(POLY, POLY[1:] + POLY[:1]):
        wall = (min(p[0], q[0]) - 20, min(p[1], q[1]) - 20, max(p[0], q[0]) + 20, max(p[1], q[1]) + 20)
        assert not hit(ra, wall), ('mur', a, wall)
    for pts, r in ROADS:
        for (ax, ay), (bx, by) in zip(pts, pts[1:]):
            n = int(math.hypot(bx - ax, by - ay) // 8) + 1
            for k in range(n + 1):
                x, y = ax + (bx - ax) * k / n, ay + (by - ay) * k / n
                assert not (ra[0] - 4 < x < ra[2] + 4 and ra[1] + 30 < y < ra[3] - 2), ('droga', a, int(x), int(y))

BUILD = [(x0 - 12, y0 - 24, x1 + 12, y1 + 40) for _, x0, y0, x1, y1 in rects]
def inpoly(x, y):
    c = False
    for (ax, ay), (bx, by) in zip(POLY, POLY[1:] + POLY[:1]):
        if (ay > y) != (by > y) and x < (bx - ax) * (y - ay) / (by - ay) + ax: c = not c
    return c
def free(x, y):
    if any(dline(x, y, p) < r + 22 for p, r in ROADS) or dline(x, y, STREAM) < 44: return False
    if any(a < x < c and b < y < d for a, b, c, d in BUILD): return False
    if 220 < x < 565 and 1070 < y < 1340: return False
    if 920 < x < 1120 and 1070 < y < 1290: return False
    if 280 < x < 560 and 860 < y < 1030: return False
    if 690 < x < 925 and 850 < y < 1005: return False
    return True
near_wall = lambda x, y: any(inpoly(x + dx, y + dy) != inpoly(x, y) for dx in (-32, 0, 32) for dy in (-32, 0, 48))
taken = []
def scatter(n, kinds, test, gap, extra):
    k = tries = 0
    while k < n and tries < n * 90:
        tries += 1
        x, y = rnd.randrange(14, W * T - 14), rnd.randrange(24, H * T - 8)
        if not (test(x, y) and free(x, y) and not near_wall(x, y) and all(math.hypot(x - a, y - b) > gap for a, b in taken)): continue
        put(rnd.choice(kinds), x, y, **extra); taken.append((x, y)); k += 1
TREES = ['oak0', 'oak1', 'oak2', 'oak3', 'birch0', 'birch1', 'birch2', 'birch3', 'pine1', 'pine2']
scatter(240, TREES, lambda x, y: not inpoly(x, y) and (y < 140 or x < 150 or x > 1264 or y > 1300 or (y > 760 and x < 180)), 24, {'kind': 'tree'})
scatter(14, ['oak1', 'birch2', 'birch0', 'oak3'], inpoly, 90, {'kind': 'tree'})
scatter(30, ['bush0'], lambda x, y: True, 34, {})
scatter(10, ['rock_small1', 'rock_small0'], lambda x, y: not inpoly(x, y), 40, {})
kinds = sorted({d['sprite'] for d in m['decor']})
decor = []
while len(decor) < 800:
    x, y = rnd.randrange(16, W * T - 16), rnd.randrange(16, H * T - 12)
    if ground[y // T][x // T] == '.' and not any(a < x < c and b < y < d for a, b, c, d in BUILD): decor.append({'sprite': rnd.choice(kinds), 'at': [x, y]})
m['objects'], m['decor'], m['spawn'] = objs, decor, [436, 596]
json.dump(m, open(P, 'w'), ensure_ascii=False, indent=1)
# ---------- wejścia do budynków
def sub(path, pat, repl, count=1):
    s = open(path).read(); s, k = re.subn(pat, repl, s, flags=re.S); assert k >= 1, (path, pat); open(path, 'w').write(s)
exits = {}
for k in ('tavern', 'forester', 'forge', 'guard', 'shop', 'farm'):
    p = f'data/maps/{k}_interior.json'
    dx, dy = MOVE[f'{k}_interior']
    j = json.load(open(p))
    for e in j['exits']:
        if e['to'] == 'hollowmere':
            x, y = e['at']
            sub(p, rf'\b{x},(\s*){y}\b', lambda q: f'{x + dx},{q[1]}{y + dy}')
            exits[k] = (x + dx, y + dy)
sub('src/main.js', r"to: 'hollowmere', at: \[\d+, \d+\], facing: 'down', fromShop", f"to: 'hollowmere', at: [{exits['shop'][0]}, {exits['shop'][1]}], facing: 'down', fromShop")
sub('src/main.js', r"at: \[660, 558\], facing", f"at: [{exits['guard'][0]}, {exits['guard'][1]}], facing")


# ---------- postacie
n = json.load(open('data/npcs.json'))
def each(k): return [r for r in n[k]['routine'] if r.get('map') == 'hollowmere']
for r in each('guard'): r['at'] = [1046, 820]
for r in each('beggar'): r['at'] = [352, 596]
for r in each('forester'): r['at'] = [760, 124]
lane = [(40, 620), (192, 608), (400, 604), (640, 608), (900, 604), (1152, 608), (1380, 612)]
for r in each('traveler'): r['walk']['pts'] = [[x, y - 8] for x, y in lane]
for r in each('wanderess'): r['walk']['pts'] = [[x, y + 8] for x, y in reversed(lane)]
STOPS = [((808, 1198), 'down'), ((640, 1204), 'left'), ((540, 1206), 'down'), ((420, 1206), 'down'), ((264, 1206), 'down'), ((470, 1190), 'up')]
for r in each('farmer'):
    st = r['cycle']['stops']
    for s, ((x, y), f) in zip(st, STOPS):
        s['at'] = [x, y]; s['facing'] = f; s.pop('via', None)
    st[0]['via'] = [[640, 1204]]
json.dump(n, open('data/npcs.json', 'w'), ensure_ascii=False, indent=1)

rd = [[14, 620], [192, 608], [400, 604], [640, 608], [900, 604], [1152, 608], [1396, 612]]
off = lambda pts, dy: [[x, y + dy] for x, y in pts]
north = [[640, 14], [640, 176], [630, 300], [640, 600]]
south = [[640, 616], [640, 860], [632, 1040], [640, 1330]]
door = [exits['tavern'][0], exits['tavern'][1] + 2]
west, east = rd[:3], rd[3:][::-1]
ROUTES = {
    'ew_n': off(rd, -8), 'we_s': off(rd[::-1], 8), 'ns_down': north + south, 'ns_up': (north + south)[::-1],
    'w_to_n': rd[:4] + north[::-1], 's_to_e': south[::-1] + rd[3:],
    'branch_e': south[::-1] + [[640, 820], [960, 820]],
    'branch_w': [[960, 826], [640, 826]] + south[1:],
    'to_tavern': west + [[460, 602], door], 'to_tavern_e': east + [[460, 602], door],
    'from_tavern': [door, [420, 602]] + west[::-1], 'from_tavern_e': [door, [460, 604]] + rd[3:],
}
s = open('data/crowd.json').read()
for k, pts in ROUTES.items():
    s, c = re.subn(r'("id":\s*"%s".*?"pts":\s*)\[\[.*?\]\]' % k, lambda q: q[1] + json.dumps(pts), s, flags=re.S); assert c == 1, k
s, c = re.subn(r'"door":\s*\[[^\]]*\]', f'"door": {json.dumps(door)}', s); assert c == 1
json.loads(s); open('data/crowd.json', 'w').write(s)

e = json.load(open('data/enemies.json'))
for sp in e['spawns']:
    if sp.get('map') != 'hollowmere': continue
    x, y = sp['at']
    sp['at'] = [round(x * W / 62), y if y < 500 else min(H * T - 20, y + 290)]
    if 200 < sp['at'][0] < 1130 and 1060 < sp['at'][1] < 1345: sp['at'] = [1300 + rnd.randrange(60), sp['at'][1] - 40]
json.dump(e, open('data/enemies.json', 'w'), ensure_ascii=False, indent=1)

p = 'src/entities/fauna.js'; s = open(p).read()
pas = ([432, 1138], [352, 1096, 512, 1162])
AREA = {'hen': ([976, 1124], [942, 1096, 1010, 1146]), 'rooster': ([976, 1124], [942, 1096, 1010, 1146]), 'duck': ([976, 1126], [942, 1116, 1010, 1146]),
        'pig': ([1072, 1134], [1046, 1122, 1098, 1146]), 'cow': pas, 'sheep': pas, 'goat': pas,
        'horse': ([1038, 1230], [950, 1190, 1090, 1258]), 'donkey': ([1038, 1230], [950, 1190, 1090, 1258])}
out = []
for l in s.split('\n'):
    q = re.match(r"\s*\['(\w+)'", l)
    if q and q[1] in AREA:
        c, b = AREA[q[1]]
        l = re.sub(r'\[\d{3,4}, \d{3,4}, (\d+), (\d+)\], \[\d{3,4}, \d{3,4}, \d{3,4}, \d{3,4}\]', lambda z: f'[{c[0]}, {c[1]}, {z[1]}, {z[2]}], {b}', l)
    out.append(l)
open(p, 'w').write('\n'.join(out))
sub('src/gfx/ambient_fx.js', r'hollowmere: \[\[\d+, \d+\].*?\]\],', 'hollowmere: [[240, 680], [880, 470], [230, 300], [900, 230], [1090, 440], [600, 880]],')

# ---------- mury, warta, koło wodne
def rep(path, a, b):
    s = open(path).read(); assert s.count(a) == 1, (path, a); open(path, 'w').write(s.replace(a, b))
G = 'src/world/gates.js'
sub(G, r'export const POLY = \[\[.*?\]\];', 'export const POLY = ' + json.dumps([list(p) for p in POLY]) + ';')
sub(G, r"export const GATES = \[.*?\n\];", """export const GATES = [
  { id: 'n', axis: 'x', line: 176, from: 606, to: 674, inward: 1 },
  { id: 's', axis: 'x', line: 1040, from: 606, to: 674, inward: -1 },
  { id: 'w', axis: 'z', line: 192, from: 574, to: 642, inward: 1 },
  { id: 'e', axis: 'z', line: 1152, from: 574, to: 642, inward: -1 },
];""")
sub(G, r"const DOOR = \{[^}]*\};[^\n]*", "const DOOR = { x: 990, y: 798 };      // drzwi strażnicy (data/maps/hollowmere.json: guardhouse 990,792)")
sub(G, r"const NODES = \[.*?\n", "const NODES = [[192, 608], [400, 604], [640, 608], [900, 604], [1152, 608], [640, 396], [630, 300], [640, 176], [640, 820], [632, 1040], [990, 820]];\n")
sub(G, r"const LINKS = \[.*?\n", "const LINKS = [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [5, 6], [6, 7], [2, 8], [8, 9], [8, 10]];\n")
s = open(G).read()
s = s.replace('< 424 ?', '< 608 ?').replace('< 440 ?', '< 672 ?').replace('a.y - 424, a.x - 440) - Math.atan2(b.y - 424, b.x - 440)', 'a.y - 608, a.x - 672) - Math.atan2(b.y - 608, b.x - 672)')
s, c = re.subn(r"list\.push\(\{ x: 818, y: 372,", f"list.push({{ x: {818 + SMITH_D[0]}, y: {372 + SMITH_D[1]},", s); assert c == 1
open(G, 'w').write(s)
rep('src/r3d/waterwheel.js', 'X = 838 / T, Z = 383 / T', f'X = {838 + SMITH_D[0]} / T, Z = {383 + SMITH_D[1]} / T')
