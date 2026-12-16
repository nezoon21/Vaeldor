"""Jarmark Kowali: palenisko polowe, kowadło na pniu, stojak z bronią, stół z narzędziami, chorągiewki z kowadłem,
3 kowali-gości (arkusze npc_guest*.png z animacją kucia). Z tools/art, potem tools/pack_atlas.py. Podgląd: docs/jarmark_sprite.png"""
import json, math, os, random
import numpy as np
from PIL import Image
from export_harvest import ROOT, rgb, hx, new, px, outline, W, LF
import townsfolk as TF, hero as HR, npc as NP

IR = hx('#14121a', '#2a2832', '#4a4a58', '#7c7e8c', '#a8aab6', '#e4e6f0')
ST = hx('#221e28', '#403c4c', '#625e70', '#8a869a')
FIRE = hx('#6a1a08', '#c0380c', '#f47818', '#ffc830', '#fff4b0')
RED = hx('#4a0a14', '#8a1a20', '#c83028', '#f07050')
GOLD = hx('#6a4410', '#c89024', '#ffd858')


def anvil():
    im, d = new(26, 24)
    d.rectangle((7, 15, 18, 23), fill=W[2]); d.line((7, 15, 7, 23), fill=W[4]); d.line((18, 15, 18, 23), fill=W[0]); d.line((7, 17, 18, 17), fill=IR[1]); d.line((10, 19, 11, 22), fill=W[0])
    d.polygon([(8, 14), (17, 14), (15, 11), (16, 8), (9, 8), (10, 11)], fill=IR[2])
    d.rectangle((6, 4, 21, 8), fill=IR[3]); d.line((6, 4, 21, 4), fill=IR[5]); d.line((6, 8, 21, 8), fill=IR[1])
    d.polygon([(6, 4), (0, 5), (6, 8)], fill=IR[3]); d.line((1, 5, 6, 4), fill=IR[4]); d.rectangle((21, 4, 24, 6), fill=IR[2])
    d.rectangle((11, 2, 16, 3), fill=FIRE[2]); d.line((12, 2, 15, 2), fill=FIRE[4])        # rozżarzona sztaba
    return outline(im)


