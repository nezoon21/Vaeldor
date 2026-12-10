"""Postawa z bronia w grze (2D i ?r=3d): katana, postawa 'low', stanie i chod; zrzuty + bledy konsoli.
python3 tools/test/stance_game_test.py [port] [katalog] [postawa]"""
import sys
from playwright.sync_api import sync_playwright
port = sys.argv[1] if len(sys.argv) > 1 else '8765'
out = sys.argv[2] if len(sys.argv) > 2 else '/tmp'
st = sys.argv[3] if len(sys.argv) > 3 else 'low'
with sync_playwright() as p:
    b = p.chromium.launch()
    for mode in ('', '&r=3d'):
        errs = []
        pg = b.new_page(viewport={'width': 1280, 'height': 800})
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.goto(f'http://127.0.0.1:{port}/?nowa=1{mode}')
        pg.wait_for_function('window.__dbg && window.__dbg.player', timeout=40000)
        pg.wait_for_timeout(1500)
        pg.evaluate(f"""() => {{ const f = window.__dbg.flags; f.char = f.char || {{}}; f.char.equip = {{ ...(f.char.equip || {{}}), weapon: 'worn_katana' }};
          f.char.pref = {{ wtype: 'sword', weapon: 'katana', mods: {{}} }}; f.char.stance = '{st}'; }}""")
        pg.wait_for_timeout(1200)
        pg.screenshot(path=f'{out}/game_{st}{"_3d" if mode else ""}_idle.png')
        pg.keyboard.down('KeyD'); pg.wait_for_timeout(500)
        pg.screenshot(path=f'{out}/game_{st}{"_3d" if mode else ""}_walk.png')
        pg.keyboard.up('KeyD')
        print(mode or '2d', 'stance', pg.evaluate("() => window.__dbg.player.stance"), 'errors:', sorted(set(errs))[:8])
        pg.close()
    b.close()
