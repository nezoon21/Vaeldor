"""Zwierzęta Vaeldoru, KONCEPCJA A „Bryłowy”: naturalne proporcje, bryły cieniowane + faktura sierści/piór
z ditheringiem, selektywny obrys (STYLE.md). Widok z boku, zwrócony w PRAWO (lewo = lustro).
Na razie: kot (kilka umaszczeń), kura i kogut, koń pociągowy.
Podgląd: python3 animals_a.py [plik.png]
"""
import math
import sys
import numpy as np
from lib import ramp
import animals_core as AC
from animals_core import G, stripes, render, mirror

# ------------------------------------------------------------------ rampy (przesunięcie barwy: cień w fiolet, światło w żółć)
def M(*hexes, lo=1, hi=None):
    r = ramp(*hexes)
    return (r, lo, len(r) - 1 if hi is None else hi)

COMMON = {
    'eye':   M('#1a1018', '#3a2a10', '#8aa830', '#d8e070', lo=1, hi=3),
    'nose':  M('#1c1016', '#4a2830', '#8a5058', '#b87c80', lo=1, hi=3),
    'inner': M('#2a1620', '#6a3640', '#a8606a', '#d08c8c', lo=1, hi=3),
    'claw':  M('#1a1418', '#3c343a', '#7a7078', '#c0b8b0', lo=1, hi=3),
}

def cat_coat(name):
    base = dict(COMMON)
    if name == 'ginger':       # rudy pręgowany
        base['fur'] = M('#2e1620', '#5c2a22', '#9a4a26', '#cc7436', '#e8a050', '#f6cc84')
        base['dark'] = M('#2a1218', '#4e2220', '#7a3a24', '#a85a2c', '#c4803c')
        base['belly'] = M('#4a2a2a', '#8a5a44', '#c89870', '#e8c8a0', '#f6e6c4')
        pat = lambda x, y, g: 'dark' if math.sin((x * 1.3 + y * .15) * 1.9) > .55 and y < g.H - 5 else 'fur'
    elif name == 'black':      # czarny z granatowym błyskiem
        base['fur'] = M('#0a0a12', '#161624', '#262640', '#3a3a5e', '#505a82', '#7080a8')
        base['dark'] = base['fur']
        base['belly'] = M('#12121e', '#202034', '#34344c', '#4a4a66', '#62627e')
        base['eye'] = M('#1a1018', '#5a4010', '#d8a020', '#f6dc60', lo=1, hi=3)
        pat = lambda x, y, g: 'fur'
    elif name == 'grey':       # szary pręgowany (srebrny)
        base['fur'] = M('#1e2030', '#3a3e52', '#5e6478', '#8a90a2', '#b0b6c4', '#d4d8e0')
        base['dark'] = M('#1a1c2a', '#30344a', '#4a5068', '#666c84', '#8890a4')
        base['belly'] = M('#3a3c4c', '#686c7e', '#a0a4b4', '#c8ccd8', '#e8ecf2')
        pat = lambda x, y, g: 'dark' if math.sin((x * 1.5 - y * .1) * 1.8) > .6 and y < g.H - 5 else 'fur'
    elif name == 'calico':     # trójkolorowy: biały + rudy + czarny
        base['fur'] = M('#403848', '#706670', '#a8a0a4', '#d4ccc8', '#ece6dc', '#faf4e8')
        base['dark'] = M('#2e1620', '#5c2a22', '#9a4a26', '#cc7436', '#e8a050')       # ruda łata
        base['blk'] = M('#0c0a12', '#181620', '#2a2634', '#403a4c', '#585264')
        base['belly'] = base['fur']
        def pat(x, y, g):
            n = math.sin(x * .9 + 1.3) + math.sin(y * 1.1 - x * .3) + math.sin(x * .45 + y * .7 + 2)
            if n > 1.5: return 'dark'
            if n < -1.55: return 'blk'
            return 'fur'
    elif name == 'tux':        # czarny w białych skarpetkach (tuxedo)
        base['fur'] = M('#0a0a12', '#161624', '#262640', '#3a3a5e', '#505a82', '#7080a8')
        base['white'] = M('#3c3a4c', '#6c6a80', '#a4a2b4', '#d4d2e0', '#f2f0fa')
        base['belly'] = base['white']
        base['dark'] = base['fur']
        pat = lambda x, y, g: 'white' if (y >= g.H - 3 and x > 3) else 'fur'
    else:
        raise KeyError(name)
    return base, pat


