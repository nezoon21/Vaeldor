"""Playtest pogody i pór roku w Hollowmere: kombinacje, sprint z poślizgiem (kolizje, woda), drzwi, wnętrza,
zapis/wczytanie, cząsteczki po czasie. python3 tools/test/weather_play_test.py katalog_zrzutow"""
import sys, os, mimetypes, io
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
ROOT = os.getcwd(); out = sys.argv[1]; errs = []; shots = []
def serve(route):
    path = route.request.url.split('//', 1)[1].split('/', 1)[1].split('?')[0] or 'index.html'
    f = os.path.join(ROOT, path)
    if not os.path.isfile(f): return route.fulfill(status=404, body='')
    ct = 'text/javascript' if f.endswith('.js') else mimetypes.guess_type(f)[0] or 'application/octet-stream'
    route.fulfill(status=200, body=open(f, 'rb').read(), content_type=ct)
def shot(pg, name):
    im = Image.open(io.BytesIO(pg.screenshot())).convert('RGB').resize((480, 320))
    ImageDraw.Draw(im).rectangle((0, 302, 150, 320), fill=(0, 0, 0)); ImageDraw.Draw(im).text((5, 305), name, fill=(255, 230, 160)); shots.append(im)
# sprint „na sucho” w logice: losowe kierunki, lód; liczy wejścia w kolizję / poza mapę
FUZZ = """() => { const v = window.vaeldor, P = v.player, w = v.world, keep = [P.x, P.y]; let bad = 0, seed = 5, moved = 0;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const spots = [[250,612],[640,200],[640,900],[900,600],[640,1300],[20,620],[1380,600],[460,600]];
  for (const [sx, sy] of spots) { P.x = sx; P.y = sy; if (w.collision.hit(P.baseRect())) continue;
    let keys = [];
    for (let i = 0; i < 1500; i++) {
      if (i % 30 === 0) { const d = [['KeyW'],['KeyS'],['KeyA'],['KeyD'],['KeyW','KeyD'],['KeyS','KeyA'],[]][(rnd() * 7) | 0]; keys = d.length ? [...d, 'ShiftLeft'] : []; }
      const input = { isDown: (...c) => c.some((k) => keys.includes(k)), wasPressed: () => false };
      P.slippery = true; const ox = P.x, oy = P.y;
      P.update(i % 97 === 0 ? 0.1 : 0.016, input, w); moved += Math.hypot(P.x - ox, P.y - oy);
      const b = P.baseRect(); if (w.collision.hit(b) || P.x < 0 || P.y < 0 || P.x > w.w * 16 || P.y > w.h * 16) bad++;
    } }
  [P.x, P.y] = keep; return { kolizje: bad, przebyte_px: Math.round(moved) }; }"""
COUNTS = "() => { const v = window.vaeldor, w = v.wfx; return { krople: w.drops.length, platki: w.flakes.length, liscie: w.leaves.length, pylki: w.motes.length, pluski: w.splashes.length, kurz: v.player.dust.length, przechodnie: v.crowd.walkers.length, dym: w.puffs.length }; }"
def ready(pg):
    pg.wait_for_function('window.vaeldor && window.vaeldor.time', timeout=90000, polling=300); pg.wait_for_timeout(3000)
def setup(pg, day, minutes, wx):
    pg.evaluate("([d, m, w]) => { const v = window.vaeldor; v.time.day = d; v.time.minutes = m; v.weather.force(w); v.weather._init = false; v.weather.wet = /rain|storm/.test(w) ? 0.9 : 0; v.weather.cover = /snow|blizz/.test(w) ? 0.7 : 0; }", [day, minutes, wx])
    pg.wait_for_timeout(3000)
def state(pg):
    return pg.evaluate("() => { const v = window.vaeldor; return [v.world.id, v.time.day, v.weather.type, Math.round(v.player.x), Math.round(v.player.y)]; }")
with sync_playwright() as p:
    b = p.webkit.launch(); pg = b.new_page(viewport={'width': 960, 'height': 640})
    pg.route('http://vaeldor.test/**', serve)
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'walidator' not in m.text else None)
    pg.add_init_script("sessionStorage.setItem('vaeldor.skiptitle','1')")
    pg.goto('http://vaeldor.test/?mapa=hollowmere&nowa=1&czas=10'); ready(pg)
    for name, day, minutes, wx in [('jesien deszcz', 5, 720, 'rain'), ('zima sniezyca', 140, 720, 'blizzard'), ('lato burza noc', 290, 1320, 'storm'), ('wiosna mgla', 200, 480, 'fog'), ('zima pogodnie 17:40', 140, 1060, 'clear')]:
        setup(pg, day, minutes, wx)
        pg.evaluate("() => { const P = window.vaeldor.player; P.x = 300; P.y = 612; }")
        pg.keyboard.down('ShiftLeft'); pg.keyboard.down('KeyD'); pg.wait_for_timeout(1500); pg.keyboard.up('KeyD'); pg.keyboard.up('ShiftLeft'); pg.wait_for_timeout(700)
        shot(pg, name)
        pg.wait_for_timeout(500)
        print(name, state(pg), 'fps', pg.evaluate("Math.round(window.vaeldor.renderer.lastFps||0)"), pg.evaluate(COUNTS))
    setup(pg, 140, 720, 'clear'); pg.wait_for_timeout(8000)
    print('po śnieżycy/burzy, pogodnie:', pg.evaluate(COUNTS), 'fps', pg.evaluate("Math.round(window.vaeldor.renderer.lastFps||0)"))
    print('fuzz sprint na lodzie:', pg.evaluate(FUZZ))
    # drzwi tawerny w śnieżycy: wejście i wyjście
    setup(pg, 140, 720, 'blizzard')
    pg.evaluate("() => { const P = window.vaeldor.player; P.x = 438; P.y = 590; P.facing = 'up'; }"); pg.wait_for_timeout(600)
    pg.keyboard.press('KeyE'); pg.wait_for_timeout(2500); print('po E:', state(pg)); shot(pg, 'wnetrze w sniezycy')
    pg.keyboard.down('KeyS'); pg.wait_for_timeout(3000); pg.keyboard.up('KeyS'); pg.wait_for_timeout(1500); print('po wyjściu:', state(pg)); shot(pg, 'po wyjsciu')
    # zapis / wczytanie
    pg.evaluate("() => { const v = window.vaeldor; v.weather.force(null); v.time.day = 33; v.time.minutes = 800; v.weather.wet = 0.5; v.save(); }")
    a = pg.evaluate("window.vaeldor.state().weather"); pg.goto('http://vaeldor.test/'); ready(pg)
    print('zapis', a, '-> po wczytaniu', state(pg), pg.evaluate("window.vaeldor.state().weather"))
    b.close()
sheet = Image.new('RGB', (960, 320 * ((len(shots) + 1) // 2)))
for i, im in enumerate(shots): sheet.paste(im, (i % 2 * 480, i // 2 * 320))
sheet.save(out + '/play.png')
print('błędy:', errs[:10] or 'brak')
