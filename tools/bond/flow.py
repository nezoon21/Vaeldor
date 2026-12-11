# Test przepływu: Więź -> klasa -> imię -> start gry, bez błędów i z zapisaną bestią
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'persp'))
import serve
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader']); pg = b.new_page(viewport={'width': 1280, 'height': 720})
    serve.attach(pg); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    pg.goto(serve.HOST + '/?kreator=1'); pg.wait_for_function('window.__dbg && window.__dbg.creator.open', timeout=60000); pg.wait_for_timeout(1000)
    c = "window.__dbg.creator"
    pg.evaluate(f"{c}.go(1); {c}.tab=3; {c}.draw()")
    print('ready bez wyboru:', pg.evaluate(f"{c}.ready(3)"))
    pg.keyboard.down('e'); pg.wait_for_timeout(1500); pg.keyboard.up('e'); pg.wait_for_timeout(300)
    print('bond:', pg.evaluate(f"{c}.bond"), 'ready:', pg.evaluate(f"{c}.ready(3)"))
    pg.evaluate(f"{c}.name='Test'; {c}.tab=6; {c}.draw(); {c}.finish()"); pg.wait_for_timeout(2500)
    print('beast:', pg.evaluate("JSON.stringify(window.__dbg.flags.char && window.__dbg.flags.char.beast)"), 'errors', errs); b.close()