# ------------------------------------------------------------------ KOT (siatka 26x20)
CW, CH = 26, 20

def cat_frame(coat, mode='idle', i=0):
    mats, pat = cat_coat(coat)
    g = G(CW, CH)
    tex = stripes(g, 2.4, .10, .8)
    gy = 19.2                                             # linia podłoża
    sit = mode == 'sit'
    sleep = mode == 'sleep'

    def paw(x, y, z, dark=0):
        m, v = g.ell(x + .5, y - .3, 1.7, 1.2); g.draw(m, 'fur', v, z, dark)

    if sleep:
        b = .35 * (i % 2)
        # zwinięty w kłębek: duży owal, głowa schowana na łapach z przodu, ogon dookoła
        m, v = g.ell(12, 14 - b, 9, 5.2); g.draw(m, 'fur', tex(v), 2)
        m, v = g.ell(12.5, 17.3, 8, 1.6); g.draw(m & (g.PY > 16.6), 'belly', v - .1, 2.1)
        m, v = g.ell(19, 15.6, 3.6, 2.6); g.draw(m, 'fur', tex(v), 2.2)            # łapy pod głową
        m, v = g.ell(19.3, 13.6 - b, 3.3, 2.9); g.draw(m, 'fur', tex(v), 3)        # głowa
        for ex in (17.4, 20.6):
            m, v = g.poly([(ex - 1.3, 12.1 - b), (ex + 1.2, 12.1 - b), (ex + .2, 9.8 - b)]); g.draw(m, 'fur', v, 3.1)
        m, v = g.cap(4.5, 16.6, 8, 18.6, 1.3, 1.2); g.draw(m, 'dark', tex(v), 3.4)  # ogon przy brzuchu
        m, v = g.cap(8, 18.4, 17, 18.5, 1.2, 1.1); g.draw(m, 'dark', tex(v), 3.4)
        for ex in (18.8, 21.0):                                                      # zamknięte oczy (kreska)
            g.dot(ex, 13.8 - b, 'dark', .1, 9)
        g.dot(22.0, 14.6 - b, 'nose', .5, 9)
        return render(g, mats, 'A', pat)

    if sit:
        b = .4 * (i % 2)
        m, v = g.ell(10, 14.5, 6.0, 5.0); g.draw(m, 'fur', tex(v), 2)               # zad (siedzi)
        m, v = g.ell(14.5, 11.0, 3.6, 6.6, -.15); g.draw(m, 'fur', tex(v), 2.2)     # pierś/tułów pionowo
        m, v = g.ell(14.9, 13, 2.0, 4.0); g.draw(m & (g.PX > 13.6), 'belly', v - .1, 2.3)
        m, v = g.cap(16.2, 12.5, 16.4, 18.6, 1.3, 1.1); g.draw(m, 'fur', tex(v), 3)  # przednie łapy proste
        paw(16.2, 18.8, 3.05)
        m, v = g.cap(7.5, 14.5, 10.5, 18.8, 2.2, 1.9); g.draw(m, 'fur', tex(v), 2.6, .1)
        paw(9.6, 19, 2.7)
        # ogon owinięty z przodu
        m, v = g.cap(4.5, 17.2, 3.2, 14, 1.4, 1.1); g.draw(m, 'dark', tex(v), 1.5)
        m, v = g.cap(4.5, 18.2, 13, 18.8, 1.1, 1.1); g.draw(m, 'dark', tex(v), 3.5)
        hx, hy = 17.3, 6.4 - b * .5
    else:
        gait = (mode == 'walk')
        if gait:
            ph = i % 4
            offs = [2.4, .2, -2.4, 0][ph]
            lifts = [0, 0, 0, 1.6][ph]
            offs2 = [-2.4, 0, 2.4, 0.2][ph]
            lifts2 = [0, 1.6, 0, 0][ph]
            bob = [0, -.4, 0, -.4][ph]
        else:
            offs = offs2 = 0; lifts = lifts2 = 0
            bob = .4 * (i % 2) if mode == 'idle' else 0
        # dalsze nogi (ciemniejsze)
        def leg(x0, y0, off, lift, rear, z, dark=0):
            fx = x0 + off
            if rear:
                kx, ky = x0 - 1.5 + off * .3, y0 + 3.2
                m, v = g.cap(x0, y0, kx, ky, 2.0, 1.3); g.draw(m, 'fur', tex(v), z, dark)
                m, v = g.cap(kx, ky, fx, gy - 1.2 - lift, 1.2, 1.0); g.draw(m, 'fur', tex(v), z + .02, dark)
            else:
                m, v = g.cap(x0, y0, fx, gy - 1.2 - lift, 1.5, 1.0); g.draw(m, 'fur', tex(v), z, dark)
            paw(fx, gy - lift, z + .05, dark)
        leg(16.2, 13.5, offs2 * 1.0, lifts2, False, 1.0, .25)
        leg(8.3, 13.2, offs, lifts, True, 1.0, .25)
        # ogon: uniesiony pytajnikiem (idle: macha końcówką)
        sway = [0, 1.0][i % 2] if mode == 'idle' else [0, .6, 0, -.6][i % 4]
        m, v = g.cap(4.8, 11.4 + bob, 2.4, 9.0 + bob, 1.5, 1.2); g.draw(m, 'dark', tex(v), .8)
        m, v = g.cap(2.4, 9.0 + bob, 2.2 + sway * .5, 4.0 + bob, 1.2, 1.0); g.draw(m, 'dark', tex(v), .8)
        m, v = g.ell(2.3 + sway * .5, 3.8 + bob, 1.3, 1.3); g.draw(m, 'dark', v - .1, .85)
        # tułów
        m, v = g.ell(11.5, 11.6 + bob, 7.0, 3.9); g.draw(m, 'fur', tex(v), 2)
        m, v = g.ell(8.0, 12.2 + bob, 3.9, 4.2); g.draw(m, 'fur', tex(v), 2.05)       # biodro
        m, v = g.ell(15.4, 11.8 + bob, 3.6, 4.0); g.draw(m, 'fur', tex(v), 2.1)       # łopatka
        m, v = g.ell(12.5, 14.4 + bob, 5.5, 1.6); g.draw(m & (g.PY > 14.0 + bob), 'belly', v - .1, 2.3)
        leg(15.6, 13.8 + bob, offs, lifts, False, 3.0)
        leg(8.0, 14.0 + bob, offs2, lifts2, True, 3.0)
        hx, hy = 19.3, 7.6 + bob + (.4 if mode == 'idle' and i % 2 else 0)
        m, v = g.cap(15.8, 9.6 + bob, hx - .6, hy + 1.4, 2.6, 2.4); g.draw(m, 'fur', tex(v), 3.8)   # kark
    # głowa (wspólna dla chodu i siedzenia)
    m, v = g.ell(hx, hy, 3.4, 3.0); g.draw(m, 'fur', tex(v), 4.0)
    m, v = g.ell(hx + 2.5, hy + 1.2, 1.9, 1.5); g.draw(m, 'belly', v - .05, 4.2)       # pyszczek
    g.dot(hx + 4.0, hy + .5, 'nose', .6, 9)
    g.dot(hx + 3.2, hy + 2.1, 'dark', .1, 9) if coat in ('ginger', 'grey') else None
    for ex, dh in ((hx - 1.8, 0), (hx + 1.2, 0)):                                       # uszy
        m, v = g.poly([(ex - 1.5, hy - 2.0), (ex + 1.5, hy - 2.0), (ex + .5 + (ex - hx) * .15, hy - 5.2)]); g.draw(m, 'fur', v, 3.9 + dh)
        m, v = g.poly([(ex - .5, hy - 2.2), (ex + .8, hy - 2.2), (ex + .3, hy - 4.0)]); g.draw(m, 'inner', .5, 4.0 + dh)
    blink = mode == 'idle' and i % 2 == 1 and False
    g.dot(hx + 1.8, hy - .6, 'eye', .95, 9)
    g.dot(hx + 2.8, hy - .6, 'dark', .0, 9)
    for k in (-1, 0, 1):                                                                # wąsy: jasne kropki
        pass
    return render(g, mats, 'A', pat)


