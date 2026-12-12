"""Porównanie piór kruka (teraz / A / B): concept/miecz/piora_AB.gif. python3 tools/art/feather_concepts.py [klatka.png]"""
import base64, io, os, sys
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'tools', 'art'))
import hero as HR


def serve(route):
    path = route.request.url.split('//', 1)[1].split('/', 1)[1]
    if path == 'p.html':
        return route.fulfill(status=200, content_type='text/html', body='<meta charset="utf-8"><script type="module" src="/concept/miecz/piora.js"></script>')
    f = os.path.join(ROOT, path)
    if not os.path.isfile(f):
        return route.fulfill(status=404, body='')
    route.fulfill(status=200, body=open(f, 'rb').read(), content_type='text/javascript')


buf = io.BytesIO()
Image.fromarray(HR.pose('right', 'idle', 0)).save(buf, 'PNG')
errs = []
with sync_playwright() as p:
    br = p.chromium.launch()
    pg = br.new_page()
    pg.route('http://vaeldor.test/**', serve)
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('http://vaeldor.test/p.html')
    pg.wait_for_function('window.ready', timeout=20000)
    pg.evaluate('(s) => window.load(s)', 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode())
    frames = [Image.open(io.BytesIO(base64.b64decode(pg.evaluate('(t) => window.frame(t)', t).split(',')[1]))).convert('RGB') for t in range(3000, 9400, 50)]
    br.close()
pal = frames[10].quantize(255, dither=Image.Dither.NONE)
q = [f.quantize(palette=pal, dither=Image.Dither.NONE) for f in frames]
out = os.path.join(ROOT, 'concept', 'miecz', 'piora_AB.gif')
q[0].save(out, save_all=True, append_images=q[1:], duration=50, loop=0, optimize=True)
if len(sys.argv) > 1:
    w, h = frames[0].size
    s = Image.new('RGB', (w, h * 3))
    for i, k in enumerate((0, 37, 80)):
        s.paste(frames[k], (0, i * h))
    s.save(sys.argv[1])
print(os.path.getsize(out) // 1024, 'kB; bledy:', errs or 'brak')
