"""Mieszkańcy Hollowmere (24x40, te same bryły co hero.py i npc.py), jeden parametryczny generator.

ZAŁOŻENIE: dokument świata nie podaje wyglądu ani imion; każdy NPC ma opis w SPECS poniżej.
Użycie: from townsfolk import frames -> frames('smith') = {(kierunek, animacja): [klatki]}
Animacje: idle (2) w 4 kierunkach, wipe (4, tylko 'down': praca prawą ręką).
Podgląd: python3 townsfolk.py [plik.png]
"""
import sys
import numpy as np
import hero as HR
from hero import Canvas, ellipsoid, capsule, poly, rect, folds, leg_down, render, PX, PY, W, H
from lib import ramp, clean_spikes
import npc as NP   # rampy karczmarza (beard, shirt, vest, apron, rag)

FOOT = HR.FOOT


def R(*h):
    return ramp(*h)


# mats: nadpisują HR.MAT na czas renderu danego NPC (lo, hi = zakres rampy do cieniowania)
SPECS = {
    # leśnik: zielona skórznia, kaptur peleryny, krótka broda, kołczan na plecach
    'forester': dict(hair='hood', beard='short', outer='vest', sleeves='full', apron=None, quiver=True, build=1.0,
        mats=dict(
            hairc=(R('#10180f', '#1c2c1a', '#2c4426', '#42603a', '#5c7c4c'), 1, 4),
            beard=(R('#1c1410', '#382a20', '#5a4432', '#7c6248', '#9a7e60'), 1, 4),
            hood=(R('#0c140c', '#16241a', '#223820', '#34502c', '#486840'), 1, 4),
            vest=(R('#1a1410', '#33261c', '#52402c', '#765c3c', '#98784c'), 1, 4),
            shirt=(R('#1e1a14', '#3c3224', '#5e4e38', '#84704e'), 1, 3),
            pants=(R('#14140e', '#26261a', '#3c3c28', '#545438'), 1, 3),
            rag=(R('#1a1410', '#33261c', '#52402c', '#765c3c'), 1, 3))),
    # kowal: nagie bary, skórzany fartuch, łysy z gęstą rudą brodą, młot w dłoni
    'smith': dict(hair='bald', beard='full', outer='harness', sleeves='bare', apron='long', build=1.25,
        mats=dict(
            beard=(R('#2a0e0c', '#58201a', '#8a3a24', '#b25a30', '#d4803e'), 1, 4),
            vest=(R('#0e0c10', '#1e1a20', '#322a2c', '#4a3c38'), 1, 3),
            apron=(R('#100c0e', '#221a1c', '#3a2c2a', '#563f36', '#745644'), 1, 4),
            shirt=(R('#0e0c10', '#1e1a20', '#322a2c', '#4a3c38'), 1, 3),
            pants=(R('#0e0c10', '#1e1a20', '#2c262a', '#403840'), 1, 3),
            rag=(R('#14121a', '#2a2832', '#4a4a58', '#7c7e8c', '#a8aab6'), 1, 4))),
    # sklepikarka: kok, bordowa suknia, jasny fartuszek, spódnica do ziemi
    'shopkeeper': dict(hair='bun', beard=None, outer='vest', sleeves='roll', apron='short', skirt=True, build=.9,
        mats=dict(
            hairc=(R('#1c0e0e', '#3c1c18', '#6a3220', '#95502c', '#bc7640'), 1, 4),
            vest=(R('#1e0a14', '#3e1424', '#64223a', '#8a3a50', '#a85a68'), 1, 4),
            skirt=(R('#1e0a14', '#3e1424', '#64223a', '#8a3a50'), 1, 3),
            shirt=(R('#2a2430', '#544c58', '#8c8490', '#c4bcc0', '#e6dcd2'), 1, 4),
            apron=(R('#2e2830', '#5a5058', '#928a90', '#c2b8b4', '#e2d8cc'), 1, 4),
            rag=(R('#2a1a1a', '#5a3a2e', '#8a6446', '#b48c60'), 1, 3))),
    # farmer: słomkowy kapelusz, szare strzępy włosów, szelki na płóciennej koszuli, siwy zarost
    'farmer': dict(hair='hat', beard='stubble', outer='overalls', sleeves='roll', apron=None, build=1.05,
        mats=dict(
            hairc=(R('#2a2828', '#58544e', '#8a867c', '#b0aa9a'), 1, 3),
            hat=(R('#3a2a14', '#6a4c20', '#a07a30', '#c8a448', '#e4c868'), 1, 4),
            beard=(R('#2a2828', '#58544e', '#8a867c', '#b0aa9a', '#d0c8b8'), 1, 4),
            vest=(R('#10182a', '#1e2c4c', '#34487a', '#4c66a0', '#6c86bc'), 1, 4),
            shirt=(R('#2e2830', '#5c5048', '#928068', '#bca888', '#dccaa4'), 1, 4),
            pants=(R('#10182a', '#1e2c4c', '#34487a', '#4c66a0'), 1, 3),
            rag=(R('#3a2a14', '#6a4c20', '#a07a30', '#c8a448'), 1, 3))),
    # strażniczka: hełm z nosalem, kolczuga, granatowy tabard z godłem, rękawice
    'guard': dict(hair='helmet', beard=None, outer='mail', sleeves='mail', apron='tabard', build=1.1, female=True,
        mats=dict(
            iron=(R('#14121c', '#2a2a38', '#4a4c5c', '#7a7e90', '#aeb2c2'), 1, 4),
            vest=(R('#14121c', '#2a2a38', '#4a4c5c', '#6c7084', '#8e92a4'), 1, 4),
            shirt=(R('#14121c', '#2a2a38', '#4a4c5c', '#6c7084'), 1, 3),
            apron=(R('#080c1e', '#10204a', '#1c3478', '#2c4c9a', '#4a6cba'), 1, 4),
            pants=(R('#14121c', '#26242e', '#3c3a46', '#54525e'), 1, 3),
            hairc=(R('#1c1008', '#3a2210', '#5e3a1c', '#845a2c'), 1, 3),
            rag=(R('#14121c', '#2a2a38', '#4a4c5c', '#7a7e90'), 1, 3))),
    # --- tło (bez imion i relacji): pijacy, żebrak, podróżni
    'drunk1': dict(hair='short', beard='stubble', outer='vest', sleeves='roll', apron=None, build=1.1,
        mats=dict(
            skin=(R('#4a2630', '#8a3438', '#c05a48', '#e08266', '#f2a888'), 1, 4),
            hairc=(R('#1c1410', '#382a20', '#5a4432', '#7c6248'), 1, 3),
            beard=(R('#2a2420', '#524a40', '#7c7266', '#a09484'), 1, 3),
            vest=(R('#1a1210', '#33261c', '#523c28', '#745638', '#94704a'), 1, 4),
            shirt=(R('#2a2420', '#524838', '#84745a', '#b0a07c', '#d0c29c'), 1, 4),
            pants=(R('#14120e', '#262218', '#3c3626', '#54482e'), 1, 3),
            rag=(R('#2a1a1a', '#5a3a2e', '#8a6446', '#b48c60'), 1, 3))),
    'drunk2': dict(hair='bald', beard='short', outer='harness', sleeves='roll', apron='short', build=1.2,
        mats=dict(
            skin=(R('#4a2630', '#86363a', '#b85a48', '#d87c60', '#ee9e80'), 1, 4),
            beard=(R('#30282a', '#5e5658', '#8c8486', '#b8b0ae', '#d8d0cc'), 1, 4),
            vest=(R('#10141a', '#1e2630', '#344454', '#4c6478'), 1, 3),
            shirt=(R('#2a2630', '#544e5a', '#8a8290', '#bab2b8', '#dcd4d4'), 1, 4),
            apron=(R('#14100e', '#2c221c', '#463628', '#665040'), 1, 3),
            pants=(R('#14120e', '#262218', '#3c3626', '#54482e'), 1, 3),
            rag=(R('#2a1a1a', '#5a3a2e', '#8a6446', '#b48c60'), 1, 3))),
    # żebrak: spłowiały kaptur, podarta opończa, siwy zarost, chuda sylwetka
    'beggar': dict(hair='hood', beard='stubble', outer='vest', sleeves='full', apron=None, build=.82,
        mats=dict(
            hood=(R('#121210', '#222220', '#383630', '#54504a', '#74706a'), 1, 4),
            vest=(R('#14120e', '#262218', '#3c382c', '#5a5444', '#78705a'), 1, 4),
            shirt=(R('#1a1814', '#34302a', '#544e44', '#746c5c'), 1, 3),
            pants=(R('#10100e', '#201e1a', '#34302a', '#4a443a'), 1, 3),
            beard=(R('#2a2828', '#58544e', '#8a867c', '#b0aa9a', '#d0c8b8'), 1, 4),
            rag=(R('#14120e', '#262218', '#3c382c', '#5a5444'), 1, 3))),
    # podróżny: skórzany kapelusz, granatowy kaftan, szara broda
    'traveler': dict(hair='hat', beard='short', outer='vest', sleeves='full', apron=None, build=1.0,
        mats=dict(
            hairc=(R('#1c1410', '#382a20', '#5a4432', '#7c6248'), 1, 3),
            hat=(R('#120c0a', '#26181a', '#402a24', '#5e3e32', '#7c5a46'), 1, 4),
            beard=(R('#2a2420', '#524a40', '#7c7266', '#a09484'), 1, 3),
            vest=(R('#0e1420', '#1a2640', '#2c4068', '#44608c', '#6482aa'), 1, 4),
            shirt=(R('#1e1a1a', '#3c3434', '#645a56', '#8c8078'), 1, 3),
            pants=(R('#12100e', '#241e1a', '#3a3028', '#524434'), 1, 3),
            rag=(R('#120c0a', '#26181a', '#402a24', '#5e3e32'), 1, 3))),
    # nocna karczmarka Reva Dunmore: chuda, blada, krótkie czarne włosy z siwym pasmem, śliwkowo-szara kamizelka,
    # podwinięte rękawy, krótki ciemny fartuch, ścierka do kufli
    'nightkeeper': dict(hair='long', beard=None, outer='vest', sleeves='roll', apron='short', build=.9, female=True, streak=True,
        mats=dict(
            skin=(R('#3a2434', '#6e4048', '#a86a60', '#d09a84', '#ecc4a8'), 1, 4),
            hairc=(R('#07050a', '#140f14', '#241c22', '#382e36', '#52464e'), 1, 4),
            vest=(R('#160a1a', '#2e1630', '#4a2646', '#68405e', '#865c7c'), 1, 4),
            shirt=(R('#2a2024', '#54444a', '#8a7a78', '#bcae9e', '#e0d4bc'), 1, 4),
            apron=(R('#0e0c12', '#1e1a22', '#32282c', '#4a3c3c', '#665248'), 1, 4),
            pants=(R('#0c0a12', '#1a1822', '#2c2a38', '#403e4c'), 1, 3),
            rag=(R('#1a2230', '#2e3c50', '#4a5e78', '#7488a2'), 1, 3))),
    # wędrowna handlarka: zielona suknia, jasny fartuszek
    'wanderess': dict(hair='bun', beard=None, outer='vest', sleeves='roll', apron='short', skirt=True, build=.92,
        mats=dict(
            hairc=(R('#14100e', '#2a201c', '#46382e', '#685444', '#8c7258'), 1, 4),
            vest=(R('#0c1a18', '#16302c', '#26504a', '#3a746a', '#58988a'), 1, 4),
            skirt=(R('#0c1a18', '#16302c', '#26504a', '#3a746a'), 1, 3),
            shirt=(R('#2a2430', '#544c58', '#8c8490', '#c4bcc0', '#e6dcd2'), 1, 4),
            apron=(R('#2a2218', '#54442c', '#84704a', '#b4a070', '#d8c898'), 1, 4),
            rag=(R('#2a1a1a', '#5a3a2e', '#8a6446', '#b48c60'), 1, 3))),
}


