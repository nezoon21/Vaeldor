"""Koncepcje skilli Q/R/G dużych mieczy (1 „Orka”, 2 „Młot”): klatki z riga hero.py, render concept/miecz/skille.js.
python3 tools/art/skill_concepts.py [katalog_klatek_kontrolnych]  ->  concept/miecz/skille_1.gif, skille_2.gif"""
import base64, io, math, os, sys, mimetypes
import numpy as np
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'tools', 'art'))
import hero as HR
from playwright.sync_api import sync_playwright


def K(ms, ang, hand, view='side', lean=0, drop=0, legs=(-2, 2), swing=False, z=0, x=0, sq=1.0, behind=False, ev=None, flare=0):
    return dict(ms=ms, ang=ang, hand=list(hand), view=view, lean=lean, drop=drop, legs=list(legs), swing=swing, z=z, x=x,
                sq=sq, behind=behind, ev=ev or [], flare=flare)


def body(k):
    c = HR.Canvas()
    b = int(round(k['drop']))
    hx, hy = k['hand']
    th = math.radians(k['ang'])
    h2 = (max(2, min(22, hx - 2.8 * math.cos(th) * k['sq'])), max(6, min(34, hy - 2.8 * math.sin(th))))
    view = k['view']
    if view in ('side', 'left'):
        px = 23 - hx if view == 'left' else hx
        p2 = (23 - h2[0], h2[1]) if view == 'left' else h2
        sx, sy = 11.5 + round(k['lean']), 18 + b
        a = math.degrees(math.atan2((hy - sy) / .9, px - sx))
        HR.body_side(c, b, None, False, lean_px=k['lean'], arm=(a, math.hypot(px - sx, (hy - sy) / .9)), stance=tuple(k['legs']),
                     flare=k['flare'], arm2=p2)
        img = HR.render(c)
        if view == 'left':
            img = img[:, ::-1]
    else:
        wide = abs(k['legs'][1] - k['legs'][0]) * .5
        HR.body_front(c, b, 0, 0, [(10 - wide, 0), (10 + wide, 0)], view == 'back', False, arm_pos=(hx, hy), arm_pos_l=h2)
        img = HR.render(c)
    buf = io.BytesIO()
    Image.fromarray(img).save(buf, 'PNG')
    k['img'] = 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode()
    k['hand2'] = list(h2)
    return k


REST = lambda ms, x=0: K(ms, -38, (17, 25), x=x)


def run(x0, x1, n, ms, ang, hand, **kw):
    """Bieg z klingą: nogi na zmianę, równy postęp po ziemi."""
    legs = [(-5, 5), (-1, 1), (5, -5), (1, -1)]
    return [K(ms, ang + (i % 2) * 3, hand, legs=legs[i % 4], drop=(i % 2), x=x0 + (x1 - x0) * (i + 1) / n, swing=False, **kw) for i in range(n)]


def spin(x, low=0, drop=0):
    """Jeden ciężki obrót: powolny start, miecz ciągnie postać."""
    d, h = drop, low
    return [K(150, -296 + 0, (10, 24 + h), view='back', sq=.75, drop=d, x=x, swing=True, behind=True),
            K(110, -200 + 0, (5, 23 + h), view='left', sq=1, drop=d, x=x + 1, swing=True, behind=True),
            K(95, -90, (12, 27 + h), view='front', sq=.7, drop=d, x=x + 2, swing=True, ev=['ring']),
            K(95, 2, (20, 23 + h), lean=3, drop=d + 1, legs=(-4, 4), x=x + 4, swing=True, ev=['cut'], flare=3)]


