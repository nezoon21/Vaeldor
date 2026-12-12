"""Walka dużymi mieczami w grze: pełne kombo (3 ciosy) w 4 kierunkach, klatki co 70 ms na sterowanym zegarze.
python3 tools/test/great_game_test.py katalog_zrzutow"""
import sys, os, mimetypes, datetime
from playwright.sync_api import sync_playwright
from PIL import Image
ROOT = os.getcwd(); out = sys.argv[1]; errs = []
def serve(route):
    path = route.request.url.split('//', 1)[1].split('/', 1)[1].split('?')[0] or 'index.html'
    f = os.path.join(ROOT, path)
    if not os.path.isfile(f): return route.fulfill(status=404, body='')
    ct = 'text/javascript' if f.endswith('.js') else mimetypes.guess_type(f)[0] or 'application/octet-stream'
    route.fulfill(status=200, body=open(f, 'rb').read(), content_type=ct)
CASES = [('klinga_zar', 'split_blade', ['ember_shard', 'butterfly_stone'], 'right'), ('klinga_lod', 'split_blade', ['frost_shard', 'sakura_stone'], 'down'),
         ('klinga_burza', 'split_blade', ['storm_shard', 'raven_stone'], 'left'), ('kiel_zar', 'fang_blade', ['ember_shard', 'raven_stone'], 'right'),
         ('kiel_lod', 'fang_blade', ['frost_shard', 'butterfly_stone'], 'up'), ('kiel_burza', 'fang_blade', ['storm_shard', 'sakura_stone'], 'down')]
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 900, 'height': 600}, device_scale_factor=1)
    pg.route('http://vaeldor.test/**', serve)
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.clock.install()
    pg.goto('http://vaeldor.test/?nowa=1&mapa=hollowmere&czas=12&pogoda=clear')
    pg.wait_for_function('window.__dbg && window.__dbg.player', timeout=60000, polling=200); pg.clock.run_for(3000)
    pg.clock.pause_at(datetime.datetime.now() + datetime.timedelta(hours=1)); pg.clock.run_for(500)
    great = pg.evaluate("() => !!window.__dbg.player.hero.great")
    print('klatki wczytane:', great)
    clip = {'x': 300, 'y': 150, 'width': 300, 'height': 240}
    for name, wid, gems, facing in CASES:
        pg.evaluate("""([w, g, fc]) => { const v = window.vaeldor, f = v.flags; f.char.equip.weapon = w; f.char.mods = { ...f.char.mods, weapon: { gems: g } };
          const P = v.player; P.x = 700; P.y = 230; P.facing = fc; f.vit.sta = 999; }""", [wid, gems, facing])
        pg.clock.run_for(900)
        pg.evaluate("(fc) => { window.vaeldor.player.facing = fc; }", facing)
        frames, steps = [], []
        pg.keyboard.press('KeyJ'); presses = 1
        for i in range(44):
            pg.clock.run_for(70)
            st = pg.evaluate("() => { const P = window.vaeldor.player, a = P.atk; window.vaeldor.flags.vit.sta = 999; return a ? [a.great ? a.great.step : -1, a.t / a.dur] : null; }")
            frames.append(Image.open(__import__('io').BytesIO(pg.screenshot(clip=clip))).convert('RGB'))
            if st:
                if st[0] not in steps: steps.append(st[0])
                if presses < 3 and st[1] >= 0.78: pg.keyboard.press('KeyJ'); presses += 1
        sheet = Image.new('RGB', (300 * 6, 240 * 6))
        for i, f in enumerate(frames[:36]): sheet.paste(f, (i % 6 * 300, i // 6 * 240))
        sheet.save(f'{out}/{name}.png')
        frames[0].save(f'{out}/{name}.gif', save_all=True, append_images=frames[1:], duration=70, loop=0)
        print(name, 'ciosy:', steps)
    b.close()
print('bledy:', errs[:8] or 'brak')
