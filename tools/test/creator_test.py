"""Test kreatora w przegladarce (headless, Playwright): zakladki Wyglad/Stroj/Postawa, plec/budowa/oczy, postawa z katana, zrzuty, bledy konsoli.
Serwer w katalogu gry (python3 -m http.server 8765), potem: python3 tools/test/creator_test.py [port] [katalog_zrzutow] [rasa]"""
import json
import sys
from playwright.sync_api import sync_playwright

port = sys.argv[1] if len(sys.argv) > 1 else '8765'
out = sys.argv[2] if len(sys.argv) > 2 else '/tmp'
race = int(sys.argv[3]) if len(sys.argv) > 3 else 0
cards = sys.argv[4] if len(sys.argv) > 4 else None   # wygląd kart: 0/1/2
errs = []
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 1280, 'height': 800})
    pg.on('console', lambda m: errs.append(m.text) if m.type in ('error', 'warning') else None)
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.on('response', lambda r: errs.append(f'HTTP {r.status} {r.url}') if r.status >= 400 else None)
    pg.goto(f'http://127.0.0.1:{port}/?kreator=1&nowa=1' + (f'&karty={cards}' if cards else ''))
    pg.wait_for_function('window.__dbg && window.__dbg.creator && window.__dbg.creator.open', timeout=30000)
    pg.wait_for_timeout(800)
    C = pg.evaluate

    def shot(n):
        pg.wait_for_timeout(900)
        pg.screenshot(path=f'{out}/cr_{n}{cards or ""}.png')
    C(f"""() => {{ const c = window.__dbg.creator; c.race = {race}; c.cursor = {race}; c.previewCursor(); c.go(1);
      c.cursor = 0; c.change(1); c.cursor = 1; c.change(1); c.cursor = 3; c.change(7, true); c.cursor = 5; c.change(11, true);
      c.cursor = 9; c.change(4, true); c.cursor = 10; c.change(5, true); c.cursor = 11; c.change(4, true); }}""")
    shot('look')
    C("""() => { const c = window.__dbg.creator; c.go(2); c.cursor = 2; c.change(1, true); c.cursor = 3; c.change(7, true); c.cursor = 4; c.change(1, true); c.cursor = 5; c.change(1, true); }""")
    shot('outfit')
    C("""() => { const c = window.__dbg.creator; c.answers = [0, 1, 2, 0, 1]; c.tab = 4; c.cursor = 0; c.weapon = 0; c.next(); c.cursor = 1; c.pickStance(); c.dir = 1; }""")
    shot('stance_side')
    C("() => { window.__dbg.creator.dir = 0; }")
    shot('stance_front')
    if C("() => { const c = window.__dbg.creator; c.cursor = 3; return c.pickStance(); }"):
        errs.append('zablokowana postawa dala sie wybrac')
    print('look', json.dumps(C('() => window.__dbg.creator.appearance()')))
    print('body', C('() => window.__dbg.gear.body'))
    b.close()
print('BLEDY:\n' + '\n'.join(sorted(set(errs))) if errs else 'OK bez bledow')
