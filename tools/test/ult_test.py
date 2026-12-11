"""Ult miecza: oba klimaty, zrzuty w kluczowych momentach. python3 tools/test/ult_test.py port katalog [A|B] [lad A|B|C]"""
import sys, time
from playwright.sync_api import sync_playwright
port, out = sys.argv[1], sys.argv[2]
styles = sys.argv[3] if len(sys.argv) > 3 else 'AB'  # A, B (miecz) lub S (laska)
lad = sys.argv[4] if len(sys.argv) > 4 else 'A'
errs = []
with sync_playwright() as p:
    b = p.chromium.launch()
    for st in styles:
        ctx = b.new_context(viewport={'width': 1100, 'height': 650}, record_video_dir=f'{out}/vid_{st}', record_video_size={'width': 1100, 'height': 650})
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        ust = 'A' if st == 'S' else st
        pg.goto(f'http://127.0.0.1:{port}/?nowa=1&mapa=hollowmere&czas=12&pogoda=clear&ult={ust}&lad={lad}&ultfull=1')
        pg.wait_for_function('window.__dbg && window.__dbg.player', timeout=40000)
        pg.wait_for_timeout(1500)
        pg.evaluate("""() => { const v = window.vaeldor, f = v.flags; f.char = f.char || {}; f.inv = f.inv || { gold: 0, items: {} };
          f.inv.items.iron_sword = 1; f.inv.items.worn_staff = 1; f.char.equip = { ...(f.char.equip || {}), weapon: 'WEAPON' }; v.ult.fill(); f.seenFight = true; f.seenRhythm = true; const P = v.player;
          P.x = 520; P.y = 330; P.facing = 'right'; const es = v.enemies.filter(e => e.def.sprite === 'wolf').slice(0, 3);
          es.forEach((e, i) => { e.mapId = 'hollowmere'; e.active = true; e.alive = true; e.hp = e.def.hp; e.x = 555 + i * 12; e.y = 330 + (i - 1) * 16; e.home = { x: e.x, y: e.y }; }); v.flags.vit.hp = 999; v.ult.refresh(); }""".replace('WEAPON', 'worn_staff' if st == 'S' else 'iron_sword'))
        pg.wait_for_timeout(600)
        pg.screenshot(path=f'{out}/ult_{st}_0_przed.png')
        t0 = time.time(); pg.keyboard.press('KeyU')
        shots = ([0.35, 0.8, 1.15, 1.32, 1.45, 1.6, 1.9, 2.5] if st == 'A' else [0.35, 0.8, 1.15, 1.4, 1.55, 1.7, 2.0, 2.6]) if st in 'AS' else [0.3, 0.75, 1.15, 1.6, 2.03, 2.15, 2.5, 3.0]
        for i, s in enumerate(shots):
            d = s - (time.time() - t0)
            if d > 0: pg.wait_for_timeout(int(d * 1000))
            pg.screenshot(path=f'{out}/ult_{st}_{i+1}.png')
        pg.wait_for_timeout(800)
        print(st, 'hp wilkow:', pg.evaluate("() => window.vaeldor.enemies.filter(e=>e.def.sprite==='wolf').slice(0,3).map(e=>[e.hp,e.alive])"), 'active', pg.evaluate("() => window.vaeldor.ult.active"))
        ctx.close()
    print('errors:', sorted(set(errs))[:8])
    b.close()
