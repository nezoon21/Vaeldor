"""Przegląd modeli przy kątach kamery 0, ±20, ±35: po jednym zestawieniu na kategorię w docs/katy/.
python3 tools/test/model_angles.py [kategoria[,kategoria]]   (bez argumentu: wszystkie)"""
import sys, os, io, math, mimetypes
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
ROOT = os.getcwd(); errs = []; os.makedirs('docs/katy', exist_ok=True)
def serve(route):
    path = route.request.url.split('//', 1)[1].split('/', 1)[1].split('?')[0] or 'index.html'
    f = os.path.join(ROOT, path)
    if not os.path.isfile(f): return route.fulfill(status=404, body='')
    ct = 'text/javascript' if f.endswith('.js') else mimetypes.guess_type(f)[0] or 'application/octet-stream'
    route.fulfill(status=200, body=open(f, 'rb').read(), content_type=ct)
def out(*p): return [('hollowmere', *q) for q in p]
def room(*m): return [(n, n.replace('_interior', ''), None, None) for n in m]
CATS = {'domy': out(('tawerna', 458, 600), ('sklep i kuznia', 830, 610), ('kuznia', 1310, 610), ('domy', 380, 400), ('straznica', 990, 820), ('farma', 824, 1210)),
        'latarnie': out(('rzad', 450, 410), ('pochodnie', 240, 610)),
        'ploty': out(('zagrody', 976, 1150), ('obora', 1020, 1290), ('zagroda zach', 400, 1140)),
        'mury': out(('brama zach', 230, 610), ('brama wsch', 1110, 610), ('brama pln', 640, 220), ('brama pld', 640, 1000), ('naroznik', 240, 220)),
        'drzewa': out(('las', 455, 990), ('polnoc', 200, 110), ('wschod', 1290, 900)),
        'rekwizyty': out(('studnia', 712, 610), ('wozy', 640, 690), ('beczki', 540, 600), ('szyld', 690, 110)),
        'postacie': out(('rynek', 660, 630), ('zwierzeta', 1060, 1140)),
        'wnetrza': room('tavern_interior', 'tavern_hall', 'tavern_room'),
        'wnetrza2': room('shop_interior', 'forge_interior', 'farm_interior'),
        'wnetrza3': room('guard_interior', 'guard_jail', 'forester_interior', 'fence_cellar')}
ANGLES = [-35, -20, 0, 20, 35]
W, H = 400, 215
with sync_playwright() as p:
    b = p.webkit.launch()
    pg = b.new_page(viewport={'width': 960, 'height': 640})
    pg.route('http://vaeldor.test/**', serve)
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.add_init_script("sessionStorage.setItem('vaeldor.skiptitle','1')")
    loaded = None
    for cat in (sys.argv[1].split(',') if len(sys.argv) > 1 else CATS):
        rows = []
        for mapa, label, x, y in CATS[cat]:
            if mapa != loaded:
                pg.goto(f'http://vaeldor.test/?mapa={mapa}&nowa=1&pogoda=slonce&czas=12&pora=lato')
                pg.wait_for_function('window.vaeldor && window.vaeldor.time', timeout=90000, polling=300); pg.wait_for_timeout(2500); loaded = mapa
            if x is not None:
                pg.evaluate("([x, y]) => { const P = window.vaeldor.player; P.x = x; P.y = y; }", [x, y]); pg.wait_for_timeout(2500)
            row = []
            for a in ANGLES:
                pg.evaluate("async (r) => { const m = await import('http://vaeldor.test/src/r3d/camtest.js'); m.CAM.yaw = r; }", math.radians(a)); pg.wait_for_timeout(1500)
                im = Image.open(io.BytesIO(pg.screenshot())).convert('RGB').crop((0, 90, 960, 606)).resize((W, H), Image.LANCZOS)
                d = ImageDraw.Draw(im); d.rectangle((0, H - 16, 140, H), fill=(0, 0, 0)); d.text((4, H - 14), f'{label} {a:+d}', fill=(255, 230, 160))
                row.append(im)
            rows.append(row)
        sheet = Image.new('RGB', ((W + 2) * len(ANGLES), (H + 4) * len(rows)), (20, 12, 20))
        for j, row in enumerate(rows):
            for i, im in enumerate(row): sheet.paste(im, (i * (W + 2), j * (H + 4)))
        sheet.save(f'docs/katy/{cat}.png'); print(cat, 'ok', flush=True)
    b.close()
print(errs[:6] or 'bez bledow')
