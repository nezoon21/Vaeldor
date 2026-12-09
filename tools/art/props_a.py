"""Koncepcja A „Ludowe rzemioslo": drewno, wiklina, glina, sznur, slama i suchy kamien.
Zestaw wariantow rekwizytow miasta (tylko makiety, nic nie wpiete w gre)."""
from propkit import *

BK = E['bark']


# ------------------------------------------------------------------------------------ swiatla
def small_flame(img, cx, by, frame=0):
    """Maly plomyk kaganka (emisyjny gold[2],[3])."""
    o = (0, 1, 0)[frame % 3]
    px(img, cx, by, G[3]); px(img, cx, by - 1, G[3]); px(img, cx - 1, by, G[2]); px(img, cx + 1, by, G[2])
    px(img, cx + (o if frame % 3 == 1 else 0), by - 2, G[2]); px(img, cx, by - 3 + (frame % 2), G[2])


def a_torch_post(frame=0):
    """Pochodnia na palu wbitym w ziemie: kolek, obloz kamieni, zelazny koszyk, nasaczona szmata."""
    img = canvas(14, 42)
    img = img
    vshade(img, 6, 9, 17, 41, W, 1, 4)
    for y in range(21, 38, 5):
        px(img, 7, y, W[1]); px(img, 8, y + 1, W[2])
    for k, (x0, x1, y0, t) in enumerate(((2, 7, 37, 3), (7, 12, 38, 2), (4, 9, 35, 4), (9, 13, 36, 3))):
        stone_block(img, x0, y0, x1, 42, k + 3, t)
    vshade(img, 4, 11, 10, 17, BURLAP, 1, 5)                      # nasaczona szmata
    for y in (12, 15):
        for x in range(4, 11):
            img[y, x] = BURLAP[0] if (x + y) % 2 else BURLAP[1]
    for x in (4, 7, 10):
        for y in range(10, 17):
            img[y, x] = I[3] if x < 8 else I[2]
    band(img, 4, 11, 16, I, 1)
    for y in range(17, 20):
        px(img, 5, y, PITCH[2]); px(img, 10, y, PITCH[1])
    px(img, 5, 20, PITCH[3])
    finish(img, W[0], W[4])
    fire(img, 7, 10, frame, 7, 2)
    return img


def a_oil_lamp(frame=0):
    """Kaganek gliniany na lince przy drewnianym wysiegniku."""
    img = canvas(22, 36)
    vshade(img, 3, 6, 10, 36, W, 1, 4)
    for y in range(11, 35, 6):
        px(img, 4, y, W[1])
    fill(img, 3, 8, 18, 11, W[3]); fill(img, 3, 8, 18, 9, W[5]); fill(img, 3, 10, 18, 11, W[1])   # belka
    for k in range(5):                                           # zastrzal
        px(img, 6 + k, 11 + k, W[3]); px(img, 6 + k, 12 + k, W[1])
    for y in range(11, 17):                                      # sznurek
        px(img, 17, y, ROPE[2] if y % 2 else ROPE[1])
    for x in range(13, 21):                                      # miseczka
        for y in range(17, 20):
            if y == 17 or (y == 18 and 14 <= x <= 20) or (y == 19 and 15 <= x <= 19):
                t = 5 if x < 15 else 4 if x < 17 else 2
                img[y, x] = CLAY[t - (1 if y == 19 else 0)]
    fill(img, 14, 17, 21, 18, CLAY[5]); px(img, 20, 17, CLAY[3])
    px(img, 21, 17, CLAY[2])                                     # dziobek
    px(img, 21, 16, PITCH[1])                                    # knot
    for x in range(15, 20):
        px(img, x, 17, PITCH[2])                                 # olej
    finish(img, W[0], W[4])
    fire(img, 20, 15, frame, 5, 1)
    return img


def a_horn_lantern(frame=0):
    """Smukla latarnia z rogu na pastersku zakrzywionym drzewcu, symetryczna, zawieszona pod hakiem."""
    img = canvas(18, 38)
    vshade(img, 2, 5, 8, 38, W, 1, 4)
    for y in range(12, 37, 5):
        px(img, 3, y, W[1])
    fill(img, 2, 5, 14, 8, W[3]); fill(img, 2, 5, 14, 6, W[5]); fill(img, 2, 7, 14, 8, W[1])     # ramie haka
    fill(img, 13, 8, 14, 10, I[3])                               # ogniwo
    px(img, 13, 10, I[4])
    for k, (x0, x1) in enumerate(((12, 15), (11, 16), (10, 17))):    # daszek
        fill(img, x0, 11 + k, x1, 12 + k, I[4] if k == 2 else I[3])
    fill(img, 10, 13, 17, 14, I[2])
    for y in range(14, 24):                                      # szyba (rog) + szczeble
        px(img, 10, y, I[4]); px(img, 16, y, I[1])
        for x, c in ((11, G[1]), (12, G[2]), (13, G[3]), (14, G[2]), (15, G[1])):
            px(img, x, y, c)
    for x in range(10, 17):
        px(img, x, 18, I[3] if x < 13 else I[2])
    fill(img, 10, 24, 17, 25, I[3]); fill(img, 11, 25, 16, 26, I[2]); px(img, 13, 26, I[1])
    finish(img, W[0], W[4])
    for y in range(15, 23):
        px(img, 13, y, G[3]); px(img, 12, y, G[2]); px(img, 14, y, G[2])
    px(img, 13 + (frame % 3 == 1), 20, G[3])
    return img


