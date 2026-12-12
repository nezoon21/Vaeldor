#!/usr/bin/env python3
"""12.12.2026: układ B Anthony'ego (gród nad strumieniem). Przebudowuje Hollowmere z bieżącej mapy:
drogi, strumień z mostem, budynki, farmę, sad i łany, a potem postacie i wejścia. Uruchomić raz.
Mury i bramy: src/world/gates.js (POLY)."""
import json, math, random, re
rnd = random.Random(21)
W, H, T = 62, 66, 16
P = 'data/maps/hollowmere.json'
m = json.load(open(P))
assert 'w' not in m['legend'], 'układ B już zbudowany'

def dseg(px, py, a, b):
    ax, ay = a; bx, by = b; dx, dy = bx - ax, by - ay
    t = max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy or 1)))
    return math.hypot(px - ax - t * dx, py - ay - t * dy)
dline = lambda x, y, pts: min(dseg(x, y, a, b) for a, b in zip(pts, pts[1:]))

ROADS = [
    ([(0, 470), (150, 452), (300, 404), (470, 392), (620, 420), (770, 412), (992, 440)], 19),
    ([(480, 0), (480, 170), (452, 262), (484, 390), (498, 500), (478, 570), (478, 710), (496, 800), (496, 1056)], 18),
    ([(496, 568), (650, 568)], 14),                 # do strażnicy
    ([(150, 846), (496, 846), (600, 830)], 12),     # do domu Pella i na łany
]
STREAM = [(820, -10), (804, 180), (834, 330), (816, 480), (844, 640), (786, 800), (744, 1070)]
PLAZA = (384, 368, 576, 464)
FIELDS = [(96, 160, 'h'), (176, 240, 'g'), (256, 320, 'p'), (336, 400, 'h'), (416, 464, 'g')]   # łany: x0, x1, uprawa

ground = []
for ty in range(H):
    row = ''
    for tx in range(W):
        x, y = tx * T + 8, ty * T + 8
        road = any(dline(x, y, p) < r for p, r in ROADS) or (PLAZA[0] <= x < PLAZA[2] and PLAZA[1] <= y < PLAZA[3])
        water = dline(x, y, STREAM) < 23
        c = 'b' if water and road else 'w' if water else 'p' if road else '.'
        if c == '.' and 872 <= y < 1000:
            for x0, x1, k in FIELDS:
                if x0 <= x < x1: c = k
        row += c
    ground.append(row)
m['ground'] = ground
m['legend'] = {'.': 'grass', 'p': 'path', 'w': 'water', 'b': 'bridge', 'h': 'field_wheat', 'g': 'field_greens', 'p2': 'x'}
m['legend'].pop('p2')
m['legend'].update({'P': 'field_pumpkin'})
m['ground'] = [r for r in ground]
# dynie mają własny znak, żeby nie mylić z drogą 'p'
g2 = []
for ty, row in enumerate(ground):
    out = list(row)
    for tx, c in enumerate(out):
        x, y = tx * T + 8, ty * T + 8
        if c == 'p' and 872 <= y < 1000 and 256 <= x < 320 and not any(dline(x, y, p) < r for p, r in ROADS): out[tx] = 'P'
    g2.append(''.join(out))
m['ground'] = g2

objs = []
def put(sprite, x, y, **kw):
    o = {'sprite': sprite, 'at': [x, y]}; o.update(kw); objs.append(o); return o

old = {}
for o in m['objects']:
    if o['sprite'] in ('house', 'tavern', 'smithy', 'guardhouse', 'shop', 'farmhouse'): old[o['sprite']] = o
NEW = {'tavern': (340, 368), 'house': (192, 392), 'smithy': (916, 384), 'shop': (580, 366), 'guardhouse': (662, 548), 'farmhouse': (606, 808)}
MOVE = {}                                            # przesunięcie wyjścia z wnętrza
for k, (x, y) in NEW.items():
    o = old[k]; MOVE[o['enter']['to']] = (x - o['at'][0], y - o['at'][1]); o['at'] = [x, y]; objs.append(o)
