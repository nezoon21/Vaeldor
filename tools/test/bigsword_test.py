"""Duze miecze w grze: 4 kierunki, efekty wspomagajace, zamach. Pliki serwuje przechwytywanie playwright (bez serwera).
python3 tools/test/bigsword_test.py katalog_zrzutow"""
import sys, os, mimetypes
from playwright.sync_api import sync_playwright
from PIL import Image
ROOT = os.getcwd(); out = sys.argv[1]; errs = []
def serve(route):
    path = route.request.url.split('//', 1)[1].split('/', 1)[1].split('?')[0] or 'index.html'
    f = os.path.join(ROOT, path)
    if not os.path.isfile(f): return route.fulfill(status=404, body='')
    ct = 'text/javascript' if f.endswith('.js') else mimetypes.guess_type(f)[0] or 'application/octet-stream'
    route.fulfill(status=200, body=open(f, 'rb').read(), content_type=ct)
CASES = [('A_ogien_motyle', 'split_blade', ['ember_shard', 'butterfly_stone']), ('A_lod_sakura', 'split_blade', ['frost_shard', 'sakura_stone']),
         ('B_burza_piora', 'fang_blade', ['storm_shard', 'raven_stone']), ('B_ogien_motyle', 'fang_blade', ['ember_shard', 'butterfly_stone'])]
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 900, 'height': 600}, device_scale_factor=2)
    pg.route('http://vaeldor.test/**', serve)
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.goto('http://vaeldor.test/?nowa=1&mapa=hollowmere&czas=12&pogoda=clear')
    pg.wait_for_function('window.__dbg && window.__dbg.player', timeout=60000); pg.wait_for_timeout(2500)
    clip = {'x': 330, 'y': 180, 'width': 240, 'height': 180}
    rows = []
    for name, wid, gems in CASES:
        pg.evaluate("""([w, g]) => { const v = window.vaeldor, f = v.flags; f.char.equip.weapon = w; f.char.mods = { ...f.char.mods, weapon: { gems: g } };
          const P = v.player; P.x = 700; P.y = 230; f.vit.sta = 999; }""", [wid, gems])
        pg.wait_for_timeout(900)
        row = []
        for k, fc in enumerate(['right', 'down', 'left', 'up', 'atk']):
            if fc == 'atk':
                pg.evaluate("() => { window.vaeldor.player.facing = 'right'; }"); pg.wait_for_timeout(300); pg.keyboard.press('KeyJ'); pg.wait_for_timeout(90)
            else:
                pg.evaluate("(fc) => { window.vaeldor.player.facing = fc; }", fc); pg.wait_for_timeout(700)
            fn = f'{out}/{name}_{fc}.png'; pg.screenshot(path=fn, clip=clip); row.append(Image.open(fn).convert('RGB').copy())
        rows.append(row)
        print(name, pg.evaluate("() => [window.vaeldor.player.weaponElem, JSON.stringify(window.vaeldor.fx.blade && [window.vaeldor.fx.blade.big, window.vaeldor.fx.blade.support])]"))
    W = Image.new('RGB', (480 * 5, 360 * len(rows)))
    for r, row in enumerate(rows):
        for c, im in enumerate(row): W.paste(im, (c * 480, r * 360))
    W.save(f'{out}/bigswords.png')
    b.close()
print('bledy:', errs[:8] or 'brak')