def a_fire_ring(frame=0):
    """Palenisko w kregu kamieni z zweglonymi polanami."""
    img = canvas(28, 22)
    disc(img, 14, 13, 11, 5, lambda x, y, dx, dy: PITCH[1] if dx * dx + dy * dy < .8 else None)
    for k, (cx, cy, w, h) in enumerate(((3, 11, 5, 4), (7, 17, 5, 4), (13, 18, 6, 4), (19, 17, 5, 4), (24, 12, 5, 4), (22, 7, 5, 4), (6, 7, 5, 4), (13, 5, 5, 4), (17, 6, 4, 3))):
        rock(img, cx - w // 2, cy - h // 2, cx + w // 2 + 1, cy + h // 2 + 1, k + 9, 2 + k % 4)
    for k in range(3):                                           # zweglone polana
        y = 11 + k
        for x in range(7 + k * 2, 19 + k):
            img[y, x] = BK[1] if (x + k) % 5 else PITCH[3]
            img[y + 1, x] = PITCH[1]
    for x in range(8, 20):
        px(img, x, 11, G[2] if (x + frame) % 3 else G[1])
        px(img, x, 12, G[1] if (x + frame) % 2 else G[0])
    finish(img, S[0], S[5])
    fire(img, 13, 11, frame, 10, 3)
    fire(img, 9, 11, frame + 2, 6, 1)
    fire(img, 18, 11, frame + 1, 7, 1)
    return img


# ------------------------------------------------------------------------------------- ploty (16 px, kafelek)
def _stake(img, x0, y0, y1, w=3, tone=4, rmp=W):
    vshade(img, x0, x0 + w, y0, y1, rmp, 1, tone)
    for x in range(x0, x0 + w):
        pass


def a_fence_picket():
    """Sztachety z zaostrzonymi czubkami (nierowna wysokosc), dwie belki, grubszy slupek."""
    img = canvas(16, 24)
    for y in (10, 17):                                           # belki za sztachetami
        fill(img, 0, y, 16, y + 2, W[2]); fill(img, 0, y + 2, 16, y + 3, W[1])
    for i, x0 in enumerate((4, 8, 12)):
        top = 4 + int(h2(i, 77) * 3)
        for y in range(top, 23):
            for dx in range(3):
                t = (4, 3, 2)[dx] + (1 if h2(i, y // 5) > .6 else 0)
                if y < top + 2 and dx != 1:
                    continue
                if y == top + 1 and dx == 1:
                    t = 5
                img[y, x0 + dx] = W[min(5, t)]
        for y in (11, 18):
            px(img, x0 + 1, y, I[3])                             # gwozdz
        if h2(i, 5) > .5:
            px(img, x0, top + 8, W[1])
    vshade(img, 0, 4, 2, 24, W, 1, 4)                            # slupek
    px(img, 1, 2, W[5]); px(img, 2, 2, W[4]); img[3, 0] = W[4]
    img[2, 0] = (0, 0, 0, 0); img[2, 3] = (0, 0, 0, 0)
    for y in (11, 18):
        px(img, 1, y, I[3]); px(img, 2, y, I[2])
    return finish(img, W[0], W[5])


def a_fence_wattle():
    """Plecionka z wikliny na paliku: grube paliki i przeplatana witka."""
    img = canvas(16, 18)
    WK = ramp('#22160f', '#3e2a1a', '#5e4224', '#82602f', '#a47c3c', '#c49c52')
    for r, y in enumerate(range(5, 17, 2)):                      # witki: przeplot nad/pod palikami
        for x in range(0, 16):
            ph = ((x // 2) + r) % 2
            img[y, x] = WK[4] if ph == 0 else WK[2]
            img[y + 1, x] = WK[3] if ph == 0 else WK[1]
            if ph == 0 and x % 2 == 0:
                img[y, x] = WK[5]
        if r % 2:
            px(img, 3 + r, y, WK[1]); px(img, 11 - r // 2, y + 1, WK[0])
    for x0 in (0, 4, 8, 12):                                     # paliki wystaja nad plotem
        top = 1 + int(h2(x0, 9) * 3)
        for y in range(top, 18):
            if y >= 5:
                if (y // 2 + x0 // 4) % 2 == 0 and False:
                    continue
            if y < 5:
                img[y, x0] = W[5]; img[y, x0 + 1] = W[3]
        px(img, x0, top, W[5]); px(img, x0 + 1, top, W[4]) if top < 5 else None
    for x0 in (0, 4, 8, 12):                                     # paliki w miejscach "nad" witka
        for y in range(5, 17):
            if img[y, x0 + 1][0] and (y - 5) // 2 % 2 == (x0 // 4) % 2:
                img[y, x0] = W[5] if y % 2 == 0 else W[4]
                img[y, x0 + 1] = W[3] if y % 2 == 0 else W[2]
    fill(img, 0, 5, 2, 17, W[4])                                 # grubszy slupek
    fill(img, 2, 5, 3, 17, W[2])
    for y in range(5, 17, 4):
        px(img, 0, y, W[5])
    for x in range(0, 16, 3):
        px(img, x, 17, L[3]); px(img, x + 1, 17, L[2])
    return finish(img, W[0], WK[5])


def a_fence_buck():
    """Plot na krzyz: grube zerdzie z kory skrzyzowane miedzy slupkami, gorna listwa."""
    img = canvas(16, 24)
    vshade(img, 0, 4, 3, 24, BK, 1, 4)
    px(img, 1, 3, BK[4]); px(img, 0, 3, (0, 0, 0, 0)); px(img, 3, 3, (0, 0, 0, 0))
    fill(img, 4, 7, 16, 9, BK[3]); fill(img, 4, 7, 16, 8, BK[4]); fill(img, 4, 9, 16, 10, BK[1])
    for x in range(4, 16):                                       # przekatne
        t = (x - 4) / 11
        for d in range(2):
            ya = int(10 + t * 10) + d
            yb = int(20 - t * 10) + d
            img[ya, x] = BK[3] if d == 0 else BK[2]
            img[yb, x] = BK[4] if d == 0 else BK[2]
    for y in (8, 20):
        px(img, 2, y, I[3])
    px(img, 9, 15, I[3]); px(img, 10, 15, I[2])
    ropes = [(1, 5), (9, 14)]
    px(img, 8, 14, ROPE[3]); px(img, 9, 15, ROPE[2]); px(img, 10, 16, ROPE[1])
    return finish(img, BK[0], BK[4])


def a_fence_drystone():
    """Niski murek z suchego kamienia, mech i kepy trawy, drewniana poprzeczka na slupkach."""
    img = canvas(16, 20)
    fill(img, 0, 8, 16, 20, S[0])                                # ciemne szpary
    pats = ([5, 6, 5], [4, 5, 4, 3], [6, 4, 6])
    for r, y0 in enumerate((7, 11, 15)):
        ws = pats[r]
        total = -(r % 2) * 2
        k = 0
        while total < 16:
            w = ws[k % len(ws)]
            k += 1
            tone = 2 + int(h2(r, total + 9) * 3)
            x0, x1 = max(0, total), min(16, total + w)
            if x1 - x0 >= 2:
                rock(img, x0, y0, x1, y0 + 5, r * 13 + total + 40, tone, gap=False)
                # lewa krawedz kamienia jasna, dol w cieniu
                for x in range(x0, x1):
                    if img[y0 + 4, x, 3]:
                        img[y0 + 4, x] = S[1]
            total += w
    moss(img, 0, 8, 16, 20, 4, 0.22, True, 16)
    for x in range(0, 16, 3):
        px(img, x, 19, L[4]); px(img, x + 1, 19, L[2]); px(img, x, 18, L[5] if x % 2 == 0 else L[3])
    # drewniana beleczka na kamiennych klockach
    fill(img, 0, 3, 16, 7, W[3]); fill(img, 0, 3, 16, 4, W[5]); fill(img, 0, 6, 16, 7, W[1])
    for x in range(0, 16, 5):
        px(img, x + 1, 4, W[4]); px(img, x + 2, 5, W[2])
    for x in (2, 12):
        fill(img, x, 3, x + 2, 7, I[3]); px(img, x, 3, I[4]); px(img, x + 1, 6, I[1])
    finish(img, S[0], S[5])
    return recolor(img, S, STONEW)


# ---------------------------------------------------------------------------------- beczki i skrzynie
def barrel_v(w=14, h=18, wood=W, lo=1, hi=5, bands=((5, 'i'), (13, 'i')), top='closed', fill_fn=None, seed=1, bulge=.9, lid_tone=4):
    """Beczka stojaca (generator): bands = [(y, 'i'|'r'|'g')], top = closed|open."""
    pad = 2
    img = canvas(w + 2 * pad, h + 2)
    ox, oy = pad, 1
    cx = ox + w / 2
    body = np.zeros(img.shape[:2], bool)
    for y in range(oy + 3, oy + h):
        t = (y - oy - 3) / (h - 4)
        hw = w / 2 - .5 + math.sin(t * math.pi) * bulge - .8
        if y > oy + h - 3:
            hw -= 1
        for x in range(ox - 2, ox + w + 2):
            u = (x + .5 - cx) / hw
            if abs(u) <= 1:
                f = (u + 1) / 2
                ti = hi if f < .12 else hi - 1 if f < .34 else hi - 2 if f < .62 else hi - 3 if f < .88 else hi - 4
                ti = max(lo, ti)
                if int(x - ox + 2) % 3 == 0 and .06 < f < .94:
                    ti = max(lo, ti - 1)
                if h2(seed, x, y) > .96:
                    ti = max(lo, ti - 1)
                img[y, x] = wood[ti]
                body[y, x] = True
    for yy0, kind in bands:
        for x in range(ox - 2, ox + w + 2):
            u = (x + .5 - cx) / (w / 2)
            yy = yy0 + oy + int(round(1.3 * (1 - min(1, u * u))))      # obrecz wygieta (perspektywa 3/4)
            if body[yy, x]:
                f = (u + 1) / 2
                if body[yy - 1, x] and kind != 'g':
                    img[yy - 1, x] = wood[max(lo, 1)] if img[yy - 1, x, 0] > wood[1][0] else img[yy - 1, x]   # cien obreczy na klepce
                if kind == 'i':
                    img[yy, x] = I[4] if f < .3 else I[3] if f < .65 else I[2]
                    if body[yy + 1, x]:
                        img[yy + 1, x] = I[1]
                    if x % 4 == 1 and f > .1:
                        img[yy, x] = I[4]
                elif kind == 'r':
                    img[yy, x] = ROPE[3] if f < .3 else ROPE[2] if f < .65 else ROPE[1]
                    if body[yy + 1, x]:
                        img[yy + 1, x] = ROPE[1] if x % 2 else ROPE[2]
                elif kind == 'g':
                    img[yy, x] = G[3] if f < .3 else G[2] if f < .65 else G[1]
                    if body[yy + 1, x]:
                        img[yy + 1, x] = G[0] if False else G[1]
    ry = 2.6
    top_cy = oy + 3.2
    rx = w / 2 - .6

    def lid(x, y, dx, dy):
        r2 = dx * dx + dy * dy
        if top == 'closed':
            if r2 > .6:
                return wood[min(5, lid_tone)] if dx < 0 else wood[max(lo, lid_tone - 2)]
            return wood[min(5, lid_tone + 1)] if (x - ox) % 4 != 1 else wood[lid_tone - 1]
        if r2 > .62:
            return wood[min(5, lid_tone)] if dx < 0 else wood[max(lo, lid_tone - 2)]
        return wood[0]
    disc(img, cx, top_cy, rx, ry, lid)
    if fill_fn:
        fill_fn(img, cx, top_cy, rx * .86, ry * .74)
    mask = img[..., 3] > 0
    return img, mask


def a_barrel_rope():
    """Beczka debowa z splotami sznura zamiast obreczy, kreda na klepce."""
    img, m = barrel_v(14, 20, W, 1, 4, ((5, 'r'), (14, 'r')), 'closed', seed=3, lid_tone=3)
    for k in range(3):                                           # znak kredowy
        px(img, 6 + k, 9, E['plaster'][5]); px(img, 6, 9 + k, E['plaster'][5])
    px(img, 8, 11, E['plaster'][4])
    return finish(img, W[0], W[5])


def a_barrel_rain():
    """Beczka na deszczowke: otwarta, woda z blaskiem, deska przechylona na krawedzi."""
    def water(img, cx, cy, rx, ry):
        def f(x, y, dx, dy):
            if (x + y) % 7 == 0 and dy < 0:
                return WATER[5]
            return WATER[3] if dx < -.1 else WATER[2] if dy > -.2 else WATER[3]
        disc(img, cx, cy, rx, ry, f)
    img, m = barrel_v(15, 19, W, 1, 4, ((5, 'i'), (14, 'i')), 'open', water, seed=5, lid_tone=3)
    px(img, 4, 4, WATER[5]); px(img, 5, 4, WATER[5]); px(img, 9, 3, WATER[4])
    fill(img, 8, 2, 11, 3, W[4])                                 # lancuch bryzgow? (deska)
    for k in range(7):                                           # strumyk z krawedzi
        px(img, 14 - (k > 3), 5 + k, WATER[3] if k % 2 else WATER[4])
    return finish(img, W[0], W[5])


def a_barrel_apples():
    """Beczka z jablkami: otwarta, ubita w kopiec, dwa jablka spadly na ziemie."""
    def apples(img, cx, cy, rx, ry):
        disc(img, cx, cy, rx, ry, lambda x, y, dx, dy: W[0])
        for k, (ax, ay) in enumerate(((-3, 0), (0, -1), (3, 0), (-1, 1.5), (2, 1.5), (-5, 1))):
            ball(img, int(cx + ax), int(cy + ay - 1), 2.2, APPLE)
        px(img, int(cx), int(cy - 3), W[2])
    img, m = barrel_v(14, 18, W, 1, 5, ((6, 'i'), (14, 'i')), 'open', apples, seed=9)
    big = canvas(img.shape[1] + 8, img.shape[0] + 1)
    big[0:img.shape[0], 4:4 + img.shape[1]] = img
    ball(big, 2, big.shape[0] - 3, 2.2, APPLE); ball(big, big.shape[1] - 3, big.shape[0] - 2, 2.2, APPLE)
    return finish(big, W[0], W[5])


def a_keg_trestle():
    """Baryłka lezaca na drewnianym koźle, kranik i kołek zatykający."""
    w, h = 28, 22
    img = canvas(w, h)
    for x0 in (4, 19):                                           # kozioł (A)
        for k in range(10):
            fill(img, x0 + k // 3, 11 + k, x0 + 3 + k // 3, 12 + k, W[3])
            fill(img, x0 + 8 - k // 3, 11 + k, x0 + 11 - k // 3, 12 + k, W[2])
    fill(img, 4, 12, 28, 14, W[2])
    body = np.zeros((h, w), bool)
    for x in range(3, 25):                                       # korpus poziomy
        t = (x - 3) / 21
        hh = 5.4 + math.sin(t * math.pi) * 1.4
        for y in range(int(11 - hh), int(11 + hh)):
            f = (y - (11 - hh)) / (2 * hh)
            ti = 5 if f < .14 else 4 if f < .38 else 3 if f < .66 else 2 if f < .88 else 1
            if x % 3 == 0:
                ti = max(1, ti - 1)
            img[y, x] = W[ti]; body[y, x] = True
    for x in (7, 19):                                            # obreczki
        for y in range(0, h):
            if body[y, x]:
                img[y, x] = I[4]; img[y, x + 1] = I[3]
    for yy in range(7, 16):                                      # denko z lewej: kolo
        pass
    disc(img, 25, 11, 2.2, 5.2, lambda x, y, dx, dy: W[4] if dx < 0 else W[2])
    disc(img, 25, 11, 1.2, 2.5, lambda x, y, dx, dy: W[3])
    px(img, 25, 11, I[3])
    fill(img, 12, 14, 15, 16, I[3]); fill(img, 12, 16, 14, 18, I[2]); px(img, 12, 14, I[4])
    px(img, 11, 15, I[4])
    px(img, 14, 17, WATER[4])                                    # kropla
    return finish(img, W[0], W[5])


def a_basket():
    """Kosz wiklinowy: plecionka 2x2 z przesunieciem rzedow, kopulaste wieko, skorzany pas, raczka."""
    w, h = 20, 20
    img = canvas(w, h)
    for y in range(6, 20):
        hw = 8.6 - (y - 6) * .1 if y < 18 else 7.4
        for x in range(int(10 - hw), int(10 + hw)):
            f = (x - (10 - hw)) / (2 * hw)
            cell = ((x + ((y // 2) % 2) * 2) // 2 + y // 2) % 2
            ti = 4 if cell else 3
            if f < .14:
                ti += 1
            elif f > .78:
                ti -= 1
            if f > .93:
                ti -= 1
            if y % 2 == 1 and not cell:
                ti -= 1
            img[y, x] = WICK[max(1, min(5, ti))]
    for y in range(2, 8):                                        # kopulaste wieko, promieniste witki
        hw = 8.6 * math.sqrt(max(0, 1 - ((7 - y) / 6.0) ** 2)) if y < 7 else 8.6
        for x in range(int(10 - hw), int(10 + hw)):
            f = (x - (10 - hw)) / (2 * hw)
            ti = 5 if f < .25 else 4 if f < .6 else 3
            if (x + (y // 2)) % 3 == 0:
                ti -= 1
            img[y, x] = WICK[max(1, ti)]
    fill(img, 1, 7, 19, 8, WICK[1])                              # rant wieka
    for y in range(2, 20):                                       # pas
        if img[y, 9, 3]:
            px(img, 9, y, E['leather'][3]); px(img, 10, y, E['leather'][2])
    fill(img, 8, 11, 12, 15, G[1]); px(img, 8, 11, G[2]); px(img, 11, 14, G[0]); px(img, 9, 12, PITCH[0])
    for (x, y) in ((6, 1), (7, 0), (8, 0), (9, 0), (10, 0), (11, 0), (12, 0), (13, 1)):   # raczka
        px(img, x, y, WICK[4] if x < 10 else WICK[2])
    px(img, 6, 2, WICK[3]); px(img, 13, 2, WICK[2])
    return finish(img, WICK[0], WICK[5])


def a_crate_veg():
    """Otwarta skrzynka z listew: rzepa i kapusta, widac ciemne szpary."""
    w, h = 18, 17
    img = canvas(w, h)
    for k, (cx, cy, rmp, r) in enumerate(((4, 5, TURNIP, 2.6), (8, 4, CAB, 3), (12, 5, TURNIP, 2.4), (14, 6, CAB, 2.6), (6, 7, CAB, 2.6), (10, 7, TURNIP, 2.4))):
        ball(img, cx + 1, cy, r, rmp)
    px(img, 5, 2, CAB[3]); px(img, 13, 3, CAB[3])
    fill(img, 1, 7, 17, 17, W[0])
    for y0 in (7, 11, 14):                                       # listwy czolowe
        planks_h(img, 1, y0, 17, y0 + 3, 4 + y0)
        fill(img, 1, y0, 17, y0 + 1, W[5])
    fill(img, 1, 7, 3, 17, W[4]); fill(img, 15, 7, 17, 17, W[2])
    for x in (1, 15):
        px(img, x, 8, I[3]); px(img, x + 1, 15, I[3])
    return finish(img, W[0], W[5])


def a_crate_stack():
    """Dwie skrzynie jedna na drugiej i wor z maka na gorze."""
    w, h = 20, 33
    img = canvas(w, h)
    for oy in (22, 11):
        box(img, 2, oy, 18, oy + 11, W, 3)
        planks_h(img, 3, oy + 1, 17, oy + 10, oy)
        for x0 in (2, 15):
            fill(img, x0, oy, x0 + 3, oy + 11, W[3]); fill(img, x0, oy, x0 + 1, oy + 11, W[5]); fill(img, x0 + 2, oy, x0 + 3, oy + 11, W[1])
        px(img, 3, oy + 2, I[4]); px(img, 16, oy + 8, I[3])
        fill(img, 2, oy, 18, oy + 1, W[5])
        fill(img, 5, oy + 3, 15, oy + 4, W[1])
    for y in range(2, 12):                                       # wor
        hw = 5.6 - abs(y - 7) * .38
        for x in range(int(10 - hw), int(10 + hw)):
            f = (x - (10 - hw)) / (2 * hw)
            ti = 5 if f < .18 else 4 if f < .45 else 3 if f < .75 else 2
            if h2(x, y) > .9:
                ti = max(1, ti - 1)
            img[y, x] = BURLAP[ti]
    for x in range(8, 13):
        px(img, x, 2, BURLAP[1]); px(img, x, 3, ROPE[2] if x % 2 else ROPE[1])
    px(img, 7, 1, BURLAP[3]); px(img, 12, 1, BURLAP[2]); px(img, 8, 1, BURLAP[4])
    for k in range(3):
        px(img, 7 + k, 7 + k, E['plaster'][5 - k % 2])           # napis kreda
    return finish(img, W[0], W[5])


# ------------------------------------------------------------------------------------------ lawki
def a_bench_stump():
    """Deska na dwoch pniakach: sloje na scietym czole, kora, mech."""
    w, h = 32, 15
    img = canvas(w, h)
    for x0 in (3, 21):
        vshade(img, x0, x0 + 8, 6, 15, BK, 1, 4)
        for y in range(7, 15, 3):
            px(img, x0 + 3, y, BK[1]); px(img, x0 + 4, y + 1, BK[2])
        disc(img, x0 + 4, 6.6, 4, 1.6, lambda x, y, dx, dy: W[5] if dx * dx + dy * dy < .35 else (W[4] if dx < 0 else W[3]))
        px(img, x0 + 4, 6, W[3]); px(img, x0 + 3, 7, W[3])
        moss(img, x0, 9, x0 + 8, 15, x0, .5, True, 32)
    fill(img, 0, 3, 32, 7, W[3]); fill(img, 0, 0, 32, 3, W[5])   # wierzch jasny
    fill(img, 0, 3, 32, 4, W[4]); fill(img, 0, 6, 32, 7, W[1])
    for x in range(1, 31):
        if h2(x, 3) > .86:
            px(img, x, 1, W[4]); px(img, x, 5, W[2])
    fill(img, 0, 0, 32, 1, W[5])
    for x in (4, 27):
        px(img, x, 4, I[3])
    return finish(img, W[0], W[5])


def a_bench_back():
    """Lawa z oparciem na trzech szczeblach, nogi skosne."""
    w, h = 32, 24
    img = canvas(w, h)
    for x0 in (3, 25):
        vshade(img, x0, x0 + 3, 0, 24, W, 1, 4)
        px(img, x0 + 1, 0, W[5])
    for y0 in (3, 6, 9):                                         # szczeble oparcia
        fill(img, 0, y0, 32, y0 + 2, W[3]); fill(img, 0, y0, 32, y0 + 1, W[5]); fill(img, 0, y0 + 1, 32, y0 + 2, W[2])
    for y0 in (1,):
        pass
    fill(img, 0, 14, 32, 16, W[5]); fill(img, 0, 16, 32, 20, W[3]); fill(img, 0, 19, 32, 20, W[1])
    for x in range(1, 31):
        if h2(x, 7) > .84:
            px(img, x, 17, W[2]); px(img, x, 15, W[4])
    for x0 in (3, 25):                                           # nogi
        vshade(img, x0, x0 + 3, 20, 24, W, 1, 4)
    fill(img, 3, 21, 28, 22, W[2])                               # polka
    for k in range(4):
        px(img, 6 + k, 20 + k // 3, W[2])
    for x in (5, 27):
        px(img, x, 17, I[3])
    return finish(img, W[0], W[5])


def a_bench_log():
    """Polowa kloda: kora z podluznymi zyłami, plaski wierzch, czolo z slojami, dwie podpory."""
    w, h = 32, 14
    img = canvas(w, h)
    for y in range(3, 11):                                       # korpus
        hw = 15.5 - max(0, y - 8) * 1.2
        for x in range(int(16 - hw), int(16 + hw)):
            f = (y - 3) / 7
            ti = 4 if f < .15 else 3 if f < .45 else 2 if f < .75 else 1
            if (y + (x // 5)) % 3 == 0 and h2(x // 5, y) > .3:
                ti = max(1, ti - 1)                              # zyly kory
            if h2(x, y) > .9:
                ti = min(4, ti + 1)
            img[y, x] = BK[ti]
    fill(img, 3, 0, 31, 4, W[5]); fill(img, 3, 3, 31, 4, W[4])    # plaski wierzch
    for x in range(4, 30):
        if h2(x, 3) > .8:
            px(img, x, 1, W[4]); px(img, x, 2, W[5])
    disc(img, 3.5, 6, 3.5, 6, lambda x, y, dx, dy: (W[5] if dx * dx + dy * dy < .15 else W[4] if dx * dx + dy * dy < .4 else W[3] if dx * dx + dy * dy < .7 else BK[3]) if y >= 0 else None)
    px(img, 3, 5, W[3]); px(img, 4, 6, W[3]); px(img, 3, 7, W[2])
    for x in (7, 24):                                            # podpory-klocki
        fill(img, x, 10, x + 4, 14, W[3]); fill(img, x, 10, x + 1, 14, W[4]); fill(img, x + 3, 10, x + 4, 14, W[1])
    moss(img, 8, 4, 30, 11, 8, .3, True, 32)
    return finish(img, BK[0], W[5])


# ------------------------------------------------------------------------------------------ studnie
def _well_ring(img, cx, cy, rx, ry, depth, seed, rmp=S, water=True, top_open=True):
    """Okragla cembrowina z suchego kamienia (rzedy blokow zakrzywione), woda w srodku."""
    for y in range(int(cy), int(cy + depth) + 1):
        for x in range(int(cx - rx), int(cx + rx) + 1):
            u = (x + .5 - cx) / rx
            if abs(u) > 1:
                continue
            fy = cy + ry * math.sqrt(max(0, 1 - u * u))
            if y < fy:
                continue
            if y > fy + depth:
                continue
            r = int((y - fy) // 4)
            ang = math.asin(max(-1, min(1, u)))
            bx = int((ang + 1.6) * 5 + r * 2.5)
            t = 3 + int(h2(seed, r, bx) * 2.4) - 1
            f = (u + 1) / 2
            t += 1 if f < .22 else 0 if f < .6 else -1
            t = max(1, min(6, t))
            ly = (y - fy) % 4
            if ly >= 3.2:
                t = 1
            elif ly < 1 and h2(seed, bx, r) > 0.1:
                t = min(6, t + 1)
            img[y, x] = rmp[t]
    def top(x, y, dx, dy):
        r2 = dx * dx + dy * dy
        if r2 > .62:
            return rmp[5] if dx < 0 else rmp[4] if dy < 0 else rmp[3]
        if water:
            if (x * 3 + y) % 9 == 0:
                return WATER[5]
            return WATER[3] if dy > 0 else WATER[2]
        return PITCH[0]
    disc(img, cx, cy, rx, ry, top)


def a_well_roof():
    """Kamienna cembrowina z drewnianym daszkiem krytym strzecha, kolowrot ze sznurem i wiadrem."""
    w, h = 32, 46
    img = canvas(w, h)
    _well_ring(img, 16, 35, 11, 4.2, 8, 2)
    for x0 in (4, 25):                                           # slupy
        vshade(img, x0, x0 + 3, 9, 38, W, 1, 4)
        for y in range(14, 36, 6):
            px(img, x0 + 1, y, W[1])
    fill(img, 3, 9, 29, 11, W[2])                                # belka
    for y in range(0, 10):                                       # dach slomiany
        x0 = 2 + (9 - y) * 1 // 3 * 0
        hw = 14.5 - (9 - y) * .35 if False else 15 - (9 - y) * .9
        for x in range(int(16 - hw), int(16 + hw)):
            t = 4 if y < 3 else 3
            n = h2(x, y // 2)
            c = HAY[5 if (y == 0) else 4 if n > .55 else 3 if n > .2 else 2]
            if x < 16 - hw + 2:
                c = HAY[min(5, 4 + int(n > .4))]
            elif x > 16 + hw - 3:
                c = HAY[2 if n > .5 else 1]
            if y > 6 and (x + y) % 3 == 0:
                c = HAY[max(1, 2)]
            img[y, x] = c
    for x in range(2, 30, 3):                                    # strzepy slomy
        px(img, x, 9 + (x % 2), HAY[3]); px(img, x + 1, 10, HAY[1])
    fill(img, 3, 17, 29, 20, W[3]); fill(img, 3, 17, 29, 18, W[4]); fill(img, 3, 19, 29, 20, W[1])   # walek
    for x in range(8, 24):                                       # sznur nawiniety
        px(img, x, 18, ROPE[3] if x % 2 else ROPE[2]); px(img, x, 19, ROPE[2] if x % 2 else ROPE[1])
        px(img, x, 17, ROPE[2])
    for k in range(4):                                           # korba
        px(img, 29 + (1 if k else 0), 17 - k, W[4]) if False else None
    fill(img, 29, 15, 31, 18, I[3]); fill(img, 30, 13, 32, 15, W[4]); px(img, 29, 15, I[4])
    for y in range(20, 30):                                      # linka z wiadrem
        px(img, 16, y, ROPE[2] if y % 2 else ROPE[1])
    for y in range(30, 36):
        vshade(img, 12, 21, 30, 38, W, 1, 4)
    fill(img, 12, 30, 21, 31, I[3]); fill(img, 12, 34, 21, 35, I[3]); fill(img, 12, 37, 21, 38, I[1])
    fill(img, 13, 29, 20, 30, W[0]); px(img, 16, 28, I[4])
    fill(img, 13, 35, 20, 36, W[2])
    finish(img, W[0], W[5])
    return recolor(img, S, STONEW)


def a_well_sweep():
    """Studnia z żurawiem: długi drąg na rozwidlonym słupie, ciężarek z kamieni, wiadro na lince."""
    w, h = 38, 46
    img = canvas(w, h)
    _well_ring(img, 13, 38, 11, 4.2, 7, 11)
    vshade(img, 29, 33, 7, 46, W, 1, 4)                          # slup
    for y in range(12, 44, 6):
        px(img, 30, y, W[1])
    fill(img, 27, 7, 31, 9, W[4]); px(img, 27, 7, W[5])
    fill(img, 33, 7, 36, 9, W[2])
    for x in range(0, 38):                                       # zuraw: skosny drag
        t = x / 37
        y = int(25 - t * 17)
        for d in range(3):
            img[y + d, x] = BK[4] if d == 0 else BK[3] if d == 1 else BK[1]
    for x, y in ((6, 22), (12, 18), (22, 14), (30, 11)):
        px(img, x, y + 1, BK[1])
    fill(img, 29, 7, 33, 10, I[3]); px(img, 30, 8, I[4]); px(img, 32, 8, I[2])       # okucie
    for y in range(26, 37):                                      # linka
        px(img, 3, y, ROPE[2] if y % 2 else ROPE[1])
    vshade(img, 0, 7, 36, 43, W, 1, 4)
    fill(img, 0, 36, 7, 37, I[3]); fill(img, 0, 41, 7, 42, I[3]); fill(img, 1, 35, 6, 36, W[0])
    for y in range(11, 22):                                      # kontrwaga
        px(img, 35, y, ROPE[2] if y % 2 else ROPE[1])
    for k, (cx, cy, r) in enumerate(((35, 24, 3), (33, 27, 2.6), (37, 27, 2.4))):
        ball(img, cx, cy, r, S, k)
    finish(img, W[0], W[5])
    return recolor(img, S, STONEW)


def a_well_wood():
    """Płytka studnia z klepek jak beczka, pokrywa z desek, wiadro przy niej."""
    w, h = 28, 22
    img = canvas(w, h)
    cx, cy = 12, 8
    for y in range(8, 20):
        hw = 11 - (y - 8) * .0 + (0 if y < 17 else -1)
        for x in range(int(cx - hw), int(cx + hw)):
            f = (x - (cx - hw)) / (2 * hw)
            ti = 5 if f < .12 else 4 if f < .35 else 3 if f < .62 else 2 if f < .88 else 1
            if int(x) % 3 == 0 and .06 < f < .94:
                ti = max(1, ti - 1)
            img[y, x] = W[ti]
    for y in (10, 17):                                           # liny
        for x in range(2, 23):
            if img[y, x, 3]:
                img[y, x] = ROPE[3] if x % 2 else ROPE[2]
                img[y + 1, x] = ROPE[1]
    disc(img, cx, cy, 11.2, 4, lambda x, y, dx, dy: (W[5] if dx < 0 else W[4]) if dx * dx + dy * dy > .55 else (WATER[5] if (x + y) % 8 == 0 else WATER[3] if dy > 0 else WATER[2]))
    for k in range(3):                                           # deska odsunieta
        pass
    fill(img, 16, 4, 24, 6, W[3]); fill(img, 16, 4, 24, 5, W[5]); fill(img, 16, 6, 24, 7, W[1])
    vshade(img, 22, 28, 12, 21, W, 1, 4)
    fill(img, 22, 12, 28, 13, I[3]); fill(img, 22, 17, 28, 18, I[3]); fill(img, 23, 11, 27, 12, W[0])
    px(img, 22, 10, ROPE[2]); px(img, 27, 10, ROPE[2]); px(img, 24, 9, ROPE[3])
    return finish(img, W[0], W[5])


from props_horn_v2 import horn_classic, horn_bell, horn_cage
LIGHTS = {'a_torch_post': a_torch_post, 'a_oil_lamp': a_oil_lamp, 'a_horn_classic': horn_classic, 'a_horn_bell': horn_bell, 'a_horn_cage': horn_cage, 'a_fire_ring': a_fire_ring}
FENCES = {'a_fence_picket': a_fence_picket, 'a_fence_wattle': a_fence_wattle, 'a_fence_buck': a_fence_buck, 'a_fence_drystone': a_fence_drystone}
BARRELS = {'a_barrel_rope': a_barrel_rope, 'a_barrel_rain': a_barrel_rain, 'a_barrel_apples': a_barrel_apples, 'a_keg_trestle': a_keg_trestle}
CRATES = {'a_basket': a_basket, 'a_crate_veg': a_crate_veg, 'a_crate_stack': a_crate_stack}
BENCHES = {'a_bench_stump': a_bench_stump, 'a_bench_back': a_bench_back, 'a_bench_log': a_bench_log}
WELLS = {'a_well_roof': a_well_roof, 'a_well_sweep': a_well_sweep, 'a_well_wood': a_well_wood}
ALL = {'Swiatla': LIGHTS, 'Ploty': FENCES, 'Beczki': BARRELS, 'Skrzynie': CRATES, 'Lawki': BENCHES, 'Studnie': WELLS}
