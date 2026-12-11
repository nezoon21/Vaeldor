"""Wlocznia w walce (2.5D): zasieg pchniecia, stozek, szeroki zamach, rzut (oba tryby), dystans vs wilk.
python3 tools/test/spear_game_test.py [port] [katalog_zrzutow]"""
import sys, json
from playwright.sync_api import sync_playwright
port = sys.argv[1] if len(sys.argv) > 1 else '8765'
out = sys.argv[2] if len(sys.argv) > 2 else '/tmp'
errs = []
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 1100, 'height': 700})
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    mode = sys.argv[3] if len(sys.argv) > 3 else '2'
    WID = sys.argv[4] if len(sys.argv) > 4 else 'hunting_spear'
    DX = int(sys.argv[5]) if len(sys.argv) > 5 else 30
    pg.goto(f'http://127.0.0.1:{port}/?nowa=1&mapa=hollowmere&czas=12&pogoda=clear&rzut={mode}')
    pg.wait_for_function('window.__dbg && window.__dbg.player', timeout=40000)
    pg.wait_for_timeout(1500)
    J = lambda code: pg.evaluate(code)
    J("""() => { const v = window.vaeldor, f = v.flags; f.char = f.char || {}; f.inv = f.inv || { gold: 0, items: {} };
      f.inv.items.WID_ = 1; f.char.equip = { ...(f.char.equip || {}), weapon: 'WID_' };
      f.char.pref = { wtype: 'spear', weapon: 'hunting_spear', mods: {} }; f.char.attrs = f.char.attrs; f.vit = f.vit || {}; }""".replace('WID_', WID))
    pg.wait_for_timeout(500)
    # ustaw scene: gracz w polu, wilk zamrozony przed nim
    SETUP = """([px, py, d, dy]) => { const v = window.vaeldor, P = v.player, e = v.enemies.find(x => x.def.sprite === 'wolf');
      window.__w = e; P.x = px; P.y = py; P.facing = 'right'; P.atk = null; P.stumble = 0; P.dash = null; P.roll = null; P.invuln = 99;
      e.update = () => {}; e.mapId = 'hollowmere'; e.active = true; e.alive = true; e.hp = e.def.hp; e.state = 'idle'; e.stun = 0; e.poise = e.maxPoise;
      e.x = px + d; e.y = py; const off = e.centerY() - (py - 8); e.y = py - off + dy; e.home = { x: e.x, y: e.y };
      const vit = v.flags.vit; vit.sta = 999; vit.hp = 999; return [e.x, e.y, e.present]; }"""
    def one(d, dy=0, keys=('KeyJ',), wait=700):
        r = J(f"({SETUP})({json.dumps([700, 300, d, dy])})")
        pg.wait_for_timeout(120)
        for k in keys:
            pg.keyboard.press(k); pg.wait_for_timeout(wait)
        pg.wait_for_timeout(300)
        return J("() => window.__w.def.hp - window.__w.hp")
    print('present:', J("() => window.vaeldor.enemies.find(x => x.def.sprite==='wolf').present"))
    print('--- pchniecie (1. cios), obrazenia wg dystansu dx (dy=0):')
    for d in (6, 10, 16, 24, 32, 38, 42, 46, 50):
        print(f'  d={d:2d} -> {one(d)}')
    print('--- pchniecie, odchylenie boczne dy przy dx=30:')
    for dy in (0, 6, 12, 18, 26):
        print(f'  dy={dy:2d} -> {one(30, dy)}')
    print('--- seria 3 ciosow (pchniecie, pchniecie, szeroki zamach), wilk zamrozony, dx=30, powtorzone 3x:')
    SERIES = """() => new Promise((res) => { const e = window.__w, P = window.vaeldor.player, out = []; let last = null, hp = e.hp, n = 0, t0 = performance.now();
      const key = (c, d) => window.dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: c }));
      const iv = setInterval(() => { key('KeyJ', false);
        if (P.atk && P.atk !== last) { last = P.atk; n++; }
        if (last && !P.atk) { out.push({ n, big: P.lastBig, kind: P.lastKind, dmg: hp - e.hp }); hp = e.hp; last = null; }
        if (!P.atk && n < 3 && !P.stumble) key('KeyJ', true); else if (P.atk && P.atk.t / P.atk.dur > 0.78 && n < 3) key('KeyJ', true);
        if (out.length >= 3 || performance.now() - t0 > 4000) { clearInterval(iv); res(out); } }, 25); })"""
    for r in range(3):
        J(f"({SETUP})({json.dumps([700, 300, DX, 0])})"); J("() => { window.__w.hp = 999; window.__w.def = { ...window.__w.def, hp: 999 }; }")
        pg.wait_for_timeout(1700)  # zeruje rytm
        print('  ', json.dumps(J(SERIES.replace('window.__w', 'window.__w'))))
    print('--- rzut (B), tryb', mode)
    STAT = "() => { const f = window.vaeldor.flags, P = window.vaeldor.player, e = window.__w; return JSON.stringify({ weapon: f.char.equip.weapon, thrown: f.char.thrown, spears: (f.inv.items.hunting_spear || 0), jav: (f.inv.items.javelin || 0), sta: Math.round(f.vit.sta), wolfLost: e.def.hp - e.hp, px: Math.round(P.x) }); }"
    for d, label in [(int(x), 'rzut z ' + x) for x in (sys.argv[6].split(',') if len(sys.argv) > 6 else ['120', '200', '260'])]:
        J(f"({SETUP})({json.dumps([500, 300, d, 0])})"); J("() => { const f = window.vaeldor.flags; f.char.equip.weapon = '" + WID + "'; f.char.thrown = null; window.__w.hp = window.__w.def.hp; if (window.__w.def.hp > 100) window.__w.def = { ...window.__w.def, hp: 26 }; window.__w.hp = 26; if (!f.inv.items.javelin) f.inv.items.javelin = 6; }")
        pg.wait_for_timeout(300)
        pg.keyboard.press('KeyB'); pg.wait_for_timeout(1800)
        print(' ', label, J(STAT))
        pg.screenshot(path=f'{out}/spear_throw_{d}.png')
        # podniesienie: podejdz do wylądowanej wlocznii (trafienie: pozycja wilka, pudlo: 230 px od gracza)
        tx = 500 + (d if d < 230 else 230)
        J(f"() => {{ const P = window.vaeldor.player; P.x = {tx}; P.y = 300; }}"); pg.wait_for_timeout(700)
        print('   po podniesieniu:', J(STAT))
    pg.screenshot(path=f'{out}/spear_geom.png')
    print('errors:', sorted(set(errs))[:8])
    b.close()