def cat_frames(coat):
    out = {}
    out['idle'] = [cat_frame(coat, 'idle', i) for i in range(2)]
    out['walk'] = [cat_frame(coat, 'walk', i) for i in range(4)]
    out['sit'] = [cat_frame(coat, 'sit', i) for i in range(2)]
    out['sleep'] = [cat_frame(coat, 'sleep', i) for i in range(2)]
    return out


# ------------------------------------------------------------------ KURA / KOGUT
def hen_coat(name):
    base = {
        'eye':  M('#1a1018', '#3a2410', '#c88a20', '#f2c440', lo=1, hi=3),
        'beak': M('#3a2410', '#7a5018', '#c88a2a', '#f0c858', lo=1, hi=3),
        'comb': M('#3a0c1a', '#7a1a2c', '#c02c3c', '#ec5a54', lo=1, hi=3),
        'leg':  M('#3a2a10', '#8a6a20', '#c8a030', '#e8c858', lo=1, hi=3),
    }
    if name == 'brown':
        base['fur'] = M('#2a1620', '#512a22', '#8a4a2a', '#b66c38', '#d89452', '#efbc78')
        base['dark'] = M('#1c1016', '#341c1c', '#54302a', '#744a34', '#946444')
        base['light'] = base['fur']
        pat = lambda x, y, g: 'fur'
    elif name == 'white':
        base['fur'] = M('#4a4658', '#7e7a90', '#b4b0c4', '#dedaea', '#f4f0fa', '#ffffff')
        base['dark'] = base['fur']
        pat = lambda x, y, g: 'fur'
    elif name == 'speckled':     # nakrapiana (jak sussex): kasztan + białe plamki
        base['fur'] = M('#2a1620', '#512a22', '#8a4a2a', '#b66c38', '#d89452', '#efbc78')
        base['dark'] = M('#1c1016', '#341c1c', '#54302a', '#744a34', '#946444')
        base['white'] = M('#4a4658', '#7e7a90', '#b4b0c4', '#dedaea', '#f4f0fa')
        pat = lambda x, y, g: 'white' if ((x * 7 + y * 13 + (x * y) % 5) % 9 == 0) else 'fur'
    elif name == 'black':        # czarna z zielonym połyskiem
        base['fur'] = M('#0a1012', '#142022', '#223a36', '#365c4c', '#4c7c62', '#6a9c7a')
        base['dark'] = base['fur']
        pat = lambda x, y, g: 'fur'
    elif name == 'rooster':      # kogut: rdzawy, złota szyja, zielone sierpy ogona
        base['fur'] = M('#2a1218', '#5a2224', '#9a3a2c', '#c85c34', '#e8884a', '#f8b868')
        base['gold'] = M('#4a2a10', '#8a5418', '#c8841c', '#eab030', '#fcd868')
        base['dark'] = M('#0a1416', '#14282a', '#223e3a', '#386658', '#52907a', '#76b898')
        pat = lambda x, y, g: 'fur'
    else:
        raise KeyError(name)
    return base, pat


