"""Porownanie przed/po (siedzacy pijacy i bohater z kuflem) z wyeksportowanych assets/: python3 sit_compare.py wyjscie.png"""
import sys, json, os
from PIL import Image, ImageDraw
import tav_preview as TP
A = TP.A
man = json.load(open(os.path.join(A, 'manifest.json')))

def fr(sheet, meta, d, a, i):
    im = Image.open(os.path.join(A, sheet)).convert('RGBA')
    x, y = meta['anims'][d][a][i]
    return im.crop((x, y, x + meta['w'], y + meta['h']))

N = man['npcs']
def npc(n, d, a, i, x, y): return (fr(N[n]['image'], N[n], d, a, i), x - 12, y - 40, y)
H = man['hero_sit']
def hero(d, a, i, x, y): return (fr(H['image'], H, d, a, i), x - 12, y - 40, y)
CROP = (40, 88, 280, 182)
before = TP.render([npc('drunk1', 'up', 'idle', 0, 66, 150), npc('drunk2', 'up', 'idle', 0, 206, 140)], crop=CROP, scale=4, out='/tmp/_b.png')
after = TP.render([npc('drunk1', 'right', 'hold', 0, 76, 142), npc('drunk2', 'left', 'drink', 3, 225, 128),
                   hero('left', 'drink', 4, 117, 142), npc('drunk1', 'down', 'sit', 0, 232, 175)], crop=CROP, scale=4, out='/tmp/_a.png')
a, b = Image.open(before), Image.open(after)
out = Image.new('RGB', (a.width, a.height * 2 + 24), (20, 14, 16))
out.paste(a, (0, 0)); out.paste(b, (0, a.height + 24))
d = ImageDraw.Draw(out); d.text((6, a.height + 6), 'PO: pijacy siedza przy stolach i pija, bohater pije z kufla, pijak na lawie', fill=(230, 200, 140)); d.text((6, 4), 'PRZED', fill=(230, 200, 140))
out.save(sys.argv[1]); print(out.size)
