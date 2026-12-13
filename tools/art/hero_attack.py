"""Klatki ataku bohatera (24x40): zamach w 8 fazach x 2 kierunki ciecia (z gory / z dolu) + gard, dla widokow: bok (prawo), przod (dol), tyl (gora).
Lewy bok = odbicie prawego. Ciezar: antycypacja (przysiad, tulow w tyl, peleryna opada), cios (wypad, noga do przodu, peleryna lopocze),
wybrzmienie, powrot. Reka wedruje po luku zamachu (te same katy co angleAt w combat_fx.js, luk miecza), a poza dloni jest eksportowana
w manifescie (hands), zeby bron i smuga w grze wychodzily z dloni.
Uzycie: python3 hero_attack.py [plik.png] (podglad)  |  export_game.py wola sheet()
"""
import math
import sys
import numpy as np
import hero as HR
from hero import Canvas, render, W, H

PS = [0.04, 0.13, 0.20, 0.26, 0.32, 0.40, 0.50, 0.63, 0.77, 0.90]     # fazy zamachu (p); cios pada przy 0.3 (HIT_P)
T = [0.0, 0.14, 0.23, 0.33, 0.46, 0.66, 1.0]        # chwile kluczy: gotowość, przysiad, pełny zamach, cios, wyprost, dociągnięcie, powrót

# Styl ciosu per broń (game: player.js ATK_STYLE). Każdy klucz: (tułów, noga tylna, noga przednia, przysiad, kąt ręki, długość ręki, peleryna)
# Kąt ręki względem patrzenia, minus = w górę.
STYLES = {
    'slash': [(0, -2, 2, 0, -40, 7.5, 0), (-2, -4, 2, 2, -100, 7.5, 0), (-3, -4, 1, 1, -125, 8.4, 1),
              (3, -5, 5, 1, -15, 9.6, 3), (5, -6, 5, 3, 55, 9.0, 4), (4, -5, 4, 3, 85, 8.2, 2), (1, -2, 2, 0, 20, 7.6, 0)],
    'iai':   [(0, -2, 2, 1, 40, 6.5, 0), (-1, -4, 3, 4, 140, 7.0, 0), (0, -5, 3, 5, 160, 7.4, 0),
              (5, -7, 6, 3, -5, 10.0, 4), (6, -7, 6, 2, -60, 9.6, 6), (4, -6, 5, 2, -75, 8.6, 3), (1, -2, 2, 0, -20, 7.6, 0)],
    'thrust': [(1, -3, 3, 1, 10, 6.5, 0), (-2, -5, 3, 2, 25, 4.5, 0), (-3, -6, 2, 3, 20, 3.4, 1),
              (4, -6, 6, 3, 0, 10.6, 3), (6, -7, 7, 4, -3, 11.2, 5), (4, -6, 6, 3, 0, 9.6, 2), (1, -3, 3, 1, 10, 7.0, 0)],
    'heavy': [(0, -3, 3, 1, -40, 7.0, 0), (-2, -4, 3, 3, -110, 7.6, 0), (-4, -5, 2, 0, -140, 9.0, 2),
              (3, -5, 5, 2, -10, 10.0, 4), (6, -6, 6, 7, 70, 9.6, 3), (5, -6, 6, 6, 78, 9.0, 1), (2, -3, 3, 2, 30, 7.6, 0)],
    'stab':  [(1, -3, 3, 2, 20, 6.0, 0), (0, -4, 3, 4, 60, 4.5, 0), (-1, -4, 2, 4, 45, 3.6, 0),
              (5, -5, 6, 3, 0, 10.0, 3), (5, -6, 6, 3, -10, 10.2, 4), (3, -4, 4, 3, 15, 8.0, 2), (1, -3, 3, 2, 25, 6.4, 0)],
    'punch': [(1, -3, 3, 1, 25, 5.5, 0), (-2, -4, 3, 3, 80, 4.0, 0), (-3, -4, 2, 3, 100, 3.6, 0),
              (4, -5, 5, 2, 0, 10.0, 2), (5, -6, 5, 2, -6, 10.6, 3), (3, -4, 4, 2, 10, 8.4, 1), (1, -2, 2, 0, 35, 6.0, 0)],
}
BACKHAND = ('slash', 'iai', 'heavy', 'stab', 'punch')        # style z drugim kierunkiem cięcia (sign -1)
TWO_HANDS = ('heavy', 'thrust')
VARIANTS = [f'{s}{v}' for s in STYLES for v in ((1, -1) if s in BACKHAND else (1,))] + ['guard']


def columns():
    """(liczba kolumn arkusza, {wariant: pierwsza kolumna})"""
    at, col = {}, 0
    for v in VARIANTS:
        at[v] = col
        col += 1 if v == 'guard' else len(PS)
    return col, at


def sample(keys, p):
    for k in range(1, len(T)):
        if p <= T[k]:
            u = (p - T[k - 1]) / (T[k] - T[k - 1])
            u = 1 - (1 - u) ** 2 if k == 3 else u * u * (3 - 2 * u)     # cios wystrzeliwuje, reszta miękko
            return [a + (b - a) * u for a, b in zip(keys[k - 1], keys[k])]
    return list(keys[-1])


