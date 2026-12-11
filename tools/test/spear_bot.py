"""Bot walki: wlocznia vs miecz vs stado wilkow w grze (2.5D). Prosty bot klawiszowy (4 kierunki), mierzy czas zabicia i utracone HP.
python3 tools/test/spear_bot.py [port] [bron:hunting_spear|short_sword] [liczba_wilkow] [powtorzenia] [kiting 0|1]"""
import sys, json
from playwright.sync_api import sync_playwright
port = sys.argv[1] if len(sys.argv) > 1 else '8765'
weapon = sys.argv[2] if len(sys.argv) > 2 else 'hunting_spear'
nw = int(sys.argv[3]) if len(sys.argv) > 3 else 1
reps = int(sys.argv[4]) if len(sys.argv) > 4 else 3
kite = int(sys.argv[5]) if len(sys.argv) > 5 else 0
BOT = """([wid, nw, kite]) => new Promise((resolve) => {
  const v = window.vaeldor, P = v.player, f = v.flags, wolves = v.enemies.filter(e => e.def.sprite === 'wolf').slice(0, nw);
  const FAC = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
  f.char.equip = { ...f.char.equip, weapon: wid }; f.inv.items[wid] = 1;
  P.x = 700; P.y = 230; P.facing = 'right'; P.atk = null; P.stumble = 0; P.dash = null; P.invuln = 0; P.dead = false;
  f.vit.hp = 105; f.vit.sta = 110;
  wolves.forEach((e, i) => { const a = i / nw * Math.PI * 2 + 0.4; e.mapId = 'hollowmere'; e.active = true; e.alive = true; e.hp = e.def.hp; e.stun = 0; e.poise = e.maxPoise;
    e.x = P.x + Math.cos(a) * 55; e.y = P.y + Math.sin(a) * 55; e.home = { x: e.x, y: e.y }; e.enter('chase'); });
  const down = new Set();
  const key = (c, d) => { if (d && !down.has(c)) { down.add(c); window.dispatchEvent(new KeyboardEvent('keydown', { code: c })); } if (!d && down.has(c)) { down.delete(c); window.dispatchEvent(new KeyboardEvent('keyup', { code: c })); } };
  const mv = (k) => ['KeyW', 'KeyA', 'KeyS', 'KeyD'].forEach(c => key(c, c === k));
  const isSpear = wid.includes('spear'), R = isSpear ? 44 : 29, COS = isSpear ? 0.7 : 0.35, t0 = performance.now(), hp0 = f.vit.hp;
  let swings = 0, lastAtk = null, tr = [];
  const iv = setInterval(() => {
    const alive = wolves.filter(e => e.alive && e.hp > 0), t = (performance.now() - t0) / 1000;
    if (!alive.length || P.dead || f.vit.hp <= 0 || t > (window.__cap || 50)) {
      clearInterval(iv); mv(null); key('KeyJ', false);
      resolve({ t: +t.toFixed(1), won: !alive.length, hpLost: hp0 - Math.max(0, f.vit.hp), swings, left: alive.length, tr });
      return;
    }
    if (Math.floor(t * 2) !== tr.n) { tr.n = Math.floor(t * 2); if (tr.length < 6) tr.push([wolves[0].state, Math.round(wolves[0].x - P.x), Math.round(wolves[0].y - P.y), Math.round(P.x), Math.round(P.y), P.facing, !!P.atk]); }
    if (P.atk && P.atk !== lastAtk) { swings++; lastAtk = P.atk; }
    let best = null; for (const e of alive) { const d = Math.hypot(e.x - P.x, e.centerY() - (P.y - 8)); if (!best || d < best.d) best = { e, d }; }
    const e = best.e, dx = e.x - P.x, dy = e.centerY() - (P.y - 8), d = best.d, fa = FAC[P.facing], cos = (dx * fa[0] + dy * fa[1]) / (d || 1);
    key('KeyJ', false);
    if (P.stumble > 0) { mv(null); return; }
    if (P.atk) { mv(null); if (P.atk.t / P.atk.dur > 0.8) key('KeyJ', true); return; }
    if (d <= R && cos >= COS) { mv(null); key('KeyJ', true); return; }
    if (kite && d < 16) { mv(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'KeyA' : 'KeyD') : (dy > 0 ? 'KeyW' : 'KeyS')); return; }
    mv(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'KeyD' : 'KeyA') : (dy > 0 ? 'KeyS' : 'KeyW'));
  }, 40);
})"""
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 900, 'height': 600})
    errs = []
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.goto(f'http://127.0.0.1:{port}/?nowa=1&mapa=hollowmere&czas=12&pogoda=clear')
    pg.wait_for_function('window.__dbg && window.__dbg.player', timeout=40000)
    pg.wait_for_timeout(1500)
    pg.evaluate("() => { const f = window.vaeldor.flags; f.char = f.char || {}; f.inv = f.inv || { gold: 0, items: {} }; }")
    res = []
    pg.evaluate('() => { window.__cap = 45; }')
    for i in range(reps):
        r = pg.evaluate(BOT, [weapon, nw, kite]); res.append(r); print(weapon, nw, 'wilk', r); pg.wait_for_timeout(800)
    w = sum(1 for r in res if r['won'])
    print(f'WYNIK {weapon} x{nw}: wygrane {w}/{len(res)}, sr. czas {sum(r["t"] for r in res)/len(res):.1f}s, sr. utrata HP {sum(r["hpLost"] for r in res)/len(res):.0f}', 'bledy:', errs[:3])
    pg.screenshot(path='/tmp/spear_bot_last.png')
    b.close()