# ---- 1 „Orka”: klinga ryje ziemię; Q szarża i cięcie od dołu, R obrót z poślizgiem, G wysoki zamach i szczelina
ONE = {
    'Q': [REST(300),
          K(170, 140, (10, 26), lean=1, drop=2, legs=(-4, 3), swing=True, behind=True),
          K(130, 158, (9, 27), lean=3, drop=3, legs=(-5, 4), behind=True),
          *run(0, 56, 6, 70, 156, (9, 27), lean=4, behind=True, flare=4, ev=['drag']),
          K(90, 150, (10, 28), lean=3, drop=3, legs=(-4, 5), x=62, behind=True),
          K(70, 78, (15, 30), lean=2, drop=3, legs=(-5, 5), swing=True, x=66, ev=['up']),
          K(80, -55, (20, 17), lean=-1, legs=(-3, 6), swing=True, x=72, z=3, ev=['cut']),
          K(340, -84, (17, 12), lean=-3, legs=(-3, 5), x=73),
          K(220, -20, (17, 22), lean=0, legs=(-2, 3), x=66, swing=True), REST(200, 40), REST(300, 0)],
    'R': [REST(300, 30),
          K(180, 130, (10, 25), lean=1, drop=2, legs=(-4, 3), x=30, swing=True, behind=True),
          K(260, 172, (6, 24), lean=3, drop=3, legs=(-5, 4), x=29, behind=True, ev=['load']),
          *spin(30),
          K(130, 22, (19, 27), lean=4, drop=2, legs=(-2, 6), x=42, swing=True, ev=['skid'], flare=3),
          K(420, 38, (19, 29), lean=2, drop=3, legs=(-5, 5), x=45),
          K(200, -30, (17, 24), x=38, swing=True), REST(400, 30)],
    'G': [REST(300, 40),
          K(200, -100, (14, 14), drop=1, legs=(-3, 3), x=40, swing=True),
          K(260, -165, (10, 11), lean=-3, legs=(-4, 4), x=40, behind=True, swing=True),
          K(380, -198, (9, 12), lean=-4, drop=2, legs=(-5, 4), x=40, behind=True, ev=['load']),
          K(60, -80, (14, 8), legs=(-4, 4), x=43, swing=True),
          K(70, 40, (19, 30), lean=4, drop=4, legs=(-5, 6), x=50, swing=True, ev=['slam', 'cut']),
          K(620, 41, (19, 31), lean=4, drop=4, legs=(-5, 6), x=50),
          K(160, -20, (16, 24), lean=-3, drop=1, legs=(-5, 4), x=47, swing=True, ev=['tear']),
          K(240, -40, (16, 24), lean=-1, x=44), REST(300, 40)],
}
# ---- 2 „Młot”: ciężar z góry; Q wyskok i rąbnięcie, R niski obrót po ziemi, G krok, wbicie i wyrwanie płyt
TWO = {
    'Q': [REST(300),
          K(150, 70, (14, 29), lean=2, drop=4, legs=(-4, 4), swing=True),
          K(110, -120, (14, 14), lean=0, legs=(-2, 3), z=9, x=12, swing=True, ev=['jump']),
          K(130, -170, (10, 10), lean=-3, legs=(-1, 4), z=24, x=30, behind=True, swing=True),
          K(150, -196, (9, 11), lean=-4, legs=(1, 5), z=28, x=46, behind=True),
          K(80, -100, (14, 9), lean=0, legs=(-2, 4), z=18, x=58, swing=True),
          K(70, 46, (19, 30), lean=4, drop=4, legs=(-6, 6), x=66, swing=True, ev=['slam', 'cut']),
          K(150, 46, (19, 31), lean=5, drop=5, legs=(-6, 6), x=72, ev=['skid']),
          K(420, 44, (19, 31), lean=4, drop=4, legs=(-6, 6), x=73),
          K(220, -20, (17, 22), x=64, swing=True), REST(200, 40), REST(300, 0)],
    'R': [REST(300, 30),
          K(200, 120, (10, 28), lean=2, drop=4, legs=(-5, 5), x=30, swing=True, behind=True),
          K(260, 162, (6, 29), lean=4, drop=5, legs=(-6, 5), x=30, behind=True, ev=['load']),
          *spin(30, low=5, drop=5),
          K(110, 30, (19, 29), lean=3, drop=5, legs=(-6, 6), x=36, swing=True, ev=['scoop']),
          K(130, -100, (16, 14), lean=-2, drop=1, legs=(-4, 4), x=37, swing=True),
          K(440, -150, (12, 15), lean=-1, legs=(-3, 3), x=37, behind=True),
          K(200, -40, (17, 25), x=33, swing=True), REST(300, 30)],
    'G': [REST(300, 36),
          K(160, -110, (14, 14), legs=(-2, 3), x=36, swing=True),
          K(160, -150, (11, 11), lean=-2, legs=(-4, 2), x=38, swing=True, behind=True),
          K(330, -186, (9, 12), lean=-4, drop=1, legs=(-3, 7), z=1, x=42, behind=True, ev=['load']),
          K(70, -60, (15, 8), lean=1, legs=(-4, 6), x=46, swing=True),
          K(70, 62, (19, 31), lean=4, drop=5, legs=(-6, 6), x=50, swing=True, ev=['slam', 'cut']),
          K(340, 64, (18, 31), lean=3, drop=5, legs=(-6, 6), x=50),
          K(130, 72, (16, 30), lean=5, drop=5, legs=(-6, 6), x=49),
          K(100, -45, (15, 20), lean=-4, drop=1, legs=(-5, 5), x=45, swing=True, ev=['tear']),
          K(420, -62, (14, 19), lean=-3, legs=(-5, 5), x=44), K(240, -40, (16, 24), x=40), REST(300, 36)],
}
DATA = {'1': {s: [body(k) for k in v] for s, v in ONE.items()}, '2': {s: [body(k) for k in v] for s, v in TWO.items()}}