def pose_frame(facing, style, sign, p):
    """Zwraca (obraz RGBA 24x40, dlon (x, y))."""
    lean, far, near, drop, rel, arm, flare = sample(STYLES[style], p)
    if sign < 0:
        if style in ('slash', 'heavy', 'iai'):
            rel = -rel                                  # od dołu: łuk lustrzany
        else:
            rel, arm = rel - 14, arm * .95              # drugi sztych / druga ręka wyżej
    c = Canvas()
    b = int(round(drop))
    lean = max(-3, min(3, lean * .65))              # moduły sprzętu (hełmy) mieszczą się w 24 px tylko przy małym wychyleniu
    if facing == 'right':
        sx, sy = 11.5 + round(lean), 18 + b
        ca = math.cos(math.radians(rel))
        if ca > 0.05:
            arm = min(arm, (21.8 - sx) / ca)             # dłoń zostaje w kadrze klatki (24 px)
        hy = sy + arm * math.sin(math.radians(rel)) * .9
        hx = sx + arm * math.cos(math.radians(rel))
        two = (hx - 3 * math.cos(math.radians(rel)), hy - 3 * math.sin(math.radians(rel)) + .5) if style in TWO_HANDS else None
        HR.body_side(c, b, None, False, lean_px=lean, arm=(rel, arm), stance=(far, near), flare=flare, arm2=two,
                     arm_z=9.5 if hy < 17 else 6)
        hand = c.hand
    else:
        back = facing == 'up'
        sx, sy = 17.4, 18 + b
        th = math.radians((270 if back else 90) + rel)
        hx = max(2.0, min(21.5, sx + arm * math.cos(th) - (2.5 if style in ('thrust', 'stab', 'punch') else 0)))
        hy = max(8.0, min(33.0, sy + arm * math.sin(th) * .9 + max(0, lean) * (-.4 if back else .4)))
        wide = 1.5 + (near - far) * .22
        step = min(2, max(0, near - 3) * .8)            # wykrok: noga przednia unosi się przy wypadzie
        legs = [(8 - wide * .6, 0), (12 + wide * .6, step if p < .3 else 0)]
        other = (max(3.0, hx - 4), min(30.0, hy + 2)) if style in TWO_HANDS else None
        HR.body_front(c, b, 0, 0, legs, back, False, arm_pos=(hx, hy), arm_pos_l=other, up_z=10 if hy < 16 else None)
        hand = (hx, hy)
    return render(c), hand


def guard_frame(facing):
    c = Canvas()
    if facing == 'right':
        HR.body_side(c, 1, None, False, lean_px=-1, arm=(-50, 6.6), stance=(-3, 3))
        hand = c.hand
    else:
        back = facing == 'up'
        th = math.radians((270 if back else 90) - 50)
        hx, hy = 17.4 + 6.2 * math.cos(th), 19 + 6.2 * math.sin(th) * .9
        HR.body_front(c, 1, 0, 0, [(7, 0), (13, 0)], back, False, arm_pos=(hx, hy))
        hand = (hx, hy)
    return render(c), hand


def frames():
    """{(kierunek, wariant): [(img, dlon)]}; wariant: '<styl>1' = z gory, '<styl>-1' = z dołu, 'guard'."""
    out = {}
    for f in ('right', 'down', 'up'):
        for s in STYLES:
            for sign in ((1, -1) if s in BACKHAND else (1,)):
                out[(f, f'{s}{sign}')] = [pose_frame(f, s, sign, p) for p in PS]
        out[(f, 'guard')] = [guard_frame(f)]
    return out


def sheet(fr):
    cols = columns()[0]
    img = np.zeros((H * 3, W * cols, 4), np.uint8)
    meta = {}
    for r, f in enumerate(('right', 'down', 'up')):
        col = 0
        meta[f] = {'y': r * H, 'cols': {}}
        for v in VARIANTS:
            hands = []
            for i, (im, hand) in enumerate(fr[(f, v)]):
                img[r * H:(r + 1) * H, (col + i) * W:(col + i + 1) * W] = im
                hands.append([round(float(hand[0]), 2), round(float(hand[1]), 2)])
            meta[f]['cols'][v] = {'x': col * W, 'n': len(fr[(f, v)]), 'hands': hands}
            col += len(fr[(f, v)])
    return img, meta


if __name__ == '__main__':
    from PIL import Image
    fr = frames()
    img, meta = sheet(fr)
    bg = np.zeros_like(img); bg[..., :3] = (42, 62, 44); bg[..., 3] = 255
    m = img[..., 3] > 0
    bg[m] = img[m]
    out = sys.argv[1] if len(sys.argv) > 1 else 'attack_preview.png'
    Image.fromarray(bg).resize((bg.shape[1] * 5, bg.shape[0] * 5), Image.NEAREST).save(out)
    print('ok', out)
