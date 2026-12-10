# Porównanie pakietu głębi: python3 glebia.py -> concept/glebia/*.png (headless, page.route, HUD ukryty)
import base64, io, os
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont
import serve
OUT = os.path.join(serve.ROOT, 'concept', 'glebia'); os.makedirs(OUT, exist_ok=True)
def font(n):
    for f in ('/System/Library/Fonts/Supplemental/Georgia Bold.ttf', '/System/Library/Fonts/Helvetica.ttc'):
        if os.path.exists(f): return ImageFont.truetype(f, n)
    return ImageFont.load_default()
HIDE = "for (const id of ['hud','status','vitals','hotbar','purse','boot']) { const e=document.getElementById(id); if(e) e.style.display='none'; } document.querySelectorAll('.msg,#message,#hud-msg,.toast').forEach(e=>e.style.display='none');"
def shot(pg, q, hour, pos=None):
    pg.goto(serve.HOST + f'/?mapa=hollowmere&nowa=1&czas={hour}&{q}'); pg.wait_for_timeout(4500)
    pg.keyboard.press('Enter'); pg.wait_for_timeout(800)
    if pos: pg.evaluate(f"() => {{ const p = window.vaeldor.player; p.x = {pos[0]}; p.y = {pos[1]}; }}"); pg.wait_for_timeout(900)
    pg.evaluate(HIDE); pg.wait_for_timeout(300)
    return Image.open(io.BytesIO(pg.screenshot())).convert('RGB')
def pair(a, b, la, lb, path):
    w, h = a.size; S = Image.new('RGB', (w*2+24, h+52), (14, 14, 22)); d = ImageDraw.Draw(S)
    for i, (im, l) in enumerate(((a, la), (b, lb))):
        x = 8 + i*(w+8); d.text((x+4, 12), l, fill=(235, 215, 170), font=font(26)); S.paste(im, (x, 44))
    S.save(path)
import sys
which = sys.argv[1] if len(sys.argv) > 1 else 'all'
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1280, 'height': 720})
    serve.attach(pg)
    pg.on('pageerror', lambda e: print('ERR', e)); pg.on('console', lambda m: m.type == 'error' and print('CERR', m.text))
    for hour, pos in ((14, None), (19, None), (22, None)):
        a = shot(pg, 'glebia=0', hour, pos); c = shot(pg, 'glebia=1', hour, pos)
        a.save(os.path.join(OUT, f'przed_{hour}.png')); c.save(os.path.join(OUT, f'po_{hour}.png'))
        pair(a, c, f'Przed  {hour}:00', f'Po: pakiet głębi  {hour}:00', os.path.join(OUT, f'glebia_przed_po_{hour}.png'))
    b.close()
print('ok')
