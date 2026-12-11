# Zrzuty zakładki Więź: python3 tools/bond/shot.py -> concept/wiez/*.png (jedna przeglądarka, zamykana)
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'persp'))
import serve
from playwright.sync_api import sync_playwright
OUT = os.path.join(serve.ROOT, 'concept', 'wiez')
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader']); pg = b.new_page(viewport={'width': 1280, 'height': 720})
    serve.attach(pg); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    pg.goto(serve.HOST + '/?kreator=1'); pg.wait_for_function('window.__dbg && window.__dbg.creator.open', timeout=60000); pg.wait_for_timeout(1500)
    pg.evaluate("window.__dbg.creator.go(1); window.__dbg.creator.tab=3; window.__dbg.creator.cursor=0; window.__dbg.creator.draw()")
    pg.wait_for_timeout(600); pg.screenshot(path=OUT + '/wiez_1_mgla.png')
    pg.keyboard.press('d'); pg.keyboard.press('d'); pg.keyboard.press('c'); pg.wait_for_timeout(400)
    pg.keyboard.down('e'); pg.wait_for_timeout(600); pg.screenshot(path=OUT + '/wiez_2_reka.png')
    pg.wait_for_timeout(700); pg.screenshot(path=OUT + '/wiez_3_odslon.png')
    pg.keyboard.up('e'); pg.wait_for_timeout(1400); pg.screenshot(path=OUT + '/wiez_4_wybrana.png')
    print('bond', pg.evaluate('window.__dbg.creator.bond'), 'errors', errs); b.close()