def P(c, b, x, y, mat, v):
    c.mat[y + b, x] = mat; c.val[y + b, x] = v


def head_front(c, s, b, back):
    hair = s['hair']
    if back:
        m, v = ellipsoid(12, 10.0 + b, 5.2, 5.4)
        c.draw(m, 'skin', v, 13)
        top = {'hood': 'hood', 'hat': 'hairc', 'helmet': 'iron', 'bald': 'skin'}.get(hair, 'hairc')
        cap = m & (PY < 13 + b) if hair != 'bald' else m & (PY < 6 + b)
        if top != 'skin':
            c.draw(cap, top, folds(v, 2.0, .16, .3), 13.1)
        if hair == 'hat':
            bm, bv = ellipsoid(12, 7.0 + b, 8.6, 2.0); c.draw(bm, 'hat', bv, 14)
            cm, cv = ellipsoid(12, 5.4 + b, 4.4, 3.2); c.draw(cm, 'hat', cv, 14.1)
        if hair == 'bun':
            bm, bv = ellipsoid(12, 3.8 + b, 2.4, 2.1); c.draw(bm, 'hairc', bv, 14)
            lm, lv = rect(7, 8 + b, 17, 15 + b); c.draw(lm & m, 'hairc', folds(lv, 2, .15), 13.2)
        if hair == 'long':       # wiązany kucyk spadający na plecy
            lm, lv = poly([(8.2, 7 + b), (15.8, 7 + b), (15.0, 19 + b), (12, 22 + b), (9.0, 19 + b)])
            c.draw(lm, 'hairc', folds(lv, 2.4, .14, .3), 13.2)
        if s.get('female') and hair == 'helmet':
            lm, lv = rect(8, 13 + b, 16, 17 + b); c.draw(lm, 'hairc', folds(lv, 2, .15), 12.9)   # warkocz
        return
    m, v = ellipsoid(12, 10.4 + b, 5.0, 5.3)
    c.draw(m, 'skin', v + .1, 8)
    # włosy / nakrycie głowy
    if hair == 'short':
        hm, hv = ellipsoid(12, 8.0 + b, 6.0, 5.4)
        c.draw(hm & ((PY < 7.2 + b) | (((PX < 7.4) | (PX > 16.6)) & (PY < 12.5 + b))), 'hairc', folds(hv, 2.2, .16, .4), 9)
    elif hair == 'long':     # krótka grzywka z przedziałkiem + pasma opadające na ramiona
        hm, hv = ellipsoid(12, 8.0 + b, 6.0, 5.4)
        c.draw(hm & ((PY < 7.0 + b + np.abs(PX - 12.6) * .35) | (((PX < 7.4) | (PX > 16.6)) & (PY < 12.5 + b))), 'hairc', folds(hv, 2.2, .16, .4), 9)
        for x0 in (5.9, 16.9):
            lm, lv = rect(x0, 11 + b, x0 + 1.7, 18 + b); c.draw(lm, 'hairc', folds(lv, 1.6, .15), 9.05)
        if s.get('streak'):      # siwe pasmo przy przedziałku
            for x, y, val in ((14, 4, .62), (14, 5, .5), (15, 6, .45), (15, 7, .4), (16, 8, .35)):
                P(c, b, x, y, 'beard', val)
    elif hair == 'bun':
        hm, hv = ellipsoid(12, 8.2 + b, 5.8, 5.2)
        c.draw(hm & ((PY < 7.0 + b + np.abs(PX - 12) * .45) | (((PX < 7.2) | (PX > 16.8)) & (PY < 12.5 + b))), 'hairc', folds(hv, 2.2, .16, .4), 9)
        bm, bv = ellipsoid(12, 3.9 + b, 2.4, 2.1); c.draw(bm, 'hairc', bv, 9.1)
    elif hair == 'hood':
        hm, hv = ellipsoid(12, 9.2 + b, 6.0, 6.2)
        c.draw(hm & ~(m & (PY > 7.4 + b) & (np.abs(PX - 12) < 4.7)), 'hood', folds(hv, 2.6, .12, .3), 9)
        rm, rv = rect(5.4, 14 + b, 18.6, 18 + b); c.draw(rm, 'hood', folds(rv, 3.2, .12), 3.2)   # kaptur na barkach
    elif hair == 'hat':
        hm, hv = ellipsoid(12, 8.4 + b, 5.6, 4.6)
        c.draw(hm & (((PX < 7.2) | (PX > 16.8)) & (PY < 12.5 + b)), 'hairc', hv, 9)
        bm, bv = ellipsoid(12, 6.2 + b, 9.0, 2.0); c.draw(bm, 'hat', folds(bv, 2.4, .14), 9.5)
        cm, cv = ellipsoid(12, 4.6 + b, 4.6, 3.4); c.draw(cm & (PY < 6.4 + b), 'hat', folds(cv, 1.8, .15), 9.6)
        rm, rv = rect(7.5, 5.4 + b, 16.5, 6.4 + b); c.draw(rm, 'belt', rv, 9.7)   # wstążka
    elif hair == 'helmet':
        hm, hv = ellipsoid(12, 8.2 + b, 5.8, 5.0)
        c.draw(hm & (PY < 9.4 + b), 'iron', folds(hv, 2.0, .1), 9)
        side = ((PX < 7.2) | (PX > 16.8)) & (PY < 13.4 + b) & hm
        c.draw(side, 'iron', hv - .1, 9)
        nm, nv = rect(11.2, 8 + b, 12.8, 12.6 + b); c.draw(nm, 'iron', nv + .1, 9.2)      # nosal
        for x in (6, 17):                                                                    # warkocz/loki spod hełmu
            lm, lv = rect(x - .2, 12 + b, x + 1.4, 16 + b); c.draw(lm, 'hairc', lv, 8.9)
    # twarz
    if hair != 'hat':
        pass
    P(c, b, 10, 11, 'hair', 0); P(c, b, 13, 11, 'hair', 0)
    P(c, b, 11, 12, 'skin', .95); P(c, b, 12, 12, 'skin', .1)
    P(c, b, 8, 11, 'skin', 1.0)
    if not s['beard']:
        P(c, b, 11, 14, 'skin', .15); P(c, b, 12, 14, 'skin', .2)          # usta
        P(c, b, 9, 9, 'hair', .45); P(c, b, 10, 9, 'hair', .4); P(c, b, 13, 9, 'hair', .35); P(c, b, 14, 9, 'hair', .3)
    else:
        for x, val in ((9, .55), (10, .4), (13, .4), (14, .3)):
            P(c, b, x, 9, 'beard', val)
        bd = s['beard']
        if bd == 'full':
            bm, bv = ellipsoid(12, 15.0 + b, 4.4, 3.5)
            c.draw(bm & (PY > 12.4 + b), 'beard', folds(bv, 2.0, .14, .3) + .05, 9)
            for x, val in ((9, .5), (10, .6), (11, .7), (13, .5), (14, .35)):
                P(c, b, x, 13, 'beard', val)
        elif bd == 'short':
            bm, bv = ellipsoid(12, 14.0 + b, 4.0, 3.0)
            c.draw(bm & (PY > 12.8 + b), 'beard', bv + .05, 9)
            P(c, b, 11, 14, 'skin', .15); P(c, b, 12, 14, 'skin', .2)
        else:  # stubble
            bm, bv = ellipsoid(12, 14.0 + b, 4.0, 3.0)
            chk = ((PX * 2 + PY) % 3 == 0)
            c.draw(bm & (PY > 12.6 + b) & chk, 'beard', bv + .1, 9)


