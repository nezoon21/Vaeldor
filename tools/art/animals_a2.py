"""Zwierzęta Vaeldoru, koncepcja A (wybrana przez Anthony'ego 9.12.2026), CZĘŚĆ 2: pies, ogar, świnia, krowa,
owca, koza, osioł, ptaki (kaczka, gęś, gołąb, wróbel), mysz/szczur, pszczoła + siodło dla konia straży.
Generyczny czworonóg quad() + ptak bird(). Widok z boku w prawo (lewo = lustro).
Podgląd: python3 animals_a2.py [plik.png]"""
import math, sys
import animals_core as AC
from animals_core import G, stripes, render
from animals_a import M, COMMON

def base_mats(**kw):
    d = dict(COMMON)
    d['eye'] = M('#140c10', '#2a1a14', '#3a2412', '#a87a3a', lo=1, hi=3)
    d['hoof'] = M('#14101a', '#2a2430', '#46404e', '#645c66', lo=1, hi=3)
    d['horn'] = M('#2e2630', '#645c58', '#a49a86', '#d8d0b8', lo=1, hi=3)
    d.update(kw)
    return d

W_ = M('#4a4658', '#7e7a90', '#b4b0c4', '#dedaea', '#f4f0fa', '#ffffff')          # biel
BLK = M('#08080e', '#12121c', '#222232', '#363648', '#4c4e64')                       # czerń
BRN = M('#241418', '#4a261e', '#7a3e24', '#a25a2e', '#c07a3e', '#d89c5c')            # brąz
TAN = M('#2e1a1a', '#5e3a2a', '#9a6a3c', '#c89458', '#e4b878', '#f4d8a0')             # płowy
GRY = M('#1e2030', '#3a3e52', '#5e6478', '#8a90a2', '#b0b6c4', '#d4d8e0')
PNK = M('#3a1a28', '#7a3a46', '#b8686a', '#dc948a', '#f0b8a4', '#fad4c0')             # świnia
CRM = M('#4a3a40', '#7e6a62', '#b8a88c', '#dcd0b0', '#f0e8cc', '#fff8e4')             # krem/wełna