HW, HH = 16, 15

def hen_frame(coat, mode='idle', i=0, rooster=False):
    mats, pat = hen_coat('rooster' if rooster else coat)
    g = G(HW + (4 if rooster else 0), HH + (5 if rooster else 0))
    ox, oy = (0, 0)
    if rooster:
        oy = 5
    tex = stripes(g, 2.2, .09, .5)
    gy = g.H - .8
    peck = mode == 'peck' and i % 2 == 1
    walk = mode == 'walk'
    bob = [0, -.5, 0, -.5][i % 4] if walk else (0 if mode != 'idle' else .3 * (i % 2))
    ph = i % 4
    # nogi: cienkie, żółte, z palcami
    def leg(x, off, lift, z, dark=0):
        fx = x + off
        m, v = g.cap(x, gy - 4.2, fx, gy - .5 - lift, .55, .5); g.draw(m, 'leg', v, z, dark)
        for dx in (-1.6, -.5, 1.6):
            g.dot(fx + dx, gy - lift, 'leg', .4, z + .1)
    o1, l1 = ([-1.6, 0, 1.6, 0][ph], [0, 0, 0, 1.1][ph]) if walk else (0, 0)
    o2, l2 = ([1.6, 0, -1.6, 0][ph], [0, 1.1, 0, 0][ph]) if walk else (0, 0)
    leg(6.2, o2, l2, 1.0, .2)
    # ogon (wachlarz piór)
    tail_up = 5 if rooster else 2
    if rooster:
        for k, (dx, dy, r) in enumerate(((0, 0, 1.6), (-.4, -1.8, 1.5), (-1.0, -3.4, 1.3))):
            m, v = g.cap(3.0, 9.6 + oy - 0 + bob, 0.4 + dx, 3.2 + oy + dy + bob + k * .3, 1.5, .8)
            g.draw(m, 'dark', tex(v), .8 + k * .02)
    else:
        m, v = g.poly([(3.6, 8.6 + bob), (1.0, 4.4 + bob), (2.6, 3.8 + bob), (4.6, 5.8 + bob), (5.4, 8.0 + bob)])
        g.draw(m, 'dark', tex(v), .8)
    # tułów: gruszka, pierś do przodu
    lean = 1.2 if peck else 0
    m, v = g.ell(8.0, 9.6 + oy + bob, 5.6, 4.0, -.2); g.draw(m, 'fur', tex(v), 2)
    m, v = g.ell(11.0 + lean * .3, 9.4 + oy + bob + lean * .4, 3.6, 3.6); g.draw(m, 'fur', tex(v), 2.1)   # pierś
    m, v = g.ell(6.4, 9.0 + oy + bob, 3.2, 2.4, -.3); g.draw(m, 'dark' if rooster else 'fur', tex(v) - .08, 2.4)  # skrzydło
    m, v = g.poly([(3.6, 8.2 + oy + bob), (8.8, 8.4 + oy + bob), (8.6, 11.2 + oy + bob), (5.4, 12.2 + oy + bob)])
    g.draw(m, 'dark', tex(v) - .05, 2.5)
    leg(8.6, o1, l1, 3.0)
    # szyja i głowa
    hx = 12.6 + lean * 1.4
    hy = (5.2 + oy + bob) + (4.8 if peck else 0)
    nx0, ny0 = 10.6, 7.6 + oy + bob
    m, v = g.cap(nx0, ny0, hx, hy + .6, 2.2, 1.7); g.draw(m, 'gold' if rooster else 'fur', tex(v), 3.2)
    m, v = g.ell(hx, hy, 2.0, 2.1); g.draw(m, 'fur' if not rooster else 'gold', v, 3.6)
    # dziób
    m, v = g.poly([(hx + 1.2, hy - .5), (hx + 3.6, hy + .7), (hx + 1.2, hy + 1.4)]); g.draw(m, 'beak', v, 3.7)
    # grzebień + dzwonek
    cb = 3 if rooster else 2
    for k in range(cb):
        m, v = g.ell(hx - 1.0 + k * 1.1, hy - 2.0 - (.6 if k == 1 else 0) - (.4 if rooster and k == 1 else 0), .9, 1.0 + (.2 if rooster else 0)); g.draw(m, 'comb', v, 3.9)
    m, v = g.ell(hx + 1.0, hy + 2.0, .8, 1.1); g.draw(m, 'comb', v, 3.8)
    g.dot(hx + .4, hy - .4, 'eye', .95, 9)
    return render(g, mats, 'A', pat)