def body_front(c, s, b, back=False, wipe=None, lifts=(0, 0), rhand=None, lhand=None, rag=True):
    # rhand/lhand = (dlon x, y, lokiec x, y): wlasne polozenie reki (animacje sklepowe, shop_maeve.py)
    bw = s['build']
    hw = 5.6 * bw
    skirt = s.get('skirt')
    if skirt:
        for i, lx in enumerate((7.6, 12.4)):
            m, v = rect(lx + .2, 36 - lifts[i], lx + 3.8, 39 - lifts[i]); c.draw(m, 'boot', v, 1 + i * .01)
        m, v = poly([(12 - 5.0, 26.5), (12 + 5.0, 26.5), (12 + 6.6, 38), (12 - 6.6, 38)])
        c.draw(m, 'skirt', folds(v, 3.6, .14, .5), 3.0)
        m, v = rect(5.4, 37.0, 18.6, 38.2); c.draw(m, 'skirt', v - .25, 3.1)
    else:
        for i, lx in enumerate((7.6, 12.4)):
            leg_down(c, lx, lifts[i], 1 + i * .01)
    outer = s['outer']
    m, v = rect(12 - hw, 16 + b, 12 + hw, 28.5 + b)
    c.draw(m, 'vest', folds(v, 5, .05), 3)
    if not back:
        if outer in ('vest', 'harness'):
            m, v = poly([(9.6, 16 + b), (14.4, 16 + b), (12.6, 22 + b), (11.4, 22 + b)])
            c.draw(m, 'shirt', v + .1, 3.1)
            if outer == 'vest':
                for y in (19, 21):
                    P(c, 0, 10, y + b, 'gold', .5)
        elif outer == 'overalls':
            m, v = rect(12 - hw, 16 + b, 12 + hw, 28.5 + b); c.draw(m, 'shirt', v, 3.05)
            m, v = rect(12 - 3.6, 22 + b, 12 + 3.6, 28.5 + b); c.draw(m, 'vest', v, 3.2)
            for sx in (8.6, 14.4):
                m, v = rect(sx - .9, 16 + b, sx + .9, 23 + b); c.draw(m, 'vest', v, 3.3)
                P(c, 0, int(sx), 22 + b, 'gold', .6)
        elif outer == 'mail':
            m, v = rect(12 - hw, 16 + b, 12 + hw, 28.5 + b)
            c.draw(m, 'vest', folds(v, 2.0, .1) + (((PX + PY) % 2) * .08), 3.05)
        if s['apron'] in ('long', 'short'):
            ln = 34 if s['apron'] == 'long' else 31
            m, v = poly([(8, 24.0 + b), (16, 24.0 + b), (16.8, ln), (7.2, ln)])
            c.draw(m, 'apron', folds(v, 4.2, .08) - .05, 3.3)
            m, v = rect(6.4, 23.4 + b, 17.6, 24.6 + b); c.draw(m, 'belt', v, 3.6)
            if s['apron'] == 'long':           # bawełna i sadza: ciemne plamy
                for x, y in ((10, 29), (13, 31), (9, 32)):
                    c.val[y, x] *= .5
        elif s['apron'] == 'tabard':
            m, v = poly([(8.4, 16 + b), (15.6, 16 + b), (16.4, 34), (7.6, 34)])
            c.draw(m, 'apron', folds(v, 4.0, .08), 3.3)
            for y in range(20, 25):                                              # godło: złota tarcza
                for x in (11, 12):
                    P(c, 0, x, y + b, 'gold', .7 - (y - 20) * .1)
            m, v = rect(6.4, 25.4 + b, 17.6, 26.6 + b); c.draw(m, 'belt', v, 3.6)
        else:
            m, v = rect(6.4, 25.4 + b, 17.6, 26.6 + b); c.draw(m, 'belt', v, 3.6)
    else:
        m, v = rect(6.4, 25.4 + b, 17.6, 26.6 + b); c.draw(m, 'belt', v, 3.6)
        if s.get('quiver'):
            m, v = capsule(15.4, 12.0 + b, 9.4, 26 + b, 1.9, 1.9); c.draw(m, 'belt', v, 9.5)
            for x, y in ((15, 11), (16, 12), (14, 10)):                         # lotki
                P(c, 0, x, y + b, 'shirt', .8)
    # ręce
    sl = s['sleeves']
    big = 2.4 if bw > 1.2 else 2.1
    for sx, sgn in ((12 - hw + .2, -1), (12 + hw - .2, 1)):
        ex, ey = sx + sgn * .5, 22.5 + b
        hx, hy = sx + sgn * .2, 27.2 + b
        custom = (wipe is not None and sgn == 1) or (rhand is not None and sgn == 1) or (lhand is not None and sgn == -1)
        if wipe is not None and sgn == 1:
            hx = (15.5, 13.5, 10.5, 13.5)[wipe]; hy = (24.6, 27.0, 27.6, 27.0)[wipe] + b
            ex, ey = 18.2, 23 + b
        if rhand is not None and sgn == 1:
            hx, hy, ex, ey = rhand
        if lhand is not None and sgn == -1:
            hx, hy, ex, ey = lhand
        zc = 9 if back else 4
        sm = {'full': 'shirt', 'mail': 'vest', 'roll': 'shirt', 'bare': 'skin'}[sl]
        m, v = capsule(sx, 18 + b, ex, ey, big, big - .2)
        c.draw(m, sm, v, zc)
        fm = 'vest' if sl in ('full', 'mail') else 'skin'
        fz = zc + .05 if not custom else 5
        m, v = capsule(ex, ey, hx, hy - 1.2, big - .4, big - .6)
        c.draw(m, 'tunic' if (sl == 'full' and False) else fm if sl != 'full' else 'shirt', v - .05, fz)
        m, v = ellipsoid(hx, hy, 1.6, 1.5)
        c.draw(m, 'skin' if s['hair'] != 'helmet' else 'belt', v, fz + .05)
        if s['hair'] == 'helmet':     # naramiennik
            m, v = ellipsoid(sx, 17.4 + b, 3.0, 2.0); c.draw(m, 'iron', v, zc + .3)
        if wipe is not None and sgn == 1 and rag:
            m, v = ellipsoid(hx - .2, hy + 1.3, 2.4, 1.4)
            c.draw(m, 'rag', v, 5.2)
    m, v = rect(10, 13 + b, 14, 17 + b)
    c.draw(m, 'skin' if s['hair'] != 'hood' else 'hood', v - .3, 2.5 if not back else 7)
    head_front(c, s, b, back)