for x, y in ((276, 248), (584, 250), (266, 552), (390, 608), (688, 346)): put('house', x, y)
put('well', 524, 446)
for x, y in ((250, 388), (436, 388), (516, 382), (640, 392), (452, 176), (512, 176), (430, 664), (530, 664), (686, 556), (584, 846)): put('lamp', x, y)
for x, y in ((136, 436), (136, 500), (744, 392), (744, 440)): put('pa_torch', x, y)
for s, x, y in (('barrel_stack', 236, 368), ('pa_barrel_rope', 420, 368), ('pa_crate_veg', 436, 376), ('sack', 640, 362), ('cart', 412, 448), ('cart', 560, 462),
                ('pa_barrel_apples', 396, 372), ('pa_basket', 640, 372), ('barrel_stack', 730, 548), ('log0', 200, 540), ('pa_barrel_rain', 862, 382), ('pa_crate_stack', 978, 392),
                ('cart', 320, 862), ('pa_barrel_apples', 532, 806), ('sack', 680, 806)):
    put(s, x, y)
for s, x, y in (('signpost', 520, 88), ('signpost', 30, 448), ('signpost', 960, 408), ('signpost', 462, 1030)): put(s, x, y)

# zagrody (jak w tools/art/export_pens.py)
def fence(x0, y0, x1, y1, skip=()):
    for x in range(x0 + 8, x1, 16):
        put('fence_h', x, y0, kind='fence', pen=True)
        if x not in skip: put('fence_h', x, y1, kind='fence', pen=True)
    for y in range(y0 + 16, y1, 16):
        put('fence_v', x0, y, kind='fence', pen=True); put('fence_v', x1, y, kind='fence', pen=True)
def pen(s, x, y): put(s, x, y, pen=True)
fence(528, 864, 608, 928, skip=(568,)); pen('pen_coop', 568, 888); pen('pen_trough', 592, 912)
fence(624, 864, 688, 928, skip=(648,)); pen('pen_sty', 656, 892); pen('pen_trough', 636, 920)
fence(256, 720, 432, 816); pen('pen_trough', 288, 744); pen('pen_bale', 400, 724); pen('pen_bale', 416, 734)
fence(528, 944, 688, 1024, skip=(552, 568, 584, 600)); pen('pen_stable', 576, 1024); pen('pen_trough', 652, 972); pen('pen_bale', 666, 962)

# sad
for x in (72, 128, 184):
    for y in (660, 724, 788): put(f'oak{rnd.randrange(4)}', x + rnd.randrange(-4, 5), y, kind='tree')

# las i zieleń poza wsią, drzewka i krzaki w środku
BUILD = [(x - 90 if k == 'tavern' else x - 68, y - 170, x + 90 if k == 'tavern' else x + 68, y + 40) for k, (x, y) in NEW.items()] + \
        [(x - 64, y - 130, x + 64, y + 24) for x, y in ((276, 248), (584, 250), (266, 552), (390, 608), (688, 346))]
INSIDE = lambda x, y: (176 < x < 672 and 160 < y < 688) or (112 < x <= 176 and 304 < y < 576) or (672 <= x < 768 and 256 < y < 624)
def free(x, y, pad=0):
    if any(dline(x, y, p) < r + 22 for p, r in ROADS) or dline(x, y, STREAM) < 44: return False
    if any(a - pad < x < c + pad and b - pad < y < d + pad for a, b, c, d in BUILD): return False
    if 80 < x < 450 and 860 < y < 1030: return False      # łany
    if 510 < x < 710 and 840 < y < 1045: return False      # zagrody
    if 240 < x < 448 and 700 < y < 836: return False       # pastwisko
    if 40 < x < 216 and 630 < y < 800: return False        # sad
    return True