def forge(f):                                         # palenisko na kamiennym cokole z okapem i miechem
    im, d = new(46, 52); rnd = random.Random(11)
    d.rectangle((5, 34, 37, 51), fill=ST[1])
    for y in range(34, 51, 5):
        for x in range(5 + (y % 2) * 4, 37, 9): d.rectangle((x, y, x + 6, y + 3), fill=ST[2]); d.line((x, y, x + 6, y), fill=ST[3])
    d.rectangle((3, 31, 39, 34), fill=ST[2]); d.line((3, 31, 39, 31), fill=ST[3])
    d.rectangle((9, 27, 33, 31), fill=(30, 16, 18))
    r = random.Random(100 + f)
    for i in range(48): px(im, 10 + r.randrange(23), 28 + r.randrange(3), FIRE[r.choice((1, 2, 2, 3))])
    for i in range(6):
        x = 12 + i * 4 + r.randrange(2); h = 5 + r.randrange(9) + (3 if 1 < i < 5 else 0)
        for j in range(h):
            w = max(0, round((1 - j / h) * 2.2)); xx = x + round(math.sin(j * .8 + f * 2 + i))
            for k in range(-w, w + 1): px(im, xx + k, 27 - j, FIRE[min(4, max(0, 4 - abs(k) - j * 3 // h))])
    for x in (6, 36): d.line((x, 6, x, 30), fill=IR[2]); d.line((x + 1, 6, x + 1, 30), fill=IR[1])
    d.polygon([(3, 8), (39, 8), (29, 0), (13, 0)], fill=IR[2]); d.line((3, 8, 39, 8), fill=IR[4]); d.line((13, 0, 29, 0), fill=IR[3])
    for x in range(7, 37, 6): px(im, x, 6, IR[5])
    d.polygon([(38, 34), (45, 30), (45, 42), (38, 38)], fill=(92, 56, 36)); d.line((38, 36, 45, 36), fill=(140, 92, 56)); d.line((44, 27, 45, 30), fill=W[4])   # miech
    return outline(im)


def rack():
    im, d = new(40, 38)
    for x in (2, 36): d.rectangle((x, 6, x + 2, 37), fill=W[2]); d.line((x, 6, x, 37), fill=W[4])
    for y in (12, 28): d.rectangle((2, y, 38, y + 2), fill=W[3]); d.line((2, y, 38, y), fill=W[5])
    for x in (8, 15):                                  # miecze
        d.rectangle((x, 8, x + 1, 26), fill=IR[4]); d.line((x, 8, x, 26), fill=IR[5]); px(im, x, 7, IR[5]); d.rectangle((x - 2, 27, x + 3, 28), fill=GOLD[1]); d.rectangle((x, 29, x + 1, 33), fill=W[1]); px(im, x, 34, GOLD[2])
    for x in (22, 30):                                 # topory
        d.rectangle((x, 6, x + 1, 33), fill=W[3]); d.polygon([(x + 2, 7), (x + 6, 5), (x + 6, 16), (x + 2, 13)], fill=IR[3]); d.line((x + 6, 5, x + 6, 16), fill=IR[5])
    return outline(im)


def toolbench():
    im, d = new(44, 30)
    for x in (4, 37): d.rectangle((x, 17, x + 2, 29), fill=W[2])
    d.rectangle((1, 14, 42, 18), fill=W[3]); d.line((1, 14, 42, 14), fill=W[5]); d.rectangle((6, 18, 37, 21), fill=RED[2]); d.line((6, 21, 37, 21), fill=RED[1])
    for x in (4, 12):                                  # podkowy
        d.arc((x, 7, x + 6, 14), 130, 410, fill=IR[4], width=2); px(im, x + 1, 9, IR[5])
    d.arc((21, 4, 31, 14), 180, 360, fill=IR[5]); d.arc((21, 5, 31, 15), 190, 340, fill=IR[3]); d.line((22, 10, 21, 13), fill=W[3], width=2)   # sierp
    d.rectangle((34, 9, 39, 12), fill=IR[3]); d.line((34, 9, 39, 9), fill=IR[5]); d.line((36, 12, 36, 13), fill=W[4])      # młot
    d.rectangle((16, 11, 19, 13), fill=IR[2]); d.line((16, 11, 19, 11), fill=IR[4])
    return outline(im)


def pennant(bg):
    im, d = new(9, 13)
    d.polygon([(0, 1), (8, 1), (8, 8), (4, 12), (0, 8)], fill=bg[2]); d.line((8, 1, 8, 8), fill=bg[1]); d.line((0, 0, 8, 0), fill=GOLD[1])
    d.line((2, 4, 7, 4), fill=GOLD[2]); px(im, 1, 4, GOLD[2]); d.line((3, 5, 5, 5), fill=GOLD[2]); px(im, 4, 6, GOLD[2]); d.line((3, 7, 5, 7), fill=GOLD[2])   # kowadło
    return im


R = TF.R
GUESTS = {   # trzej kowale z „rankingu”: różne włosy, brody, budowa i kolory fartucha
    'guest_maja': dict(hair='bun', beard=None, outer='harness', sleeves='bare', apron='long', build=1.0,
        mats=dict(hairc=(R('#1c0e0e', '#4a1c14', '#8a3018', '#c25a28', '#e8883c'), 1, 4), apron=(R('#10181a', '#1c2e30', '#2c4648', '#406264', '#5a8284'), 1, 4),
                  vest=(R('#0e1416', '#1a282a', '#283c3e', '#385456'), 1, 3), shirt=(R('#2a2430', '#544c58', '#8c8490', '#c4bcc0'), 1, 3), pants=(R('#14100e', '#2a201a', '#443428', '#5c4838'), 1, 3))),
    'guest_borys': dict(hair='bald', beard='full', outer='harness', sleeves='bare', apron='long', build=1.35,
        mats=dict(beard=(R('#0c0a0c', '#1c181c', '#332c30', '#4c4448', '#6a6066'), 1, 4), apron=(R('#1a0a0c', '#3a1418', '#5c2024', '#843034', '#a84844'), 1, 4),
                  vest=(R('#0e0c10', '#1e1a20', '#322a2c', '#4a3c38'), 1, 3), shirt=(R('#0e0c10', '#1e1a20', '#322a2c', '#4a3c38'), 1, 3), pants=(R('#10121a', '#20242e', '#343a48', '#4a5264'), 1, 3))),
    'guest_aldric': dict(hair='hat', beard='short', outer='vest', sleeves='roll', apron='long', build=1.1,
        mats=dict(hairc=(R('#2a2828', '#58544e', '#8a867c', '#b0aa9a'), 1, 3), hat=(R('#1a1410', '#33261c', '#52402c', '#765c3c', '#98784c'), 1, 4),
                  beard=(R('#2a2828', '#58544e', '#8a867c', '#b0aa9a', '#d0c8b8'), 1, 4), apron=(R('#2a1c08', '#54380e', '#80581a', '#ac7c2c', '#cea048'), 1, 4),
                  vest=(R('#14101a', '#261e32', '#3a2e4c', '#52426a'), 1, 3), shirt=(R('#2e2830', '#5c5048', '#928068', '#bca888', '#dccaa4'), 1, 4), pants=(R('#14100e', '#2a201a', '#443428', '#5c4838'), 1, 3))),
}


def guests(man):
    keep = TF.SPECS['smith']
    try:
        for nid, spec in GUESTS.items():               # te same animacje kuźni co Brogan, inny wygląd
            TF.SPECS['smith'] = spec
            fr = TF.frames('smith')
            keys = [k for k in (('down', 'idle'), ('down', 'hammer')) if k in fr]
            sh = np.zeros((HR.H, HR.W * sum(len(fr[k]) for k in keys), 4), np.uint8)
            anims, col = {}, 0
            for d, a in keys:
                anims.setdefault(d, {})[a] = []
                for f in fr[(d, a)]:
                    sh[:, col * HR.W:(col + 1) * HR.W] = f
                    anims[d][a].append([col * HR.W, 0]); col += 1
            Image.fromarray(sh).save(os.path.join(ROOT, 'assets', f'npc_{nid}.png'))
            man['npcs'][nid] = {'image': f'npc_{nid}.png', 'w': HR.W, 'h': HR.H, 'foot': list(NP.FOOT), 'base': [-6, -5, 12, 5], 'anims': anims}
    finally:
        TF.SPECS['smith'] = keep


ALL = {'fest_anvil': anvil(), 'fest_forge_0': forge(0), 'fest_forge_1': forge(1), 'fest_forge_2': forge(2), 'fest_rack': rack(), 'fest_toolbench': toolbench(),
       'fest_kflag_0': pennant(RED), 'fest_kflag_1': pennant(IR[1:])}
MAN = os.path.join(ROOT, 'assets', 'manifest.json')
man = json.load(open(MAN))
for name, im in ALL.items():
    im.save(os.path.join(ROOT, 'assets', 'sprites', name + '.png'))
    man['sprites'][name] = {'frames': [f'sprites/{name}.png'], 'w': im.width, 'h': im.height, 'foot': [im.width // 2, im.height], 'base': [-1, -1, 2, 1]}
guests(man)
open(MAN, 'w').write(json.dumps(man, ensure_ascii=False, indent=1))
sheet = Image.new('RGBA', (420, 60), (90, 130, 70, 255)); x = 4
for im in ALL.values(): sheet.alpha_composite(im, (x, 56 - im.height)); x += im.width + 4
for nid in GUESTS:
    s = Image.open(os.path.join(ROOT, 'assets', f'npc_{nid}.png')).convert('RGBA')
    for i in (0, 3): sheet.alpha_composite(s.crop((i * 24, 0, i * 24 + 24, 40)), (x, 16)); x += 24
sheet.crop((0, 0, x, 60)).resize((x * 4, 240), Image.NEAREST).save(os.path.join(ROOT, 'docs', 'jarmark_sprite.png'))
print('ok', x)
