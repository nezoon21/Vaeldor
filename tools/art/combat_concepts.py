"""Koncepcje animacji walki dużych mieczy (A „Rozpęd”, B „Ciężar”): klatki ciała z riga hero.py + choreografia,
render w przeglądarce modułami gry (concept/miecz/ruch.js), wynik concept/miecz/ruch_A.gif i ruch_B.gif.
python3 tools/art/combat_concepts.py [katalog_klatek_kontrolnych]"""
import base64, io, json, math, os, sys, mimetypes
import numpy as np
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'tools', 'art'))
import hero as HR
from playwright.sync_api import sync_playwright


def K(ms, ang, hand, view='side', lean=0, shift=0, drop=0, legs=(-2, 2), swing=False, z=0, x=0, sq=1.0, behind=False, ev=None, turn=None):
    return dict(ms=ms, ang=ang, hand=list(hand), view=view, lean=lean, shift=shift, drop=drop, legs=list(legs),
                swing=swing, z=z, x=x, sq=sq, behind=behind, ev=ev or [], turn=turn)


def body(k):
    c = HR.Canvas()
    b = int(round(k['drop']))
    hx, hy = k['hand']
    th = math.radians(k['ang'])
    h2 = (hx - 2.8 * math.cos(th) * k['sq'], hy - 2.8 * math.sin(th))        # druga dłoń niżej na rękojeści
    h2 = (max(2, min(22, h2[0])), max(6, min(34, h2[1])))
    view = k['view']
    if view in ('side', 'left'):
        px = 23 - hx if view == 'left' else hx
        p2 = (23 - h2[0], h2[1]) if view == 'left' else h2
        sx, sy = 11.5 + round(k['lean']), 18 + b
        ang = math.degrees(math.atan2((hy - sy) / .9, px - sx))
        ln = math.hypot(px - sx, (hy - sy) / .9)
        HR.body_side(c, b, None, False, lean_px=k['lean'], arm=(ang, ln), stance=tuple(k['legs']), flare=max(0, k['shift']) * .6, arm2=p2)
        img = HR.render(c)
        if view == 'left':
            img = img[:, ::-1]
    else:
        back = view == 'back'
        wide = abs(k['legs'][1] - k['legs'][0]) * .5
        HR.body_front(c, b, 0, 0, [(10 - wide, 0), (10 + wide, 0)], back, False, arm_pos=(hx, hy), arm_pos_l=h2)
        img = HR.render(c)
    buf = io.BytesIO()
    Image.fromarray(img).save(buf, 'PNG')
    k['img'] = 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode()
    k['hand2'] = list(h2)
    return k