def serve(route):
    path = route.request.url.split('//', 1)[1].split('/', 1)[1].split('?')[0]
    f = os.path.join(ROOT, path)
    if path == 'skille.html':
        return route.fulfill(status=200, content_type='text/html', body='<meta charset="utf-8"><script type="module" src="/concept/miecz/skille.js"></script>')
    if not os.path.isfile(f):
        return route.fulfill(status=404, body='')
    ct = 'text/javascript' if f.endswith('.js') else mimetypes.guess_type(f)[0] or 'application/octet-stream'
    route.fulfill(status=200, body=open(f, 'rb').read(), content_type=ct)


check = sys.argv[1] if len(sys.argv) > 1 else None
errs = []
with sync_playwright() as p:
    br = p.webkit.launch()
    pg = br.new_page()
    pg.route('http://vaeldor.test/**', serve)
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.goto('http://vaeldor.test/skille.html')
    pg.wait_for_function('window.ready', timeout=20000)
    for name, data in DATA.items():
        total = pg.evaluate('([n, d]) => window.load(n, d)', [name, data])
        frames = []
        for t in range(0, total, 50):
            url = pg.evaluate('(t) => window.frame(t)', t)
            frames.append(Image.open(io.BytesIO(base64.b64decode(url.split(',')[1]))).convert('RGB'))
        strip = Image.new('RGB', (frames[0].width, frames[0].height * 8))
        for i in range(8):
            strip.paste(frames[i * len(frames) // 8], (0, i * frames[0].height))
        pal = strip.quantize(255, dither=Image.Dither.NONE)
        q = [f.quantize(palette=pal, dither=Image.Dither.NONE) for f in frames]
        out = os.path.join(ROOT, 'concept', 'miecz', f'skille_{name}.gif')
        q[0].save(out, save_all=True, append_images=q[1:], duration=50, loop=0, optimize=True)
        print(name, len(frames), 'klatek', total, 'ms', os.path.getsize(out) // 1024, 'kB')
        if check:      # arkusz: 12 momentów, pół skali
            w, h = frames[0].width // 2, frames[0].height // 2
            sheet = Image.new('RGB', (w * 2, h * 6))
            for i in range(12):
                sheet.paste(frames[int((i + .5) * len(frames) / 12)].resize((w, h), Image.NEAREST), (i % 2 * w, i // 2 * h))
            sheet.save(os.path.join(check, f'skille_{name}.png'))
    br.close()
print('bledy:', errs[:8] or 'brak')
