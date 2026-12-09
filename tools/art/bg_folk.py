"""Mieszkańcy tła: tłum na ulicach (modułowe warianty), bywalcy tawerny (bard z lutnią, śpiący włóczęga, gracze w kości).

Research (9.12.2026, „pixel art” + NPC/villager/bard): paczki NPC dają warianty przez (a) wymienne części
(głowy, fryzury, ubrania), (b) przekolorowanie wspólną paletą, (c) rekwizyty w dłoni. Robię wszystko naraz:
losowy dobór fryzury/zarostu/ubioru/fartucha/sylwetki + paleta z rampą o przesuniętej barwie (cień w fiolet,
światło w żółć) + sezonowy znacznik (cold/warm), żeby zimą szły postacie w kapturach i długich rękawach.
Bryły te same co townsfolk.py (24x40). Podgląd: python3 bg_folk.py [plik.png]
"""
import colorsys
import random
import sys
import numpy as np
import hero as HR
from hero import Canvas, render
from lib import ramp, clean_spikes, hx
import townsfolk as TF


def cloth(h, s, v, n=5):
    """Rampa n kolorów wokół barwy h (0..1): cień w stronę fioletu i ciemniej, światło w stronę żółci."""
    out = []
    for i in range(n):
        t = i / (n - 1)
        hh = (h + (0.5 - t) * 0.07 + (0.0 if t > 0.5 else 0.0)) % 1.0
        if t < 0.5:
            hh = (h + (0.5 - t) * (0.74 - h if 0.74 - h > -0.5 else 0) * 0.18) % 1.0   # w stronę fioletu
        else:
            hh = h + (0.14 - h) * (t - 0.5) * 0.35                                     # w stronę żółci
        ss = max(0.08, s * .74 * (1.0 - 0.25 * abs(t - 0.45)))
        vv = v * .86 * (0.34 + 0.9 * t)
        r, g, b = colorsys.hsv_to_rgb(hh % 1.0, min(1, ss), min(1, vv))
        out.append((int(r * 255), int(g * 255), int(b * 255), 255))
    return out


SKINS = [   # od bladej po ciemną
    ramp('#4a2630', '#8a4a44', '#c47a5e', '#e8a888', '#f8ccae'),
    ramp('#4a2630', '#7d3f3c', '#b5674f', '#dc9470', '#f2c098'),
    ramp('#3e2024', '#6e3a30', '#a05a3e', '#c88050', '#e8a874'),
    ramp('#2a161c', '#54302c', '#7c4a38', '#a26a48', '#c48a60'),
    ramp('#1e1014', '#3c2224', '#5c382e', '#7e5240', '#a07254'),
]
HAIRS = {
    'black': ramp('#08060a', '#14101a', '#241c28', '#382c3a', '#52424c'),
    'brown': ramp('#1c1410', '#382a20', '#5a4432', '#7c6248', '#9a7e5c'),
    'chestnut': ramp('#2a1410', '#52281c', '#7e3e26', '#a65a34', '#c8804a'),
    'ginger': ramp('#34140e', '#6a2a18', '#a04a24', '#cc7434', '#eca04c'),
    'blond': ramp('#3a2a14', '#6e5428', '#a88a42', '#d4b45e', '#f0d888'),
    'grey': ramp('#2a2828', '#58544e', '#8a867c', '#b0aa9a', '#d0c8b8'),
    'white': ramp('#3a3638', '#6c686c', '#a29ea0', '#d2cece', '#f0ecea'),
}
# bazowe barwy tkanin: (nazwa, h, s, v) - ziemiste i zgaszone, bo świat jest mroczny
CLOTHS = [
    ('rdza', .05, .62, .62), ('bordo', .96, .6, .5), ('oliwka', .22, .48, .52), ('mech', .30, .5, .44),
    ('granat', .62, .5, .58), ('szafir', .58, .55, .66), ('len', .11, .22, .86), ('beż', .10, .34, .78),
    ('brąz', .07, .5, .46), ('umbra', .08, .38, .34), ('szałwia', .36, .32, .6), ('fiolet', .78, .36, .5),
    ('musztarda', .13, .72, .76), ('szarość', .6, .1, .55), ('turkus', .5, .5, .5), ('ceglasty', .02, .56, .7),
]
PANTS = [('p1', .08, .35, .32), ('p2', .62, .25, .34), ('p3', .12, .3, .42), ('p4', .3, .2, .3), ('p5', .0, .05, .3)]


