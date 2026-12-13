"""Eksport warstw sprzetu bohatera -> assets/gear/ (gear.json + PNG).

Bohater jest renderowany NAGO (hero.NAKED: koszula, spodnie, buty). Dla kazdej klatki arkuszy hero / hero_attack / hero_extra:
  gearbase_<arkusz>.png  nagie klatki RGBA (dla pikseli 'stalych', np. rekwizyty dorysowane po renderze)
  gearmap_<arkusz>.png   mapa materialow: R = id materialu (0 = piksel staly), G = indeks w rampie, A = 255 jesli piksel jest
  <modul>_<arkusz>.png   nakladka modulu (roznica wzgledem nagiego): R = id materialu, G = indeks, A = 255
Uklad klatek jest identyczny jak w istniejacych arkuszach (hero.png itd.), wiec JS tnie je tymi samymi wspolrzednymi.
Kolory: gra podmienia rampy po id materialu (look przedmiotu), wiec jeden ksztalt = wiele wariantow.
Sitting (hero_sit) i sen w lozku nie sa ubierane (inny szkielet).
"""
import json
import os
import sys
import numpy as np
from PIL import Image
import hero as HR
import hero_attack as HA
import hero_extra as HEX
import gear as GR
from epic import E

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
import bodies as BD
RACE = os.environ.get('RACE', 'human')          # ciala ras: RACE=durg python3 export_gear.py -> assets/gear/durg/
SEX = os.environ.get('SEX', 'm')                # cialo kobiece: SEX=f -> assets/gear/<rasa>_f/ (czlowiek: human_f)
BUILD = os.environ.get('BUILD', '')             # budowa: BUILD=slim|heavy -> sufiks _slim/_heavy
HR.SEX[0] = SEX
BD.set_race(RACE, BUILD)
KEY = BD.body_key(RACE, SEX, BUILD)
OUT = os.environ.get('GEAR_OUT') or (os.path.join(ROOT, 'assets', 'gear') if KEY == 'human' else os.path.join(ROOT, 'assets', 'gear', KEY))
os.makedirs(OUT, exist_ok=True)

CAP = []
_orig = HR.render


def _cap_render(c):
    img = _orig(c)
    CAP.append((img.copy(), HR.LAST['mat'].copy(), HR.LAST['idx'].copy()))
    return img


HR.render = _cap_render
HA.render = _cap_render
import sitting as SIT
SIT.render = _cap_render
import hero_stance as HST
import hero_great as HG
HG.render = _cap_render
import hero_spear as HSP
HSP.render = _cap_render
import hero_roll as HRL
HRL.render = _cap_render
ONLY = os.environ.get('ONLY')          # ONLY=great: tylko klatki dużych mieczy (reszta arkuszy bez zmian)
HEX.render = _cap_render
HST.render = _cap_render

BODY = ['skin', 'hair', 'shirt', 'sleeve', 'pants', 'boot', 'belt', 'sheath', 'gold', 'iron', 'hand']
MODMATS = ['metal', 'trim', 'cloth', 'cloth2', 'lacq', 'fur', 'void']
MATS = BODY + MODMATS
MID = {n: i + 1 for i, n in enumerate(MATS)}
import race as RC, hairs as HS, arms as AR, looks as LK
import hero_stance as HST
for _n, _f in {**RC.MODS, **HS.MODS, **AR.MODS, **LK.MODS}.items():
    setattr(GR, _n, _f)
GR.LOOKS['R'] = {'fur': 'fur', 'void': 'void'}
GR.LOOKS['U'] = {k: GR.LOOKS['B'][k] for k in ('metal', 'trim', 'cloth', 'cloth2', 'lacq', 'fur', 'void')}


def gen_all():
    """Wszystkie klatki w stalej kolejnosci: lista (arkusz, klucz, i, obraz)."""
    out = []
    if ONLY in ('great', 'roll', 'spear'):                # tylko jeden arkusz (dużych mieczy albo uników)
        return [(ONLY, k, 0, v[0]) for k, v in {'great': HG, 'roll': HRL, 'spear': HSP}[ONLY].frames().items()]
    for name, d in (('hero', HR.frames()), ('attack', {k: [im for im, _ in v] for k, v in HA.frames().items()}), ('extra', HEX.frames()), ('sit', SIT.frames_for(None)),
                    ('stance', {k: [im for im, _ in v] for k, v in HST.frames().items()}), ('great', HG.frames()), ('roll', HRL.frames()), ('spear', HSP.frames())):
        for k in d:
            for i, im in enumerate(d[k]):
                out.append((name, k, i, im))
    return out