def body_side(c, s, b, ph=None):
    off = (0, 0) if ph is None else ((-2.4, 2.4), (0, 0), (2.4, -2.4), (0, 0))[ph]
    skirt = s.get('skirt')
    if skirt:
        m, v = poly([(8.4, 26.5), (15.6, 26.5), (17.4, 38), (6.6, 38)])
        c.draw(m, 'skirt', folds(v, 3.2, .14), 1.5)
        m, v = rect(9.4, 36.6, 15.6, 39.4); c.draw(m, 'boot', v, 1.0)
    else:
        for i, lx in enumerate((9.2, 11.2)):
            lx = lx + off[i]
            m, v = rect(lx, 26, lx + 3.6, 37); c.draw(m, 'pants', v, 1 + i * .1, .1 if i == 0 else 0)
            m, v = rect(lx - .2, 35.6, lx + 4.6, 40); c.draw(m, 'boot', v, 1.05 + i * .1)
    w = 7.6 + (s['build'] - 1) * 1.2
    m, v = rect(w, 16 + b, 15.6, 28.5 + b)
    c.draw(m, 'vest', v, 3)
    if s['outer'] == 'overalls':
        m, v = rect(10, 16 + b, 15.6, 28.5 + b); c.draw(m, 'shirt', v, 3.05)
        m, v = rect(10, 22 + b, 15.6, 28.5 + b); c.draw(m, 'vest', v, 3.2)
        m, v = rect(11, 16 + b, 12.6, 23 + b); c.draw(m, 'vest', v, 3.3)
    if s['apron'] in ('long', 'short', 'tabard'):
        ln = 31 if s['apron'] == 'short' else 34
        m, v = poly([(13.2, 24.4 + b), (17.2, 25 + b), (16.4, ln), (12.6, ln)])
        c.draw(m, 'apron', folds(v, 3.6, .08), 3.4)
    m, v = rect(7.6, 23.4 + b, 17, 24.6 + b); c.draw(m, 'belt', v, 3.6)
    if s.get('quiver'):
        m, v = capsule(8.2, 12.6 + b, 6.2, 24 + b, 1.8, 1.8); c.draw(m, 'belt', v, 2.0)
    sm = {'full': 'shirt', 'mail': 'vest', 'roll': 'shirt', 'bare': 'skin'}[s['sleeves']]
    big = 2.4 if s['build'] > 1.2 else 2.1
    m, v = capsule(11.4, 18 + b, 11.8, 22.5 + b, big, big - .2); c.draw(m, sm, v, 6)
    fm = 'vest' if s['sleeves'] in ('full', 'mail') else 'skin'
    m, v = capsule(11.8, 22.5 + b, 12.6, 26.2 + b, big - .4, big - .6)
    c.draw(m, 'shirt' if s['sleeves'] == 'full' else fm, v, 6.05)
    m, v = ellipsoid(12.8, 27.2 + b, 1.5, 1.5); c.draw(m, 'skin' if s['hair'] != 'helmet' else 'belt', v, 6.1)
    m, v = rect(10, 13 + b, 14, 17 + b); c.draw(m, 'skin' if s['hair'] != 'hood' else 'hood', v - .3, 2.5)
    # głowa z profilu
    m, v = ellipsoid(12.2, 10.4 + b, 4.8, 5.2); c.draw(m, 'skin', v + .1, 8)
    hair = s['hair']
    if hair in ('short', 'bun', 'long'):
        hm, hv = ellipsoid(11.2, 8.6 + b, 5.4, 5.0)
        c.draw(hm & ((PY < 8.0 + b) | (PX < 10.0)), 'hairc', folds(hv, 2, .15, .3), 9)
        if hair == 'long':
            lm, lv = poly([(6.4, 9 + b), (10.6, 9 + b), (10.2, 17 + b), (8.0, 20 + b), (6.2, 16 + b)])
            c.draw(lm, 'hairc', folds(lv, 2.2, .14), 9.05)
        if hair == 'bun':
            bm, bv = ellipsoid(8.4, 5.6 + b, 2.2, 2.2); c.draw(bm, 'hairc', bv, 9.1)
    elif hair == 'hood':
        hm, hv = ellipsoid(11.0, 9.0 + b, 5.4, 5.8)
        c.draw(hm & ~(m & (PX > 13.4) & (PY > 7.6 + b)), 'hood', folds(hv, 2.6, .12), 9)
    elif hair == 'hat':
        hm, hv = ellipsoid(10.4, 9.6 + b, 3.4, 3.4); c.draw(hm & (PX < 10), 'hairc', hv, 9)
        bm, bv = ellipsoid(12.0, 7.2 + b, 8.6, 2.2); c.draw(bm, 'hat', folds(bv, 2.4, .14), 9.5)
        cm, cv = ellipsoid(11.6, 5.4 + b, 4.4, 3.4); c.draw(cm & (PY < 7.4 + b), 'hat', cv, 9.6)
    elif hair == 'helmet':
        hm, hv = ellipsoid(11.4, 8.4 + b, 5.6, 5.0)
        c.draw(hm & ((PY < 9.4 + b) | (PX < 10.4)), 'iron', folds(hv, 2.0, .1), 9)
        nm, nv = rect(15.4, 8 + b, 16.8, 12 + b); c.draw(nm, 'iron', nv, 9.2)
        lm, lv = rect(7.2, 12 + b, 9.2, 17 + b); c.draw(lm, 'hairc', lv, 8.9)
    c.mat[11 + b, 12] = 'skin'; c.val[11 + b, 12] = .3
    c.mat[11 + b, 13] = 'skin'; c.val[11 + b, 13] = .7
    bd = s['beard']
    if bd:
        bm, bv = ellipsoid(15.2, 15.0 + b, 2.4 if bd != 'full' else 2.6, 2.6 if bd != 'full' else 3.4)
        chk = np.ones((H, W), bool) if bd != 'stubble' else ((PX * 2 + PY) % 3 == 0)
        c.draw(bm & (PY > 12.4 + b) & chk, 'beard', folds(bv, 2, .14) + .05, 9)
    P(c, b, 15, 11, 'hair', 0)
    P(c, b, 17, 12, 'skin', .7); P(c, b, 17, 11, 'skin', .8)


