# Obecne bestie w skali 1:1 (do porównania): python3 tools/bond/obecne.py
import sys, os, base64
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'persp'))
import serve
from playwright.sync_api import sync_playwright
OUT = os.path.join(serve.ROOT, 'concept', 'wiez')
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 400, 'height': 300})
    serve.attach(pg); pg.on('pageerror', lambda e: print('ERR', e))
    pg.route(serve.HOST + '/t.html', lambda r: r.fulfill(body='<body><canvas id=c></canvas>', content_type='text/html'))
    pg.goto(serve.HOST + '/t.html')
    for id in ('predator', 'scout'):
        url = pg.evaluate("""async (id) => { const m = await import('/src/ui/beasts.js'); const a = m.beastArt(id, 0), c = document.getElementById('c'); c.width = m.BW; c.height = m.BH;
          const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.drawImage(a.full, 0, 0); x.fillStyle = a.eyeCol; for (const [ex, ey] of a.eyes) x.fillRect(ex, ey, 2, 2); return c.toDataURL(); }""", id)
        open(os.path.join(OUT, f'obecne_{id}.png'), 'wb').write(base64.b64decode(url.split(',')[1]))
    b.close()
