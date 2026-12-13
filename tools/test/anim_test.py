"""Animacje bohatera (WebKit): paski klatek chodu, biegu, ciosów każdą bronią i gardy. python3 tools/test/anim_test.py port plik.png"""
import sys, base64
from playwright.sync_api import sync_playwright
port, out = sys.argv[1], sys.argv[2]
with sync_playwright() as p:
    b = p.webkit.launch(); pg = b.new_page(viewport={'width': 900, 'height': 560}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.goto(f'http://127.0.0.1:{port}/?nowa=1&mapa=hollowmere&czas=12&pogoda=clear')
    pg.wait_for_function('window.vaeldor && window.vaeldor.flags && window.__dbg.player', timeout=90000); pg.wait_for_timeout(2500)
    url = pg.evaluate("""() => { const v = window.vaeldor, P = v.player; P.x = 800; P.y = 880; P.facing = 'right';
      const rows = [['chód', 'walk'], ['bieg', 'run'], ['miecz', 'sword'], ['katana', 'katana'], ['włócznia', 'spear'], ['topór', 'axe'], ['maczuga', 'club'], ['sztylet', 'knife'], ['pięści', 'fist'], ['garda', 'guard']];
      const cw = 84, ch = 70, N = 10, c = document.createElement('canvas'); c.width = cw * N + 60; c.height = ch * rows.length; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.fillStyle = '#46603c'; g.fillRect(0, 0, c.width, c.height);
      rows.forEach(([name, k], r) => { g.fillStyle = '#ffe6a0'; g.fillText(name, 4, r * ch + 40);
        for (let i = 0; i < N; i++) { P.atk = null; P.guardT = -1; P.anim = 'idle'; P.moving = false; P.stance = null; P.ghosts.length = 0; P.guardKind = 'fist';
          if (k === 'walk' || k === 'run') { if (i > 7) break; P.anim = k; P.moving = true; P.animTime = (k === 'walk' ? 0.075 : 0.055) * i + 0.001; }
          else if (k === 'guard') { P.guardKind = 'sword'; P.guardT = i * 0.06; P.animTime = i * 0.2; }
          else { P.nextSign = 1; P.startAttack(k, false, { force: true }); P.atk.sign = 1; P.atk.t = P.atk.dur * (0.02 + i * 0.098); }
          const s = P.sortables().find((q) => q.id === 0 || q.id === undefined); const foot = v.assets.hero.foot;
          const dx = s.x - (Math.round(P.x) - foot.x), dy = s.y - (Math.round(P.y) - foot.y);
          g.drawImage(s.img, 60 + i * cw + 30 - foot.x + dx, r * ch + ch - 8 - foot.y + dy); } });
      P.atk = null; P.guardT = -1;
      const big = document.createElement('canvas'); big.width = c.width * 2; big.height = c.height * 2; const b2 = big.getContext('2d'); b2.imageSmoothingEnabled = false; b2.drawImage(c, 0, 0, big.width, big.height); return big.toDataURL(); }""")
    open(out, 'wb').write(base64.b64decode(url.split(',')[1]))
    for keys in (['KeyD'], ['ShiftLeft', 'KeyD']):
        for k in keys: pg.keyboard.down(k)
        pg.wait_for_timeout(700)
        for k in keys: pg.keyboard.up(k)
    pg.keyboard.press('Space'); pg.wait_for_timeout(700); pg.keyboard.press('KeyJ'); pg.wait_for_timeout(700)
    print('errors', sorted(set(errs))[:5]); b.close()
