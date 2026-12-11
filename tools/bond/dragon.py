# Warianty smoka obok siebie: python3 tools/bond/dragon.py -> concept/wiez/smok_warianty.png
import sys, os, base64
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'persp'))
import serve
from playwright.sync_api import sync_playwright
OUT = os.path.join(serve.ROOT, 'concept', 'wiez')
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 800, 'height': 400})
    serve.attach(pg); pg.on('pageerror', lambda e: print('ERR', e))
    pg.route(serve.HOST + '/t.html', lambda r: r.fulfill(body='<body style="margin:0;background:#2a2450"><canvas id=c></canvas>', content_type='text/html'))
    pg.goto(serve.HOST + '/t.html')
    url = pg.evaluate("""async () => {
      const m = await import('/src/ui/beasts.js'); const n = m.VARIANTS.healer.length, S = 5, w = m.BW * S, h = m.BH * S;
      const c = document.getElementById('c'); c.width = w * n; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.fillStyle = '#26204a'; x.fillRect(0, 0, c.width, c.height);
      for (let v = 0; v < n; v++) { x.drawImage(m.beastArt('healer', 0, v).full, v * w, 0, w, h); } return c.toDataURL(); }""")
    open(os.path.join(OUT, 'smok_warianty.png'), 'wb').write(base64.b64decode(url.split(',')[1])); b.close()
