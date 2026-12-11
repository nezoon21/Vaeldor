# Arkusz klatek ruchu bestii: python3 tools/bond/anim.py [id ...] -> concept/wiez/anim_<id>.png (wiersze: idle 4, chód 6, bieg 6)
import sys, os, base64
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'persp'))
import serve
from playwright.sync_api import sync_playwright
ids = sys.argv[1:] or ['predator', 'guardian', 'scout', 'trickster', 'seeker']
OUT = os.path.join(serve.ROOT, 'concept', 'wiez'); S = int(os.environ.get('S', 2))
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 800, 'height': 400})
    serve.attach(pg); pg.on('pageerror', lambda e: print('ERR', e)); pg.on('console', lambda m: m.type == 'error' and print('CON', m.text))
    pg.route(serve.HOST + '/t.html', lambda r: r.fulfill(body='<body style="margin:0"><canvas id=c></canvas>', content_type='text/html'))
    pg.goto(serve.HOST + '/t.html')
    for bid in ids:
        url = pg.evaluate("""async ([id, S]) => {
          const m = await import('/src/ui/beasts.js'); const c = document.getElementById('c'); const w = m.BW * S, h = m.BH * S;
          c.width = w * 6; c.height = h * 3; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.fillStyle = '#2a2450'; x.fillRect(0, 0, c.width, c.height);
          ['idle', 'walk', 'run'].forEach((mode, r) => { for (let f = 0; f < m.ANIM_FRAMES[mode]; f++) { const a = m.beastArt(id, f, 0, mode); x.drawImage(a.full, f * w, r * h, w, h); x.fillStyle = a.eyeCol; for (const [ex, ey] of a.eyes) x.fillRect(f * w + ex * S, r * h + ey * S, 2 * S, 2 * S); } });
          return c.toDataURL(); }""", [bid, S])
        open(os.path.join(OUT, f'anim_{bid}.png'), 'wb').write(base64.b64decode(url.split(',')[1]))
    b.close()
