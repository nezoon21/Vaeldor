# Zrzut gry z perspektywą: python3 shot.py <plik.png> [query]  (headless, page.route)
import sys
from playwright.sync_api import sync_playwright
import serve
out = sys.argv[1]; q = sys.argv[2] if len(sys.argv) > 2 else 'mapa=hollowmere&nowa=1&czas=14'
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width':1280,'height':720})
    serve.attach(pg)
    pg.on('pageerror', lambda e: print('ERR', e)); pg.on('console', lambda m: m.type=='error' and print('CERR', m.text))
    pg.goto(serve.HOST + '/?' + q); pg.wait_for_timeout(5000)
    pg.keyboard.press('Enter'); pg.wait_for_timeout(1500)
    pg.screenshot(path=out); b.close()