def coat(name, spec):
    """Zwraca (mats, pattern) dla gatunku i nazwy umaszczenia."""
    m = base_mats()
    pat = lambda x, y, g: 'fur'
    sp = spec['species']
    blob = lambda x, y, a, b, c: math.sin(x * a + 1.3) + math.sin(y * b - x * .3) + math.sin(x * c + y * .6 + 2)
    if sp in ('dog', 'hound'):
        tbl = {'brown': (BRN, W_, BLK), 'tan': (TAN, W_, BRN), 'blacktan': (BLK, TAN, BLK), 'grey': (GRY, W_, BLK),
               'hound1': (W_, TAN, BLK), 'hound2': (TAN, BLK, W_), 'hound3': (W_, BRN, BLK)}
        a, b, c = tbl[name]
        m['fur'], m['b'], m['c'] = a, b, c; m['belly'] = b; m['dark'] = c
        if sp == 'dog':
            pat = lambda x, y, g: ('b' if (y > g.H * .72) or (x < 8 and y > g.H * .6) else ('c' if blob(x, y, .5, .7, .3) > 1.5 else 'fur'))
        else:   # ogar: biały z płowym siodłem i czarnym grzbietem
            pat = lambda x, y, g: ('c' if (blob(x, y, .45, .5, .25) > 1.4 and y < g.H * .5) else ('b' if (y < g.H * .6 and x < g.W * .62 and x > 6) else 'fur'))
    elif sp == 'pig':
        tbl = {'pink': (PNK, PNK), 'spotted': (PNK, BLK), 'brown': (BRN, BRN), 'dark': (M('#1c1418', '#3a2a2c', '#5e4444', '#80605a', '#a07c70'), BLK)}
        a, b = tbl[name]; m['fur'] = a; m['dark'] = b; m['belly'] = PNK; m['nose'] = M('#4a1a28', '#8a3a44', '#c0686a', '#e8949a', lo=1, hi=3)
        if name == 'spotted': pat = lambda x, y, g: 'dark' if blob(x, y, .35, .5, .27) > 1.2 else 'fur'
    elif sp == 'cow':
        tbl = {'holstein': (W_, BLK), 'brown': (BRN, TAN), 'brownwhite': (W_, BRN), 'red': (M('#2a1216', '#5a2420', '#8e3c24', '#b8582c', '#d67c3c', '#ec9e58'), W_)}
        a, b = tbl[name]; m['fur'] = a; m['dark'] = b; m['belly'] = a if name != 'holstein' else W_
        m['nose'] = M('#4a2a30', '#8a5a5a', '#c08a86', '#e0b0a4', lo=1, hi=3)
        if name in ('holstein', 'brownwhite'): pat = lambda x, y, g: 'dark' if blob(x, y, .25, .3, .2) > 1.0 and y < g.H - 8 else 'fur'
        if name == 'brown': pat = lambda x, y, g: 'fur'
    elif sp == 'sheep':
        tbl = {'white': CRM, 'cream': TAN, 'grey': GRY, 'black': BLK}
        m['fur'] = tbl[name]; m['face'] = BLK if name != 'black' else M('#08080e', '#14141c', '#242430', '#383844')
        m['skin'] = M('#2a1a20', '#5a3a3a', '#8a6a60', '#b09484', lo=1, hi=3)
        if name in ('white', 'cream'): m['face'] = M('#1e1418', '#3a2a2a', '#5a4440', '#7a6460')
        m['belly'] = m['fur']
        pat = lambda x, y, g: 'fur'
    elif sp == 'goat':
        tbl = {'white': (W_, GRY), 'brown': (BRN, BLK), 'pied': (W_, BRN), 'black': (BLK, GRY)}
        a, b = tbl[name]; m['fur'] = a; m['dark'] = b; m['belly'] = a
        if name == 'pied': pat = lambda x, y, g: 'dark' if blob(x, y, .3, .4, .22) > 1.1 else 'fur'
    elif sp == 'donkey':
        tbl = {'grey': M('#2a2a38', '#4e4e60', '#76788a', '#9c9eae', '#bec0cc'), 'brown': M('#241a1c', '#44322e', '#6c5444', '#8c7058', '#aa8c70'),
               'dark': M('#14141c', '#26262e', '#3c3c46', '#54545e', '#6c6c78')}
        m['fur'] = tbl[name]; m['belly'] = M('#4e4a4c', '#8a8484', '#b8b0a8', '#d8d0c4', '#ece6da'); m['dark'] = M('#10101a', '#201c24', '#322c34', '#463e44')
        m['nose'] = M('#3e3236', '#6e5a58', '#a0887e', '#c8b4a4', lo=1, hi=3)
        pat = lambda x, y, g: 'dark' if (abs(x - (g.W * .62)) < 1.2 and y < g.H * .6 and y > g.H * .3) else 'fur'    # pas na łopatce
    elif sp in ('mouse', 'rat'):
        tbl = {'brown': BRN, 'grey': GRY, 'white': W_, 'dark': M('#1c1418', '#322428', '#4e3a3a', '#6e5450')}
        m['fur'] = tbl[name]; m['belly'] = M('#5a4a4a', '#8a7a74', '#b8a89c', '#d8c8b8'); m['skin'] = PNK
        m['tail'] = M('#4a2a30', '#8a5a58', '#b88a84', '#d8aca0', lo=1, hi=3)
        m['eye'] = M('#080608', '#140c10', '#2a1218', '#7a2a30', lo=1, hi=3)
    return m, pat

# ------------------------------------------------------------------ CZWORONÓG
SPECS = {
 'dog':    dict(species='dog', W=34, H=24, body=(14, 12.5, 8, 4.6), leg=(1.9, 1.5, 'paw'), stride=3.2, neck=(4.5, 3.6), head=(7.5, 3.8, 3.4), snout=(2.6, 1.4, 'fur'), ears='floppy', tail='curl', hy=4),
 'hound':  dict(species='hound', W=40, H=28, body=(17, 14, 10, 4.6), leg=(1.8, 1.3, 'paw'), stride=4.2, neck=(4.2, 3.0), head=(9, 3.6, 3.0), snout=(3.6, 1.5, 'fur'), ears='longfloppy', tail='up', hy=4.5),
 'pig':    dict(species='pig', W=36, H=24, body=(16, 12.5, 10, 6.4), leg=(1.9, 1.7, 'cloven', .42), stride=2.4, neck=(5.0, 5.2), head=(7.5, 4.4, 4.0), snout=(3.3, 1.7, 'nose'), ears='pigear', tail='pigtail', hy=8),
 'cow':    dict(species='cow', W=54, H=42, body=(25, 20, 15.5, 8.8), leg=(3.0, 2.2, 'cloven', .5), stride=4.6, neck=(8.4, 6.0), head=(11.5, 5.0, 4.2), snout=(4.2, 2.2, 'nose'), ears='cowear', horns='short', tail='whip', hy=15),
 'sheep':  dict(species='sheep', W=34, H=28, body=(14.5, 13, 9, 6.4), leg=(1.6, 1.2, 'cloven', .55), stride=2.6, neck=(5.4, 3.6), head=(11.5, 3.4, 3.0), snout=(2.2, 1.3, 'face'), ears='sheepear', tail='stub', wool=True, hy=9),
 'goat':   dict(species='goat', W=36, H=32, body=(15.5, 16, 9.5, 5.2), leg=(1.7, 1.2, 'cloven', .55), stride=3.4, neck=(5.0, 3.6), head=(9.5, 3.6, 3.1), snout=(2.8, 1.5, 'fur'), ears='sideear', horns='curved', beard=True, tail='tuft_up', hy=12),
 'donkey': dict(species='donkey', W=46, H=40, body=(20, 21, 12.5, 6.8), leg=(2.3, 1.8, 'hoof', .5), stride=3.8, neck=(7.0, 5.0), head=(11, 4.4, 3.6), snout=(3.6, 2.0, 'nose'), ears='longear', tail='tufted', mane=True, hy=18),
}
VARIANTS = {'dog': ['brown', 'tan', 'blacktan', 'grey'], 'hound': ['hound1', 'hound2', 'hound3'], 'pig': ['pink', 'spotted', 'brown', 'dark'],
            'cow': ['holstein', 'brown', 'brownwhite', 'red'], 'sheep': ['white', 'cream', 'grey', 'black'], 'goat': ['white', 'brown', 'pied', 'black'],
            'donkey': ['grey', 'brown', 'dark']}