def near_wall(x, y):
    return any(INSIDE(x + dx, y + dy) != INSIDE(x, y) for dx in (-30, 0, 30) for dy in (-30, 0, 46))
taken = []
def scatter(n, kinds, test, gap, extra):
    k = tries = 0
    while k < n and tries < n * 80:
        tries += 1
        x, y = rnd.randrange(14, 980), rnd.randrange(24, 1052)
        if not (test(x, y) and free(x, y) and not near_wall(x, y) and all(math.hypot(x - a, y - b) > gap for a, b in taken)): continue
        put(rnd.choice(kinds), x, y, **extra); taken.append((x, y)); k += 1
TREES = ['oak0', 'oak1', 'oak2', 'oak3', 'birch0', 'birch1', 'birch2', 'birch3', 'pine1', 'pine2']
scatter(150, TREES, lambda x, y: not INSIDE(x, y) and (y < 130 or x < 100 or x > 870 or y > 1040 or (y > 690 and x > 760)), 24, {'kind': 'tree'})
scatter(8, ['oak1', 'birch2', 'birch0', 'oak3'], INSIDE, 60, {'kind': 'tree'})
scatter(14, ['bush0'], lambda x, y: True, 34, {})
scatter(6, ['rock_small1', 'rock_small0'], lambda x, y: not INSIDE(x, y), 40, {})
for x in (792, 852):                                 # kamienie na brzegu
    for y in (90, 250, 560, 720): put('rock_small0', x + rnd.randrange(-6, 7) - (24 if y > 700 else 0), y)
