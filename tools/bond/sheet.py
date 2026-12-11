# Arkusz bestii z kreatora: python3 tools/bond/sheet.py -> concept/wiez/bestie.png
import sys, os, base64
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'persp'))
import serve
from playwright.sync_api import sync_playwright
OUT = os.path.join(serve.ROOT, 'concept', 'wiez'); os.makedirs(OUT, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 900, 'height': 400})
    serve.attach(pg); pg.on('pageerror', lambda e: print('ERR', e))
    pg.route(serve.HOST + '/t.html', lambda r: r.fulfill(body='<body style="margin:0;background:#1a1530"><canvas id=c></canvas>', content_type='text/html'))
    pg.goto(serve.HOST + '/t.html')
    url = pg.evaluate("""async () => {
      const m = await import('/src/ui/beasts.js'); const ids = Object.keys(m.BEASTS); const S = 16;
      const c = document.getElementById('c'); c.width = ids.length * m.BW * S / 2 * 1; c.height = m.BH * S * 2; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
      const w = m.BW * S / 2; c.width = ids.length * w; x.imageSmoothingEnabled = false;
      ids.forEach((id, i) => { const a = m.beastArt(id); x.drawImage(a.full, i*w, 0, w, m.BH*S/2*1); x.drawImage(a.sil, i*w, m.BH*S/2, w, m.BH*S/2); });
      return c.toDataURL(); }""")
    open(os.path.join(OUT, 'bestie.png'), 'wb').write(base64.b64decode(url.split(',')[1])); b.close()
