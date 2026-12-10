# Render koncepcji perspektywy: python3 run.py  -> concept/perspektywa/*.png
import base64, io, os, sys
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont
import serve
OUT = os.path.join(serve.ROOT, 'concept', 'perspektywa'); os.makedirs(OUT, exist_ok=True)
def font(n):
    for f in ('/System/Library/Fonts/Supplemental/Georgia Bold.ttf', '/System/Library/Fonts/Helvetica.ttc'):
        if os.path.exists(f): return ImageFont.truetype(f, n)
    return ImageFont.load_default()
def img(url): return Image.open(io.BytesIO(base64.b64decode(url.split(',')[1]))).convert('RGB')
def sheet(rows, scale, path, labels):
    pw, ph = rows[0][0].size; pw *= scale; ph *= scale
    S = Image.new('RGB', (len(rows[0])*(pw+8)+8, len(rows)*(ph+40)+8), (14, 14, 22)); d = ImageDraw.Draw(S)
    for r, row in enumerate(rows):
        for c, im in enumerate(row):
            x = 8 + c*(pw+8); y = 8 + r*(ph+40)
            d.text((x+4, y+6), labels[r][c], fill=(235, 215, 170), font=font(20))
            S.paste(im.resize((pw, ph), Image.NEAREST), (x, y+34))
    S.save(path)
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width':1100,'height':700})
    serve.attach(pg)
    pg.on('pageerror', lambda e: print('ERR', e)); pg.on('console', lambda m: m.type=='error' and print('CERR', m.text))
    pg.goto(serve.HOST + '/?mapa=hollowmere&nowa=1&czas=17'); pg.wait_for_timeout(4000)
    pg.evaluate("import('/tools/persp/persp.js')"); pg.wait_for_timeout(500)
    def shot(mode, hour, **kw):
        cfg = dict(mode=mode, hour=hour, **kw)
        return img(pg.evaluate("c => perspConcept(c)", cfg))
    big = dict(w=384, h=216, x0=330)
    row = [shot('przed', 17, **big), shot('A', 17, **big), shot('B', 17, **big)]
    sheet([row], 2, os.path.join(OUT, 'perspektywa_przed_A_B.png'), [['Przed (obecnie)', 'A: lekkie nachylenie', 'B: mocne nachylenie']])
    sm = dict(w=300, h=200, x0=360, anchor=0.8)
    rows = [[shot(m, h, **sm) for h in (8, 12, 17)] for m in ('A', 'B')]
    sheet(rows, 2, os.path.join(OUT, 'perspektywa_pora_dnia.png'), [[f'{m}  {h}:00' for h in (8, 12, 17)] for m in ('A', 'B')])
    b.close()
print('ok')