def pose(s, direction, anim, i):
    c = Canvas()
    b = i % 2 if anim == 'idle' else (1 if i % 2 else 0)
    if anim == 'walk':
        lifts = ((0, 0), (2, 0), (0, 0), (0, 2))[i]
        if direction in ('down', 'up'):
            body_front(c, s, 1 if i in (1, 3) else 0, direction == 'up', None, lifts)
        else:
            body_side(c, s, 1 if i in (1, 3) else 0, i)
    elif direction in ('down', 'up'):
        body_front(c, s, b if anim == 'idle' else 0, direction == 'up', i if anim == 'wipe' else None)
    else:
        body_side(c, s, b)
    img = render(c)
    clean_spikes(img)
    return img


def sit_pose(f, i):
    # Siedzący żebrak: tułów opuszczony, nogi podkurczone, przed nim blaszany kubek
    g = np.zeros_like(f)
    rows = np.where(f[..., 3].any(axis=1))[0]
    top, bot = rows[0], rows[-1]
    cut = top + int((bot - top) * 0.66)            # do pasa
    drop = min(bot - cut - 5, 38 - cut - 1 - 4)     # opuszczenie tak, by siedzisko stało na dole kadru
    g[top + drop + i:cut + drop + 1] = f[top:cut + 1 - i] if i else f[top:cut + 1]
    leg = f[cut + 2, :, :].copy()
    cols = np.where(leg[:, 3] > 0)[0]
    x0, x1 = cols.min(), cols.max()
    pant = f[cut + 3, (x0 + x1) // 2].copy(); boot = f[bot - 1, (x0 + x1) // 2].copy()
    dark = (pant[:3] * .65).astype(np.uint8)
    y = cut + drop + 1
    g[y:y + 3, x0 - 1:x1 + 2] = pant                 # kolana i uda
    g[y:y + 1, x0 - 1:x1 + 2, :3] = (pant[:3] * .8).astype(np.uint8)
    g[y + 3:y + 4, x0 - 1:x1 + 2] = [*dark, 255]
    g[y + 2:y + 5, x0 - 2:x0 + 3] = boot             # buty
    g[y + 2:y + 5, x1 - 2:x1 + 3] = boot
    g[y + 4:y + 5, x0 - 2:x1 + 3, :3] = (boot[:3] * .6).astype(np.uint8)
    # kubek
    cx = min(f.shape[1] - 4, x1 + 3)
    g[y + 3:y + 5, cx:cx + 3] = [200, 200, 190, 255]
    g[y + 3, cx:cx + 3] = [232, 232, 222, 255]
    g[y + 4, cx:cx + 3] = [120, 120, 112, 255]
    return g


def frames(name):
    s = SPECS[name]
    saved = dict(HR.MAT)
    HR.MAT.update(s['mats'])
    try:
        out = {}
        for d in ('down', 'up', 'right'):
            out[(d, 'idle')] = [pose(s, d, 'idle', i) for i in range(2)]
        out[('down', 'wipe')] = [pose(s, 'down', 'wipe', i) for i in range(4)]
        out[('left', 'idle')] = [np.ascontiguousarray(f[:, ::-1]) for f in out[('right', 'idle')]]
        for d in ('down', 'up', 'right'):
            out[(d, 'walk')] = [pose(s, d, 'walk', i) for i in range(4)]
        out[('left', 'walk')] = [np.ascontiguousarray(f[:, ::-1]) for f in out[('right', 'walk')]]
        if name in ('drunk1', 'drunk2'):
            import sitting                       # siedzenie i picie z kufla (sitting.py)
            out.update(sitting.frames_for(name))
        if name == 'shopkeeper':
            import shop_maeve                     # animacje sklepowe: zamiatanie, ukladanie, wazenie, oburzenie
            out.update(shop_maeve.frames(s))
        if name == 'smith':
            import forge_brogan                   # kuznia: kucie, miech, hartowanie, ostrzenie, ogladanie klingi
            out.update(forge_brogan.frames(s))
        if name in ('farmer', 'forester', 'guard'):
            import farm_pell                      # dom farmera: gotowanie, naprawa narzedzi, liczenie plonow
            out.update(farm_pell.frames(s, work=(name == 'farmer')))
        if name == 'beggar':
            out[('down', 'sit')] = [sit_pose(out[('down', 'idle')][0], i) for i in range(2)]
    finally:
        HR.MAT.clear(); HR.MAT.update(saved)
    return out


if __name__ == '__main__':
    from PIL import Image
    names = list(SPECS)
    keys = [('down', 'idle'), ('down', 'wipe'), ('right', 'idle'), ('left', 'idle'), ('up', 'idle')]
    rows = []
    for n in names:
        fr = frames(n)
        rows.append([f for k in keys for f in fr[k]])
    cols = len(rows[0])
    img = np.zeros(((H + 4) * len(rows), (W + 4) * cols, 4), np.uint8)
    img[..., :3] = (44, 30, 32); img[..., 3] = 255
    for r, row in enumerate(rows):
        for i, f in enumerate(row):
            m = f[..., 3] > 0
            img[r * (H + 4) + 2:r * (H + 4) + 2 + H, 2 + i * (W + 4):2 + i * (W + 4) + W][m] = f[m]
    out = sys.argv[1] if len(sys.argv) > 1 else 'townsfolk_preview.png'
    Image.fromarray(img).resize((img.shape[1] * 5, img.shape[0] * 5), Image.NEAREST).save(out)
    print('ok', out)
