"""Zrzuty do porównania poprawek modeli (dym, skraj mapy, wozy). python3 tools/test/models_ba.py przed|po"""
import os, io, sys, math, mimetypes
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
ROOT = os.getcwd(); errs = []; TAG = sys.argv[1]
def serve(route):
    path = route.request.url.split('//', 1)[1].split('/', 1)[1].split('?')[0] or 'index.html'
    f = os.path.join(ROOT, path)
    if not os.path.isfile(f): return route.fulfill(status=404, body='')
    route.fulfill(status=200, body=open(f, 'rb').read(), content_type='text/javascript' if f.endswith('.js') else mimetypes.guess_type(f)[0] or 'application/octet-stream')
SPOTS = [('dym', 824, 1112, 0), ('kuznia', 1310, 610, -35), ('stodola', 1000, 1330, 20), ('polnoc', 700, 60, 0), ('wozy', 640, 690, 35)]
with sync_playwright() as p:
    b = p.webkit.launch(); pg = b.new_page(viewport={'width': 960, 'height': 640})
    pg.route('http://vaeldor.test/**', serve); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.add_init_script("sessionStorage.setItem('vaeldor.skiptitle','1')")
    pg.goto('http://vaeldor.test/?mapa=hollowmere&nowa=1&czas=12&pogoda=slonce&pora=lato')
    pg.wait_for_function('window.vaeldor && window.vaeldor.time', timeout=90000, polling=300); pg.wait_for_timeout(3000)
    for name, x, y, ang in SPOTS:
        pg.evaluate("async ([x, y, r]) => { const P = window.vaeldor.player; P.x = x; P.y = y; (await import('http://vaeldor.test/src/r3d/camtest.js')).CAM.yaw = r; }", [x, y, math.radians(ang)])
        pg.wait_for_timeout(4500)
        Image.open(io.BytesIO(pg.screenshot())).convert('RGB').save(f'docs/katy/m_{name}_{TAG}.png')
    b.close()
if TAG == 'po':
    s = Image.new('RGB', (1286, 5 * 432), (20, 12, 20))
    for i, (name, *_) in enumerate(SPOTS):
        for j, t in enumerate(('przed', 'po')):
            im = Image.open(f'docs/katy/m_{name}_{t}.png').resize((640, 427), Image.LANCZOS)
            ImageDraw.Draw(im).rectangle((250, 0, 400, 16), fill=(20, 12, 20)); ImageDraw.Draw(im).text((256, 3), f'{t.upper()}: {name}', fill=(246, 230, 170))
            s.paste(im, (j * 646, i * 432))
    s.save('docs/modele_przed_po.png')
print(errs[:6] or 'bez bledow')
