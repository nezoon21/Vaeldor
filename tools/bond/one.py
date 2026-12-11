# Jedna bestia z bliska (pełny kolor i sylweta, 4 klatki): python3 tools/bond/one.py predator [skala] -> concept/wiez/one_<id>.png
import sys, os, base64
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'persp'))
import serve
from playwright.sync_api import sync_playwright
bid = sys.argv[1]; S = int(sys.argv[2]) if len(sys.argv) > 2 else 5
OUT = os.path.join(serve.ROOT, 'concept', 'wiez')
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 800, 'height': 400})
    serve.attach(pg); pg.on('pageerror', lambda e: print('ERR', e))
    pg.route(serve.HOST + '/t.html', lambda r: r.fulfill(body='<body style="margin:0;background:#2a2450"><canvas id=c></canvas>', content_type='text/html'))
    pg.goto(serve.HOST + '/t.html')
    url = pg.evaluate("""async ([id, S]) => {
      const m = await import('/src/ui/beasts.js'); const c = document.getElementById('c'); const w = m.BW * S, h = m.BH * S;
      c.width = w * 2; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.fillStyle = '#2a2450'; x.fillRect(0, 0, c.width, c.height);
      const a = m.beastArt(id, 0), a2 = m.beastArt(id, 2); x.drawImage(a.full, 0, 0, w, h); x.drawImage(a2.sil, w, 0, w, h);
      x.fillStyle = a.eyeCol; for (const [ex, ey] of a.eyes) x.fillRect(ex * S, ey * S, 2 * S, 2 * S);
      return c.toDataURL(); }""", [bid, S])
    open(os.path.join(OUT, f'one_{bid}.png'), 'wb').write(base64.b64decode(url.split(',')[1])); b.close()
