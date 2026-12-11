"""Zywioly broni: statusy na trafieniu, reakcja Para, umiejetnosc H, zrzuty.
python3 tools/test/elem_game_test.py [port] [katalog] [gemy np. ember_shard,frost_shard]"""
import sys, json
from playwright.sync_api import sync_playwright
port = sys.argv[1] if len(sys.argv) > 1 else '8123'
out = sys.argv[2] if len(sys.argv) > 2 else 'docs/zywioly'
gems = (sys.argv[3] if len(sys.argv) > 3 else 'ember_shard,frost_shard').split(',')
tag = sys.argv[4] if len(sys.argv) > 4 else '_'.join(g.split('_')[0] for g in gems)
errs = []
CLIP = {'x': 330, 'y': 150, 'width': 440, 'height': 300}
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 1100, 'height': 700}, device_scale_factor=2)
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' or 'ELEM' in m.text else None)
    pg.goto(f'http://127.0.0.1:{port}/?nowa=1&mapa=hollowmere&czas=12&pogoda=clear')
    pg.wait_for_function('window.__dbg && window.__dbg.player', timeout=60000)
    pg.wait_for_timeout(1500)
    J = pg.evaluate
    J("""(gems) => { const v = window.vaeldor, f = v.flags; f.char = f.char || {}; f.char.equip = { ...(f.char.equip || {}), weapon: 'short_sword' };
      f.char.mods = { ...(f.char.mods || {}), weapon: { gems } }; f.char.pref = { wtype: 'sword', weapon: 'short_sword', mods: {} }; }""", gems)
    pg.wait_for_timeout(600)
    SETUP = """([n, px, py]) => { const v = window.vaeldor, P = v.player, ws = v.enemies.filter(x => x.def.sprite === 'wolf').slice(0, n);
      P.x = px; P.y = py; P.facing = 'right'; P.atk = null; P.stumble = 0; P.invuln = 99; v.flags.vit.sta = 999; v.flags.vit.hp = 999; v.flags.vit.mana = 999;
      ws.forEach((e, i) => { e.mapId = 'hollowmere'; e.active = true; e.alive = true; e.hp = e.def.hp * 3; e.def = { ...e.def, hp: e.def.hp * 3 }; e.state = 'idle'; e.stun = 0; e.poise = e.maxPoise; e.st = null;
        e.home = { x: px + 26 + i * 22, y: py - 10 + (i % 2) * 20 }; e.x = e.home.x; e.y = e.home.y; e.aggro = 0; e.update = (function (u) { return function (dt, env) { u.call(this, dt, env); this.state === 'chase' && (this.state = 'idle'); }; })(e.update); });
      return ws.length; }"""
    print('wilki:', J(SETUP, [3, 700, 230]))
    pg.wait_for_timeout(300)
    pg.screenshot(path=f'{out}/{tag}_0_idle.png', clip=CLIP)
    for i in range(4):
        pg.keyboard.press('KeyJ'); pg.wait_for_timeout(120)
        if i == 1: pg.screenshot(path=f'{out}/{tag}_1_swing.png', clip=CLIP)
        pg.wait_for_timeout(520)
        st = J("() => window.vaeldor.enemies.filter(e => e.st).map(e => JSON.stringify({b: !!(e.st.burn), c: e.st.chill && e.st.chill.n, f: e.st.frozen > 0, hp: e.hp}))")
        print('cios', i + 1, st)
        print('  hp', J("() => window.vaeldor.enemies.filter(e=>e.def.sprite==='wolf').slice(0,3).map(e => [Math.round(e.x), Math.round(e.y), e.hp, e.def.hp, e.state, e.present])"), J('() => [window.vaeldor.player.x, window.vaeldor.player.y, window.vaeldor.player.weaponElem]'))
    pg.screenshot(path=f'{out}/{tag}_2_status.png', clip=CLIP)
    J(SETUP, [3, 700, 230]); pg.wait_for_timeout(200)
    pg.keyboard.press('KeyH')
    pg.wait_for_timeout(330)                                              # po ladowaniu: fala i luki sie rodza
    J("() => { const f = window.vaeldor.fx; f.update = () => {}; }")           # zamroz efekty na klatce do zrzutu
    for k, age in enumerate((0.08, 0.2, 0.34)):
        J("(a) => { const f = window.vaeldor.fx; f.novas.forEach(n => n.age = a); f.arcs.forEach(r => r.age = Math.min(0.2, a * 0.6)); }", age)
        pg.wait_for_timeout(250); pg.screenshot(path=f'{out}/{tag}_n{k}.png', clip=CLIP)
    print('po H:', J("() => window.vaeldor.enemies.filter(e => e.alive && e.hp < e.def.hp).length + ' ranni, st=' + window.vaeldor.enemies.filter(e => e.st).length"))
    pg.wait_for_timeout(1500)
    pg.screenshot(path=f'{out}/{tag}_6_after.png', clip=CLIP)
    b.close()
print('bledy:', errs[:6] or 'brak')
