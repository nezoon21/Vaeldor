"""Zwierzęta Vaeldoru, KONCEPCJA B „Kreskówkowy rzemieślnik”: krępe proporcje (duża głowa, krótkie nogi),
twarde 3 pasma cieniowania bez ditheringu, kolorowy obrys, jasny brzeg światła, duże błyszczące oko.
Czytelne w skali x1 z daleka (jak Sea of Stars / Stardew). Widok z boku w prawo.
Podgląd: python3 animals_b.py [plik.png]"""
import math, sys
import animals_core as AC
from animals_core import G, render, stripes
from animals_a import M, COMMON

def cat_b(coat='ginger', mode='idle', i=0):
    from animals_a import cat_coat
    mats, pat = cat_coat(coat)
    mats['eye'] = M('#101820', '#1c3a2a', '#58b050', '#c8f080', lo=1, hi=3)
    g = G(22, 18)
    gy = 17.2
    ph = i % 4
    walk = mode == 'walk'
    bob = [0, -.6, 0, -.6][ph] if walk else 0
    def leg(x, off, lift, z, dark=0):
        m, v = g.cap(x, 12.5, x + off, gy - 1 - lift, 1.7, 1.5); g.draw(m, 'fur', v, z, dark)
        m, v = g.ell(x + off + .6, gy - .8 - lift, 2.0, 1.4); g.draw(m, 'fur', v, z + .05, dark)
    o1, l1 = ([1.8, 0, -1.8, 0][ph], [0, 0, 0, 1.4][ph]) if walk else (0, 0)
    o2, l2 = ([-1.8, 0, 1.8, 0][ph], [0, 1.4, 0, 0][ph]) if walk else (0, 0)
    leg(7.5, o1, l1, 1, .25); leg(14.5, o2, l2, 1, .25)
    # ogon gruby, zakręcony w haczyk
    sw = [0, 1][i % 2] if mode == 'idle' else 0
    m, v = g.cap(4.2, 11 + bob, 1.6, 7 + bob, 1.9, 1.7); g.draw(m, 'dark', v, .8)
    m, v = g.cap(1.6, 7 + bob, 2.6 + sw, 3.2 + bob, 1.7, 1.5); g.draw(m, 'dark', v, .8)
    m, v = g.ell(11, 11 + bob, 7.6, 4.6); g.draw(m, 'fur', v, 2)
    m, v = g.ell(11.5, 13.6 + bob, 5.8, 1.8); g.draw(m & (g.PY > 13.2 + bob), 'belly', v - .1, 2.3)
    leg(8.3, o2, l2, 3); leg(15.5, o1, l1, 3)
    hx, hy = 17.2, 7 + bob
    m, v = g.ell(hx, hy, 4.6, 4.0); g.draw(m, 'fur', v, 4)                         # duża głowa
    for ex in (hx - 2.6, hx + 1.4):
        m, v = g.poly([(ex - 1.8, hy - 2.6), (ex + 1.9, hy - 2.6), (ex + .3, hy - 6.2)]); g.draw(m, 'fur', v, 3.9)
        m, v = g.poly([(ex - .6, hy - 2.8), (ex + 1.0, hy - 2.8), (ex + .2, hy - 4.8)]); g.draw(m, 'inner', .5, 4.0)
    m, v = g.ell(hx + 3, hy + 1.6, 2.2, 1.6); g.draw(m, 'belly', v, 4.2)
    g.dot(hx + 4.6, hy + .9, 'nose', .7, 9)
    # duże oko 2x2 z odblaskiem
    for dx, dy, mt, vv in ((1.8, -1.3, 'eye', .9), (2.8, -1.3, 'eye', .9), (1.8, -.3, 'eye', .5), (2.8, -.3, 'eye', .5)):
        g.dot(hx + dx, hy + dy, mt, vv, 9)
    g.dot(hx + 1.8, hy - 1.3, 'white' if 'white' in mats else 'belly', 1.0, 10)
    return render(g, mats, 'B', pat)

def hen_b(coat='brown', mode='idle', i=0, rooster=False):
    from animals_a import hen_coat
    mats, pat = hen_coat('rooster' if rooster else coat)
    W_, H_ = (20, 18) if rooster else (16, 14)
    g = G(W_, H_)
    gy = H_ - .6
    ph = i % 4
    walk = mode == 'walk'
    peck = mode == 'peck' and i % 2
    bob = [0, -.6, 0, -.6][ph] if walk else 0
    def leg(x, off, lift, z):
        m, v = g.cap(x, gy - 3, x + off, gy - .4 - lift, .7, .6); g.draw(m, 'leg', v, z)
        for dx in (-1.4, 0, 1.4): g.dot(x + off + dx + .5, gy - lift, 'leg', .5, z + .1)
    o, l = ([1.4, 0, -1.4, 0][ph], [0, 0, 0, 1][ph]) if walk else (0, 0)
    o2, l2 = ([-1.4, 0, 1.4, 0][ph], [0, 1, 0, 0][ph]) if walk else (0, 0)
    leg(6.4, o2, l2, 1); leg(9.4, o, l, 3)
    ty = 2 if not rooster else 0
    # ogon: pęk piór sterczący (kogut: wysoki sierp)
    for k in range(3 if rooster else 2):
        m, v = g.cap(3.6, 8 + bob, 1.0 + k * .4, ty + 3 + k * 2 + bob + (0 if rooster else 1), 1.5, .6); g.draw(m, 'dark', v, .8)
    cy = (H_ - 7.2) + bob
    m, v = g.ell(8.2, cy, 6.0, 4.6); g.draw(m, 'fur', v, 2)                           # okrągły, pulchny korpus
    m, v = g.ell(6.2, cy - .3, 3.2, 2.5, -.3); g.draw(m, 'dark' if rooster else 'fur', v - .12, 2.5)
    hx = 12.4 + (1.2 if peck else 0); hy = cy - 4.2 + (4.6 if peck else 0)
    m, v = g.cap(10.4, cy - 1.8, hx, hy + 1, 2.4, 2.1); g.draw(m, 'gold' if rooster else 'fur', v, 3.2)
    m, v = g.ell(hx, hy, 2.6, 2.6); g.draw(m, 'gold' if rooster else 'fur', v, 3.6)
    m, v = g.poly([(hx + 1.6, hy - .8), (hx + 4.2, hy + .6), (hx + 1.6, hy + 1.6)]); g.draw(m, 'beak', v, 3.7)
    for k in range(3 if rooster else 2):
        m, v = g.ell(hx - 1.2 + k * 1.3, hy - 2.6 - (.7 if k == 1 else 0), 1.0, 1.2); g.draw(m, 'comb', v, 3.9)
    m, v = g.ell(hx + 1.2, hy + 2.4, .9, 1.2); g.draw(m, 'comb', v, 3.8)
    g.dot(hx + .6, hy - .6, 'eye', 1.0, 9); g.dot(hx + .6, hy - .6 + 1, 'eye', .6, 9)
    return render(g, mats, 'B', pat)

