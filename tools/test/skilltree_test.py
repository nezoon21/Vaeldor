"""Sieć Zasłony w WebKit: otwarcie (P i z karty), wydawanie punktów, progi cudzych klas, punkty z questów, zapis.
python3 tools/test/skilltree_test.py katalog_zrzutow"""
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
    b = p.webkit.launch(); pg = b.new_page(viewport={'width': 1280, 'height': 800})
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    pg.route('http://vaeldor.test/**', serve)
    pg.add_init_script("sessionStorage.setItem('vaeldor.skiptitle','1')")
    V = lambda js: pg.evaluate("() => { const v = window.vaeldor; " + js + " }")
    W = lambda ms=250: pg.wait_for_timeout(ms)
    def boot(q):
        pg.goto('http://vaeldor.test/' + q)
        pg.wait_for_function('window.vaeldor && window.vaeldor.time && window.vaeldorTree', timeout=90000, polling=300); W(2000)
    def click(node):
        V('v.tree.anim = null; v.tree.panel()')   # wielka animacja blokuje myszkę, w teście ją pomijamy
        V(f"const t = v.tree; const n = window.__n('{node}'); t.cam = {{ x: n.x - 120 / t.zoom, y: n.y }}; t.draw();")
        for _ in range(2):   # po najechaniu segment unosi się, więc celujemy w węzeł na nowym miejscu
            x, y = V(f"const t = v.tree, D = t.cv.getBoundingClientRect(), q = t.place(window.__n('{node}')); return [D.left + D.width / 2 + (q.x - t.cam.x) * t.zoom, D.top + D.height / 2 + (q.y - t.cam.y) * t.zoom]")
            pg.mouse.move(x, y); W(450)
        pg.mouse.click(x, y); W(150)
    def buy(node):
        click(node); btn = pg.query_selector('#tree-buy')
        if btn and btn.is_enabled(): btn.click(); W(150); return True
        return False
    boot('?mapa=hollowmere&czas=10&nowa=1')
    pg.evaluate("async () => { const m = await import('/src/world/skilltree.js'); window.__n = m.treeNode; }")
    V("v.flags.char.cls = 'warrior'; v.flags.char.level = 3;")
    pg.keyboard.press('KeyP'); W(600)
    print('P otwiera:', V("return v.tree.open"), '| zablokowane < 5 poz.:', not buy('warrior.m1'))
    pg.keyboard.press('Escape'); W(); print('Esc zamyka:', not V("return v.tree.open"))
    V("v.flags.char.level = 8;")
    pg.keyboard.press('KeyC'); W(600); pg.click('[data-tree]'); W(600); print('otwarcie z karty:', V("return [v.tree.open, v.sheet.open]"))
    hp = lambda: pg.evaluate("async () => (await import('/src/world/character.js')).derived(window.vaeldor.flags.char)")
    before = hp()
    got = [buy(n) for n in ['warrior.m1', 'warrior.m2', 'warrior.l2', 'warrior.skill0', 'warrior.mod0', 'warrior.l3']]
    after = hp()
    print('zakupy:', got, V("return window.vaeldorTree.points()"), '| hp', before['hp'], '->', after['hp'], 'atk', before['atk'], '->', after['atk'])
    print('węzeł bez drogi:', buy('warrior.m9'))
    V("v.tree.sel = 'warrior.r9'; v.tree.zoom = .75; v.tree.home(); v.tree.cam.y += 90; v.tree.panel(); v.tree.draw();"); W(300)
    pg.screenshot(path=f'{out}/okno.png')
    V("v.tree.zoom = .33; v.tree.cam = { x: 0, y: 0 }; v.tree.sel = null; v.tree.hover = null; v.tree.panel(); v.tree.draw();"); W(300)
    pg.screenshot(path=f'{out}/calosc_mgla.png')
    # most do Maga: progi i Próba, punkty z questów najpierw
    V("v.flags.char.level = 40; v.flags.char.feats.push({ id: 'first_blood', day: 1 });")
    res = pg.evaluate("""async () => { const T = await import('/src/world/skilltree.js'), c = window.vaeldor.flags.char;
      for (const id of T.pathTo(c, 'warrior.to_rogue7')) T.allocate(c, id);
      const own = T.points(c);
      const path = T.pathTo(c, 'rogue.l9');
      let rogue = null; for (const id of path) { if (T.treeNode(id).r !== c.cls) { rogue = id; break; } T.allocate(c, id); }
      const before = rogue && T.canAllocate(c, rogue);
      c.attrs.dex = 30; T.passTrial(c, 'rogue');
      return { own, rogue, before, after: rogue && T.canAllocate(c, rogue), type: rogue && T.treeNode(rogue).t, basic: T.barred(c, T.treeNode('mage.skill0')), spec: T.barred(c, T.treeNode('mage.spec0')) }; }""")
    print('cudzy rejon:', res)
    V("window.vaeldor.save();"); n = V("return v.flags.char.tree.nodes.length"); W(300)
    boot(''); print('po wczytaniu:', V("return v.flags.char.tree.nodes.length"), '== ', n, '| trials', V("return v.flags.char.tree.trials"))
    V("v.tree.show(v.flags); v.tree.zoom = .4; v.tree.cam = { x: 0, y: 0 }; v.tree.draw();"); W(500)
    pg.screenshot(path=f'{out}/po_probie.png')
    # ścieżka nekromanty: wielkie umiejętności i tytuł
    boot('?mapa=hollowmere&czas=10&nowa=1')
    pg.evaluate("async () => { const m = await import('/src/world/skilltree.js'); window.__n = m.treeNode; }")
    V("v.flags.char.cls = 'mage'; v.flags.char.level = 60;")
    r = pg.evaluate("""async () => { const T = await import('/src/world/skilltree.js'), c = window.vaeldor.flags.char;
      const early = T.canAllocate(c, 'mage.title0').ok;
      for (const goal of ['mage.great0a', 'mage.great0b', 'mage.title0']) for (const id of T.pathTo(c, goal)) T.allocate(c, id);
      return { early, title: c.title, owned: ['mage.great0a', 'mage.great0b', 'mage.title0'].map((i) => T.owned(c).has(i)), foreignTitle: T.barred(c, T.treeNode('warrior.title0')) }; }""")
    print('nekromanta:', r)
    pg.keyboard.press('KeyP'); W(600)
    V("v.tree.zoom = .95; v.tree.sel = 'mage.title0'; const n = window.__n('mage.great0b'); v.tree.cam = { x: n.x + 40, y: n.y }; v.tree.panel(); v.tree.draw();"); W(400)
    pg.screenshot(path=f'{out}/nekromanta.png')
    pg.keyboard.press('Escape'); W(); pg.keyboard.press('KeyC'); W(700); pg.screenshot(path=f'{out}/karta.png')
    b.close()
print('błędy:', errs[:5])
