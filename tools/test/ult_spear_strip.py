"""Pasek klatek samego bohatera w ulcie włóczni (WebKit). python3 tools/test/ult_spear_strip.py port plik.png [12]"""
import sys, base64
from playwright.sync_api import sync_playwright
port, out, st = sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else '2'
with sync_playwright() as p:
    b = p.webkit.launch(); pg = b.new_page(viewport={'width': 900, 'height': 560}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(f'http://127.0.0.1:{port}/?nowa=1&mapa=hollowmere&czas=12&pogoda=clear&wl={st}&lad=A')
    pg.wait_for_function('window.vaeldor && window.vaeldor.flags && window.vaeldor.ult', timeout=90000); pg.wait_for_timeout(2500)
    url = pg.evaluate("""() => { const v = window.vaeldor, f = v.flags; f.inv.items.hunting_spear = 1; f.char.equip = { ...(f.char.equip || {}), weapon: 'hunting_spear' };
      v.player.x = 800; v.player.y = 880; v.player.facing = 'right'; v.ult.idle = 0; v.ult.fill(); v.ult.tryCast();
      const N = 36, W = 9, cw = 90, ch = 110, c = document.createElement('canvas'); c.width = cw * W; c.height = ch * 4; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.fillStyle = '#46603c'; g.fillRect(0, 0, c.width, c.height);
      for (let i = 0; i < N; i++) { v.ult.update(0.09); const s = v.player.sortables().find((q) => q.id === 0); const X = (i % W) * cw, Y = Math.floor(i / W) * ch; g.drawImage(s.img, X + cw / 2 - s.img.width / 2, Y + ch - s.img.height + 8);
        g.fillStyle = '#ffe6a0'; g.fillText((0.09 * (i + 1)).toFixed(2), X + 3, Y + 10); }
      const big = document.createElement('canvas'); big.width = c.width * 2; big.height = c.height * 2; const b = big.getContext('2d'); b.imageSmoothingEnabled = false; b.drawImage(c, 0, 0, big.width, big.height); return big.toDataURL(); }""")
    open(out, 'wb').write(base64.b64decode(url.split(',')[1])); print('errors', errs); b.close()