def quad(species, variant, mode='idle', i=0):
    s = SPECS[species]
    m, pat = coat(variant, s)
    g = G(s['W'], s['H'])
    tex = stripes(g, 2.6, .07 if not s.get('wool') else .02, .6)
    gy = s['H'] - .8
    bx, by, brx, bry = s['body']
    ph = i % 4
    walk = mode == 'walk'
    head_down = mode == 'busy' and True
    bob = ([0, -.5, 0, -.5][ph] if walk else (.3 * (i % 2) if mode == 'idle' else 0))
    lr, lr1, foot = s['leg'][:3]
    st = s['stride']
    top = by + bry * .5 + bob
    def leg(x, off, lift, z, dark=0, rear=False):
        fx = x + off
        ay = gy - 2.2 - lift
        if rear and foot != 'cloven' or (rear and species in ('pig', 'sheep', 'goat', 'cow')):
            kx, ky = x - 1.8 + off * .3, (top + ay) / 2 + 1
            m1, v = g.cap(x, top, kx, ky, lr * 1.35, lr); g.draw(m1, 'fur', tex(v), z, dark)
            m1, v = g.cap(kx, ky, fx, ay, lr, lr1); g.draw(m1, 'dark' if species == 'cow' and False else 'fur', tex(v), z + .02, dark)
        else:
            m1, v = g.cap(x, top, fx, ay, lr * 1.2, lr1); g.draw(m1, 'fur', tex(v), z, dark)
        if foot == 'paw':
            m1, v = g.ell(fx + .6, gy - lift - .5, lr1 + .9, 1.3); g.draw(m1, 'fur', v, z + .05, dark)
        else:
            w = lr1 + .8
            m1, v = g.poly([(fx - w + .4, ay + .6), (fx + w + .2, ay + .6), (fx + w + .6, gy - lift), (fx - w, gy - lift)]); g.draw(m1, 'hoof', v, z + .05, dark)
            if foot == 'cloven':
                g.dot(fx + .3, gy - lift - 1, 'fur', .1, z + .1)
    if walk:
        o1, l1 = [st, st * .3, -st, -st * .3][ph], [0, 0, 0, 1.8][ph]
        o2, l2 = [-st, -st * .3, st, st * .3][ph], [0, 1.8, 0, 0][ph]
    else:
        o1 = o2 = l1 = l2 = 0
    fxp, rxp = bx + brx * .55, bx - brx * .55
    leg(fxp, o2, l2, 1.0, .28); leg(rxp, o1, l1, 1.0, .28, True)
    # ogon
    t = s['tail']; sw = [0, 1][i % 2] if mode == 'idle' else [0, .6, 0, -.6][ph]
    ty = by - bry * .2 + bob
    if t == 'curl':
        m1, v = g.cap(bx - brx + 1, ty, bx - brx - 2, ty - 4, 1.4, 1.1); g.draw(m1, 'fur', tex(v), .8)
        m1, v = g.cap(bx - brx - 2, ty - 4, bx - brx - 3 + sw * .5, ty - 8, 1.1, .7); g.draw(m1, 'fur', tex(v), .8)
    elif t == 'up':
        m1, v = g.cap(bx - brx + .5, ty, bx - brx - 2, ty - 8, 1.4, .8); g.draw(m1, 'fur', tex(v), .8)
        g.dot(bx - brx - 2 + sw * .4, ty - 8, 'belly', .8, .81)
    elif t == 'pigtail':
        m1, v = g.cap(bx - brx + 1, ty - 1, bx - brx - 1.6, ty - 3.2, .9, .8); g.draw(m1, 'dark', v, .8)
        m1, v = g.cap(bx - brx - 1.6, ty - 3.2, bx - brx + .2 + sw * .4, ty - 4.6, .8, .8); g.draw(m1, 'dark', v, .8)
    elif t == 'whip':
        m1, v = g.cap(bx - brx + 1, ty - 2, bx - brx - 1.5 + sw, ty + 10, 1.0, .8); g.draw(m1, 'fur', tex(v), .8)
        m1, v = g.ell(bx - brx - 1.5 + sw, ty + 11.2, 1.8, 2.4); g.draw(m1, 'dark', v, .82)
    elif t == 'stub':
        m1, v = g.ell(bx - brx - .4, ty, 2.2, 2.0); g.draw(m1, 'fur', v, .8)
    elif t == 'tuft_up':
        m1, v = g.cap(bx - brx + 1, ty - 1, bx - brx - 1.5, ty - 4.2, 1.5, 1.0); g.draw(m1, 'fur', tex(v), .8)
    elif t == 'tufted':
        m1, v = g.cap(bx - brx + 1, ty - 1, bx - brx - 1.8, ty + 8, 1.2, .9); g.draw(m1, 'fur', tex(v), .8)
        m1, v = g.ell(bx - brx - 1.8 + sw * .6, ty + 9.4, 1.8, 3.0); g.draw(m1, 'dark', v, .82)
    # tułów
    m1, v = g.ell(bx, by + bob, brx, bry); g.draw(m1, 'fur', tex(v), 2)
    m1, v = g.ell(bx - brx * .45, by + bob + .8, brx * .55, bry * 1.02); g.draw(m1, 'fur', tex(v), 2.05)
    m1, v = g.ell(bx + brx * .55, by + bob + .8, brx * .5, bry * 1.02); g.draw(m1, 'fur', tex(v), 2.1)
    m1, v = g.ell(bx, by + bry * .8 + bob, brx * .85, bry * .45); g.draw(m1 & (g.PY > by + bry * .55 + bob), 'belly', v - .1, 2.3)
    if s.get('wool'):
        for k, (dx, dy, r) in enumerate(((-6, -3, 3.4), (-2, -4.4, 3.6), (2.4, -4, 3.5), (5, -2.6, 3.0), (-7, 1, 3.2), (-3, 2, 3.5), (1, 2.6, 3.4), (5, 2, 3.3), (-8.6, -1, 2.8))):
            m1, v = g.ell(bx + dx, by + dy + bob, r, r * .95); g.draw(m1, 'fur', v * .9 + .05, 2.4 + k * .001)
    if s.get('mane'):
        pass
    leg(fxp, o1, l1, 3.0); leg(rxp, o2, l2, 3.0, 0, True)
    # głowa na szyi
    nr0, nr1 = s['neck']
    sx, sy = bx + brx * .72, by - bry * .25 + bob
    hrx, hry = s['head'][1], s['head'][2]
    hd = s['head'][0]
    down = head_down and (i % 2 == 0 or True)
    if down:
        hx, hy = sx + hd * .75 + (1.2 if i % 2 else 0), gy - hry * .9 - 1.0 + (.5 if i % 2 else 0)
        hx = min(hx, s['W'] - hrx - 3)
    else:
        hx, hy = sx + hd * .8, s['hy'] + bob - (.6 if (mode == 'idle' and i % 2) else 0)
    m1, v = g.cap(sx - 1, sy, hx - hrx * .3, hy + hry * .4, nr0, nr1); g.draw(m1, 'fur', tex(v), 3.2)
    if s.get('mane'):
        m1, v = g.poly([(sx - 3, sy - nr0 * .6), (hx - 2, hy - hry), (hx - 0.4, hy - hry * .4), (sx + 1.2, sy + .4)]); g.draw(m1, 'dark', v, 3.3)
    m1, v = g.ell(hx, hy, hrx, hry); g.draw(m1, 'face' if s.get('wool') else 'fur', tex(v) if not s.get('wool') else v, 3.6)
    sn, srx, sry_ = s['snout'][0], s['snout'][1], s['snout'][2]
    smat = s['snout'][2]
    m1, v = g.ell(hx + hrx * .75, hy + hry * .3, sn * .8 + .6, hry * .6); g.draw(m1, smat if smat in m else 'fur', v, 3.7)
    g.dot(hx + hrx + sn * .6, hy + hry * .15, 'hoof', .1, 9) if species in ('pig', 'cow') else g.dot(hx + hrx + sn * .6 - .5, hy + hry * .1, 'nose', .5, 9)
    ex, ey = hx + hrx * .35, hy - hry * .35
    g.dot(ex, ey, 'eye', .95, 9)
    # uszy / rogi
    e = s['ears']
    if e == 'floppy':
        m1, v = g.cap(hx - 1.2, hy - hry * .8, hx - 3.2, hy + 2.8, 1.6, 1.2); g.draw(m1, 'dark' if 'dark' in m else 'fur', v - .05, 3.9)
    elif e == 'longfloppy':
        m1, v = g.cap(hx - 1.0, hy - hry * .7, hx - 2.8, hy + 5.4, 1.7, 1.3); g.draw(m1, 'dark', v - .05, 3.9)
    elif e == 'pigear':
        m1, v = g.poly([(hx - 3, hy - hry * .7), (hx + .6, hy - hry * .9), (hx - .6, hy + 1.6)]); g.draw(m1, 'fur', v, 3.9)
    elif e == 'cowear':
        m1, v = g.cap(hx - 2.2, hy - hry * .5, hx - 6.4, hy - hry * .1, 1.5, 1.0); g.draw(m1, 'dark', v, 3.9)
    elif e == 'sheepear':
        m1, v = g.cap(hx - 2.2, hy - hry * .4, hx - 6.2, hy + .2, 1.3, .9); g.draw(m1, 'face', v, 3.9)
    elif e == 'sideear':
        m1, v = g.cap(hx - 1.6, hy - hry * .4, hx - 5.8, hy - .2, 1.3, .8); g.draw(m1, 'fur', v, 3.9)
    elif e == 'longear':
        m1, v = g.cap(hx - 1.6, hy - hry * .6, hx - 3.6, hy - hry - 7.2, 2.0, 1.2); g.draw(m1, 'fur', tex(v), 3.9)
        m1, v = g.cap(hx - 1.6, hy - hry * .7, hx - 3.4, hy - hry - 5.6, 1.0, .6); g.draw(m1, 'inner', .5, 4.0)
        m1, v = g.cap(hx + .2, hy - hry * .7, hx - 1.4, hy - hry - 6.8, 1.9, 1.1); g.draw(m1, 'fur', tex(v), 3.95)
    if s.get('horns') == 'short':
        m1, v = g.cap(hx - 1.2, hy - hry * .8, hx + .6, hy - hry - 2.6, 1.1, .5); g.draw(m1, 'horn', v, 3.95)
    elif s.get('horns') == 'curved':
        m1, v = g.cap(hx - 1.4, hy - hry * .8, hx - 3.8, hy - hry - 4.8, 1.0, .6); g.draw(m1, 'horn', v, 3.95)
        m1, v = g.cap(hx - 3.8, hy - hry - 4.8, hx - 6.0, hy - hry - 3.2, .6, .4); g.draw(m1, 'horn', v, 3.95)
    if s.get('beard'):
        m1, v = g.poly([(hx + 1.6, hy + hry * .8), (hx + 3.2, hy + hry * .7), (hx + 2.0, hy + hry + 3.4)]); g.draw(m1, 'dark' if 'dark' in m else 'fur', v - .1, 3.8)
    return render(g, m, 'A', pat)