def pick_cloth(rng, exclude=None):
    c = rng.choice([x for x in CLOTHS if x[0] != exclude])
    return c[0], cloth(*c[1:])


def make_spec(rng, female):
    """Losowy mieszkaniec; zwraca (spec, tagi)."""
    cold = rng.random() < .5
    skin = rng.choice(SKINS[:4] if rng.random() < .9 else SKINS)
    hairn = rng.choice(list(HAIRS))
    if female:
        hair = rng.choice(['long', 'bun', 'long', 'bun', 'hood'] if cold else ['long', 'bun', 'long', 'bun', 'hat'])
        beard = None
        outer = 'vest'
        sleeves = 'full' if cold else rng.choice(['roll', 'roll', 'full'])
        apron = rng.choice([None, None, 'short'])
        build = rng.uniform(.84, .98)
    else:
        hair = rng.choice(['hood', 'hat', 'short', 'hat'] if cold else ['short', 'bald', 'hat', 'short'])
        beard = rng.choice([None, None, 'stubble', 'short', 'full'])
        outer = rng.choice(['vest', 'vest', 'harness', 'overalls'] if not cold else ['vest', 'vest', 'overalls'])
        sleeves = 'full' if cold else rng.choice(['roll', 'roll', 'full', 'bare'])
        if outer == 'harness':
            sleeves = 'roll'
        apron = rng.choice([None, None, None, 'short', 'long'])
        build = rng.uniform(.94, 1.22)
    n1, vest = pick_cloth(rng)
    n2, shirt = pick_cloth(rng, n1)
    n3, apr = pick_cloth(rng, n1)
    pn = rng.choice(PANTS)
    hatc = cloth(*rng.choice(CLOTHS)[1:]) if hair in ('hat', 'hood') else None
    if hair == 'hat' and rng.random() < .35:       # słomkowy kapelusz
        hatc = ramp('#3a2a14', '#6a4c20', '#a07a30', '#c8a448', '#e4c868')
    hc = HAIRS[hairn]
    mats = dict(
        skin=(skin, 1, 4), hairc=(hc, 1, 4), beard=(HAIRS[hairn] if beard else hc, 1, 4),
        hood=(hatc or vest, 1, 4), hat=(hatc or vest, 1, 4),
        vest=(vest, 1, 4), shirt=(shirt, 1, 4), skirt=(vest, 1, 3), pants=(cloth(*pn[1:], n=4), 1, 3),
        apron=(apr if apron else shirt, 1, 4), rag=(shirt, 1, 3))
    spec = dict(hair=hair, beard=beard, outer=outer, sleeves=sleeves, apron=apron, build=build, mats=mats)
    if female:
        spec['skirt'] = True; spec['female'] = True
    tag = 'cold' if (hair == 'hood' or sleeves == 'full') else ('warm' if sleeves in ('roll', 'bare') else 'any')
    if hair == 'hood':
        tag = 'cold'
    return spec, dict(sex='f' if female else 'm', tag=tag)


def crowd(n_m=16, n_f=12, seed=77):
    rng = random.Random(seed)
    out, tags = {}, {}
    for i in range(n_m):
        s, t = make_spec(rng, False); out[f'cr_m{i:02d}'] = s; tags[f'cr_m{i:02d}'] = t
    for i in range(n_f):
        s, t = make_spec(rng, True); out[f'cr_f{i:02d}'] = s; tags[f'cr_f{i:02d}'] = t
    return out, tags


