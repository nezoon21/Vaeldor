"""Targ farmerów, Dzień Łowców, przeciąganie liny, czapki: zrzuty i sprawdzenie nagród. python3 tools/test/fairs_test.py"""
import os, io, math, mimetypes
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
ROOT = os.getcwd(); errs = []
def serve(route):
    path = route.request.url.split('//', 1)[1].split('/', 1)[1].split('?')[0] or 'index.html'
    f = os.path.join(ROOT, path)
    if not os.path.isfile(f): return route.fulfill(status=404, body='')
    route.fulfill(status=200, body=open(f, 'rb').read(), content_type='text/javascript' if f.endswith('.js') else mimetypes.guess_type(f)[0] or 'application/octet-stream')
shot = lambda pg: Image.open(io.BytesIO(pg.screenshot())).convert('RGB')
def at(pg, x, y, ms=2500): pg.evaluate("([x, y]) => { const P = window.vaeldor.player; P.x = x; P.y = y; }", [x, y]); pg.wait_for_timeout(ms)
def angles(pg, name):
    cells = []
    for a in (-35, 0, 35):
        pg.evaluate("async (r) => { const m = await import('http://vaeldor.test/src/r3d/camtest.js'); m.CAM.yaw = r; }", math.radians(a)); pg.wait_for_timeout(1500)
        im = shot(pg).crop((0, 90, 960, 520)).resize((640, 287), Image.LANCZOS); ImageDraw.Draw(im).text((4, 270), f'{name} {a:+d}', fill=(255, 230, 160)); cells.append(im)
    pg.evaluate("async () => { (await import('http://vaeldor.test/src/r3d/camtest.js')).CAM.yaw = 0; }")
    s = Image.new('RGB', (1924, 287), (20, 12, 20))
    for i, im in enumerate(cells): s.paste(im, (i * 642, 0))
    return s
with sync_playwright() as p:
    b = p.webkit.launch(); rows = []
    for q, name in (('swieto=targ', 'targ'), ('swieto=lowy', 'lowy'), ('swieto=dozynki', 'dozynki')):
        pg = b.new_page(viewport={'width': 960, 'height': 640})
        pg.route('http://vaeldor.test/**', serve); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.add_init_script("sessionStorage.setItem('vaeldor.skiptitle','1')")
        pg.goto(f'http://vaeldor.test/?mapa=hollowmere&nowa=1&czas=12&pogoda=slonce&{q}')
        pg.wait_for_function('window.vaeldor && window.vaeldor.time', timeout=90000, polling=300); pg.wait_for_timeout(2500)
        at(pg, 684, 650, 3500); rows.append(angles(pg, name)); shot(pg).save(f'docs/katy/{name}.png')
        if name == 'targ':
            at(pg, 684, 610); pg.keyboard.press('KeyE'); pg.wait_for_timeout(1200); shot(pg).save('docs/katy/targ_konkurs.png')
        if name == 'lowy':
            blocked = pg.evaluate("async () => { const F = await import('http://vaeldor.test/src/world/fairs.js'); const O = await import('http://vaeldor.test/src/engine/objects.js'); const w = window.vaeldor.world; return w ? F.TRACKS.map(([x, y]) => !!w.collision.hit(O.rect(x - 5, y - 5, 10, 5))) : 'brak window.vaeldor.world'; }")
            print('tropy zablokowane', blocked)
            for i, (x, y) in enumerate(((1340, 884), (168, 900), (712, 1152))):
                at(pg, x, y + 26, 2000)
                if i == 0: shot(pg).save('docs/katy/lowy_trop.png')
                at(pg, x, y, 1200)
                pg.keyboard.press('KeyE'); pg.wait_for_timeout(900)
        if name == 'dozynki':
            at(pg, 640, 724); pg.keyboard.press('KeyE'); pg.wait_for_timeout(600)
            for i in range(45): pg.keyboard.press('KeyE'); pg.wait_for_timeout(130)
            shot(pg).save('docs/katy/dozynki_lina.png'); pg.wait_for_timeout(2500)
        print(name, pg.evaluate("() => { const f = window.vaeldor.flags; return [f.farmfairYear, f.huntYear, f.tugYear, f.inv.items.fair_ribbon, f.inv.items.hunter_fang]; }"))
        pg.close()
    b.close()
s = Image.new('RGB', (1924, 871), (20, 12, 20))
for i, r in enumerate(rows): s.paste(r, (0, i * 292))
s.save('docs/katy_targi.png')
print(errs[:6] or 'bez bledow')