# ------------------------------------------------------------------ PTAKI
BIRDS = {
 'duck':    dict(W=22, H=17, body=(10, 10.5, 6.8, 4.6), neck=(15.6, 6.4), head=(17.4, 5.2, 2.3), bill='flat', billc='orange', leg=3.5, tail='up'),
 'goose':   dict(W=28, H=26, body=(12, 16, 8.4, 5.6), neck=(19, 9.6), head=(22, 6.0, 2.5), bill='goose', billc='orange', leg=4.6, tail='up'),
 'pigeon':  dict(W=16, H=14, body=(7, 8, 4.4, 3.2), neck=(10.2, 5.4), head=(11.4, 4.2, 1.9), bill='thin', billc='dark', leg=3.0, tail='long'),
 'sparrow': dict(W=13, H=12, body=(6, 7, 3.6, 2.8), neck=(8.6, 4.6), head=(9.6, 3.8, 1.9), bill='thin', billc='dark', leg=2.6, tail='long'),
}
BVAR = {'duck': ['mallard', 'hen', 'pekin', 'brown'], 'goose': ['white', 'grey', 'brown'], 'pigeon': ['grey', 'white', 'brown', 'dark'], 'sparrow': ['house', 'tree']}

def bird_coat(sp, v):
    m = base_mats()
    m['eye'] = M('#140c10', '#2a1a14', '#7a4a1c', '#e0a040', lo=1, hi=3)
    m['bill'] = M('#4a2a10', '#9a5a18', '#e08a24', '#f8c050', lo=1, hi=3)
    m['leg'] = m['bill']
    if v == 'dark_bill': pass
    if sp == 'duck':
        if v == 'mallard':      # kaczor: zielona głowa, biały kołnierz, szary tułów, brązowa pierś
            m['fur'] = GRY; m['head'] = M('#0c2a22', '#14503a', '#1e7a50', '#38a468', '#6ccc84'); m['ring'] = W_; m['dark'] = M('#14101a', '#2a2430', '#46404e', '#645c66'); m['chest'] = BRN
            m['bill'] = M('#4a4410', '#8a8418', '#c8c030', '#eae060', lo=1, hi=3)
            def pat(x, y, g): return 'chest' if x > g.W * .55 and y > g.H * .35 and y < g.H * .72 and x < g.W * .75 else 'fur'
        elif v == 'hen':
            m['fur'] = M('#2a1c1a', '#4a3a30', '#725a44', '#967a58', '#b49a70'); m['head'] = m['fur']; m['dark'] = M('#1a1210', '#33261e', '#4e3c30', '#6a5444'); m['ring'] = m['fur']
            pat = lambda x, y, g: 'dark' if (x * 3 + y * 5) % 7 == 0 else 'fur'
        elif v == 'pekin':
            m['fur'] = W_; m['head'] = W_; m['dark'] = W_; m['ring'] = W_
            pat = lambda x, y, g: 'fur'
        else:
            m['fur'] = BRN; m['head'] = BRN; m['dark'] = M('#14101a', '#2a1c20', '#46302c', '#664438'); m['ring'] = BRN
            pat = lambda x, y, g: 'fur'
    elif sp == 'goose':
        tbl = {'white': W_, 'grey': GRY, 'brown': TAN}
        m['fur'] = tbl[v]; m['head'] = tbl[v]; m['dark'] = M('#2a2c3c', '#50546a', '#7c8196', '#a6abbc') if v != 'white' else W_; m['ring'] = tbl[v]
        pat = lambda x, y, g: 'fur'
    elif sp == 'pigeon':
        if v == 'grey':
            m['fur'] = GRY; m['head'] = M('#1e2038', '#3a3e60', '#5a6090', '#8088b8', '#a8b0d8'); m['dark'] = M('#1a1c2a', '#30344a', '#4a5068', '#666c84'); m['ring'] = m['head']
            m['chest'] = M('#2a1c3c', '#4a3a70', '#7a68a8', '#a898d0')
            pat = lambda x, y, g: 'dark' if (x < g.W * .46 and y > g.H * .35 and y < g.H * .45) else 'fur'
        elif v == 'white':
            m['fur'] = W_; m['head'] = W_; m['dark'] = W_; m['ring'] = W_; pat = lambda x, y, g: 'fur'
        elif v == 'brown':
            m['fur'] = M('#2a1c20', '#4e3a38', '#7a5c52', '#a07e6c', '#c4a088'); m['head'] = m['fur']; m['dark'] = M('#1a1214', '#322422', '#4c3a34', '#68524a'); m['ring'] = m['fur']
            pat = lambda x, y, g: 'dark' if (x * 5 + y * 3) % 8 == 0 else 'fur'
        else:
            m['fur'] = M('#10121c', '#202434', '#343c54', '#4c5878', '#6676a0'); m['head'] = m['fur']; m['dark'] = m['fur']; m['ring'] = m['fur']; pat = lambda x, y, g: 'fur'
        m['bill'] = M('#2a2420', '#5a4e48', '#908078', '#b8aaa0', lo=1, hi=3)
        m['leg'] = M('#3a1a28', '#7a3a46', '#b8586a', '#dc8a8a', lo=1, hi=3)
    else:   # wróbel
        m['fur'] = M('#2a1a18', '#4e3028', '#7c5238', '#a07448', '#c49a64'); m['dark'] = M('#14101a', '#2a1e22', '#463232', '#624842')
        m['head'] = M('#2a2420', '#524a42', '#7e7468', '#a49a8a', '#c4baa8') if v == 'house' else M('#3a1c14', '#6a3420', '#9a5430', '#c47a44'); m['ring'] = m['head']
        m['bib'] = M('#08080e', '#14121a', '#262430', '#3a3646')
        m['bill'] = M('#14101a', '#2a2430', '#463e44', '#645c60', lo=1, hi=3)
        m['leg'] = M('#3a2a20', '#6a5440', '#9a8264', '#bea686', lo=1, hi=3)
        pat = lambda x, y, g: 'bib' if (v == 'house' and x > g.W * .62 and y > g.H * .48 and y < g.H * .62) else 'fur'
    return m, pat

