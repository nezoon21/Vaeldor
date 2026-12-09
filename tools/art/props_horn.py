"""Trzy projekty latarni z rogu (koncepty): python3 props_horn.py wyjscie.png"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from propkit import *
from props_mock import grass

BEAM = W


def glass(img, x0, x1, y0, y1, frame=0, streak=0):
    """Szyba z rogu: zar (emisyjny) z przesuwajacymi sie zylkami."""
    n = x1 - x0
    for x in range(x0, x1):
        f = (x - x0) / max(1, n - 1)
        base = G[2] if f < .5 else G[1]
        for y in range(y0, y1):
            c = base
            if (y + x * 3 + streak) % 5 == 0 and base is not G[1]:
                c = G[1] if base is G[2] else G[2]
            img[y, x] = c


def lit(img, cx, y1, h=7, frame=0):
    """Plomien wewnatrz (rysowany po obrysie), centrowany na kolumnach cx i cx+1."""
    for i in range(h):
        hw = (1, 1, 1, 0, 0, 0, 0, 0, 0)[i]
        for x in range(cx - hw, cx + 2 + hw):
            px(img, x, y1 - i, G[3] if i < h - 2 else G[2])


def horn_tin(frame=0):
    """1. Walcowa puszka blaszana: stozkowy kapturek z kominkiem, dwie szyby z rogu, srodkowy szczebel."""
    img = canvas(18, 30)
    for k in range(3):                                           # ucho (pierscien)
        px(img, 7 + k // 2 * 0 + (1 if k in (0, 2) else 0) * 0, k, I[4]) if False else None
    for (x, y) in ((8, 0), (9, 0), (7, 1), (10, 1), (7, 2), (10, 2), (8, 3), (9, 3)):
        px(img, x, y, I[4] if x < 9 else I[2])
    for k, (x0, x1) in enumerate(((7, 11), (6, 12), (5, 13), (4, 14))):   # kapturek
        fill(img, x0, 4 + k, x1, 5 + k, I[4] if k == 3 else I[3])
    fill(img, 3, 8, 15, 9, I[3]); fill(img, 3, 8, 15, 9, I[3]); fill(img, 3, 9, 15, 10, I[1])      # kolnierz
    fill(img, 4, 10, 14, 11, I[2])
    for y in range(11, 24):                                      # korpus
        px(img, 4, y, I[4]); px(img, 13, y, I[1])
        px(img, 8, y, I[3]); px(img, 9, y, I[3])
    glass(img, 5, 8, 11, 24, frame); glass(img, 10, 13, 11, 24, frame, 2)
    for y in (17,):
        fill(img, 4, y, 14, y + 1, I[2])
    fill(img, 4, 24, 14, 25, I[3]); fill(img, 5, 25, 13, 26, I[2]); fill(img, 6, 26, 12, 27, I[1])
    px(img, 8, 27, I[3]); px(img, 9, 27, I[3])
    for x in (5, 8, 11):                                         # perforacja kolnierza
        pass
    finish(img, I[0], I[4])
    lit(img, 8, 23, 6, frame)
    return img


def horn_wood(frame=0):
    """2. Drewniana latarnia szkieletowa: gontowy daszek, 4 szyby z rogu, kolki, sznur zawieszenia."""
    img = canvas(18, 32)
    for y in range(0, 4):                                        # sznur trojkatny
        px(img, 8 - (3 - y) * 0 + (0), y, ROPE[2]); px(img, 9, y, ROPE[1])
    for k in range(5):                                           # daszek gontowy, piramida
        x0, x1 = 8 - (k * 2 + 1), 10 + k * 2 - 1 + 1
        x0, x1 = 8 - (1 + 2 * k), 10 + (1 + 2 * k) - 0
        x0 = max(1, x0); x1 = min(17, x1)
        for x in range(x0, x1):
            f = (x - x0) / max(1, x1 - x0 - 1)
            t = 4 if f < .2 else 3 if f < .6 else 2
            if (x + k) % 3 == 0:
                t -= 1
            img[4 + k, x] = W[max(1, t)]
        fill(img, x0, 4 + k, x1, 5 + k, img[4 + k, x0]) if False else None
    for x in range(1, 17):
        px(img, x, 9, W[1])
    for x in range(3, 15):                                       # belka pod daszkiem
        px(img, x, 10, W[3] if x < 9 else W[2]); px(img, x, 11, W[1])
    for x0 in (3, 14):                                           # slupki
        vshade(img, x0, x0 + 1, 10, 26, W, 1, 4)
        px(img, x0, 10, W[5])
    vshade(img, 8, 10, 11, 25, W, 1, 4)                          # srodkowy szczebel pionowy
    for y in range(12, 25):
        px(img, 3, y, W[4]); px(img, 4, y, W[3]); px(img, 13, y, W[2]); px(img, 14, y, W[1])
    glass(img, 5, 8, 12, 17, frame, 1); glass(img, 5, 8, 18, 24, frame, 3)
    glass(img, 10, 13, 12, 17, frame, 2); glass(img, 10, 13, 18, 24, frame, 4)
    fill(img, 3, 17, 15, 18, W[3]); fill(img, 3, 17, 15, 18, W[3])
    fill(img, 2, 25, 16, 27, W[3]); fill(img, 2, 25, 16, 26, W[5]); fill(img, 2, 26, 16, 27, W[1])
    fill(img, 4, 27, 14, 28, W[1])
    for (x, y) in ((3, 12), (14, 12), (3, 24), (14, 24)):         # okucia
        px(img, x, y, I[4]); px(img, x if x == 3 else x - 1, y + 1, I[2]) if False else None
    finish(img, W[0], W[4])
    lit(img, 8, 23, 6, frame)
    return img


def horn_hex(frame=0):
    """3. Przenosna szesciokatna latarnia: luk-uchwyt, plaska pokrywa, romby w szybach z rogu, trzy nozki."""
    img = canvas(20, 32)
    for k in range(9):                                           # uchwyt lukowy
        t = k / 8
        y = int(8 - math.sin(t * math.pi) * 8)
        px(img, 3 + k * 1, y, I[3]) if False else None
    pts = []
    seen = set()
    for i in range(0, 61):
        a = i / 60 * math.pi
        x = int(round(10 - math.cos(a) * 7.5)); y = int(round(11 - math.sin(a) * 9.5))
        if (x, y) in seen:
            continue
        seen.add((x, y))
        px(img, x, y, I[4] if i < 30 else I[2]); px(img, x + (1 if i > 30 else 0), y + 1, I[1]) if False else None
    for k, (x0, x1) in enumerate(((6, 14), (4, 16), (3, 17))):   # pokrywa
        fill(img, x0, 9 + k, x1, 10 + k, I[4] if k == 0 else I[3] if k == 1 else I[2])
    for (x, y) in ((9, 8), (10, 8), (9, 7), (10, 7)):
        px(img, x, y, I[4] if x == 9 else I[2])                  # galka
    fill(img, 3, 12, 17, 13, I[2])
    for y in range(13, 26):                                      # korpus: sciana boczna - czolo - sciana
        px(img, 3, y, I[4]); px(img, 6, y, I[3]); px(img, 13, y, I[2]); px(img, 16, y, I[1])
    glass(img, 4, 6, 13, 26, frame, 0); glass(img, 7, 13, 13, 26, frame, 2); glass(img, 14, 16, 13, 26, frame, 4)
    for k in range(0, 13):                                       # romby (olowiane szczeble)
        y = 13 + k
        for x in (7 + k % 6, 12 - k % 6):
            if 7 <= x < 13:
                img[y, x] = I[2] if x < 10 else I[1]
    fill(img, 3, 26, 17, 27, I[3]); fill(img, 4, 27, 16, 28, I[2])
    for x in (5, 9, 14):                                         # nozki
        fill(img, x, 28, x + 2, 30, I[3]); px(img, x, 28, I[4]); px(img, x + 1, 29, I[1])
    finish(img, I[0], I[4])
    lit(img, 9, 25, 6, frame)
    return img


DES = [('1  puszka', horn_tin), ('2  drewniana klatka', horn_wood), ('3  przenosna', horn_hex)]
if __name__ == '__main__':
    SC = 14
    W_, H_ = 3 * 18 * SC // 1 + 40, 34 * SC
    out = Image.new('RGB', (3 * 20 * SC + 40, 34 * SC * 2 + 60), (18, 14, 22))
    d = ImageDraw.Draw(out)
    F = ImageFont.truetype('/System/Library/Fonts/Supplemental/Georgia.ttf', 22)
    day = grass(3 * 20, 34, 3); night = np.array(grass(3 * 20, 34, 3)).astype(float)
    night[..., :3] *= np.array([.28, .34, .55])
    yy, xx = np.mgrid[0:34, 0:60]
    glw = np.zeros((34, 60, 3))
    sprs = Image.new('RGBA', (60, 34), (0, 0, 0, 0)); sprn = sprs.copy()
    for i, (n, fn) in enumerate(DES):
        im = fn(0)
        x0 = i * 20 + (20 - im.shape[1]) // 2; y0 = 2
        sprs.alpha_composite(Image.fromarray(im), (x0, y0))
        k = np.clip(1 - np.sqrt((xx - (x0 + im.shape[1] / 2)) ** 2 + (yy - (y0 + 16)) ** 2) / 22, 0, 1) ** 1.6
        glw += k[..., None] * np.array([255, 190, 90])
    day.alpha_composite(sprs)
    s = np.array(sprs).astype(float); a = s[..., 3:4] / 255
    base = night[..., :3] * (1 - a) + s[..., :3] * np.array([.5, .5, .65]) * a + glw * .5
    em = (a[..., 0] > 0) & (s[..., 0] > 190) & (s[..., 1] > 130) & (s[..., 2] < 120)
    base[em] = s[..., :3][em]
    nimg = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8))
    out.paste(day.convert('RGB').resize((60 * SC, 34 * SC), Image.NEAREST), (20, 10))
    out.paste(nimg.resize((60 * SC, 34 * SC), Image.NEAREST), (20, 34 * SC + 40))
    for i, (n, _) in enumerate(DES):
        d.text((30 + i * 20 * SC, 12), n, font=F, fill=(240, 220, 150))
    out.save(sys.argv[1])
