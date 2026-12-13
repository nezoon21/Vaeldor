"""Klatki walki dużych mieczy (oburącz): „Rozpęd” (klinga, koncepcja A) i „Ciężar” (kiel, koncepcja B), 3 ciosy, prawo/dół/góra
(lewo = odbicie). Choreografia zapisana dla widoku z boku; przód i tył powstają z niej przez rzut (patrz project()).
python3 tools/art/hero_great.py  ->  assets/hero_great.png + assets/hero_great.json; ubrania: ONLY=great export_gear.py"""
import json, math, os
import numpy as np
from PIL import Image
import hero as HR
from hero import Canvas, W, H
from hero import render        # export_gear podmienia HA.render, więc render jest nazwą modułu

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))


def K(ms, ang, hand, view='side', lean=0, drop=0, legs=(-2, 2), swing=False, z=0, x=0, sq=1.0, behind=False, ev=None, h=False, flare=0):
    return dict(flare=flare, ms=ms, ang=ang, hand=list(hand), view=view, lean=lean, drop=drop, legs=list(legs), swing=swing, z=z, x=x,
                sq=sq, behind=behind, ev=ev or [], h=h)


MOVES = {
    'klinga': {'rest': K(0, -38, (17, 25)), 'steps': [
        [K(60, 150, (10, 23), lean=-1, drop=1, legs=(-3, 2), sq=.75, behind=True, h=True),
         K(120, 196, (7, 22), lean=-2, drop=1.5, legs=(-4, 2), sq=.9, behind=True, h=True),
         K(120, -8, (19, 23), lean=2, drop=1, legs=(-4, 4), swing=True, sq=.95, x=5, ev=['cut'], h=True),
         K(170, -34, (17, 19), lean=2, legs=(-3, 4), x=6, h=True)],
        [K(90, -110, (14, 21), view='back', swing=True, sq=.7, behind=True, x=7, h=True),
         K(75, -195, (6, 23), view='left', swing=True, sq=.95, behind=True, x=9, h=True),
         K(75, -275, (12, 27), view='front', swing=True, sq=.7, x=11, h=True),
         K(90, -366, (19, 23), lean=2, drop=1, legs=(-4, 4), swing=True, x=13, ev=['cut'], h=True),
         K(150, -385, (17, 20), lean=1, legs=(-4, 4), x=13, h=True)],
        [K(110, 60, (14, 29), lean=1, drop=3, legs=(-4, 4)),
         K(100, -90, (14, 14), lean=-1, legs=(-1, 3), z=12, x=4),
         K(160, -160, (10, 10), lean=-3, legs=(-2, 4), z=20, x=8, behind=True),
         K(90, 38, (19, 29), lean=3, drop=3, legs=(-4, 5), swing=True, x=12, ev=['slam', 'cut']),
         K(300, 39, (19, 30), lean=3, drop=3, legs=(-4, 5), x=12),
         K(130, -36, (16, 25), legs=(-2, 2), x=12)]]},
    'kiel': {'rest': K(0, -138, (15, 22), behind=True), 'steps': [
        [K(80, -122, (14, 17), lean=-1, legs=(-3, 2), behind=True),
         K(130, -112, (13, 14), lean=-2, drop=.5, legs=(-3, 2), behind=True),
         K(90, 36, (19, 27), lean=3, drop=2.5, legs=(-4, 4), swing=True, x=5, ev=['slam1']),
         K(140, 38, (19, 28), lean=3, drop=2.5, legs=(-4, 4), x=5),
         K(150, 44, (13, 29), lean=-1, drop=2, legs=(-4, 4), swing=True, x=5, ev=['rip'])],
        [K(90, 100, (13, 28), lean=1, drop=2, legs=(-3, 3)),
         K(180, 148, (9, 27), lean=3, drop=2, legs=(-5, 3), x=4, behind=True, ev=['drag']),
         K(100, -62, (19, 17), lean=-2, legs=(-3, 5), swing=True, x=10, ev=['rise', 'cut']),
         K(200, -78, (18, 14), lean=-3, legs=(-3, 5), x=10)],
        [K(100, -140, (13, 13), lean=-2, legs=(-4, 4), behind=True),
         K(300, -205, (9, 14), lean=-4, drop=1.5, legs=(-5, 4), behind=True, ev=['charge']),
         K(60, -90, (14, 8), legs=(-4, 4), swing=True, x=2),
         K(80, 42, (19, 30), lean=4, drop=4, legs=(-5, 5), swing=True, x=7, ev=['slam', 'cut']),
         K(80, 34, (19, 30), lean=2, drop=4, legs=(-5, 5), x=7),
         K(80, 48, (19, 30), lean=4, drop=4, legs=(-5, 5), x=7),
         K(80, 36, (19, 30), lean=2, drop=4, legs=(-5, 5), x=7),
         K(120, -40, (13, 22), lean=-4, drop=1, legs=(-5, 4), swing=True, x=7, ev=['tear']),
         K(220, -48, (13, 21), lean=-3, legs=(-5, 4), x=7)]]},
}

