"""Kramy targowe: nie blokują wejść, ścieżek tłumu, NPC ani innych brył; znikają poza targiem.
python3 tools/test/market_test.py katalog_zrzutow"""
import sys, os, mimetypes
from playwright.sync_api import sync_playwright
ROOT = os.getcwd(); out = sys.argv[1]; errs = []
def serve(route):
    path = route.request.url.split('//', 1)[1].split('/', 1)[1].split('?')[0] or 'index.html'
    f = os.path.join(ROOT, path)
    if not os.path.isfile(f): return route.fulfill(status=404, body='')
    ct = 'text/javascript' if f.endswith('.js') else mimetypes.guess_type(f)[0] or 'application/octet-stream'
    route.fulfill(status=200, body=open(f, 'rb').read(), content_type=ct)
def ready(pg):
    pg.wait_for_function('window.vaeldor && window.vaeldor.time', timeout=90000, polling=300); pg.wait_for_timeout(3000)
CHECK = """async () => { const v = window.vaeldor, w = v.world, M = await import('http://vaeldor.test/src/world/market.js'), bad = [];
  const cj = await (await fetch('http://vaeldor.test/data/crowd.json')).json(), nj = await (await fetch('http://vaeldor.test/data/npcs.json')).json();
  const over = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  const base = M.STALLS.map(([x, y, n, h]) => ({ x: x - h, y: y - 12, w: h * 2, h: 12, n: n + ' ' + x + ',' + y }));
  for (const s of base) {
    for (const o of w.objects) { const r = o.baseRect(); if (r && over(s, r)) bad.push([s.n, 'bryła', o.def.name, o.x, o.y]); if (o.interact && over(s, o.interact)) bad.push([s.n, 'wejście', o.def.name]); }
    for (let x = s.x; x < s.x + s.w; x += 16) for (let y = s.y; y < s.y + s.h; y += 6) if (w.collision.wallAt && w.collision.wallAt(x, y)) bad.push([s.n, 'woda/ściana']);
    const near = (label, a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4); for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, y = a[1] + (b[1] - a[1]) * i / n; if (over(s, { x: x - 6, y: y - 6, w: 12, h: 8 })) return bad.push([s.n, label]); } };
    for (const r of cj.routes) for (let i = 1; i < r.pts.length; i++) near('trasa ' + r.id, r.pts[i - 1], r.pts[i]);
    for (const [k, c] of Object.entries(nj)) for (const r of c.routine || []) if ((r.map || 'hollowmere') === 'hollowmere') { if (r.at) near('npc ' + k, r.at, r.at); for (const st of r.cycle?.stops || []) near('npc ' + k, st.at, st.at); }
  }
  for (let i = 0; i < base.length; i++) for (let j = i + 1; j < base.length; j++) if (over(base[i], base[j])) bad.push([base[i].n, 'kram', base[j].n]);
  for (const [x, y] of M.VENDORS) if (w.collision.hit({ x: x - 6, y: y - 6, w: 12, h: 6 })) { const own = v.crowd.walkers.some((q) => q.vendor && q.x === x && q.y === y); if (!own) bad.push(['kupiec zablokowany', x, y]); }
  return [...new Set(bad.map((b) => JSON.stringify(b)))]; }"""
ST = "() => { const v = window.vaeldor; return { kramy: v.crowd.stalls.length, kupcy: v.crowd.walkers.filter((w) => w.vendor).length }; }"
with sync_playwright() as p:
    b = p.webkit.launch(); pg = b.new_page(viewport={'width': 960, 'height': 640})
    pg.route('http://vaeldor.test/**', serve)
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'walidator' not in m.text else None)
    pg.add_init_script("sessionStorage.setItem('vaeldor.skiptitle','1')")
    pg.goto('http://vaeldor.test/?mapa=hollowmere&nowa=1&czas=11'); ready(pg)
    def go(day, wx, x, y):
        pg.evaluate("([d, w, x, y]) => { const v = window.vaeldor; v.time.day = d; v.weather.force(w); v.player.x = x; v.player.y = y; }", [day, wx, x, y]); pg.wait_for_timeout(5000)
    pg.evaluate("() => { window.vaeldor.player.x = 200; window.vaeldor.player.y = 612; }"); pg.wait_for_timeout(1500)
    print('zwykły dzień', pg.evaluate(ST))
    go(1, 'clear', 660, 620); pg.screenshot(path=out + '/przed.png')
    go(3, 'clear', 200, 612); go(3, 'clear', 200, 612); print('targ', pg.evaluate(ST)); print('problemy:', pg.evaluate(CHECK) or 'brak')
    go(3, 'clear', 660, 620); pg.screenshot(path=out + '/po.png')
    go(3, 'storm', 200, 1200); print('burza', pg.evaluate(ST))
    go(4, 'clear', 200, 1200); print('po targu', pg.evaluate(ST))
    b.close()
print(errs or 'bez bledow')