# ---------------- A „Rozpęd”: klinga nie staje, zamachy przechodzą w obrót i skok, żywioł zostaje w powietrzu
def concept_a(sw):
    idle = K(420, -38, (17, 25), legs=(-2, 2))
    keys = [idle,
            # 1: szerokie cięcie zza pleców
            K(90, 150, (10, 23), lean=-1, drop=1, legs=(-3, 2), sq=.75, behind=True),
            K(210, 196, (7, 22), lean=-2, drop=1.5, legs=(-4, 2), sq=.9, behind=True),
            K(130, -8, (19, 23), lean=2, shift=3, drop=1, legs=(-4, 4), swing=True, sq=.95, x=5, ev=['cut']),
            K(150, -34, (17, 19), lean=2, shift=2, legs=(-3, 4), x=6)]
    if sw == 'B':       # Kieł: szarpnięcie zębami do siebie
        keys.append(K(100, -6, (13, 22), lean=-2, legs=(-3, 4), swing=True, x=4, ev=['rip']))
        keys.append(K(90, -12, (13, 22), lean=-1, legs=(-3, 4), x=4))
    keys += [  # 2: pełny obrót z klingą na wyciągnięcie ramion
        K(90, -110, (14, 21), view='back', swing=True, sq=.7, behind=True, x=7, turn=1),
        K(80, -195, (6, 23), view='left', swing=True, sq=.95, behind=True, x=9),
        K(80, -275, (12, 27), view='front', swing=True, sq=.7, x=11),
        K(100, -366, (19, 23), lean=2, shift=3, drop=1, legs=(-4, 4), swing=True, sq=1, x=13, ev=['cut']),
        K(120, -385, (17, 20), lean=1, legs=(-4, 4), x=13),
        # 3: przysiad, skok, cięcie z góry
        K(150, -300, (14, 29), lean=1, drop=3, legs=(-4, 4), x=13),
        K(120, -450, (14, 14), lean=-1, legs=(-1, 3), z=12, x=17),
        K(230, -520, (10, 10), lean=-3, legs=(-2, 4), z=22, x=20, behind=True)]
    if sw == 'B':       # Kieł: wbicie czubkiem w dół i wyrwanie do siebie
        keys += [K(100, -285, (18, 24), lean=2, drop=2, legs=(-4, 4), swing=True, x=24, ev=['slam', 'cut']),
                 K(260, -283, (18, 27), lean=3, drop=3, legs=(-4, 4), x=24),
                 K(110, -395, (13, 20), lean=-3, drop=1, legs=(-4, 3), swing=True, x=20, ev=['tear']),
                 K(260, -400, (13, 20), lean=-2, legs=(-4, 3), x=20)]
    else:
        keys += [K(100, -322, (19, 29), lean=3, shift=3, drop=3, legs=(-4, 5), swing=True, x=25, ev=['slam', 'cut']),
                 K(420, -321, (19, 30), lean=3, drop=3, legs=(-4, 5), x=25)]
    keys += [K(220, -396, (16, 25), lean=0, legs=(-2, 2), x=14), K(260, -398, (17, 25), x=0)]
    return keys


# ---------------- B „Ciężar”: miecz na ramieniu i po ziemi, każdy cios gryzie grunt, żywioł rozchodzi się po ziemi
def concept_b(sw):
    idle = K(480, -138, (15, 22), behind=True)
    keys = [idle,
            # 1: rąbnięcie z ramienia
            K(120, -122, (14, 17), lean=-1, legs=(-3, 2), behind=True),
            K(200, -112, (13, 14), lean=-2, drop=.5, legs=(-3, 2), behind=True),
            K(100, 36, (19, 27), lean=3, shift=3, drop=2.5, legs=(-4, 4), swing=True, x=5, ev=['slam1']),
            K(240, 38, (19, 28), lean=3, drop=2.5, legs=(-4, 4), x=5)]
    if sw == 'B':       # Kieł: piłuje po ziemi ku sobie
        keys.append(K(150, 44, (13, 29), lean=-1, drop=2, legs=(-4, 4), swing=True, x=3, ev=['rip']))
    keys += [  # 2: wleczenie po ziemi i wyrwanie w górę
        K(140, 100, (13, 28), lean=1, drop=2, legs=(-3, 3), x=5),
        K(300, 148, (9, 27), lean=3, drop=2, legs=(-5, 3), x=9, behind=True, ev=['drag']),
        K(110, -62, (19, 17), lean=-2, shift=2, legs=(-3, 5), swing=True, x=15, ev=['rise', 'cut']),
        K(200, -78, (18, 14), lean=-3, legs=(-3, 5), x=15),
        # 3: długie ładowanie za plecami, młot z góry, wyrwanie z ziemią
        K(150, -140, (13, 13), lean=-2, legs=(-4, 4), x=15, behind=True),
        K(480, -205, (9, 14), lean=-4, drop=1.5, legs=(-5, 4), x=15, behind=True, ev=['charge']),
        K(70, -90, (14, 8), lean=0, legs=(-4, 4), swing=True, x=17),
        K(80, 42, (19, 30), lean=4, shift=4, drop=4, legs=(-5, 5), swing=True, x=22, ev=['slam', 'cut'])]
    if sw == 'B':
        keys += [K(90, 34, (19, 30), lean=2, drop=4, legs=(-5, 5), x=22), K(90, 48, (19, 30), lean=4, drop=4, legs=(-5, 5), x=22),
                 K(90, 36, (19, 30), lean=2, drop=4, legs=(-5, 5), x=22),
                 K(130, -40, (13, 22), lean=-4, drop=1, legs=(-5, 4), swing=True, x=18, ev=['tear']),
                 K(240, -48, (13, 21), lean=-3, legs=(-5, 4), x=18)]
    else:
        keys += [K(470, 43, (19, 31), lean=4, drop=4, legs=(-5, 5), x=22),
                 K(120, -20, (16, 24), lean=-3, drop=1, legs=(-5, 4), swing=True, x=20, ev=['tear']),
                 K(220, -45, (15, 22), lean=-2, legs=(-4, 4), x=20)]
    keys += [K(230, -138, (15, 22), legs=(-2, 2), x=8, behind=True), K(200, -138, (15, 22), x=0, behind=True)]
    return keys