def horse_b(coat='bay', mode='idle', i=0):
    from animals_a import horse_coat
    mats, pat = horse_coat(coat)
    g = G(46, 40)
    gy = 39.2
    ph = i % 4
    walk = mode == 'walk'
    bob = 1 + ([0, -.7, 0, -.7][ph] if walk else 0)
    def leg(hx, hy, off, lift, z, dark=0, rear=False):
        fx = hx + off
        m, v = g.cap(hx, hy, fx, gy - 4 - lift, 4.4, 3.0); g.draw(m, 'fur', v, z, dark)
        m, v = g.ell(fx, gy - 4 - lift, 3.8, 3.4); g.draw(m, 'hair', v, z + .03, dark)       # kosmyki pęcin: grube
        m, v = g.poly([(fx - 3.6, gy - 3.4 - lift), (fx + 3.2, gy - 3.4 - lift), (fx + 3.8, gy - lift), (fx - 3.8, gy - lift)]); g.draw(m, 'hoof', v, z + .04, dark)
    o, l = ([3.5, 1, -3.5, -1][ph], [0, 0, 0, 2][ph]) if walk else (0, 0)
    o2, l2 = ([-3.5, -1, 3.5, 1][ph], [0, 2, 0, 0][ph]) if walk else (0, 0)
    leg(29, 24 + bob, o2, l2, 1, .28); leg(12, 24 + bob, o, l, 1, .28, True)
    sw = [0, 1][i % 2]
    m, v = g.cap(6.4, 17 + bob, 3 + sw, 31 + bob, 2.8, 2.0); g.draw(m, 'hair', v, .8)
    m, v = g.ell(19.5, 19 + bob, 15.4, 9.4); g.draw(m, 'fur', v, 2)                              # beczka
    m, v = g.ell(19.5, 25 + bob, 11, 3); g.draw(m & (g.PY > 24 + bob), 'belly', v - .1, 2.3)
    leg(30, 24 + bob, o, l, 3); leg(13, 24 + bob, o2, l2, 3, 0, True)
    # szyja krótka i gruba, głowa duża (kreskówkowa)
    m, v = g.cap(32, 16 + bob, 36.4, 9 + bob, 7, 5.2); g.draw(m, 'fur', v, 3)
    m, v = g.poly([(27.5, 11 + bob), (33, 3.4 + bob), (37.6, 4.4 + bob), (33.4, 14 + bob), (30, 16 + bob)]); g.draw(m, 'hair', v, 3.3)
    m, v = g.cap(36.6, 8 + bob, 41.6, 15 + bob, 5.2, 3.8); g.draw(m, 'fur', v, 3.6)
    m, v = g.ell(42.2, 15.4 + bob, 3.8, 3.4); g.draw(m, 'nose', v, 3.7)
    m, v = g.poly([(34.4, 4.6 + bob), (37, 4.2 + bob), (36.4, .6 + bob)]); g.draw(m, 'fur', v, 3.4)
    m, v = g.ell(36.2, 5.6 + bob, 2.6, 1.8); g.draw(m, 'hair', v, 3.8)                           # czupryna
    for dx, dy in ((0, 0), (1, 0), (0, 1), (1, 1)):
        g.dot(38.2 + dx, 8.4 + bob + dy, 'eye', 1.0 if dy == 0 else .4, 9)
    g.dot(38.2, 8.4 + bob, 'inner', 1.0, 10) if False else None
    return render(g, mats, 'B', pat)

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else 'animals_b_preview.png'
    rows = []
    for c in ('ginger', 'black', 'calico'):
        rows.append([cat_b(c, 'walk', i) for i in range(4)] + [cat_b(c, 'idle', 0)])
    for c in ('brown', 'white'):
        rows.append([hen_b(c, 'walk', i) for i in range(4)] + [hen_b(c, 'peck', i) for i in range(2)])
    rows.append([hen_b('x', 'walk', i, True) for i in range(4)] + [hen_b('x', 'peck', i, True) for i in range(2)])
    rows.append([horse_b('bay', 'walk', i) for i in range(4)])
    rows.append([horse_b('chestnut', 'walk', i) for i in range(4)])
    AC.sheet_preview(rows, out, scale=4)