# ------------------------------------------------------------------ KOŃ POCIĄGOWY (siatka 52x44)
KW, KH = 52, 50

def horse_coat(name):
    base = {
        'eye':  M('#140c10', '#2a1a14', '#5a3a1c', '#c8a050', lo=1, hi=3),
        'hoof': M('#14101a', '#2a2430', '#46404e', '#645c66', lo=1, hi=3),
        'nose': M('#1a1014', '#33202a', '#523a40', '#7a5a5a', lo=1, hi=3),
        'inner': M('#2a1620', '#6a3640', '#a8606a', '#d08c8c', lo=1, hi=3),
    }
    if name == 'bay':        # gniady: brąz, czarne nogi, grzywa i ogon
        base['fur'] = M('#241418', '#4a261e', '#7a3e24', '#a25a2e', '#c07a3e', '#d89c5c')
        base['hair'] = M('#0c0a10', '#18141c', '#2a2430', '#403840', '#5a4e54')
        base['sock'] = base['hair']
        base['belly'] = M('#2e1a1a', '#5a3a2c', '#86593a', '#a97848')
        pat = lambda x, y, g: ('sock' if y >= 32 else 'fur')
    elif name == 'chestnut':   # kasztan z jasną grzywą (flaxen)
        base['fur'] = M('#2a1216', '#5a2420', '#8e3c24', '#b8582c', '#d67c3c', '#ec9e58')
        base['hair'] = M('#4a3016', '#8a6428', '#c49a44', '#e4c470', '#f6e4a4')
        base['sock'] = base['fur']
        base['belly'] = M('#34181a', '#6a3428', '#9c5636', '#c4784a')
        pat = lambda x, y, g: 'fur'
    elif name == 'grey':       # siwek jabłkowity
        base['fur'] = M('#2a2c3c', '#50546a', '#7c8196', '#a6abbc', '#c8ccd8', '#e6e8f0')
        base['hair'] = M('#2a2c3c', '#50546a', '#7c8196', '#a6abbc', '#c8ccd8')
        base['sock'] = M('#1c1e2a', '#38384c', '#585a6e', '#7c8094', '#9ea2b4')
        base['belly'] = M('#3a3c4c', '#6a6c80', '#9a9cae', '#c0c4d2')
        base['dapple'] = M('#323448', '#585c72', '#8488a0', '#b0b4c6', '#d0d4e0')
        pat = lambda x, y, g: ('sock' if y >= 34 else ('dapple' if (math.sin(x * 1.1) + math.sin(y * 1.3 + x * .4)) > 1.0 else 'fur'))
    elif name == 'black':
        base['fur'] = M('#0a0a12', '#161622', '#26263a', '#3a3a54', '#52566e', '#6c7490')
        base['hair'] = M('#06060c', '#10101a', '#1c1c2a', '#2c2c3e', '#40445a')
        base['sock'] = base['fur']
        base['belly'] = M('#12121c', '#22222e', '#34344a', '#484c64')
        pat = lambda x, y, g: 'fur'
    elif name == 'pinto':      # srokacz: biało-brązowe łaty
        base['fur'] = M('#241418', '#4a261e', '#7a3e24', '#a25a2e', '#c07a3e', '#d89c5c')
        base['hair'] = M('#241418', '#4a261e', '#7a3e24', '#a25a2e', '#c07a3e')
        base['white'] = M('#4a4658', '#7e7a90', '#b4b0c4', '#dedaea', '#f4f0fa', '#ffffff')
        base['sock'] = base['white']
        base['belly'] = base['white']
        def pat(x, y, g):
            if y >= 35: return 'white'
            n = math.sin(x * .33 + 1.0) + math.sin(y * .5 - x * .15 + 2) * .9 + math.sin(x * .17 + y * .2)
            return 'white' if n > .55 else 'fur'
        return base, pat
    else:
        raise KeyError(name)
    return base, pat