m['objects'] = objs
kinds = sorted({d['sprite'] for d in m['decor']})
decor = []
while len(decor) < 420:
    x, y = rnd.randrange(16, 976), rnd.randrange(16, 1044)
    if ground[y // T][x // T] == '.' and not any(a < x < c and b < y < d for a, b, c, d in BUILD): decor.append({'sprite': rnd.choice(kinds), 'at': [x, y]})
m['decor'] = decor
m['spawn'] = [340, 388]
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
sub('src/main.js', r"to: 'hollowmere', at: \[436, 562\]", f"to: 'hollowmere', at: [{exits['shop'][0]}, {exits['shop'][1]}]")
sub('src/main.js', r"at: \[726, 566\], facing", f"at: [{exits['guard'][0]}, {exits['guard'][1]}], facing")

# ---------- postacie
n = json.load(open('data/npcs.json'))
def each(k):
    return [r for r in n[k]['routine'] if r.get('map') == 'hollowmere']
for r in each('guard'): r['at'] = [712, 572]
for r in each('beggar'): r['at'] = [292, 380]
lane = [(40, 462), (150, 452), (300, 404), (470, 394), (620, 420), (770, 412), (950, 434)]
for r in each('traveler'): r['walk']['pts'] = [[x, y - 8] for x, y in lane]
for r in each('wanderess'): r['walk']['pts'] = [[x, y + 8] for x, y in reversed(lane)]
STOPS = [((600, 830), 'down'), ((496, 846), 'left'), ((432, 852), 'down'), ((288, 852), 'down'), ((184, 852), 'down'), ((344, 832), 'up')]
for r in each('farmer'):
    st = r['cycle']['stops']
    for s, ((x, y), f) in zip(st, STOPS):
        s['at'] = [x, y]; s['facing'] = f; s.pop('via', None)
    st[0]['via'] = [[496, 846]]
    st[1]['via'] = []
json.dump(n, open('data/npcs.json', 'w'), ensure_ascii=False, indent=1)

# ---------- tłum
rd = [[14, 470], [150, 452], [300, 404], [470, 392], [620, 420], [770, 412], [980, 438]]
off = lambda pts, dy: [[x, y + dy] for x, y in pts]
north = [[480, 14], [480, 170], [456, 262], [484, 384]]
south = [[496, 410], [498, 500], [478, 570], [478, 710], [496, 800], [496, 1040]]
door = [exits['tavern'][0], exits['tavern'][1] + 2]
west, east = rd[:4], rd[3:][::-1]
ROUTES = {
    'ew_n': off(rd, -8), 'we_s': off(rd[::-1], 8), 'ns_down': north + south, 'ns_up': (north + south)[::-1],
    'w_to_n': west + north[::-1], 's_to_e': south[::-1] + rd[3:],
    'branch_e': south[::-1][:0] + [[496, 1040], [496, 800], [478, 710], [478, 570], [496, 568], [630, 568]],
    'branch_w': [[630, 574], [496, 576], [478, 710], [496, 800], [496, 1040]],
    'to_tavern': west + [[370, 398], door], 'to_tavern_e': east[:-1] + [[470, 392], [370, 398], door],
    'from_tavern': [door, [370, 398]] + west[::-1][1:], 'from_tavern_e': [door, [370, 398], [470, 394]] + rd[4:],
}
s = open('data/crowd.json').read()
for k, pts in ROUTES.items():
    s, c = re.subn(r'("id":\s*"%s".*?"pts":\s*)\[\[.*?\]\]' % k, lambda q: q[1] + json.dumps(pts), s, flags=re.S); assert c == 1, k
s, c = re.subn(r'"door":\s*\[[^\]]*\]', f'"door": {json.dumps(door)}', s); assert c == 1
json.loads(s); open('data/crowd.json', 'w').write(s)

# ---------- wrogowie przy trakcie kopalnianym
e = json.load(open('data/enemies.json'))
MV = {(600, 1020): (200, 1040), (626, 1032): (232, 1046), (720, 1004): (900, 1000)}
for sp in e['spawns']:
    if tuple(sp['at']) in MV: sp['at'] = list(MV[tuple(sp['at'])])
json.dump(e, open('data/enemies.json', 'w'), ensure_ascii=False, indent=1)

# ---------- zwierzęta
def fauna():
    p = 'src/entities/fauna.js'; s = open(p).read()
    AREA = {'hen': ([568, 900], [534, 872, 602, 922]), 'rooster': ([568, 900], [534, 872, 602, 922]), 'duck': ([568, 902], [534, 892, 602, 922]),
            'pig': ([656, 910], [630, 898, 682, 922]), 'cow': ([344, 770], [264, 728, 424, 810]), 'sheep': ([344, 770], [264, 728, 424, 810]),
            'goat': ([344, 770], [264, 728, 424, 810]), 'horse': ([630, 990], [542, 950, 682, 1018]), 'donkey': ([630, 990], [542, 950, 682, 1018])}
    out = []
    for l in s.split('\n'):
        q = re.match(r"\s*\['(\w+)'", l)
        if q and q[1] in AREA:
            c, b = AREA[q[1]]
            l = re.sub(r'\[\d{3}, \d{3}, (\d+), (\d+)\], \[\d{3}, \d{3,4}, \d{3}, \d{3,4}\]', lambda z: f'[{c[0]}, {c[1]}, {z[1]}, {z[2]}], {b}', l)
        out.append(l)
    open(p, 'w').write('\n'.join(out))
fauna()
sub('src/gfx/ambient_fx.js', r'hollowmere: \[\[180, 480\].*?\]\],', 'hollowmere: [[180, 520], [620, 500], [150, 340], [600, 200], [720, 300], [430, 640]],')

# ---------- kafle: woda, most, łany
sub('src/world/map.js', r'const isWall = \(x, y\) => inMap\(x, y\) && kindAt\(x, y\) === \'wall\';\n  const collision = new CollisionWorld\(W, H, TILE, isWall\);',
    lambda q: "const isWall = (x, y) => inMap(x, y) && kindAt(x, y) === 'wall';\n  const collision = new CollisionWorld(W, H, TILE, (x, y) => isWall(x, y) || (inMap(x, y) && kindAt(x, y) === 'water'));")
sub('src/world/map.js', r"const isPath = \(x, y\) => inMap\(x, y\) && kindAt\(x, y\) === 'path';",
    lambda q: "const isPath = (x, y) => inMap(x, y) && (kindAt(x, y) === 'path' || kindAt(x, y) === 'bridge');")
sub('src/world/map.js', r"ctx\.drawImage\(image, sx, sy, TILE, TILE, x \* TILE, y \* TILE, TILE, TILE\);\n    \}\n  \}\n",
    lambda q: q[0] + "  renderLand(ctx, W, H, kindAt);\n")
sub('src/world/map.js', r"// Statyczna warstwa ziemi:", lambda q: """// Strumień, most i łany (rysowane proceduralnie na kaflach; 2.5D kopiuje je z tego płótna)
function renderLand(ctx, W, H, kindAt) {
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? null : kindAt(x, y));
  const wet = (x, y) => { const k = at(x, y); return k === null || k === 'water' || k === 'bridge'; };
  const px = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) {
    const k = kindAt(tx, ty), x = tx * TILE, y = ty * TILE;
    if (k === 'water' || k === 'bridge') {
      px(x, y, TILE, TILE, '#3f7590');
      for (let i = 0; i < 6; i++) { const v = hash(tx * 7 + i, ty * 13 + i); px(x + (v % 12), y + ((v >> 8) % 15), 3 + (v % 3), 1, i < 3 ? '#5a94a8' : '#325f7c'); }
      for (const [dx, dy, bx, by, bw, bh] of [[-1, 0, 0, 0, 3, 16], [1, 0, 13, 0, 3, 16], [0, -1, 0, 0, 16, 3], [0, 1, 0, 13, 16, 3]]) {
        if (wet(tx + dx, ty + dy)) continue;
        px(x + bx, y + by, bw, bh, '#6a5438'); px(x + bx + (dx > 0 ? -1 : dx < 0 ? bw : 0), y + by + (dy > 0 ? -1 : dy < 0 ? bh : 0), dx ? 1 : 16, dy ? 1 : 16, '#8fc0c4');
      }
      if (k === 'bridge') {
        for (let i = 0; i < 16; i += 4) { px(x + i, y, 3, 16, i % 8 ? '#8a6238' : '#9c7244'); px(x + i + 3, y, 1, 16, '#4a3020'); }
        if (at(tx, ty - 1) === 'water') { px(x, y, 16, 3, '#5a3c22'); px(x, y, 16, 1, '#b08a58'); }
        if (at(tx, ty + 1) === 'water') { px(x, y + 13, 16, 3, '#5a3c22'); px(x, y + 13, 16, 1, '#b08a58'); }
      }
    } else if (k && k.startsWith('field_')) {
      px(x, y, TILE, TILE, '#7a5636');
      for (let i = 0; i < 16; i += 8) { px(x + i, y, 2, 16, '#5e4028'); px(x + i + 5, y, 2, 16, '#8c6844'); }
      for (let i = 2; i < 16; i += 8) for (let j = 1; j < 16; j += 5) {
        const v = hash(tx * 3 + i, ty * 5 + j), ox = x + i + (v % 2), oy = y + j;
        if (k === 'field_wheat') { px(ox, oy, 1, 4, '#b8902c'); px(ox + 2, oy + 1, 1, 3, '#d8b848'); px(ox, oy, 3, 1, '#f0d878'); }
        else if (k === 'field_greens') { px(ox, oy + 1, 4, 2, '#4f8a34'); px(ox + 1, oy, 2, 4, '#7ab04c'); }
        else if (v % 3) { px(ox, oy + 1, 4, 3, '#d8802a'); px(ox + 1, oy + 1, 1, 3, '#f0a848'); px(ox + 1, oy, 2, 1, '#4f8a34'); }
        else px(ox, oy + 2, 4, 2, '#5c8c38');
      }
    }
  }
}

""" + q[0])
