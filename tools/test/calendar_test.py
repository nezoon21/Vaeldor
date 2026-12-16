"""Kalendarz: nadrabianie czasu po wczytaniu, data w HUD, tempo zegara, okno O.
python3 tools/test/calendar_test.py katalog_zrzutow"""
import sys, os, mimetypes, json, datetime
from playwright.sync_api import sync_playwright
ROOT = os.getcwd(); out = sys.argv[1]; errs = []
def serve(route):
    path = route.request.url.split('//', 1)[1].split('/', 1)[1].split('?')[0] or 'index.html'
    f = os.path.join(ROOT, path)
    if not os.path.isfile(f): return route.fulfill(status=404, body='')
    ct = 'text/javascript' if f.endswith('.js') else mimetypes.guess_type(f)[0] or 'application/octet-stream'
    route.fulfill(status=200, body=open(f, 'rb').read(), content_type=ct)
ago = (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(minutes=75)).isoformat().replace('+00:00', 'Z')
save = {'format': 'vaeldor-save', 'version': 1, 'savedAt': ago, 'world': 'hollowmere', 'player': {'x': 700, 'y': 230, 'facing': 'down'},
        'time': {'day': 2, 'minutes': 600}, 'flags': {}}
with sync_playwright() as p:
    b = p.webkit.launch(); pg = b.new_page(viewport={'width': 960, 'height': 640}, device_scale_factor=1)
    pg.route('http://vaeldor.test/**', serve)
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.add_init_script(f"if (!localStorage.getItem('vaeldor.save.v1')) localStorage.setItem('vaeldor.save.v1', {json.dumps(json.dumps(save))}); sessionStorage.setItem('vaeldor.skiptitle','1');")
    pg.goto('http://vaeldor.test/')
    pg.wait_for_function('window.vaeldor && window.vaeldor.time', timeout=90000, polling=300); pg.wait_for_timeout(2500)
    get = "() => [window.vaeldor.time.day, window.vaeldor.time.minutes]"
    a = pg.evaluate(get); pg.wait_for_timeout(5000); c = pg.evaluate(get)
    print('dzień po wczytaniu:', a[0], '(zapis: 2, nieobecność 75 min)')
    print('minuty gry w 5 s:', round(c[1] - a[1], 1))
    print('HUD:', pg.evaluate("() => ['hud-time','hud-date','hud-sub'].map((i) => document.getElementById(i).textContent)"))
    pg.screenshot(path=f'{out}/hud.png', clip={'x': 700, 'y': 0, 'width': 260, 'height': 210})
    b.close()
print('błędy:', errs[:8] or 'brak')