def horse_frame(coat, mode='idle', i=0):
    mats, pat = horse_coat(coat)
    g = G(KW, KH)
    tex = stripes(g, 3.0, .07, .6)
    gy = 49.2
    walk = mode == 'walk'
    graze = mode == 'graze'
    ph = i % 4
    bob = 1.5 + ([0, -.7, 0, -.7][ph] if walk else (.4 * (i % 2) if mode == 'idle' else 0))
    # nogi: (x barku/biodra, y, przesunięcie, uniesienie)
    def leg(hx, hy, off, lift, rear, z, dark=0):
        fx = hx + off
        ankle_y = gy - 4.5 - lift
        if rear:
            kx, ky = hx - 3.2 + off * .3, hy + 8.4                          # staw skokowy cofnięty
            m, v = g.cap(hx, hy, kx, ky, 4.2, 2.4); g.draw(m, 'fur', tex(v), z, dark)
            m, v = g.cap(kx, ky, fx - .4, ankle_y, 2.2, 1.7); g.draw(m, 'sock' if True else 'fur', tex(v), z + .02, dark)
        else:
            kx, ky = hx + off * .45 + (lift * .3), hy + 10.2
            m, v = g.cap(hx, hy, kx, ky, 3.6, 2.2); g.draw(m, 'fur', tex(v), z, dark)
            m, v = g.cap(kx, ky, fx, ankle_y, 2.2, 1.7); g.draw(m, 'sock', tex(v), z + .02, dark)
        # pęcina z owłosieniem (koń pociągowy: kosmyki), kopyto
        m, v = g.ell(fx - .3, ankle_y + 1.2, 3.2, 2.4); g.draw(m, 'hair', v - .05, z + .03, dark)
        m, v = g.poly([(fx - 3.4, ankle_y + 1.5), (fx + 2.6, ankle_y + 1.5), (fx + 3.0, gy - lift), (fx - 3.4, gy - lift)])
        g.draw(m, 'hoof', v, z + .04, dark)
    if walk:
        offs = [4.0, .6, -4.0, -.6][ph]; lifts = [0, 0, 0, 2.2][ph]
        offs2 = [-4.0, -.6, 4.0, .6][ph]; lifts2 = [0, 2.2, 0, 0][ph]
        # w kolejności faz: dalsza przednia = z tylną bliższą
        offs = [4.0, 1.5, -3.5, 0][ph]; lifts = [0, 0, 0, 2.4][ph]
        offs2 = [-3.5, 0, 4.0, 1.5][ph]; lifts2 = [0, 2.4, 0, 0][ph]
    else:
        offs = offs2 = 0; lifts = lifts2 = 0
        if graze and i % 2 == 1:
            offs = 1.2
    # dalsze nogi
    leg(31.5, 30 + bob, offs2, lifts2, False, 1.0, .28)
    leg(13.5, 28 + bob, offs, lifts, True, 1.0, .28)
    # ogon: gruby, opadający (idle: kołysze)
    sw = [0, 1.2][i % 2] if mode in ('idle', 'graze') else [0, -.8, -1.4, -.8][ph]
    m, v = g.cap(7.6, 17.4 + bob, 4.2 + sw * .3, 25 + bob, 2.6, 2.2); g.draw(m, 'hair', tex(v), .8)
    m, v = g.cap(4.2 + sw * .3, 25 + bob, 3.0 + sw, 35 + bob, 2.3, 1.5); g.draw(m, 'hair', tex(v) + .04, .82)
    m, v = g.cap(3.4 + sw * .3, 26 + bob, 2.4 + sw, 33 + bob, 1.2, 1.0); g.draw(m, 'hair', tex(v) - .12, .85)
    # tułów: beczka + zad + pierś (ciężki koń: szeroki)
    m, v = g.ell(22.5, 22 + bob, 15, 9.2); g.draw(m, 'fur', tex(v), 2)
    m, v = g.ell(13.5, 21 + bob, 7.6, 9.4); g.draw(m, 'fur', tex(v), 2.05)           # zad
    m, v = g.ell(31, 23 + bob, 7.4, 9.6); g.draw(m, 'fur', tex(v), 2.1)              # pierś
    m, v = g.ell(21.5, 28.4 + bob, 11, 3.6); g.draw(m & (g.PY > 27.3 + bob), 'belly', v - .1, 2.3)
    # łopatka i udo (zarysowane półcieniem)
    m, v = g.ell(29.5, 22.5 + bob, 3.2, 6.0, .15); g.draw(m, 'fur', tex(v) + .07, 2.2)
    m, v = g.ell(15, 24 + bob, 4.4, 6.0, -.1); g.draw(m, 'fur', tex(v) + .05, 2.2)
    leg(32.5, 30 + bob, offs, lifts, False, 3.0)
    leg(14.5, 28 + bob, offs2, lifts2, True, 3.0)
    # szyja i głowa
    if graze:
        dip = 1.0 if i % 2 == 0 else .0
        n0, n1 = (35.5, 17 + bob), (41.5, 29 + bob)
        hx0, hy0, hx1, hy1 = 41.5, 29 + bob, 44.8 - dip, 44.5
    else:
        n0, n1 = (35, 18 + bob), (39.8, 8.6 + bob)
        hx0, hy0, hx1, hy1 = 39.8, 8.6 + bob, 47.6, 17.0 + bob
    m, v = g.cap(n0[0], n0[1], n1[0], n1[1], 6.4, 4.4); g.draw(m, 'fur', tex(v), 3.0)
    # grzywa: pasma wzdłuż grzbietu szyi
    mane = [(n0[0] - 5.4, n0[1] - 5.8), (n1[0] - 3.2, n1[1] - 5.6), (n1[0] + 1.6, n1[1] - 3.4),
            (n1[0] - .2, n1[1] + 2.4), (n0[0] - 2.5, n0[1] - .2)]
    m, v = g.poly(mane); g.draw(m, 'hair', tex(v) - .02, 3.3)
    # głowa: czaszka + długi pysk
    m, v = g.cap(hx0, hy0, hx1, hy1, 4.8, 3.2); g.draw(m, 'fur', tex(v), 3.6)
    m, v = g.ell(hx1 + .2, hy1 + .2, 3.4, 3.0); g.draw(m, 'nose', v, 3.7)                # chrapy/pysk
    g.dot(hx1 + 1.5, hy1 - .4, 'hoof', .1, 9)
    # ucho + oko
    ex, ey = hx0 - 2.4, hy0 - 4.2
    if graze:
        ex, ey = hx0 - 3.4, hy0 - 3.0
    m, v = g.poly([(ex - 1.1, ey + 1.6), (ex + 1.7, ey + 1.5), (ex + .3, ey - 2.6)]); g.draw(m, 'fur', v, 3.4)
    g.dot(hx0 + 1.4, hy0 - 1.2, 'eye', .95, 9)
    g.dot(hx0 + 2.4, hy0 - 1.6, 'hair', .1, 9)
    # czupryna na czole
    m, v = g.ell(hx0 - .2, hy0 - 3.1, 2.0, 1.6); g.draw(m, 'hair', v, 3.8)
    return render(g, mats, 'A', pat)


# ------------------------------------------------------------------ podgląd
if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else 'animals_a_preview.png'
    rows = []
    for coat in ('ginger', 'black', 'grey', 'calico', 'tux'):
        f = cat_frames(coat)
        rows.append(f['walk'] + f['idle'][:1] + f['sit'][:1] + f['sleep'][:1])
    for coat in ('brown', 'white', 'speckled', 'black'):
        rows.append([hen_frame(coat, 'walk', i) for i in range(4)] + [hen_frame(coat, 'peck', i) for i in range(2)])
    rows.append([hen_frame('x', 'walk', i, True) for i in range(4)] + [hen_frame('x', 'peck', i, True) for i in range(2)])
    for coat in ('bay', 'chestnut'):
        rows.append([horse_frame(coat, 'walk', i) for i in range(4)] + [horse_frame(coat, 'graze', i) for i in range(2)])
    AC.sheet_preview(rows, out, scale=4)