def run(mods):
    del CAP[:]
    HR.NAKED = True
    GR.use('U')
    HR.MODS = mods
    try:
        fr = gen_all()
    finally:
        HR.MODS = []
        GR.reset()
    return fr, list(CAP)


def encode(mat, idx, present):
    h, w = mat.shape
    o = np.zeros((h, w, 4), np.uint8)
    for y in range(h):
        for x in range(w):
            if present[y, x]:
                o[y, x] = (MID.get(mat[y, x], 0), max(0, idx[y, x]), 0, 255)
    return o


base_fr, base_cap = run([])
Cs = np.stack([c[0] for c in base_cap])
match = []                                    # dla klatki: (indeks przechwytu, odbicie)
for (_, _, _, im) in base_fr:
    best = None
    for flip in (False, True):
        F = im[:, ::-1] if flip else im
        sc = (Cs != F[None]).any(-1).sum((1, 2))
        k = int(sc.argmin())
        if best is None or sc[k] < best[0]:
            best = (int(sc[k]), k, flip)
    match.append((best[1], best[2]))
    assert best[0] < 40, ('slabe dopasowanie', best)


def frame_maps(k, flip, im, cap):
    img, mat, idx = cap[k]
    if flip:
        img, mat, idx = img[:, ::-1], mat[:, ::-1], idx[:, ::-1]
    present = im[..., 3] > 0
    same = (img == im).all(-1)
    m = np.where(same & present, mat, '')
    return m, idx, present


# ---- uklad arkuszy jak w export_game.py
def layout(fr):
    """{arkusz: {'cols': ..., lista pozycji}} w tej samej kolejnosci co export_game: hero (wiersz = kierunek), attack, extra (poziomo)."""
    return fr


def build_sheet(name, items):
    """items: lista (key, i, img) w kolejnosci gen_all -> arkusz o ukladzie zgodnym z export_game."""
    W, H = HR.W, HR.H
    if name == 'hero':
        cols = sum(HR.PLAYER_ANIMS.values())
        sh = np.zeros((H * 4, W * cols, 4), np.uint8)
        for (k, i, im) in items:
            d, a = k
            c0 = 0
            for aa, n in HR.PLAYER_ANIMS.items():
                if aa == a:
                    break
                c0 += n
            sh[HR.DIRS.index(d) * H:(HR.DIRS.index(d) + 1) * H, (c0 + i) * W:(c0 + i + 1) * W] = im
        return sh
    if name == 'attack':
        cols, at = HA.columns()
        sh = np.zeros((H * 3, W * cols, 4), np.uint8)
        for (k, i, im) in items:
            f, v = k
            r = ('right', 'down', 'up').index(f)
            col = at[v]
            sh[r * H:(r + 1) * H, (col + i) * W:(col + i + 1) * W] = im
        return sh
    if name == 'stance':
        per = sum(HST.ANIMS.values())
        sh = np.zeros((H * 3, W * per * len(HST.ORDER), 4), np.uint8)
        for (k, i, im) in items:
            f, st, a = k
            r = ('right', 'down', 'up').index(f)
            col = HST.ORDER.index(st) * per + (0 if a == 'idle' else HST.ANIMS['idle']) + i
            sh[r * H:(r + 1) * H, col * W:(col + 1) * W] = im
        return sh
    keys, n = [], 0
    for (k, i, im) in items:
        n += 1
    sh = np.zeros((H, W * n, 4), np.uint8)
    for col, (k, i, im) in enumerate(items):
        sh[:, col * W:(col + 1) * W] = im
    return sh


def group(fr, arr):
    g = {}
    for (name, k, i, _), a in zip(fr, arr):
        g.setdefault(name, []).append((k, i, a))
    return g