def crowd_frames(name):
    """Tylko to, czego potrzebuje przechodzień: idle i walk w 4 kierunkach."""
    s = TF.SPECS[name]
    saved = dict(HR.MAT)
    HR.MAT.update(s['mats'])
    try:
        out = {}
        for d in ('down', 'up', 'right'):
            out[(d, 'idle')] = [TF.pose(s, d, 'idle', i) for i in range(2)]
            out[(d, 'walk')] = [TF.pose(s, d, 'walk', i) for i in range(4)]
        for a in ('idle', 'walk'):
            out[('left', a)] = [np.ascontiguousarray(f[:, ::-1]) for f in out[('right', a)]]
    finally:
        HR.MAT.clear(); HR.MAT.update(saved)
    return out


# ------------------------------------------------------------------ bywalcy tawerny
TAVERN = {
    # bard: pawie pióro w zielonym kapeluszu, szkarłatny kaftan z rozcięciami, długie rękawy
    'bard': dict(hair='hat', beard='short', outer='vest', sleeves='full', apron=None, build=.98,
        mats=dict(
            skin=(SKINS[1], 1, 4), hairc=(HAIRS['chestnut'], 1, 4), beard=(HAIRS['chestnut'], 1, 4),
            hat=(ramp('#0c1a14', '#16302a', '#244c3e', '#376a56', '#4e8a70'), 1, 4),
            hood=(ramp('#0c1a14', '#16302a', '#244c3e', '#376a56', '#4e8a70'), 1, 4),
            vest=(ramp('#240a12', '#4a1422', '#7a2234', '#a8404c', '#cc6a68'), 1, 4),
            shirt=(ramp('#2a2430', '#544c58', '#8c8490', '#c4bcc0', '#e6dcd2'), 1, 4),
            pants=(ramp('#0e1018', '#1c2230', '#303c50', '#485a74'), 1, 3),
            skirt=(ramp('#0e1018', '#1c2230', '#303c50', '#485a74'), 1, 3),
            apron=(ramp('#2a2430', '#544c58', '#8c8490', '#c4bcc0'), 1, 3),
            rag=(ramp('#2a2430', '#544c58', '#8c8490', '#c4bcc0'), 1, 3))),
    # gracze w kości przy stole zachodnim: kupiec w kaftanie i najemnik z blizną w kolczym kapturze
    'dicer1': dict(hair='short', beard='full', outer='harness', sleeves='roll', apron=None, build=1.15,
        mats=dict(
            skin=(SKINS[2], 1, 4), hairc=(HAIRS['black'], 1, 4), beard=(HAIRS['black'], 1, 4),
            vest=(ramp('#14100e', '#2a201a', '#463426', '#68503a'), 1, 3),
            shirt=(ramp('#1e2430', '#38445a', '#5a6c88', '#86a0be'), 1, 3),
            pants=(ramp('#14120e', '#262218', '#3c3626', '#54482e'), 1, 3),
            apron=(ramp('#14100e', '#2a201a', '#463426'), 1, 2),
            rag=(ramp('#2a1a1a', '#5a3a2e', '#8a6446', '#b48c60'), 1, 3))),
    'dicer2': dict(hair='hood', beard='stubble', outer='vest', sleeves='full', apron=None, build=1.0,
        mats=dict(
            skin=(SKINS[0], 1, 4),
            hood=(ramp('#0e1214', '#1c262a', '#2e4044', '#46605e', '#628078'), 1, 4),
            hairc=(HAIRS['grey'], 1, 4), beard=(HAIRS['grey'], 1, 4),
            vest=(ramp('#1a1a14', '#32301e', '#524c2c', '#78703c', '#a09658'), 1, 4),
            shirt=(ramp('#1a1814', '#34302a', '#544e44', '#746c5c'), 1, 3),
            pants=(ramp('#10100e', '#201e1a', '#34302a', '#4a443a'), 1, 3),
            rag=(ramp('#14120e', '#262218', '#3c382c', '#5a5444'), 1, 3))),
    # pijak przy ladzie: pękaty, rudy, rozchełstana koszula, czerwony nos
    'leaner': dict(hair='short', beard='stubble', outer='vest', sleeves='roll', apron='short', build=1.25,
        mats=dict(
            skin=(ramp('#4a2630', '#8a3438', '#c05a48', '#e08266', '#f2a888'), 1, 4),
            hairc=(HAIRS['ginger'], 1, 4), beard=(HAIRS['ginger'], 1, 4),
            vest=(ramp('#1a1210', '#33261c', '#523c28', '#745638'), 1, 3),
            shirt=(ramp('#2a2420', '#524838', '#84745a', '#b0a07c', '#d0c29c'), 1, 4),
            apron=(ramp('#1a2014', '#303c24', '#4c6036', '#6c8a4a'), 1, 3),
            pants=(ramp('#14120e', '#262218', '#3c3626', '#54482e'), 1, 3),
            rag=(ramp('#2a1a1a', '#5a3a2e', '#8a6446', '#b48c60'), 1, 3))),
    # włóczęga w kącie: zszarzały kaptur, łatana opończa, siwa szczecina
    'sleeper': dict(hair='hood', beard='stubble', outer='vest', sleeves='full', apron=None, build=.9,
        mats=dict(
            skin=(SKINS[1], 1, 4),
            hood=(ramp('#10100e', '#222018', '#3a362a', '#585040', '#7a7058'), 1, 4),
            hairc=(HAIRS['grey'], 1, 4), beard=(HAIRS['grey'], 1, 4),
            vest=(ramp('#12161a', '#222c34', '#38485a', '#52687e', '#728aa0'), 1, 4),
            shirt=(ramp('#1a1814', '#34302a', '#544e44', '#746c5c'), 1, 3),
            pants=(ramp('#10100e', '#201e1a', '#34302a', '#4a443a'), 1, 3),
            rag=(ramp('#12161a', '#222c34', '#38485a', '#52687e'), 1, 3))),
}

