"""Balans i kontrola zywiolow: czas zabicia wilka (bot J), strata HP, obrazenia H, FPS, bledy.
python3 tools/test/elem_balance.py [port]"""
import sys, json
from playwright.sync_api import sync_playwright
port = sys.argv[1] if len(sys.argv) > 1 else '8123'
errs = []
CASES = [('brak', []), ('zar', ['ember_shard']), ('lod', ['frost_shard']), ('burza', ['storm_shard']), ('zar+lod', ['ember_shard', 'frost_shard']), ('burza+zar', ['storm_shard', 'ember_shard']), ('zar x2', ['ember_shard', 'ember_shard'])]
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 900, 'height': 600})
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.goto(f'http://127.0.0.1:{port}/?nowa=1&mapa=hollowmere&czas=12&pogoda=clear')
    pg.wait_for_function('window.__dbg && window.__dbg.player', timeout=60000)
    pg.wait_for_timeout(1500)
    J = pg.evaluate
    SET = """([gems, n]) => { const v = window.vaeldor, f = v.flags; f.char.equip.weapon = 'short_sword'; f.char.mods = { weapon: { gems } };
      f.char.pref = { wtype: 'sword', weapon: 'short_sword', mods: {} }; const P = v.player; P.x = 700; P.y = 230; P.facing = 'right'; P.atk = null; P.invuln = 0; P.dead = false;
      f.vit.hp = 999; f.vit.sta = 999; f.vit.mana = 999;
      const all = v.enemies.filter(x => x.def.sprite === 'wolf'); all.forEach(e => { e.alive = false; e.present && 0; });
      const ws = all.slice(0, n); ws.forEach((e, i) => { e.mapId = 'hollowmere'; e.active = true; e.alive = true; e.st = null; e.hp = e.def.hp; e.state = 'idle'; e.stun = 0; e.poise = e.maxPoise;
        e.home = { x: 735 + i * 18, y: 230 + (i % 2) * 14 }; e.x = e.home.x; e.y = e.home.y; e.kx = e.ky = 0; });
      window.__ws = ws; window.__hp0 = f.vit.hp; return ws.length; }"""
    print('=== 8 ciosow J w nieruchomego wilka (hp 2000), potem 3 s statusow: lacznie obrazen, vs brak')
    base = None
    for name, gems in CASES:
        R = []
        for rep in range(2):
            J(SET, [gems, 1]); J("() => { const e = window.__ws[0]; e.def = { ...e.def, hp: 2000 }; e.hp = 2000; e.update = function () { this.flash = 0; }; window.vaeldor.cds.elem = 0; }"); pg.wait_for_timeout(200)
            for k in range(8):
                J("() => { const P = window.vaeldor.player, e = window.__ws[0]; P.x = e.x - 24; P.y = e.y; P.facing = 'right'; e.kx = e.ky = 0; e.x = e.home.x; e.y = e.home.y; }")
                pg.keyboard.press('KeyJ'); pg.wait_for_timeout(420)
            pg.wait_for_timeout(3000)
            R.append(2000 - J('() => window.__ws[0].hp'))
        avg = sum(R) / len(R); base = base or avg
        print(f'  {name:10s} lacznie {avg:6.1f}  ({avg / base * 100:4.0f}% bazy)  proby {R}')
    print('=== umiejetnosc H vs 3 wilki: obrazenia zadane po 1.2 s, mana/kondycja, odnowienie')
    for name, gems in CASES[1:4]:
        J(SET, [gems, 3]); J('() => { window.vaeldor.cds.elem = 0; }'); pg.wait_for_timeout(200)
        J("() => { window.__ws.forEach(e => { e.update = () => {}; }); }")
        m0 = J('() => [window.vaeldor.flags.vit.mana, window.vaeldor.flags.vit.sta]')
        pg.keyboard.press('KeyH'); pg.wait_for_timeout(1300)
        dmg = J('() => window.__ws.map(e => e.def.hp - e.hp)'); st = J('() => window.__ws.map(e => !!(e.st && (e.st.burn || e.st.chill || e.st.frozen > 0)) )')
        m1 = J('() => [window.vaeldor.flags.vit.mana, window.vaeldor.flags.vit.sta]')
        pg.keyboard.press('KeyH'); pg.wait_for_timeout(300)
        dmg2 = J('() => window.__ws.map(e => e.def.hp - e.hp)')
        print(f'  {name:6s} obr {dmg} statusy {st} mana {m0[0]:.0f}->{m1[0]:.0f} sta {m0[1]:.0f}->{m1[1]:.0f} | drugi H w cd bez efektu: {"tak" if dmg2 == dmg else "NIE (" + str(dmg2) + ")"}')
    print('=== H bez kamienia:')
    J(SET, [[], 1]); pg.wait_for_timeout(200); pg.keyboard.press('KeyH'); pg.wait_for_timeout(500)
    print('  mana po H bez kamienia:', J('() => window.vaeldor.flags.vit.mana'))
    print('=== FPS (walka z 3 wilkami, 4 s): brak vs zar+burza')
    for name, gems in (('brak', []), ('zar+burza', ['ember_shard', 'storm_shard'])):
        J(SET, [gems, 3]); pg.wait_for_timeout(300)
        fps = J("""() => new Promise(r => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 > 4000) r(n / 4); else requestAnimationFrame(f); }; requestAnimationFrame(f); })""" )
        print(f'  {name}: ~{fps:.0f} fps (bez klawiszy)')
    b.close()
print('bledy:', errs[:8] or 'brak')