DATA = {'A': {s: [body(k) for k in concept_a(s)] for s in 'AB'}, 'B': {s: [body(k) for k in concept_b(s)] for s in 'AB'}}


def serve(route):
    path = route.request.url.split('//', 1)[1].split('/', 1)[1].split('?')[0]
    f = os.path.join(ROOT, path)
    if path == 'ruch.html':
        return route.fulfill(status=200, content_type='text/html', body='<meta charset="utf-8"><script type="module" src="/concept/miecz/ruch.js"></script>')
    if not os.path.isfile(f):
        return route.fulfill(status=404, body='')
    ct = 'text/javascript' if f.endswith('.js') else mimetypes.guess_type(f)[0] or 'application/octet-stream'
    route.fulfill(status=200, body=open(f, 'rb').read(), content_type=ct)


check = sys.argv[1] if len(sys.argv) > 1 else None
errs = []
with sync_playwright() as p:
    br = p.chromium.launch()
    pg = br.new_page()
    pg.route('http://vaeldor.test/**', serve)
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.goto('http://vaeldor.test/ruch.html')
    pg.wait_for_function('window.ready', timeout=20000)
    for name, data in DATA.items():
        total = pg.evaluate('([n, d]) => window.load(n, d)', [name, data])
        frames = []
        for t in range(0, total, 40):
            url = pg.evaluate('(t) => window.frame(t)', t)
            frames.append(Image.open(io.BytesIO(base64.b64decode(url.split(',')[1]))).convert('RGB'))
        # wspólna paleta dla całego GIF-a
        strip = Image.new('RGB', (frames[0].width, frames[0].height * 8))
        for i in range(8):
            strip.paste(frames[i * len(frames) // 8], (0, i * frames[0].height))
        pal = strip.quantize(255, dither=Image.Dither.NONE)
        q = [f.quantize(palette=pal, dither=Image.Dither.NONE) for f in frames]
        out = os.path.join(ROOT, 'concept', 'miecz', f'ruch_{name}.gif')
        q[0].save(out, save_all=True, append_images=q[1:], duration=40, loop=0, optimize=True)
        print(name, len(frames), 'klatek', total, 'ms', os.path.getsize(out) // 1024, 'kB')
        if check:
            n = 24
            sheet = Image.new('RGB', (frames[0].width // 2 * 3, frames[0].height // 2 * 8))
            for i in range(n):
                f = frames[i * len(frames) // n].resize((frames[0].width // 2, frames[0].height // 2), Image.NEAREST)
                sheet.paste(f, (i % 3 * f.width, i // 3 * f.height))
            sheet.save(os.path.join(check, f'ruch_{name}_arkusz.png'))
    br.close()
print('bledy:', errs[:8] or 'brak')
