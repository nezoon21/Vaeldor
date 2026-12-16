"""Szybki plecak w WebKit: koło pod Tab (trzymane i kliknięte), zwolnienie czasu, użycie, przypisanie, kamień, edytor.
python3 tools/test/quickbag_test.py katalog_zrzutow"""
import sys, os, mimetypes
from playwright.sync_api import sync_playwright
ROOT = os.getcwd(); out = sys.argv[1]; errs = []
def serve(route):
    path = route.request.url.split('//', 1)[1].split('/', 1)[1].split('?')[0] or 'index.html'
    f = os.path.join(ROOT, path)
    if not os.path.isfile(f): return route.fulfill(status=404, body='')
    ct = 'text/javascript' if f.endswith('.js') else mimetypes.guess_type(f)[0] or 'application/octet-stream'
    route.fulfill(status=200, body=open(f, 'rb').read(), content_type=ct)
with sync_playwright() as p:
    b = p.webkit.launch(); pg = b.new_page(viewport={'width': 960, 'height': 640})
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    pg.route('http://vaeldor.test/**', serve)
    pg.add_init_script("sessionStorage.setItem('vaeldor.skiptitle','1')")
    pg.goto('http://vaeldor.test/?mapa=hollowmere&nowa=1&czas=10')
    pg.wait_for_function('window.vaeldor && window.vaeldor.time', timeout=90000, polling=300); pg.wait_for_timeout(2500)
    V = lambda js: pg.evaluate("() => { const v = window.vaeldor; " + js + " }")
    W = lambda ms=250: pg.wait_for_timeout(ms)
    V("const i = v.flags.inv.items; i.bread = 3; i.cheese = 1; i.ale = 2; i.ember_shard = 1; i.frost_shard = 1; v.flags.char.equip.weapon = 'iron_sword'; v.flags.char.mods.weapon = { gems: [null, null] }; v.flags.vit.hp = 20;")
    print('koło na start:', V("return v.flags.quick.slots.slice(0, 6).map(e => e && e.id)"))
    W(400); pg.screenshot(path=f'{out}/przed.png')
    def speed():
        a = V("return v.time.day * 1440 + v.time.minutes"); W(1500); return V("return v.time.day * 1440 + v.time.minutes") - a
    full = speed()
    pg.keyboard.down('Tab'); W(600); slow = speed(); pg.screenshot(path=f'{out}/kolo_trzymane.png')
    pg.keyboard.up('Tab'); W()
    print('tempo czasu pełne/koło:', round(full, 2), round(slow, 2), '| puszczenie bez wyboru zamyka:', not V("return v.quickWheel.open"))
    pg.keyboard.press('Tab'); W(700); print('klik Tab = ekwipunek, bez koła:', V("return [v.sheet.open, v.quickWheel.open]"))
    pg.keyboard.press('Tab'); W(500); print('drugi klik zamyka:', not V("return v.sheet.open"))
    q = V("return v.flags.quick.slots.map(e => e && e.id)"); print('koło:', q)
    def hold():
        pg.keyboard.down('Tab'); W(600)
    def pick(name): V(f"v.quickWheel.select({q.index(name)})"); W()
    state = lambda: V("return [v.flags.inv.items.bread, v.flags.inv.items.apple || 0, v.quickWheel.open]")
    hold(); pg.keyboard.press('KeyS'); W(); print('WASD S ->', V("return v.quickWheel.sel"))
    pick('bread'); pg.keyboard.press('Digit6'); pg.keyboard.press('KeyG'); W()
    print('przypisane 6 i G:', V("return [v.flags.quick.bar[5] && v.flags.quick.bar[5].id, v.flags.quick.keys.KeyG && v.flags.quick.keys.KeyG.id]"))
    pg.keyboard.up('Tab'); W(); print('po przypisaniu puszczenie nie zużywa [chleb, jabłko, otwarte]:', state())
    hold(); pick('apple')
    cell = pg.query_selector('.qw-bind[data-where="bar"][data-at="2"]').bounding_box()
    c = V("const w = v.quickWheel, r = w.cv.getBoundingClientRect(), p = w.order.indexOf(w.sel), a = p / 12 * Math.PI * 2 - Math.PI / 2, k = r.width / 264; return [r.left + (132 + Math.cos(a) * 83) * k, r.top + (138 + Math.sin(a) * 83) * k]")
    pg.mouse.move(*c); pg.mouse.down(); pg.mouse.move(cell['x'] + 16, cell['y'] + 16, steps=5); W(); pg.mouse.up(); W()
    print('przeciągnięcie na 3:', V("return v.flags.quick.bar[2] && v.flags.quick.bar[2].id"))
    pg.screenshot(path=f'{out}/kolo_pola.png'); pg.keyboard.up('Tab'); W()
    hold(); pick('bread'); pg.mouse.move(481, 310); W(); pg.keyboard.up('Tab'); W(); print('środek tarczy anuluje:', state())
    hold(); pick('bread'); pg.keyboard.press('Escape'); W(); pg.keyboard.up('Tab'); W(); print('Esc anuluje:', state())
    hold(); pick('bread'); pg.keyboard.up('Tab'); W(); print('puszczenie na chlebie używa:', state())
    pg.keyboard.press('KeyG'); W(); print('G = chleb:', V("return v.flags.inv.items.bread"))
    V("v.flags.quick.slots[5] = { k: 'gem', id: 'ember_shard' }; v.flags.quick.slots[4] = { k: 'gem', id: 'frost_shard' };")
    for i in (5, 4):
        pg.keyboard.down('Tab'); W(600); V(f"v.quickWheel.select({i})"); pg.keyboard.up('Tab'); W()
    print('gniazda po dwóch zmianach pod rząd (cooldown):', V("return v.flags.char.mods.weapon.gems"), 'cd', V("return Math.round(v.cds.swap*10)/10"))
    W(400); pg.screenshot(path=f'{out}/pasek.png')
    pg.keyboard.press('KeyI'); W(700); pg.click('[data-quick]'); W(500)
    a = pg.query_selector('#quick-edit .qe-left .qe-cell'); t = pg.query_selector('#quick-edit [data-drop="bar:0"]')
    ab, tb = a.bounding_box(), t.bounding_box()
    pg.mouse.move(ab['x'] + 20, ab['y'] + 20); pg.mouse.down(); pg.mouse.move(tb['x'] + 20, tb['y'] + 20, steps=4); pg.mouse.up(); W()
    print('przeciągnięcie na pasek 1:', V("return v.flags.quick.bar[0] && v.flags.quick.bar[0].id"))
    pg.screenshot(path=f'{out}/edytor.png')
    pg.keyboard.press('Escape'); W(); print('Esc zamyka edytor, karta zostaje:', V("return [v.sheet.quick.open, v.sheet.open]"))
    b.close()
print('błędy:', errs[:5])