def bird(species, variant, mode='idle', i=0):
    s = BIRDS[species]
    m, pat = bird_coat(species, variant)
    g = G(s['W'], s['H'])
    tex = stripes(g, 2.2, .06, .5)
    gy = s['H'] - .6
    ph = i % 4
    walk = mode == 'walk'; fly = mode == 'fly'
    peck = mode == 'peck' and i % 2 == 1
    bob = ([0, -.5, 0, -.5][ph] if walk else 0)
    bx, by, brx, bry = s['body']
    if fly: by -= 2
    legl = s['leg']
    def leg(x, off, lift, z):
        if fly: return
        m1, v = g.cap(x, by + bry * .6 + bob, x + off, gy - .4 - lift, .6, .55); g.draw(m1, 'leg', v, z)
        for dx in (-1.2, .2, 1.4): g.dot(x + off + dx + .5, gy - lift, 'leg', .45, z + .1)
    o1, l1 = ([1.4, 0, -1.4, 0][ph], [0, 0, 0, 1][ph]) if walk else (0, 0)
    o2, l2 = ([-1.4, 0, 1.4, 0][ph], [0, 1, 0, 0][ph]) if walk else (0, 0)
    leg(bx - 1, o2, l2, 1); 
    t = s['tail']
    if t == 'long':
        m1, v = g.poly([(bx - brx + 1, by - .6 + bob), (bx - brx - 3.6, by + 1.6 + bob), (bx - brx - 3, by + 2.8 + bob), (bx - brx + 1.4, by + 1.4 + bob)]); g.draw(m1, 'dark', v, .8)
    else:
        m1, v = g.poly([(bx - brx + 1, by - 1.2 + bob), (bx - brx - 2.6, by - 3.2 + bob), (bx - brx - 1.6, by - .4 + bob), (bx - brx + 1.2, by + .8 + bob)]); g.draw(m1, 'dark', v, .8)
    m1, v = g.ell(bx, by + bob, brx, bry, -.12); g.draw(m1, 'fur', tex(v), 2)
    m1, v = g.ell(bx + brx * .35, by + bob + .4, brx * .6, bry * .95); g.draw(m1, 'chest' if 'chest' in m else 'fur', tex(v), 2.1)
    # skrzydło
    if fly:
        up = i % 2 == 0
        wy = by - (4 if up else -1.5)
        m1, v = g.poly([(bx - 1, by - 1), (bx + 2, by - 1), (bx + 1 - brx * .3, wy - (3 if up else -2.5)), (bx - brx * .8, wy)]); g.draw(m1, 'dark', tex(v), 2.6)
    else:
        m1, v = g.ell(bx - brx * .25, by + bob - .2, brx * .62, bry * .62, -.2); g.draw(m1, 'dark', tex(v), 2.5)
    leg(bx + 1.6, o1, l1, 3)
    nx, ny = s['neck'][0], by - bry * .4 + bob
    hx, hy = s['head'][0], s['head'][1] + bob
    if fly: hy -= 1.5
    if peck:
        hx += 1.6; hy = by + bry + 1.6 + (0 if species in ('duck', 'goose') else 0.4)
        if species == 'goose': hy += 2
    m1, v = g.cap(bx + brx * .5, by - bry * .3 + bob, hx - .4, hy + .6, s['neck'][1] * .32, s['neck'][1] * .26 + .2); g.draw(m1, 'head' if 'head' in m else 'fur', tex(v), 3.2)
    m1, v = g.ell(hx, hy, s['head'][2] + .4, s['head'][2]); g.draw(m1, 'head', v, 3.6)
    if species == 'duck' and variant == 'mallard':
        m1, v = g.cap(hx - .6, hy + 1.6, hx - .6, hy + 3.4, 1.6, 1.4); g.draw(m1, 'ring', v, 3.3)
    b = s['bill']
    if b == 'flat':
        m1, v = g.poly([(hx + 1.4, hy - .8), (hx + 4.8, hy + .2), (hx + 4.8, hy + 1.2), (hx + 1.4, hy + 1.4)]); g.draw(m1, 'bill', v, 3.7)
    elif b == 'goose':
        m1, v = g.poly([(hx + 1.6, hy - 1), (hx + 5, hy + .2), (hx + 4.8, hy + 1.3), (hx + 1.6, hy + 1.6)]); g.draw(m1, 'bill', v, 3.7)
        g.dot(hx + 1.6, hy - 1.6, 'bill', .9, 3.8)
    else:
        m1, v = g.poly([(hx + 1.2, hy - .6), (hx + 3.6, hy + .4), (hx + 1.2, hy + .9)]); g.draw(m1, 'bill', v, 3.7)
    g.dot(hx + .5, hy - .7, 'eye', 1.0, 9)
    return render(g, m, 'A', pat)

