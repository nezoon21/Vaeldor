# Test towarzysza w grze: python3 tools/bond/companion.py [arch] -> concept/wiez/companion_<arch>.png (stoi, idzie, biegnie)
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'persp'))
import serve
from playwright.sync_api import sync_playwright
arch = sys.argv[1] if len(sys.argv) > 1 else 'predator'
OUT = os.path.join(serve.ROOT, 'concept', 'wiez')
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 960, 'height': 540})
    serve.attach(pg); pg.on('pageerror', lambda e: print('ERR', e)); pg.on('console', lambda m: m.type == 'error' and print('CERR', m.text))
    pg.goto(serve.HOST + '/?mapa=hollowmere&nowa=1&czas=14'); pg.wait_for_timeout(4500)
    pg.keyboard.press('Enter'); pg.wait_for_timeout(1200)
    pg.evaluate("a => { const f = window.vaeldor.flags; f.char.created = true; f.char.beast = { arch: a, rarity: 0, color: 0 }; }", arch)
    pg.wait_for_timeout(800); pg.screenshot(path=os.path.join(OUT, f'companion_{arch}_idle.png'))
    pg.keyboard.down('d'); pg.wait_for_timeout(1400); pg.screenshot(path=os.path.join(OUT, f'companion_{arch}_walk.png'))
    pg.keyboard.down('Shift'); pg.wait_for_timeout(1000); pg.screenshot(path=os.path.join(OUT, f'companion_{arch}_run.png'))
    print(pg.evaluate("({m: window.vaeldor.companion.mode, x: window.vaeldor.companion.x|0, px: window.vaeldor.player.x|0})"))
    b.close()
