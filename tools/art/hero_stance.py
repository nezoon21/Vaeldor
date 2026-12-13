"""Postawy z bronia (kreator: wiersz Postawa). Bohater stoi albo idzie z bronia trzymana w wybrany sposob; bron rysuje gra
(combat_fx.compose, opts.hold) z dloni zapisanej w manifescie, pod katem z manifestu (wzgledem kierunku patrzenia, jak w zamachu).
Research (10.12.2026, wyniki wyszukiwania): ronin/samuraj z ostrzem opuszczonym ukosnie przy boku, czubek przy ziemi za postacia;
hasso (rekojesc przy prawym barku, klinga w gore); klinga oparta o ramie; chwyt odwrocony (ostrze wzdluz przedramienia).
Klatki: dla kazdego kierunku (prawo, dol, gora) i postawy: idle 2 + walk 4. Lewy bok = odbicie prawego (kat -> -kat).
Uzycie: python3 hero_stance.py [plik.png] (podglad z narysowana bronia)
"""
import math
import sys
import numpy as np
import hero as HR
from hero import Canvas, render, W, H

# side: (kat ramienia w stopniach, dlugosc) dla body_side(arm=...); front/back: dlon (x, y) [i druga dlon dla oburacz]
# ang: kat broni (stopnie ekranu, 0 = w prawo, 90 = w dol) dla widoku z boku (w prawo), z przodu i z tylu
STANCES = {
    'low':      dict(side=(65, 7.5), front=(18.2, 25.5), ang={'right': 140, 'down': 48, 'up': 48}),
    'shoulder': dict(side=(40, 5.2), front=(16.2, 21.0), ang={'right': -140, 'down': -116, 'up': -64}, behind={'down': True}),
    'high':     dict(side=(4, 5.8), front=(15.2, 18.6), front_l=(13.0, 19.6), ang={'right': -80, 'down': -78, 'up': -78}),
    'reverse':  dict(side=(50, 7.0), front=(17.6, 24.0), ang={'right': 176, 'down': 125, 'up': 125}),
}
ORDER = list(STANCES)
ANIMS = {'idle': 4, 'walk': 8}
FACE = {'right': 0, 'down': 90, 'up': 270}


def rel(facing, ang):
    r = ang - FACE[facing]
    return round(((r + 180) % 360) - 180, 1)


def frame(facing, st, anim, i):
    S = STANCES[st]
    c = Canvas()
    if facing == 'right':
        if anim == 'idle':
            b, ph = (i // 2) % 2, None
        else:
            ph = i * math.pi / 4 + math.pi / 2
            b = (i // 2) % 2
        HR.body_side(c, b, ph, arm=S['side'], sheath=False)
        hand = c.hand
    else:
        back = facing == 'up'
        if anim == 'idle':
            b, legs = (i // 2) % 2, [(8, 0), (12, 0)]
        else:
            b = 1 - (i // 2) % 2
            sw = round(math.sin(i * math.pi / 4) * 2) / 2
            legs = [(8, max(0, sw)), (12, max(0, -sw))]
        hx, hy = S['front']
        hl = S.get('front_l')
        HR.body_front(c, b, 0, 0, legs, back, False, arm_pos=(hx, hy + b), arm_pos_l=(hl[0], hl[1] + b) if hl else None, sheath=False)
        hand = (hx, hy + b)
    return render(c), hand


def frames():
    """{(kierunek, postawa, animacja): [(img, dlon)]}"""
    out = {}
    for f in ('right', 'down', 'up'):
        for st in ORDER:
            for a, n in ANIMS.items():
                out[(f, st, a)] = [frame(f, st, a, i) for i in range(n)]
    return out


def sheet(fr):
    """Arkusz: wiersz = kierunek (prawo, dol, gora), kolumny = postawy po kolei (idle 2 + walk 4)."""
    per = sum(ANIMS.values())
    img = np.zeros((H * 3, W * per * len(ORDER), 4), np.uint8)
    meta = {}
    for r, f in enumerate(('right', 'down', 'up')):
        meta[f] = {'y': r * H, 'st': {}}
        col = 0
        for st in ORDER:
            d = {'ang': rel(f, STANCES[st]['ang'][f]), 'behind': bool(STANCES[st].get('behind', {}).get(f))}
            for a, n in ANIMS.items():
                hands = []
                for i, (im, hand) in enumerate(fr[(f, st, a)]):
                    img[r * H:(r + 1) * H, (col + i) * W:(col + i + 1) * W] = im
                    hands.append([round(float(hand[0]), 2), round(float(hand[1]), 2)])
                d[a] = {'x': col * W, 'n': n, 'hands': hands}
                col += n
            meta[f]['st'][st] = d
    return img, meta


def _preview(out):
    """Podglad: klatki + prosta kreska broni (24 px) pod katem, zeby ocenic sylwetke."""
    from PIL import Image
    fr = frames()
    img, meta = sheet(fr)
    M = 14
    big = np.zeros((img.shape[0] + 2 * M * 3, img.shape[1] + 2 * M * (img.shape[1] // W), 4), np.uint8)
    bg = np.zeros((big.shape[0], big.shape[1], 3), np.uint8); bg[:] = (42, 62, 44)
    for r, f in enumerate(('right', 'down', 'up')):
        for st in ORDER:
            for a in ANIMS:
                d = meta[f]['st'][st][a]
                for i in range(d['n']):
                    x0 = d['x'] + i * W
                    cx = x0 // W
                    ox, oy = cx * (W + 2 * M) + M, r * (H + 2 * M) + M
                    tile = img[r * H:(r + 1) * H, x0:x0 + W]
                    m = tile[..., 3] > 0
                    bg[oy:oy + H, ox:ox + W][m] = tile[..., :3][m]
                    hx, hy = d['hands'][i]
                    th = math.radians(FACE[f] + meta[f]['st'][st]['ang'])
                    for k in range(0, 48):
                        rr = k / 2
                        x, y = int(round(ox + hx + math.cos(th) * rr)), int(round(oy + hy + math.sin(th) * rr * .9))
                        if 0 <= y < bg.shape[0] and 0 <= x < bg.shape[1]:
                            bg[y, x] = (60, 30, 40) if rr < 7 else (220, 224, 236)
    Image.fromarray(bg).resize((bg.shape[1] * 4, bg.shape[0] * 4), Image.NEAREST).save(out)


if __name__ == '__main__':
    _preview(sys.argv[1] if len(sys.argv) > 1 else 'stance_preview.png')
    print('ok')