# ------------------------------------------------------------------ MYSZ / SZCZUR / PSZCZOŁA
def mouse(variant='brown', mode='idle', i=0, rat=False):
    sc = 1.7 if rat else 1.0
    g = G(int(18 * sc), int(11 * sc))
    m, pat = coat(variant, dict(species='mouse'))
    gy = g.H - .6; ph = i % 4
    walk = mode == 'walk'
    bob = [0, -.4, 0, -.4][ph] if walk else 0
    def leg(x, off):
        m1, v = g.ell(x + off + .3, gy - .6, 1.2 * sc, .9); g.draw(m1, 'skin', v, 3)
    leg(5 * sc, [-1, 0, 1, 0][ph] if walk else 0); leg(10 * sc, [1, 0, -1, 0][ph] if walk else 0)
    sw = [0, 1][i % 2]
    m1, v = g.cap(3 * sc, 7 * sc + bob, 0.5, 8.5 * sc + sw * .4, .8, .5); g.draw(m1, 'tail', v, .8)
    m1, v = g.ell(7.4 * sc, 6.4 * sc + bob, 4.8 * sc, 3.1 * sc); g.draw(m1, 'fur', v, 2)
    m1, v = g.ell(8 * sc, 8 * sc + bob, 3.2 * sc, 1.1 * sc); g.draw(m1 & (g.PY > 8 * sc + bob), 'belly', v, 2.3)
    hx, hy = 12.6 * sc + (.7 if mode == 'idle' and i % 2 else 0), 6.4 * sc + bob + (.4 if mode == 'idle' and i % 2 else 0)
    m1, v = g.ell(hx, hy, 2.6 * sc, 2.0 * sc); g.draw(m1, 'fur', v, 3.6)
    m1, v = g.poly([(hx + 1.4 * sc, hy - .8 * sc), (hx + 3.6 * sc, hy + .5), (hx + 1.2 * sc, hy + 1.6 * sc)]); g.draw(m1, 'fur', v, 3.7)
    g.dot(hx + 3.4 * sc, hy + .4, 'nose', .5, 9)
    m1, v = g.ell(hx - .4 * sc, hy - 1.8 * sc, 1.3 * sc, 1.3 * sc); g.draw(m1, 'skin', v, 3.9)
    g.dot(hx + .8 * sc, hy - .4, 'eye', 1.0, 9)
    return render(g, m, 'A', pat)

