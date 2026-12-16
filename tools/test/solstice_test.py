"""Przesilenie.
python3 tools/test/festival_test.py katalog_zrzutow"""
import sys, os, mimetypes
from playwright.sync_api import sync_playwright
ROOT = os.getcwd(); out = sys.argv[1]; errs = []
def serve(route):
    path = route.request.url.split('//', 1)[1].split('/', 1)[1].split('?')[0] or 'index.html'
    f = os.path.join(ROOT, path)
    if not os.path.isfile(f): return route.fulfill(status=404, body='')
    ct = 'text/javascript' if f.endswith('.js') else mimetypes.guess_type(f)[0] or 'application/octet-stream'
    route.fulfill(status=200, body=open(f, 'rb').read(), content_type=ct)
def ready(pg):
    pg.wait_for_function('window.vaeldor && window.vaeldor.time', timeout=90000, polling=300); pg.wait_for_timeout(3000)
ST = """() => { const v = window.vaeldor; return { npc: v.npcs.filter((n) => n.def.festival).map((n) => [n.id, n.mapId, Math.round(n.x), Math.round(n.y), n.def.festival.at && !v.world.collision.wallAt?.(n.x, n.y)]), przechodnie: v.crowd.walkers.length, fps: Math.round(v.renderer.lastFps || 0), czyny: (v.flags.char.feats || []).map((f) => f.id) }; }"""
with sync_playwright() as p:
    b = p.webkit.launch(); pg = b.new_page(viewport={'width': 960, 'height': 640})
    pg.route('http://vaeldor.test/**', serve)
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'walidator' not in m.text else None)
    pg.add_init_script("sessionStorage.setItem('vaeldor.skiptitle','1')")
    pg.goto('http://vaeldor.test/?mapa=hollowmere&nowa=1&czas=21&pora=zima&pogoda=slonce'); ready(pg)
    pg.evaluate("() => { window.vaeldor.player.x = 660; window.vaeldor.player.y = 625; }"); pg.wait_for_timeout(4000)
    print('zwykła noc', pg.evaluate(ST)); pg.screenshot(path=out + '/przed.png')
    for i in range(2):
        pg.keyboard.down('ShiftLeft'); pg.keyboard.press('KeyN'); pg.keyboard.up('ShiftLeft'); pg.wait_for_timeout(1200)
    pg.evaluate("window.vaeldor.weather.force('clear')"); pg.wait_for_timeout(8000)
    print('święto', pg.evaluate(ST)); pg.screenshot(path=out + '/po.png')
    pg.evaluate("() => { window.vaeldor.player.x = 684; window.vaeldor.player.y = 604; }"); pg.wait_for_timeout(1500)
    pg.keyboard.down('KeyE'); pg.wait_for_timeout(500); pg.keyboard.up('KeyE'); pg.wait_for_timeout(5000)
    print('po lampionie', pg.evaluate(ST)); pg.screenshot(path=out + '/lampion.png')
    print('kolizja ogniska z trasami/bryłami:', pg.evaluate("""async () => { const v = window.vaeldor, M = await import('http://vaeldor.test/src/world/festival.js'); const t = { x: M.TABLE[0] - 20, y: M.TABLE[1] - 12, w: 40, h: 12 }; return v.world.objects.filter((o) => { const r = o.baseRect(); return r && r.x < t.x + t.w && t.x < r.x + r.w && r.y < t.y + t.h && t.y < r.y + r.h; }).map((o) => o.def.name); }"""))
    pg.evaluate("window.vaeldor.weather.force('blizzard')"); pg.wait_for_timeout(8000); print('śnieżyca', pg.evaluate(ST)); pg.screenshot(path=out + '/zamiec.png')
    b.close()
print(errs or 'bez bledow')
