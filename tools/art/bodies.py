"""Ciala ras: deformacja przestrzeni modelu bohatera (hero.PX/PY przeliczane w miejscu), wiec WSZYSTKIE bryly (ciala, sprzet, bron,
moduly) powstaja w tych samych proporcjach bez przepisywania generatorow. Pojedyncze piksele (twarz, detale) ida przez hero.FWD.
Kotwice: model_y -> wyjscie_y (rosnaco); sx = skala szerokosci w danym wierszu wyjscia (lista (wyjscie_y, sx)).
Landmarki modelu (czlowiek): czubek glowy 3, broda 15.5, biodra 26, stopy 40.
Research (9.12.2026, wyniki wyszukiwania): krasnolud = glowa i tulow szerokie, nogi krotkie; goblin = duza glowa, drobne cialo; ork = barczysty,
zgarbiony, ciezka szczeka; elf = smukly, dluzsze nogi; halfling = niski, glowa jak dziecka, bose stopy.
"""
import numpy as np
import hero as HR

RACES = {
    'human': None,
    'elar':  dict(y=[(0, 0), (3, 1.3), (15.5, 14.6), (26, 24.6), (40, 40)], sx=[(0, .9), (14, .88), (24, .84), (40, .86)]),
    'durg':  dict(y=[(0, 4), (3, 8.4), (15.5, 18.4), (26, 29), (40, 40)], sx=[(0, 1.12), (14, 1.12), (20, 1.3), (30, 1.22), (40, 1.18)]),
    'mirri': dict(y=[(0, 7), (3, 11.8), (15.5, 21.4), (26, 30.2), (40, 40)], sx=[(0, 1.04), (14, 1.0), (24, .94), (40, .98)]),
    'gharn': dict(y=[(0, 0), (3, .6), (15.5, 14.6), (26, 25.6), (40, 40)], sx=[(0, 1.12), (14, 1.12), (18, 1.34), (30, 1.22), (40, 1.18)]),
    'gnurk': dict(y=[(0, 8), (3, 11.4), (15.5, 24.4), (26, 31.2), (40, 40)], sx=[(0, 1.14), (14, 1.2), (22, .9), (40, .84)]),
}
_X0, _Y0 = HR.PX.copy(), HR.PY.copy()


# budowa ciala: mnoznik szerokosci w wierszach wyjscia (ramiona/tulow mocniej niz glowa i stopy)
BUILDS = {'slim': [(0, .97), (14, .97), (18, .9), (30, .9), (40, .94)], 'heavy': [(0, 1.02), (14, 1.04), (18, 1.14), (30, 1.12), (40, 1.06)]}


def body_key(race, sex='m', build=''):
    """Nazwa katalogu ciala: human, human_f, durg_slim, elar_f_heavy ..."""
    return race + ('_f' if sex == 'f' else '') + ('_' + build if build else '')


def set_race(name, build=''):
    spec = RACES[name]
    if build:
        spec = dict(spec or {'y': [(0, 0), (40, 40)], 'sx': [(0, 1), (40, 1)]})
        bo, bv = zip(*BUILDS[build])
        so, sv = zip(*spec['sx'])
        pts = sorted(set(so) | set(bo))
        spec['sx'] = [(o, float(np.interp(o, so, sv)) * float(np.interp(o, bo, bv))) for o in pts]
    HR.PX[:], HR.PY[:] = _X0, _Y0
    HR.FWD[0] = lambda x, y: (int(x), int(y))
    if not spec:
        return
    my, oy = zip(*spec['y'])
    oy, my = np.array(oy, float), np.array(my, float)
    sxo, sxv = zip(*spec['sx'])
    sxo, sxv = np.array(sxo, float), np.array(sxv, float)
    ypo = _Y0[:, 0]                                        # wspolrzedne wierszy wyjscia
    ym = np.interp(ypo, oy, my)                            # wyjscie -> model (rozciagniecie, poza zakresem: nachylenie 1)
    ym = np.where(ypo < oy[0], my[0] + (ypo - oy[0]), ym)
    sx = np.interp(ypo, sxo, sxv)[:, None]
    HR.PY[:] = ym[:, None] + 0 * _X0
    HR.PX[:] = 12 + (_X0 - 12) / sx

    def fwd(x, y):
        yo = float(np.interp(y, my, oy)) if y >= my[0] else oy[0] + (y - my[0])
        xo = 12 + (x - 12) * float(np.interp(yo, sxo, sxv))
        return int(round(xo - .5 + .5)), int(round(yo - .5 + .5))
    HR.FWD[0] = fwd