# Umiejętności Q/R/G („Młot”, 13.12.2026): czasy jak w koncepcji concept/miecz/skille_2.gif, x = droga do przodu (nie cofa się)
def _spin(ms, ang, hand, view, **kw):
    return K(ms, ang, hand, view=view, swing=True, h=True, **kw)


SKILLS = {
    'klinga': {
        'q': [K(130, 70, (14, 29), lean=2, drop=4, legs=(-4, 4), swing=True),
              K(110, -120, (14, 14), legs=(-2, 3), z=9, x=12, swing=True, ev=['jump']),
              K(130, -170, (10, 10), lean=-3, legs=(-1, 4), z=24, x=30, behind=True, swing=True),
              K(140, -196, (9, 11), lean=-4, legs=(1, 5), z=28, x=46, behind=True),
              K(80, -100, (14, 9), legs=(-2, 4), z=18, x=58, swing=True),
              K(70, 46, (19, 30), lean=4, drop=4, legs=(-6, 6), x=66, swing=True, ev=['qslam']),
              K(130, 46, (19, 31), lean=5, drop=5, legs=(-6, 6), x=72),
              K(240, 44, (19, 31), lean=4, drop=4, legs=(-6, 6), x=72),
              K(170, -20, (17, 22), x=72, swing=True)],
        'r': [K(170, -240, (10, 28), lean=2, drop=4, legs=(-5, 5), swing=True, behind=True, h=True),
              K(230, -198, (6, 29), lean=4, drop=5, legs=(-6, 5), behind=True, h=True, ev=['load']),
              _spin(140, -285, (10, 29), 'back', sq=.75, drop=5, behind=True),
              _spin(105, -375, (5, 28), 'left', drop=5, x=1),
              _spin(90, -460, (12, 32), 'front', sq=.7, drop=5, x=2, ev=['ring']),
              _spin(90, -545, (20, 28), 'side', lean=3, drop=6, legs=(-4, 4), x=4, flare=3),
              _spin(120, -690, (19, 29), 'side', lean=3, drop=5, legs=(-6, 6), x=6, ev=['scoop']),
              K(130, -820, (16, 14), lean=-2, drop=1, legs=(-4, 4), x=7, swing=True, h=True),
              K(260, -870, (12, 15), lean=-1, legs=(-3, 3), x=7, behind=True),
              K(180, -758, (17, 25), x=7, swing=True)],
        'g': [K(150, -110, (14, 14), legs=(-2, 3), swing=True),
              K(150, -150, (11, 11), lean=-2, legs=(-4, 2), x=2, swing=True, behind=True),
              K(300, -186, (9, 12), lean=-4, drop=1, legs=(-3, 7), z=1, x=6, behind=True, ev=['load']),
              K(70, -60, (15, 8), lean=1, legs=(-4, 6), x=10, swing=True),
              K(70, 62, (19, 31), lean=4, drop=5, legs=(-6, 6), x=14, swing=True, ev=['gslam']),
              K(270, 64, (18, 31), lean=3, drop=5, legs=(-6, 6), x=14),
              K(110, 72, (16, 30), lean=5, drop=5, legs=(-6, 6), x=14),
              K(100, -45, (15, 20), lean=-4, drop=1, legs=(-5, 5), x=14, swing=True, ev=['gtear']),
              K(300, -62, (14, 19), lean=-3, legs=(-5, 5), x=14),
              K(180, -40, (16, 24), x=14, swing=True)],
    },
}

SPEED_SWING, SPEED_HOLD = .8, .6     # „troche wolne te animacje” (Anthony): mnożniki czasu z choreografii

CIRCLE = ['right', 'front', 'left', 'back']
TURN = {'right': 0, 'down': 1, 'up': 3}


def clamp(v, a, b):
    return max(a, min(b, v))


