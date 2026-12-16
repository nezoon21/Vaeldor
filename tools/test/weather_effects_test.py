"""Wpływ pogody: NPC chowają się i wracają, zwierzęta i przechodnie, poślizg.
python3 tools/test/weather_effects_test.py"""
import sys, os, mimetypes
from playwright.sync_api import sync_playwright
ROOT = os.getcwd(); errs = []
def serve(route):
    path = route.request.url.split('//', 1)[1].split('/', 1)[1].split('?')[0] or 'index.html'
    f = os.path.join(ROOT, path)
    if not os.path.isfile(f): return route.fulfill(status=404, body='')
    ct = 'text/javascript' if f.endswith('.js') else mimetypes.guess_type(f)[0] or 'application/octet-stream'
    route.fulfill(status=200, body=open(f, 'rb').read(), content_type=ct)
STATE = """() => { const v = window.vaeldor; return { ...Object.fromEntries(v.npcs.filter((n) => ['farmer','forester','guard','beggar','traveler','wanderess'].includes(n.id)).map((n) => [n.id, n.mapId])),
  przechodnie: v.crowd.walkers.length, zwierzeta: v.fauna.list.length }; }"""
with sync_playwright() as p:
    b = p.webkit.launch(); pg = b.new_page(viewport={'width': 640, 'height': 420})
    pg.route('http://vaeldor.test/**', serve)
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.goto('http://vaeldor.test/?nowa=1&mapa=hollowmere&czas=10&pogoda=clear')
    pg.wait_for_function('window.vaeldor && window.vaeldor.time', timeout=90000, polling=300); pg.wait_for_timeout(4000)
    for wx in ['clear', 'rain', 'storm', 'clear']:
        pg.evaluate("(w) => { const v = window.vaeldor; v.weather.force(w); v.weather._init = false; v.time.minutes = 600; }", wx)
        pg.wait_for_timeout(3000); print(wx, pg.evaluate(STATE))
    # poślizg: sprint drogą, puszczenie klawiszy, ile px jeszcze niesie
    for wet in [0, 1]:
        pg.evaluate("(wet) => { const v = window.vaeldor, P = v.player; v.weather.force(wet ? 'rain' : 'clear'); v.weather._init = false; v.weather.wet = wet; P.x = 250; P.y = 612; }", wet)
        pg.wait_for_timeout(800)
        pg.keyboard.down('ShiftLeft'); pg.keyboard.down('KeyD'); pg.wait_for_timeout(1500)
        pg.keyboard.up('KeyD'); x0 = pg.evaluate('window.vaeldor.player.x'); pg.keyboard.up('ShiftLeft'); pg.wait_for_timeout(1200)
        print('mokro' if wet else 'sucho', 'poślizg px:', round(pg.evaluate('window.vaeldor.player.x') - x0, 1), 'slippery:', pg.evaluate('window.vaeldor.player.slippery'))
    b.close()
print('błędy:', errs[:8] or 'brak')
