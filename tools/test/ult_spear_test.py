"""Ult włóczni (WebKit): obie koncepcje, klatki i arkusz. python3 tools/test/ult_spear_test.py port katalog [12]"""
import sys, time, io
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
port, out = sys.argv[1], sys.argv[2]
styles = sys.argv[3] if len(sys.argv) > 3 else '12'
errs = []
with sync_playwright() as p:
    b = p.webkit.launch()
    for st in styles:
        ctx = b.new_context(viewport={'width': 960, 'height': 600}, record_video_dir=f'{out}/vid_W{st}', record_video_size={'width': 960, 'height': 600})
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.goto(f'http://127.0.0.1:{port}/?nowa=1&mapa=hollowmere&czas=12&pogoda=clear&wl={st}&lad=A&ultfull=1')
        pg.wait_for_function('window.__dbg && window.vaeldor && window.vaeldor.flags && window.vaeldor.ult', timeout=90000)
        pg.wait_for_timeout(2000)
        pg.evaluate("""() => { const v = window.vaeldor, f = v.flags; f.char = f.char || {}; f.inv = f.inv || { gold: 0, items: {} };
          f.inv.items.hunting_spear = 1; f.char.equip = { ...(f.char.equip || {}), weapon: 'hunting_spear' }; v.ult.fill(); f.seenFight = true; f.seenRhythm = true; const P = v.player;
          const C = v.world.collision, free = (x, y) => { for (let dx = -90; dx <= 130; dx += 10) for (let dy = -70; dy <= 90; dy += 10) if (C.hit({ x: x + dx, y: y + dy, w: 8, h: 6 }, P)) return false; return true; };
          let S = null; for (let y = 200; y < 900 && !S; y += 20) for (let x = 200; x < 1400 && !S; x += 20) if (free(x, y)) S = [x, y];
          window.__S = S; P.x = S ? S[0] : 690; P.y = S ? S[1] : 300; P.facing = 'right'; v.enemies.filter(e => e.def.sprite === 'wolf').slice(0, 3).forEach((e, i) => { e.mapId = 'hollowmere'; e.active = true; e.alive = true; e.hp = e.def.hp; e.x = P.x + 55 + i * 14; e.y = P.y + (i - 1) * 18; e.home = { x: e.x, y: e.y }; }); f.vit.hp = 999; v.ult.idle = 0; v.ult.fill(); v.ult.refresh(); }""")
        pg.wait_for_timeout(9000)
        pg.add_style_tag(content='body > *:not(canvas):not(script){visibility:hidden !important}')
        pg.evaluate("() => { window.vaeldor.ult.idle = 0; window.vaeldor.ult.fill(); }")
        print('miejsce', pg.evaluate('window.__S'))
        pg.keyboard.press('KeyU'); t0 = time.time(); frames = []
        for s in ([0.2, 0.65, 1.1, 1.42, 1.58, 1.85, 2.35, 2.75, 3.1] if st == '1' else [0.2, 0.55, 1.0, 1.32, 1.55, 1.8, 2.2, 2.55, 2.9]):
            d = s - (time.time() - t0)
            if d > 0: pg.wait_for_timeout(int(d * 1000))
            real = pg.evaluate("() => window.vaeldor.ult.cast ? window.vaeldor.ult.cast.t : -1")
            frames.append((real, Image.open(io.BytesIO(pg.screenshot())).convert('RGB')))
        pg.wait_for_timeout(1500)
        print(st, 'wilki:', pg.evaluate("() => window.vaeldor.enemies.filter(e=>e.def.sprite==='wolf').slice(0,3).map(e=>[Math.round(e.hp),e.alive])"), 'active', pg.evaluate("() => window.vaeldor.ult.active"))
        w, h = frames[0][1].size
        sheet = Image.new('RGB', (w // 2 * 3, h // 2 * 3))
        for i, (t, im) in enumerate(frames):
            im = im.resize((w // 2, h // 2)); ImageDraw.Draw(im).text((8, 8), f'{t:.2f} s', fill=(255, 230, 160))
            sheet.paste(im, ((i % 3) * (w // 2), (i // 3) * (h // 2)))
        sheet.save(f'{out}/wlocznia_{st}_klatki.png')
        ctx.close()
    print('errors:', sorted(set(errs))[:8])
    b.close()
