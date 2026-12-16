"""Turniej łuczników: tarcza na stojaku, strzała (w tarczy i w locie), celownik, łuk, chorągiewki, stojak ze strzałami,
2 łuczników-gości. Z tools/art, potem tools/pack_atlas.py. Podgląd: docs/turniej_sprite.png"""
import json, math, os
import numpy as np
from PIL import Image
from export_harvest import ROOT, rgb, hx, new, px, outline, W, LF
import townsfolk as TF, hero as HR, npc as NP

ST = hx('#4a2818', '#8a5418', '#c08a24', '#e8b83c', '#fadc74')
RED = hx('#5a0c1c', '#a01c28', '#e04038', '#ff9080'); BLUE = hx('#14204a', '#2c4a9a', '#5a82d8')
GOLD = hx('#6a4410', '#c89024', '#ffd858', '#fff4b0'); WHITE = hx('#8a7a88', '#d8d0c8', '#fffaf0')


def target():
    im, d = new(27, 36)
    for x, s in ((4, -1), (22, 1)): d.line((x + (-s) * 1, 24, x + s * 2, 35), fill=W[2], width=2)
    d.line((13, 24, 13, 34), fill=W[1], width=2)
    d.ellipse((1, 1, 25, 25), fill=ST[2], outline=ST[0])          # słomiana mata
    for i in range(0, 360, 9):
        a = math.radians(i); px(im, 13 + round(11.6 * math.cos(a)), 13 + round(11.6 * math.sin(a)), ST[4 if (i // 9) % 2 else 1])
    for r, c in ((10, WHITE[2]), (7.5, BLUE[2]), (5, RED[2]), (2.5, GOLD[2])):
        d.ellipse((13 - r, 13 - r, 13 + r, 13 + r), fill=c)
    d.arc((3, 3, 23, 23), 20, 160, fill=WHITE[1]); px(im, 12, 12, GOLD[3])
    return outline(im)


def stuck():                                                      # strzała wbita w tarczę: widać lotki i cień
    im, d = new(5, 5)
    d.line((1, 1, 3, 3), fill=WHITE[2]); d.line((3, 1, 1, 3), fill=RED[2]); px(im, 2, 2, (40, 20, 20)); px(im, 3, 4, (60, 40, 30))
    return im


def flying():
    im, d = new(5, 16)
    d.line((2, 2, 2, 13), fill=W[4]); px(im, 2, 0, (230, 230, 240)); d.line((1, 2, 3, 2), fill=(150, 150, 170))
    for y in (11, 13): px(im, 1, y, RED[2]); px(im, 3, y, RED[2]); px(im, 0, y + 1, RED[1]); px(im, 4, y + 1, RED[1])
    return im


def reticle():
    im, d = new(9, 9)
    d.ellipse((1, 1, 7, 7), outline=(255, 250, 220))
    for a in ((4, 0, 4, 2), (4, 6, 4, 8), (0, 4, 2, 4), (6, 4, 8, 4)): d.line(a, fill=(30, 14, 20))
    px(im, 4, 4, RED[2])
    return im


def quiver():
    im, d = new(20, 26)
    d.rectangle((3, 12, 16, 25), fill=W[2]); d.line((3, 12, 16, 12), fill=W[5]); d.line((3, 16, 16, 16), fill=(70, 66, 80)); d.line((3, 22, 16, 22), fill=(70, 66, 80)); d.line((5, 13, 5, 25), fill=W[4])
    for i, x in enumerate((5, 8, 11, 14)):
        top = 2 + (i % 2) * 2; d.line((x, top, x, 12), fill=W[4])
        for y in (top, top + 2): px(im, x - 1, y, RED[2] if i % 2 else WHITE[2]); px(im, x + 1, y, RED[1] if i % 2 else WHITE[1])
    return outline(im)


def bow():
    im, d = new(9, 18)
    d.arc((-6, 0, 7, 17), 290, 430, fill=W[3], width=2); d.line((4, 1, 4, 16), fill=WHITE[1])
    return outline(im)


def pennant(c):
    im, d = new(9, 12)
    d.polygon([(0, 1), (8, 1), (4, 11)], fill=c[2]); d.line((8, 1, 4, 11), fill=c[1]); d.line((0, 0, 8, 0), fill=GOLD[1])
    d.line((4, 3, 4, 7), fill=WHITE[2]); px(im, 3, 4, WHITE[2]); px(im, 5, 4, WHITE[2]); px(im, 3, 8, WHITE[1]); px(im, 5, 8, WHITE[1])   # strzała
    return im


R = TF.R
pants = (R('#14100e', '#2a201a', '#443428', '#5c4838'), 1, 3)
GUESTS = {
    'guest_lena': dict(hair='bun', beard=None, outer='vest', sleeves='full', apron=None, quiver=True, build=.9,
        mats=dict(hairc=(R('#2a1c08', '#54380e', '#80581a', '#ac7c2c', '#cea048'), 1, 4), vest=(R('#0c140c', '#16241a', '#223820', '#34502c', '#486840'), 1, 4),
                  shirt=(R('#2a2430', '#544c58', '#8c8490', '#c4bcc0'), 1, 3), pants=pants)),
    'guest_tomm': dict(hair='hood', beard='short', outer='vest', sleeves='full', apron=None, quiver=True, build=1.05,
        mats=dict(beard=(R('#1c1410', '#382a20', '#5a4432', '#7c6248', '#9a7e60'), 1, 4), hairc=(R('#10181f', '#1c2a3a', '#2c4058', '#425c78', '#5c7c98'), 1, 4),
                  hood=(R('#1a0a0c', '#3a1418', '#5c2024', '#843034', '#a84844'), 1, 4), vest=(R('#1a1410', '#33261c', '#52402c', '#765c3c', '#98784c'), 1, 4),
                  shirt=(R('#1e1a14', '#3c3224', '#5e4e38', '#84704e'), 1, 3), pants=pants)),
}


def guests(man, specs, dirs=(('down', 'idle'), ('up', 'idle'))):
    keep = TF.SPECS['forester']
    try:
        for nid, spec in specs.items():
            TF.SPECS['forester'] = spec
            fr = TF.frames('forester')
            sh = np.zeros((HR.H, HR.W * sum(len(fr[k]) for k in dirs), 4), np.uint8)
            anims, col = {}, 0
            for d, a in dirs:
                anims.setdefault(d, {})[a] = []
                for f in fr[(d, a)]:
                    sh[:, col * HR.W:(col + 1) * HR.W] = f
                    anims[d][a].append([col * HR.W, 0]); col += 1
            Image.fromarray(sh).save(os.path.join(ROOT, 'assets', f'npc_{nid}.png'))
            man['npcs'][nid] = {'image': f'npc_{nid}.png', 'w': HR.W, 'h': HR.H, 'foot': list(NP.FOOT), 'base': [-6, -5, 12, 5], 'anims': anims}
    finally:
        TF.SPECS['forester'] = keep


def put(man, ALL):
    for name, im in ALL.items():
        im.save(os.path.join(ROOT, 'assets', 'sprites', name + '.png'))
        man['sprites'][name] = {'frames': [f'sprites/{name}.png'], 'w': im.width, 'h': im.height, 'foot': [im.width // 2, im.height], 'base': [-1, -1, 2, 1]}


if __name__ == '__main__':
    ALL = {'fest_target': target(), 'fest_stuck': stuck(), 'fest_arrow': flying(), 'fest_reticle': reticle(), 'fest_quiver': quiver(), 'fest_bow': bow(),
           'fest_aflag_0': pennant(BLUE + [BLUE[2]]), 'fest_aflag_1': pennant(RED)}
    MAN = os.path.join(ROOT, 'assets', 'manifest.json')
    man = json.load(open(MAN)); put(man, ALL); guests(man, GUESTS)
    open(MAN, 'w').write(json.dumps(man, ensure_ascii=False, indent=1))
    sheet = Image.new('RGBA', (260, 44), (90, 130, 70, 255)); x = 4
    for im in ALL.values(): sheet.alpha_composite(im, (x, 40 - im.height)); x += im.width + 4
    for nid in GUESTS: sheet.alpha_composite(Image.open(os.path.join(ROOT, 'assets', f'npc_{nid}.png')).convert('RGBA').crop((0, 0, 24, 40)), (x, 0)); x += 26
    sheet.crop((0, 0, x, 44)).resize((x * 5, 220), Image.NEAREST).save(os.path.join(ROOT, 'docs', 'turniej_sprite.png'))
    print('ok', x)
