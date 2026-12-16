"""Nowe modele przy kątach kamery 0, ±20, ±35: sznury i lampiony, girlandy, wieńce, ognisko, kramy.
python3 tools/test/festival_angles.py plik.png scena[,scena]  (scena: latarnie, przesilenie, kramy)"""
import sys, os, io, math, mimetypes
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
ROOT = os.getcwd(); out = sys.argv[1]; errs = []
def serve(route):
    path = route.request.url.split('//', 1)[1].split('/', 1)[1].split('?')[0] or 'index.html'
    f = os.path.join(ROOT, path)
    if not os.path.isfile(f): return route.fulfill(status=404, body='')
    ct = 'text/javascript' if f.endswith('.js') else mimetypes.guess_type(f)[0] or 'application/octet-stream'
    route.fulfill(status=200, body=open(f, 'rb').read(), content_type=ct)
# scena: (parametry adresu, dzień albo None, [(nazwa miejsca, x, y)])
SCENES = {'latarnie': ('czas=21&swieto=latarnie', None, [('rynek', 650, 625), ('przed szyldem', 830, 625), ('rzad latarni', 250, 625)]),
          'przesilenie': ('czas=21&swieto=przesilenie&pora=zima', None, [('ognisko', 684, 620), ('przed szyldem', 830, 625)]),
          'dozynki': ('czas=12&swieto=dozynki', None, [('rynek', 660, 630), ('zachod', 540, 640), ('wschod', 820, 650)]),
          'odwilz': ('czas=20&swieto=odwilz&pora=wiosna', None, [('rynek', 684, 640), ('strumien', 1185, 660), ('zachod', 540, 640)]),
          'kowale': ('czas=12&swieto=kowale', None, [('rynek', 684, 640), ('zachod', 545, 640), ('wschod', 830, 650)]),
          'kramy': ('czas=12', 3, [('rynek', 650, 630), ('wschod', 860, 640)])}
ANGLES = [-35, -20, 0, 20, 35]
rows = []
with sync_playwright() as p:
    b = p.webkit.launch()
    for name in sys.argv[2].split(','):
        query, day, places = SCENES[name]
        pg = b.new_page(viewport={'width': 960, 'height': 640})
        pg.route('http://vaeldor.test/**', serve)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'walidator' not in m.text else None)
        pg.add_init_script("sessionStorage.setItem('vaeldor.skiptitle','1')")
        pg.goto(f'http://vaeldor.test/?mapa=hollowmere&nowa=1&pogoda=slonce&{query}')
        pg.wait_for_function('window.vaeldor && window.vaeldor.time', timeout=90000, polling=300); pg.wait_for_timeout(2500)
        if day: pg.evaluate("(d) => { window.vaeldor.time.day = d; }", day)
        for label, x, y in places:
            pg.evaluate("([x, y]) => { const P = window.vaeldor.player; P.x = x; P.y = y; }", [x, y]); pg.wait_for_timeout(3500)
            row = []
            for a in ANGLES:
                pg.evaluate("async (r) => { const m = await import('http://vaeldor.test/src/r3d/camtest.js'); m.CAM.yaw = r; }", math.radians(a)); pg.wait_for_timeout(1800)
                im = Image.open(io.BytesIO(pg.screenshot())).convert('RGB').crop((0, 90, 960, 520)).resize((384, 172), Image.LANCZOS)
                ImageDraw.Draw(im).rectangle((0, 156, 130, 172), fill=(0, 0, 0)); ImageDraw.Draw(im).text((4, 158), f'{label} {a:+d}', fill=(255, 230, 160))
                row.append(im)
            rows.append(row)
        pg.close()
    b.close()
sheet = Image.new('RGB', (384 * len(ANGLES) + 8, 176 * len(rows)), (20, 12, 20))
for j, row in enumerate(rows):
    for i, im in enumerate(row): sheet.paste(im, (i * 386, j * 176))
sheet.save(out)
print(errs[:6] or 'bez bledow')
