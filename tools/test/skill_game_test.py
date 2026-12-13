"""Skille Q/R/G dużym mieczem w grze (WebKit, sterowany zegar). python3 tools/test/skill_game_test.py katalog [A|B]"""
import sys, os, io, mimetypes, datetime
from playwright.sync_api import sync_playwright
from PIL import Image
ROOT = os.getcwd(); out = sys.argv[1]; var = sys.argv[2] if len(sys.argv) > 2 else 'A'; only = sys.argv[3] if len(sys.argv) > 3 else ''; errs = []
def serve(route):
    path = route.request.url.split('//', 1)[1].split('/', 1)[1].split('?')[0] or 'index.html'
    f = os.path.join(ROOT, path)
    if not os.path.isfile(f): return route.fulfill(status=404, body='')
    ct = 'text/javascript' if f.endswith('.js') else mimetypes.guess_type(f)[0] or 'application/octet-stream'
    route.fulfill(status=200, body=open(f, 'rb').read(), content_type=ct)
CASES = [('q_zar', 'KeyQ', 'ember_shard', 'right'), ('r_lod', 'KeyR', 'frost_shard', 'down'), ('g_zar', 'KeyG', 'ember_shard', 'right'),
         ('g_lod', 'KeyG', 'frost_shard', 'left'), ('g_burza', 'KeyG', 'storm_shard', 'down'), ('q_burza', 'KeyQ', 'storm_shard', 'up')]
with sync_playwright() as p:
    b = p.webkit.launch(); pg = b.new_page(viewport={'width': 900, 'height': 600}, device_scale_factor=1)
    pg.route('http://vaeldor.test/**', serve)
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.clock.install()
    pg.goto(f'http://vaeldor.test/?nowa=1&mapa=hollowmere&czas=12&pogoda=clear&kolce={var}')
    pg.wait_for_function('window.__dbg && window.__dbg.player', timeout=90000, polling=200); pg.clock.run_for(3000)
    pg.clock.pause_at(datetime.datetime.now() + datetime.timedelta(hours=1)); pg.clock.run_for(500)
    clip = {'x': 260, 'y': 120, 'width': 380, 'height': 300}
    for name, key, gem, facing in [c for c in CASES if c[0].startswith(only)]:
        pg.evaluate("""([g]) => { const v = window.vaeldor, f = v.flags; f.char.equip.weapon = 'split_blade'; f.char.mods = { ...f.char.mods, weapon: { gems: [g] } };
          const P = v.player; P.x = 700; P.y = 230; }""", [gem])
        pg.clock.run_for(11000)
        pg.evaluate("(fc) => { const v = window.vaeldor; v.player.x = 700; v.player.y = 230; v.player.facing = fc; v.flags.vit.sta = 999; }", facing)
        pg.clock.run_for(100)
        before = pg.evaluate("() => [window.vaeldor.player.x, window.vaeldor.player.y]")
        pg.keyboard.press(key)
        frames, seen = [], None
        for i in range(30):
            pg.clock.run_for(80)
            st = pg.evaluate("() => { const a = window.vaeldor.player.atk; return a ? [a.great ? a.great.step : -1, Math.round(a.t / a.dur * 100)] : null; }")
            if st and st[0] != -1: seen = st[0]
            frames.append(Image.open(io.BytesIO(pg.screenshot(clip=clip))).convert('RGB'))
        after = pg.evaluate("() => [window.vaeldor.player.x, window.vaeldor.player.y]")
        sheet = Image.new('RGB', (380 * 4, 300 * 3))
        for i in range(12): sheet.paste(frames[1 + i * 2], (i % 4 * 380, i // 4 * 300))
        sheet.save(f'{out}/{name}_{var}.png')
        frames[0].save(f'{out}/{name}_{var}.gif', save_all=True, append_images=frames[1:], duration=80, loop=0)
        print(name, 'anim:', seen, 'ruch:', [round(after[0] - before[0]), round(after[1] - before[1])])
    b.close()
print('bledy:', errs[:8] or 'brak')