def project(k, facing):
    """Klucz z widoku z boku -> (widok ciała, dłoń, kąt klingi, skrót, za ciałem) dla danego kierunku."""
    view = CIRCLE[(CIRCLE.index('right' if k['view'] == 'side' else k['view']) + TURN[facing]) % 4]
    th, hx, hy = math.radians(k['ang']), k['hand'][0], k['hand'][1]
    if facing == 'right':
        return view, (hx, hy), k['ang'], k['sq'], k['behind']
    down = facing == 'down'
    if k['h']:                                    # cięcie poziome: kąt z boku to azymut, obracamy o ćwierć koła
        ph = th + (math.pi / 2 if down else -math.pi / 2)
        sx, sy = math.cos(ph), .65 * math.sin(ph)
        hand = (12 + 7 * math.cos(ph), 23 + 4 * math.sin(ph))
        behind = math.sin(ph) < -.25
    else:                                         # cięcie pionowe: przód postaci = dół (albo góra) ekranu
        f, u = math.cos(th), -math.sin(th)
        sx, sy = .45, (.75 if down else -.75) * f - u
        fw = hx - 12
        hand = (15, hy + (.3 if down else -.3) * fw)
        behind = f < -.1 if down else f > .1
    ang = math.degrees(math.atan2(sy, sx))
    ang += 360 * round((k['ang'] - ang) / 360)    # ciągłość obrotu jak w choreografii
    return view, (clamp(hand[0], 3, 21), clamp(hand[1], 8, 33)), ang, clamp(math.hypot(sx, sy), .5, 1), behind


def body(k, facing):
    view, (hx, hy), ang, sq, behind = project(k, facing)
    th = math.radians(ang)
    h2 = (clamp(hx - 2.8 * math.cos(th) * sq, 2, 22), clamp(hy - 2.8 * math.sin(th), 6, 34))
    c = Canvas()
    b = int(round(k['drop']))
    if view in ('right', 'left'):
        mirror = view == 'left'
        px, p2 = (23 - hx, (23 - h2[0], h2[1])) if mirror else (hx, h2)
        sx, sy = 11.5 + round(k['lean']), 18 + b
        a = math.degrees(math.atan2((hy - sy) / .9, px - sx))
        HR.body_side(c, b, None, False, lean_px=k['lean'], arm=(a, math.hypot(px - sx, (hy - sy) / .9)), stance=tuple(k['legs']),
                     flare=k['flare'] or max(0, k['lean']) * .5, arm2=p2)
        img = render(c)
        if mirror:
            img = img[:, ::-1]
    else:
        wide = abs(k['legs'][1] - k['legs'][0]) * .5
        HR.body_front(c, b, 0, 0, [(10 - wide, 0), (10 + wide, 0)], view == 'back', False, arm_pos=(hx, hy), arm_pos_l=h2)
        img = render(c)
    meta = dict(ms=k['ms'], ang=round(ang, 1), hand=[round(hx, 1), round(hy, 1)], hand2=[round(h2[0], 1), round(h2[1], 1)], sq=round(sq, 2),
                behind=bool(behind), swing=k['swing'], z=k['z'], x=k['x'], ev=k['ev'], h=k['h'])
    return img, meta


def keys():
    """Wszystkie klucze w stałej kolejności arkusza: (miecz, kierunek, krok albo 'rest', i)."""
    for sw, m in MOVES.items():
        for f in ('right', 'down', 'up'):
            yield (sw, f, 'rest', 0), m['rest']
            for s, step in enumerate(m['steps']):
                for i, k in enumerate(step):
                    yield (sw, f, s, i), k


def skill_keys():
    """Klucze umiejętności, w arkuszu po zwykłych ciosach (żeby stare klatki nie zmieniały miejsca)."""
    for sw, m in SKILLS.items():
        for f in ('right', 'down', 'up'):
            for sk, step in m.items():
                for i, k in enumerate(step):
                    yield (sw, f, sk, i), k


def frames():
    return {key: [body(k, key[1])[0]] for key, k in [*keys(), *skill_keys()]}


def export():
    imgs, meta = [], {}
    for n, (key, k) in enumerate([*keys(), *skill_keys()]):
        sw, f, s, i = key
        img, m = body(k, f)
        m['ms'] = k['ms'] if isinstance(s, str) and s != 'rest' else round(k['ms'] * (SPEED_SWING if k['swing'] else SPEED_HOLD))       # tempo w grze (przygotowanie i zastygnięcie krócej niż samo cięcie)
        m['fx'] = n * W
        imgs.append(img)
        d = meta.setdefault(sw, {}).setdefault(f, {'rest': None, 'steps': [[], [], []]})
        if s == 'rest':
            d['rest'] = m
        elif isinstance(s, str):
            d.setdefault('skills', {}).setdefault(s, []).append(m)
        else:
            d['steps'][s].append(m)
    Image.fromarray(np.ascontiguousarray(np.concatenate(imgs, axis=1))).save(os.path.join(ROOT, 'assets', 'hero_great.png'))
    json.dump({'w': W, 'h': H, 'image': 'hero_great.png', 'moves': meta}, open(os.path.join(ROOT, 'assets', 'hero_great.json'), 'w'), separators=(',', ':'))
    print('ok', len(imgs), 'klatek')


if __name__ == '__main__':
    export()
