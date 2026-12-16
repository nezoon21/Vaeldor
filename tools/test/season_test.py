"""Pory roku: cztery pory w tym samym miejscu + przejście, zestawienie.
python3 tools/test/season_test.py plik.png [x y]"""
import sys, os, mimetypes, io
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
ROOT = os.getcwd(); out = sys.argv[1]; errs = []
X, Y = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (452, 420)
def serve(route):
    path = route.request.url.split('//', 1)[1].split('/', 1)[1].split('?')[0] or 'index.html'
    f = os.path.join(ROOT, path)
    if not os.path.isfile(f): return route.fulfill(status=404, body='')
    ct = 'text/javascript' if f.endswith('.js') else mimetypes.guess_type(f)[0] or 'application/octet-stream'
    route.fulfill(status=200, body=open(f, 'rb').read(), content_type=ct)
with sync_playwright() as p:
    b = p.webkit.launch(); pg = b.new_page(viewport={'width': 960, 'height': 640}, device_scale_factor=1)
    pg.route('http://vaeldor.test/**', serve)
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.goto('http://vaeldor.test/?nowa=1&mapa=hollowmere&czas=12&pogoda=clear')
    pg.wait_for_function('window.vaeldor && window.vaeldor.time', timeout=90000, polling=300); pg.wait_for_timeout(9000)
    pg.evaluate("([x, y]) => { const v = window.vaeldor; v.player.x = x; v.player.y = y; v.renderer.dist = 19; }", [X, Y])
    pg.evaluate("() => { const w = window.vaeldor.weather; w.wet = 0; w.cover = 0; }")
    shots = []
    for name in ['wiosna', 'lato', 'jesien', 'zima']:
        if name != 'wiosna': pg.keyboard.press('Shift+KeyP')
        else: pg.keyboard.press('Shift+KeyP')
        pg.wait_for_timeout(3500)
        pg.evaluate("() => { window.vaeldor.time.minutes = 720; }"); pg.wait_for_timeout(800)
        img = Image.open(io.BytesIO(pg.screenshot())).convert('RGB').resize((480, 320))
        ImageDraw.Draw(img).rectangle((0, 300, 80, 320), fill=(0, 0, 0)); ImageDraw.Draw(img).text((6, 305), name, fill=(255, 230, 160))
        shots.append(img)
    pg.keyboard.press('Shift+KeyP'); pg.wait_for_timeout(1500)
    # przejście jesień -> zima w kalendarzu (dzień 79 = ok. 26 Listopadnika) i długość dnia
    pg.evaluate("() => { window.vaeldor.time.day = 79; }"); pg.wait_for_timeout(2500)
    pg.screenshot(path=out.replace('.png', '_przejscie.png'))
    print('noc o 18:00 zimą / latem:', pg.evaluate("() => { const t = window.vaeldor.time; t.minutes = 1080; const r = [-1, 1].map((s) => { t.sunForce = s; return Math.round(t.darkness() * 100) / 100; }); t.sunForce = undefined; return r; }"))
    b.close()
sheet = Image.new('RGB', (960, 640))
for i, im in enumerate(shots): sheet.paste(im, (i % 2 * 480, i // 2 * 320))
sheet.save(out)
print('błędy:', errs[:8] or 'brak')
