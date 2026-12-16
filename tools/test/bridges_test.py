"""Woda i mosty Hollowmere: zrzuty przy 0/+-35 stopni, przejście przez oba mosty. python3 tools/test/bridges_test.py [stary]"""
import os, sys, mimetypes, math
from playwright.sync_api import sync_playwright
ROOT = os.getcwd(); errs = []
OLD = len(sys.argv) > 1
def serve(route):
    path = route.request.url.split('//', 1)[1].split('/', 1)[1].split('?')[0] or 'index.html'
    f = os.path.join(ROOT, path)
    if not os.path.isfile(f): return route.fulfill(status=404, body='')
    ct = 'text/javascript' if f.endswith('.js') else mimetypes.guess_type(f)[0] or 'application/octet-stream'
    route.fulfill(status=200, body=open(f, 'rb').read(), content_type=ct)
with sync_playwright() as p:
    b = p.webkit.launch()
    pg = b.new_page(viewport={'width': 960, 'height': 640})
    pg.route('http://vaeldor.test/**', serve)
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.add_init_script("sessionStorage.setItem('vaeldor.skiptitle','1')")
    pg.goto('http://vaeldor.test/?mapa=hollowmere&nowa=1&czas=%s&pora=wiosna&pogoda=slonce%s' % ('13' if not os.environ.get('NOC') else '22', '&stary=1' if OLD else ''))
    pg.wait_for_function('window.vaeldor && window.vaeldor.time', timeout=90000, polling=300); pg.wait_for_timeout(2500)
    spots = {'wschod': (1224, 608), 'polnoc': (1192, 144)}
    out = os.environ.get('OUT', 'docs/mosty')
    os.makedirs(out, exist_ok=True)
    for name, (x, y) in spots.items():
        for deg in (0, 35, -35):
            pg.evaluate("async ([x, y, deg]) => { const P = window.vaeldor.player; P.x = x; P.y = y; const m = await import('/src/r3d/camtest.js'); m.CAM.yaw = deg * Math.PI / 180; }", [x, y, deg])
            pg.wait_for_timeout(1800)
            pg.screenshot(path=f'{out}/{name}_{deg}{"_stary" if OLD else ""}.png')
    # przejście: bohater idzie klawiszem D przez most
    for name, (x, y) in {'wschod': (1150, 608), 'polnoc': (1130, 144)}.items():
        pg.evaluate("async ([x, y]) => { const P = window.vaeldor.player; P.x = x; P.y = y; const m = await import('/src/r3d/camtest.js'); m.CAM.yaw = 0; }", [x, y]); pg.wait_for_timeout(800)
        pg.keyboard.down('KeyD'); lifts = []
        for i in range(30):
            pg.wait_for_timeout(100)
            lifts.append(pg.evaluate("() => { const P = window.vaeldor.player; return [Math.round(P.x), Math.round(P.y)]; }"))
        pg.keyboard.up('KeyD')
        print(name, 'start', x, 'koniec', lifts[-1][0], 'przeszedl' if lifts[-1][0] > 1280 else 'ZABLOKOWANY')
    b.close()
print(errs[:6] or 'bez bledow')
