"""Pogoda: wszystkie stany w grze (zestawienie), ikona w HUD, klawisz P, zapis stanu ziemi.
python3 tools/test/weather_test.py plik_zestawienia.png"""
import sys, os, mimetypes, io
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
ROOT = os.getcwd(); out = sys.argv[1]; errs = []
def serve(route):
    path = route.request.url.split('//', 1)[1].split('/', 1)[1].split('?')[0] or 'index.html'
    f = os.path.join(ROOT, path)
    if not os.path.isfile(f): return route.fulfill(status=404, body='')
    ct = 'text/javascript' if f.endswith('.js') else mimetypes.guess_type(f)[0] or 'application/octet-stream'
    route.fulfill(status=200, body=open(f, 'rb').read(), content_type=ct)
STATES = ['clear', 'rain', 'storm', 'fog', 'snow', 'blizzard', 'heat', 'windy']
with sync_playwright() as p:
    b = p.webkit.launch(); pg = b.new_page(viewport={'width': 960, 'height': 640}, device_scale_factor=1)
    pg.route('http://vaeldor.test/**', serve)
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.goto('http://vaeldor.test/?nowa=1&mapa=hollowmere&czas=12')
    pg.wait_for_function('window.vaeldor && window.vaeldor.time', timeout=90000, polling=300); pg.wait_for_timeout(2000)
    pg.wait_for_timeout(8000)        # znika napis powitalny
    shots = []
    for s in STATES:
        pg.evaluate("(s) => { const w = window.vaeldor.weather; w.force(s); w._init = false; w.wet = s === 'rain' || s === 'storm' ? 0.9 : 0; w.cover = s === 'snow' || s === 'blizzard' ? 0.6 : 0; w._next = 99; }", s)
        pg.wait_for_timeout(3500)
        if s == 'storm': pg.evaluate("() => { const w = window.vaeldor.weather; w._next = 0; }"); pg.wait_for_timeout(1500)
        img = Image.open(io.BytesIO(pg.screenshot())).convert('RGB').resize((480, 320))
        ImageDraw.Draw(img).rectangle((0, 300, 80, 320), fill=(0, 0, 0)); ImageDraw.Draw(img).text((6, 305), s, fill=(255, 230, 160))
        shots.append(img)
        print(s, pg.evaluate("() => [document.getElementById('hud-sub').textContent, Math.round(window.vaeldor.renderer.lastFps || 0)]"))
    print('zapis:', pg.evaluate("() => window.vaeldor.state().weather"))
    pg.evaluate("() => window.vaeldor.weather.force(null)")
    seen = []
    for _ in range(10):
        pg.keyboard.press('KeyP'); pg.wait_for_timeout(250); seen.append(pg.evaluate("() => window.vaeldor.weather.forced"))
    print('P:', seen)
    b.close()
sheet = Image.new('RGB', (960, 1280))
for i, im in enumerate(shots): sheet.paste(im, (i % 2 * 480, i // 2 * 320))
sheet.save(out)
print('błędy:', errs[:8] or 'brak')
