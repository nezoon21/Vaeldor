import json, sys
from playwright.sync_api import sync_playwright
import serve
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width':1100,'height':700})
    serve.attach(pg)
    pg.on('pageerror', lambda e: print('ERR', e))
    pg.goto(serve.HOST + '/?mapa=hollowmere&nowa=1'); pg.wait_for_timeout(4000)
    r = pg.evaluate("""() => { const w = window.vaeldor.world; return {spawn:w.spawn, w:w.w, h:w.h, objs: w.objects.map(o=>[o.def.name,o.def.kind||'',Math.round(o.x),Math.round(o.y),o.def.frames[0].width,o.def.frames[0].height, o.def.fade?JSON.stringify(o.def.fade):'', o.def.shadow?o.def.shadow.type:'']), keys:Object.keys(window.vaeldor.assets), hero:Object.keys(window.vaeldor.assets.hero)} }""")
    print(r['spawn'], r['w'], r['h'], r['keys'], r['hero'])
    from collections import Counter
    for o in r['objs']:
        if o[0] not in ('grass','flower') : print(o)
    b.close()