def save(img, rel):
    Image.fromarray(np.ascontiguousarray(img)).save(os.path.join(OUT, rel))


# podstawa
bimgs, bmaps = [], []
for (name, k, i, im), (kk, flip) in zip(base_fr, match):
    m, idx, present = frame_maps(kk, flip, im, base_cap)
    bimgs.append(im)
    bmaps.append(encode(m, idx, present))
for name, items in group(base_fr, bimgs).items():
    save(build_sheet(name, items), f'gearbase_{name}.png')
for name, items in group(base_fr, bmaps).items():
    save(build_sheet(name, items), f'gearmap_{name}.png')

# moduly
mods = {n: f for n, f in vars(GR).items() if (n[:2] in ('A_', 'B_', 'C_', 'R_')) and callable(f)}
sel = sys.argv[1:] or sorted(mods)
for mid in sel:
    fr, cap = run([mods[mid]])
    _isR = mid.startswith('R_')
    assert len(cap) == len(base_cap)
    ov = []
    for (name, k, i, im), (kk, flip) in zip(fr, match):
        img, mat, idx = cap[kk]
        _, bmat, bidx = base_cap[kk]
        diff = (mat != bmat) | (idx != bidx)
        has = np.array([[bool(x) for x in row] for row in mat])
        diff &= has
        er = np.array([[bool(x) for x in row] for row in bmat]) & ~has     # moduł zdjął piksel ciała (np. fryzura łysa)
        if flip:
            mat, idx, diff, er = mat[:, ::-1], idx[:, ::-1], diff[:, ::-1], er[:, ::-1]
        e = encode(mat, idx, diff)
        e[er] = (250, 0, 0, 255)
        ov.append(e)
    for name, items in group(fr, ov).items():
        if name == 'sit' and not _isR:
            continue                                   # w pozie siedzącej tylko moduły wyglądu (R_), nie zbroje
        save(build_sheet(name, items), f'{mid}_{name}.png')
    print('modul', mid)

# metadane
def rl(r):
    return [list(c[:3]) for c in r]


ramps = {k: rl(v) for k, v in GR.RAMPS.items()}
for k in ('hair', 'skin', 'leather', 'cloak', 'iron', 'gold', 'pants', 'wood'):
    ramps['e_' + k] = rl(E[k])
ramps['linen'] = rl(HR.LINEN)
meta = {'mats': MID, 'ramps': ramps, 'w': HR.W, 'h': HR.H,
        'default': {n: {'ramp': {'skin': 'e_skin', 'hair': 'e_hair', 'shirt': 'linen', 'sleeve': 'linen', 'pants': 'e_pants', 'boot': 'e_leather', 'belt': 'e_leather',
                                 'sheath': 'e_leather', 'gold': 'e_gold', 'iron': 'e_iron', 'hand': 'e_skin'}[n]} for n in BODY},
        'modules': sorted(mods)}
LAYER = {'r_ac': 8, 'r_pt': 4, 'r_eyes': 7, 'r_arm': 4, 'r_belt': 4, 'r_hs': 5, 'r_bd': 5, 'r_sc': 6, 'ears': 5, 'tusks': 5, 'beard': 5, 'curls': 5, 'club': 2, 'staff': 2, 'bow': 2, 'totem': 2, 'dagger': 2, 'axe': 2, 'spear': 2, 'mail': 3, 'round': 4, 'mask': 4, 'kettle': 5, 'cap': 5, 'cloak': 1, 'mantle': 1, 'katana': 2, 'sword': 2, 'plate': 3, 'vest': 3, 'bracers': 4, 'helm': 5, 'hood': 5}
meta['mods'] = {mid: {'layer': next((v for k, v in LAYER.items() if k in mid.lower()), 3),
                      'weapon': any(k in mid.lower() for k in ('katana', 'sword', 'dagger', 'axe', 'spear', 'club', 'staff', 'bow', 'totem')),
                      'mats': {k: v for k, v in GR.LOOKS[mid[0]].items() if k in MODMATS}} for mid in sorted(mods)}
if not ONLY:
    json.dump(meta, open(os.path.join(OUT, 'gear.json'), 'w'), indent=1)
print('ok')