WOOD = ramp('#241410', '#3e2418', '#5c3a24', '#7e5234', '#a47044')
STR = (232, 224, 196, 255)


def _put(img, x, y, c):
    if 0 <= x < img.shape[1] and 0 <= y < img.shape[0]:
        img[y, x] = c


def _ell(img, cx, cy, rx, ry, rmp, tilt=0.0):
    """Wypełniona elipsa (obrócona o tilt rad) z cieniowaniem: światło z lewej-góry."""
    import math
    ca, sa = math.cos(tilt), math.sin(tilt)
    for y in range(int(cy - rx - ry) - 1, int(cy + rx + ry) + 2):
        for x in range(int(cx - rx - ry) - 1, int(cx + rx + ry) + 2):
            dx, dy = x + .5 - cx, y + .5 - cy
            u, w = dx * ca + dy * sa, -dx * sa + dy * ca
            d = (u / rx) ** 2 + (w / ry) ** 2
            if d <= 1:
                lx = -(dx * .55 + dy * .8) / max(rx, ry)          # światło z lewej-góry
                k = 0.52 + lx * .55 - d * .25
                if d > .72:
                    k -= .18
                _put(img, x, y, rmp[max(0, min(len(rmp) - 1, int(round(k * (len(rmp) - 1)))))])


def _line(img, x0, y0, x1, y1, col):
    n = int(max(abs(x1 - x0), abs(y1 - y0)) * 2) + 1
    for i in range(n + 1):
        t = i / n
        _put(img, int(round(x0 + (x1 - x0) * t)), int(round(y0 + (y1 - y0) * t)), col)


