"""Jarmark Kowali: przed/po, wystawa bez i z metalem, burza. python3 tools/test/fair_test.py"""
import os, io, mimetypes
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
ROOT = os.getcwd(); errs = []
def serve(route):
    path = route.request.url.split('//', 1)[1].split('/', 1)[1].split('?')[0] or 'index.html'
    f = os.path.join(ROOT, path)
    if not os.path.isfile(f): return route.fulfill(status=404, body='')
    ct = 'text/javascript' if f.endswith('.js') else mimetypes.guess_type(f)[0] or 'application/octet-stream'
    route.fulfill(status=200, body=open(f, 'rb').read(), content_type=ct)
with sync_playwright() as p:
    b = p.webkit.launch()
    def open_(q):
        pg = b.new_page(viewport={'width': 960, 'height': 640})
        pg.route('http://vaeldor.test/**', serve)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.add_init_script("sessionStorage.setItem('vaeldor.skiptitle','1')")
        pg.goto(f'http://vaeldor.test/?mapa=hollowmere&nowa=1&czas=12&pora=lato&{q}')
        pg.wait_for_function('window.vaeldor && window.vaeldor.time', timeout=90000, polling=300); pg.wait_for_timeout(2500)
        pg.evaluate("() => { const P = window.vaeldor.player; P.x = 684; P.y = 640; }"); pg.wait_for_timeout(3000)
        return pg
    shots = []
    for q in ('pogoda=slonce', 'pogoda=slonce&swieto=kowale'):
        pg = open_(q)
        if 'swieto' in q:
            shots_po = Image.open(io.BytesIO(pg.screenshot())).convert('RGB')
            pg.evaluate("() => { const P = window.vaeldor.player; P.x = 736; P.y = 600; const i = window.vaeldor.flags.inv; if (i) for (const k of ['iron_ingot', 'iron_ore', 'copper_ore']) { if (i.items) delete i.items[k]; else delete i[k]; } }"); pg.wait_for_timeout(2000)
            pg.keyboard.press('KeyE'); pg.wait_for_timeout(1500); pg.screenshot(path='docs/katy/kowale_bez_metalu.png')
            pg.evaluate("async () => { const e = await import('http://vaeldor.test/src/world/economy.js'); e.addItem(e.ensureInv(window.vaeldor.flags), 'iron_ingot', 1); }")
            pg.keyboard.press('KeyE'); pg.wait_for_timeout(1500); pg.screenshot(path='docs/katy/kowale_wystawa.png')
            print('po darze', pg.evaluate("() => { const v = window.vaeldor, f = v.flags || v.save?.flags; return f ? [f.smithsYear, Object.keys(f.feats || {})] : 'brak dostępu do flags'; }"))
        shots.append(shots_po if 'swieto' in q else Image.open(io.BytesIO(pg.screenshot())).convert('RGB')); pg.close()
    pg = open_('pogoda=burza&swieto=kowale'); pg.screenshot(path='docs/katy/kowale_burza.png'); pg.close()
    b.close()
w, h = shots[0].size
c = Image.new('RGB', (w, h * 2 + 10), (20, 12, 20))
for i, (im, label) in enumerate(zip(shots, ('PRZED: letni dzien', 'PO: Jarmark Kowali'))):
    y = i * (h + 10); c.paste(im, (0, y)); d = ImageDraw.Draw(c); d.rectangle((420, y, 560, y + 18), fill=(20, 12, 20)); d.text((428, y + 4), label, fill=(246, 230, 170))
c.save('docs/jarmark_przed_po.png')
print(errs[:6] or 'bez bledow')
