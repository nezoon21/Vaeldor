"""Turniej: przed/po, pięć strzałów, kąty, burza. python3 tools/test/archery_test.py"""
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
with sync_playwright() as p:
    b = p.webkit.launch()
    def open_(q):
        pg = b.new_page(viewport={'width': 960, 'height': 640})
        pg.route('http://vaeldor.test/**', serve)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.add_init_script("sessionStorage.setItem('vaeldor.skiptitle','1')")
        pg.goto(f'http://vaeldor.test/?mapa=hollowmere&nowa=1&czas=12&pora=wiosna&{q}')
        pg.wait_for_function('window.vaeldor && window.vaeldor.time', timeout=90000, polling=300); pg.wait_for_timeout(2500)
        pg.evaluate("() => { const P = window.vaeldor.player; P.x = 684; P.y = 668; }"); pg.wait_for_timeout(3500)
        return pg
    a = open_('pogoda=slonce'); before = shot(a); a.close()
    pg = open_('pogoda=slonce&swieto=turniej'); after = shot(pg)
    pg.keyboard.press('KeyE'); pg.wait_for_timeout(1200); shot(pg).save('docs/katy/turniej_celowanie.png')
    for i in range(6): pg.keyboard.press('KeyE'); pg.wait_for_timeout(1400)
    shot(pg).save('docs/katy/turniej_wynik.png')
    print('rok', pg.evaluate("() => window.vaeldor.flags.archeryYear"))
    cells = []
    for ang in (-35, -20, 0, 20, 35):
        pg.evaluate("async (r) => { const m = await import('http://vaeldor.test/src/r3d/camtest.js'); m.CAM.yaw = r; }", math.radians(ang)); pg.wait_for_timeout(1500)
        im = shot(pg).crop((0, 90, 960, 520)).resize((480, 215), Image.LANCZOS); ImageDraw.Draw(im).text((4, 200), f'{ang:+d}', fill=(255, 230, 160)); cells.append(im)
    sheet = Image.new('RGB', (1446, 434), (20, 12, 20))
    for i, im in enumerate(cells): sheet.paste(im, ((i % 3) * 482, (i // 3) * 219))
    sheet.save('docs/katy_turniej.png'); pg.close()
    s = open_('pogoda=burza&swieto=turniej'); shot(s).save('docs/katy/turniej_burza.png'); s.close()
    b.close()
w, h = before.size
c = Image.new('RGB', (w, h * 2 + 10), (20, 12, 20))
for i, (im, label) in enumerate(((before, 'PRZED: wiosenny dzien'), (after, 'PO: Turniej'))):
    y = i * (h + 10); c.paste(im, (0, y)); d = ImageDraw.Draw(c); d.rectangle((420, y, 560, y + 18), fill=(20, 12, 20)); d.text((428, y + 4), label, fill=(246, 230, 170))
c.save('docs/turniej_przed_po.png')
print(errs[:6] or 'bez bledow')