def lute(img, strum=0):
    """Lutnia trzymana skosem w poprzek tułowia: gryf w lewo-górę, pudło w prawo-dół (kadr 24x40)."""
    # gryf
    for t in range(0, 11):
        x, y = 12 - t * .85, 27 - t * .95
        _put(img, int(x), int(y), WOOD[4]); _put(img, int(x), int(y) + 1, WOOD[2])
    _ell(img, 3, 16, 1.6, 2.2, WOOD[:5], .5)               # główka z kołkami
    _put(img, 1, 15, WOOD[0]); _put(img, 5, 16, WOOD[0])
    # pudło (gruszka)
    _ell(img, 15.5, 28.2, 5.6, 4.4, WOOD, -.6)
    _ell(img, 16.8, 29.2, 2.6, 2.0, [(26, 14, 12, 255), (46, 26, 18, 255), (70, 44, 28, 255)], -.6)   # otwór rezonansowy
    # struny
    _line(img, 5, 17, 16, 27, (170, 154, 120, 255))
    # obrys pudła (ciemny)
    img[..., :3] = img[..., :3]


def bard_frames():
    s = TAVERN['bard']
    saved = dict(HR.MAT); HR.MAT.update(s['mats'])
    out = {}
    try:
        for d in ('down', 'up', 'right'):
            out[(d, 'idle')] = [TF.pose(s, d, 'idle', i) for i in range(2)]
        out[('left', 'idle')] = [np.ascontiguousarray(f[:, ::-1]) for f in out[('right', 'idle')]]
        play = []
        for i in range(6):
            c = Canvas()
            b = (i // 3) % 2                                    # kołysanie w rytmie
            k = (0, 1.2, 2.2, 1.2, 0, -.8)[i]                   # ruch prawej dłoni po strunach
            TF.body_front(c, s, b, False, None, (0, 0),
                          rhand=(14.6 + k * .4, 27.6 + k * .6, 18.2, 23.4), lhand=(6.4, 19.6, 4.8, 23.4), rag=False)
            img = render(c); clean_spikes(img)
            lute(img.view(), i)
            # prawa dłoń na wierzchu strun
            for dx, dy in ((0, 0), (1, 0), (0, 1)):
                _put(img, int(14 + k * .4) + dx, int(27 + k * .6) + dy, SKINS[1][3])
            play.append(img)
        out[('down', 'play')] = play
        # tupnięcie: 'tap' = te same klatki co idle, runtime i tak miesza anim
    finally:
        HR.MAT.clear(); HR.MAT.update(saved)
    return out


def sleeper_frames():
    """Włóczęga śpi w kącie: siedzi zgarbiony, głowa opada na pierś, kaptur na oczach, płaszcz na podkurczonych kolanach."""
    s = TAVERN['sleeper']
    saved = dict(HR.MAT); HR.MAT.update(s['mats'])
    try:
        base = TF.pose(s, 'down', 'idle', 0)
    finally:
        HR.MAT.clear(); HR.MAT.update(saved)
    cloak = s['mats']['vest'][0]; hood = s['mats']['hood'][0]
    skin = s['mats']['skin'][0]
    base = base.copy()
    for x in range(5, 18):                      # kaptur zsunięty na oczy: pasmo kaptura w wierszach 9-11
        for y in (9, 10, 11):
            if base[y, x, 3]:
                base[y, x] = hood[2] if y < 11 else hood[1]
    base[12, 7:17] = np.where(base[12, 7:17, 3:4] > 0, np.array(skin[1], np.uint8), base[12, 7:17])
    frames = []
    for i in range(2):                           # oddech: tułów unosi się o 1 px
        g = np.zeros_like(base)
        y_body = 17 + i                          # barki
        # tułów (wiersze 14..24 oryginału) niżej o 9 px, bez nóg
        torso = base[14:25]
        g[y_body + 2:y_body + 2 + torso.shape[0]] = torso
        # głowa (wiersze 2..13) opuszczona na pierś, przesunięta o 1 px w lewo
        head = base[2:14]
        hy = y_body - 9 + 3
        for yy in range(head.shape[0]):
            row = np.roll(head[yy], -1, axis=0)
            m = row[:, 3] > 0
            g[hy + yy][m] = row[m]
        # płaszcz na kolanach: zaokrąglony kopiec z fałdami
        y0 = y_body + 8
        mound = np.zeros((40, 24), bool)
        for y in range(y0, 38):
            t = (y - y0) / 12.0
            hw = 6.6 + 3.2 * min(1, t * 2.2)
            for x in range(24):
                if abs(x + .5 - 12) < hw:
                    mound[y, x] = True
        for kx in (7.5, 16.5):                   # dwa kolana
            for y in range(y0 - 2, y0 + 3):
                for x in range(24):
                    if (x + .5 - kx) ** 2 / 14 + (y + .5 - (y0 + 1)) ** 2 / 6 < 1:
                        mound[y, x] = True
        for y in range(40):
            for x in range(24):
                if mound[y, x]:
                    u = (x - 2) / 20.0
                    k = 0.7 - u * .55 - (y - y0) * .012
                    if (x - y // 2 + 40) % 5 == 0:
                        k -= .22                  # fałda
                    if (x + y) % 7 == 0 and y > y0 + 3:
                        k += .08
                    g[y, x] = cloak[max(0, min(4, int(round(k * 4))))]
        edge = mound & ~np.pad(mound, 1)[0:-2, 1:-1] | mound & ~np.pad(mound, 1)[2:, 1:-1] | mound & ~np.pad(mound, 1)[1:-1, 0:-2] | mound & ~np.pad(mound, 1)[1:-1, 2:]
        for y, x in zip(*np.where(edge)):
            g[y, x] = cloak[1] if (x < 12 and y < y0 + 6) else cloak[0]
        # łata z innej tkaniny
        g[y0 + 6:y0 + 9, 14:17] = s['mats']['shirt'][0][2]
        g[y0 + 6, 14:17] = s['mats']['shirt'][0][3]
        # buty wystające spod płaszcza
        for bx in (5, 14):
            g[36:39, bx:bx + 5] = (62, 42, 32, 255)
            g[36, bx:bx + 4] = (96, 68, 48, 255)
            g[38, bx:bx + 5] = (28, 18, 18, 255)
        # obrys postaci nad płaszczem pozostaje z oryginału
        frames.append(g)
    return {('down', 'sleep'): frames}


def sheet_preview(rows, out, scale=5):
    from PIL import Image
    cols = max(len(r) for r in rows)
    img = np.zeros(((HR.H + 4) * len(rows), (HR.W + 4) * cols, 4), np.uint8)
    img[..., :3] = (44, 30, 32); img[..., 3] = 255
    for r, row in enumerate(rows):
        for i, f in enumerate(row):
            m = f[..., 3] > 0
            img[r * (HR.H + 4) + 2:r * (HR.H + 4) + 2 + HR.H, 2 + i * (HR.W + 4):2 + i * (HR.W + 4) + HR.W][m] = f[m]
    Image.fromarray(img).resize((img.shape[1] * scale, img.shape[0] * scale), Image.NEAREST).save(out)


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else 'bg_preview.png'
    specs, tags = crowd()
    TF.SPECS.update(specs); TF.SPECS.update(TAVERN)
    rows = []
    for n in list(specs)[:28]:
        fr = crowd_frames(n)
        rows.append([f for k in (('down', 'idle'), ('right', 'walk'), ('up', 'idle')) for f in fr[k]][:8])
    sheet_preview(rows[:14], out.replace('.png', '_a.png'), 4)
    sheet_preview(rows[14:], out.replace('.png', '_b.png'), 4)
    b = bard_frames(); sl = sleeper_frames()
    tv = [b[('down', 'play')], sl[('down', 'sleep')]]
    for n in ('dicer1', 'dicer2', 'leaner'):
        tv.append(TF.frames(n)[('down', 'idle')] if False else crowd_frames(n)[('down', 'idle')])
    sheet_preview(tv, out.replace('.png', '_t.png'), 8)
    print('ok')