def bee(i=0):
    g = G(9, 8)
    m = base_mats()
    m['body'] = M('#2a1a08', '#6a4410', '#c8921c', '#f0c040', '#fcdc70')
    m['stripe'] = M('#08080c', '#14121a', '#262230', '#3a3444')
    m['wing'] = M('#3a4a60', '#6a82a0', '#a8c0d8', '#e0eef8', lo=1, hi=3)
    wy = 1 if i % 2 == 0 else 3
    m1, v = g.ell(3.0, wy + .8, 2.6, 1.0, -.5); g.draw(m1, 'wing', .8, 1)
    m1, v = g.ell(5.4, wy + .6, 2.4, 1.0, .3); g.draw(m1, 'wing', .9, 1.1)
    m1, v = g.ell(4.4, 5, 3.4, 2.3); g.draw(m1, 'body', v, 2)
    for x in (3, 5):
        m1, v = g.rect(x, 3, x + 1, 7); g.draw(m1 & (g.mat == ''), 'stripe', .4, 2.5) if False else None
    for x in (3, 5):
        for y in range(3, 8):
            if g.mat[y, x] == 'body': g.mat[y, x] = 'stripe'; g.val[y, x] = .5
    g.dot(7, 4, 'stripe', .5, 9)
    return render(g, m, 'A', None)

# ------------------------------------------------------------------ podgląd
if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else 'animals_a2_preview.png'
    rows = []
    for sp in SPECS:
        for v in VARIANTS[sp][:2]:
            rows.append([quad(sp, v, 'walk', i) for i in range(4)] + [quad(sp, v, 'idle', 0), quad(sp, v, 'busy', 0), quad(sp, v, 'busy', 1)])
    for sp in BIRDS:
        for v in BVAR[sp][:2]:
            rows.append([bird(sp, v, 'walk', i) for i in range(4)] + [bird(sp, v, 'peck', 1)] + ([bird(sp, v, 'fly', i) for i in range(2)] if sp in ('pigeon', 'sparrow') else []))
    rows.append([mouse('brown', 'walk', i) for i in range(4)] + [mouse('grey', 'walk', i, True) for i in range(4)] + [bee(0), bee(1)])
    AC.sheet_preview(rows, out, scale=3)
