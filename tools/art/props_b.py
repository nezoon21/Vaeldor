"""Koncepcja B „Kute zelazo i kamien": ciosany kamien, lupek, ciemne drewno okute, zloto i szkarlat Ardenmarku.
Zestaw wariantow rekwizytow miasta (tylko makiety, nic nie wpiete w gre)."""
from propkit import *
from props_a import barrel_v, _well_ring
from wallkit import shingles

LEATHER = E['leather']
TAR = ramp('#17121f', '#2a2234', '#41384e', '#5f536c', '#7e7090')


def line(img, x0, y0, x1, y1, rmp=I, hi=4, mid=3, lo=1, thick=1):
    n = max(abs(x1 - x0), abs(y1 - y0), 1)
    for i in range(n + 1):
        x = round(x0 + (x1 - x0) * i / n); y = round(y0 + (y1 - y0) * i / n)
        px(img, x, y, rmp[mid])
        if thick > 1:
            px(img, x + 1, y, rmp[lo])
        if i % 4 == 1:
            px(img, x, y, rmp[hi])


def ashlar_b(img, x0, y0, x1, y1, seed, ch=5, tone=3):
    """Pion/filar z rzedow ciosu (kazdy rzad inaczej podzielony)."""
    for r, y in enumerate(range(y0, y1, ch)):
        yy1 = min(y1, y + ch)
        bw = [5, 6, 4][r % 3]
        x = x0 - ((r * 3) % bw)
        while x < x1:
            a, b = max(x0, x), min(x1, x + bw)
            if b - a >= 2:
                stone_block(img, a, y, b, yy1, seed + r * 7 + x, tone + int(h2(seed, r, x) * 2) - 1)
            x += bw


# -------------------------------------------------------------------------------------- swiatla
def b_iron_lamp(frame=0):
    """Gotycka latarnia na kutym slupie: kamienny cokol, zwoje, szklana klatka z cebulastym dachem."""
    img = canvas(22, 58)
    stone_block(img, 4, 52, 18, 58, 3, 3); stone_block(img, 6, 47, 16, 52, 4, 4)
    vshade(img, 10, 13, 20, 47, I, 1, 4)
    for y in (45, 37, 27):
        band(img, 9, 14, y, I, 2)
    fill(img, 5, 19, 17, 21, I[3]); fill(img, 5, 21, 17, 22, I[1]); fill(img, 7, 22, 15, 23, I[2])   # podstawa klatki
    fill(img, 6, 8, 16, 19, G[1])                                # szyba (przyciemniona)
    for y in range(9, 19):
        px(img, 6, y, I[4]); px(img, 11, y, I[3]); px(img, 15, y, I[1])
    fill(img, 7, 9, 8, 19, G[1])
    for k in range(5):                                           # dach cebulasty
        fill(img, 5 + k, 7 - k, 17 - k, 8 - k + 1, I[3] if k % 2 == 0 else I[2])
    fill(img, 4, 7, 18, 9, I[3]); fill(img, 4, 8, 18, 9, I[1]); fill(img, 4, 7, 18, 8, I[4])
    px(img, 11, 1, I[4]); px(img, 11, 2, I[3]); px(img, 10, 3, I[3]); px(img, 12, 3, I[2]); px(img, 11, 0, G[1])
    for y in range(4, 7):
        px(img, 11, y, I[3])
    finish(img, I[0], I[4])
    for k, (dx, dy) in enumerate(((-1, 0), (-2, -1), (-3, -2), (-4, -2), (-5, -1), (-5, 0), (-5, 1), (-4, 2), (-3, 2), (-3, 1))):
        px(img, 10 + dx, 31 + dy, I[4]); px(img, 12 - dx, 31 + dy, I[2])
        if k in (3, 4):
            px(img, 10 + dx, 32 + dy, I[1]); px(img, 12 - dx, 32 + dy, I[1])
    for y in (30, 31, 32):
        px(img, 9, y, I[4]); px(img, 13, y, I[1])
    fire(img, 11, 18, frame, 7, 1)
    px(img, 9, 17, G[2]); px(img, 13, 17, G[2])
    return img


def b_stone_brazier(frame=0):
    """Kamienny filar z kosza ogniowego: runa swieci na trzonie, zelazna misa z nitami."""
    img = canvas(24, 50)
    stone_block(img, 2, 43, 22, 50, 1, 3)
    stone_block(img, 5, 37, 19, 43, 2, 4)
    ashlar_b(img, 8, 18, 16, 37, 6, 5, 3)
    for y in (18, 37):
        fill(img, 8, y, 16, y + 1, S[5] if y == 18 else S[1])
    stone_block(img, 5, 14, 19, 19, 8, 4)
    for k in range(9):                                           # misa
        for x in range(3 + k // 3, 21 - k // 3):
            y = 7 + k // 1 if False else 6 + k // 1
            img[y, x] = I[4] if x < 8 else I[3] if x < 14 else I[2]
    for y in range(6, 14):
        t = (y - 6) / 7
        for x in range(int(3 + t * 3), int(21 - t * 3)):
            img[y, x] = I[4] if x < 6 + t * 2 else I[3] if x < 13 else I[2]
    fill(img, 3, 6, 21, 8, I[4]); fill(img, 3, 7, 21, 8, I[3])
    for x in range(5, 21, 3):
        px(img, x, 9, I[4]); px(img, x, 12, I[1])
    fill(img, 6, 13, 18, 14, I[1])
    for x in range(4, 20):                                       # zar w misie
        px(img, x, 5, G[1] if (x + frame) % 2 else G[2])
    for dy, dx in ((0, 0), (1, 0), (2, 0), (1, -1), (1, 1), (2, 1), (3, 0), (4, 0), (3, 1)):    # runa (emisyjna slabo)
        pass
    for (dx, dy, c) in ((11, 22, G[1]), (11, 23, G[2]), (11, 24, G[2]), (11, 25, G[2]), (11, 26, G[1]), (10, 23, G[1]), (12, 23, G[1]), (10, 22, G[1]), (12, 22, G[1])):
        pass
    finish(img, S[0], S[5])
    for (dx, dy, c) in ((12, 22, G[1]), (12, 23, G[2]), (12, 24, G[2]), (12, 25, G[2]), (12, 26, G[2]), (12, 27, G[1]), (11, 24, G[1]), (13, 24, G[1]), (10, 22, G[1]), (14, 22, G[1])):
        px(img, dx, dy, c)
    fire(img, 12, 5, frame, 12, 4)
    fire(img, 6, 5, frame + 2, 7, 1)
    fire(img, 18, 5, frame + 1, 8, 1)
    return img


def b_chain_cup(frame=0):
    """Trojnog z kutego zelaza, na lancuchach wisi czara ognia; nogi spiete obreczą."""
    img = canvas(28, 46)
    apex = (14, 3)
    line(img, 14, 5, 3, 45, I, 4, 3, 1, 2); line(img, 15, 5, 25, 45, I, 3, 2, 1, 2)
    line(img, 14, 5, 14, 47, I, 4, 3, 1, 1)
    for (x, y) in ((3, 45), (4, 45), (24, 45), (25, 45)):
        px(img, x, y, I[2])
    ring_y = 32
    xl = 14 - (14 - 3) * (ring_y - 5) / 40; xr = 15 + (25 - 15) * (ring_y - 5) / 40
    line(img, int(xl), ring_y, int(xr), ring_y, I, 4, 3, 1, 2)
    fill(img, 12, 2, 18, 5, I[3]); px(img, 13, 2, I[4]); px(img, 14, 1, I[4]); px(img, 15, 1, I[3])   # kołpak
    for (x1, y1) in ((8, 16), (20, 16), (14, 17)):               # lancuchy do czary
        n = 12
        for i in range(n):
            x = 14 + (x1 - 14) * i / n; y = 5 + (y1 - 5) * i / n
            px(img, int(x), int(y), I[4] if i % 2 else I[2])
    for k in range(6):                                           # czara
        for x in range(8 + k // 2, 21 - k // 2):
            px(img, x, 16 + k, I[4] if x < 12 else I[3] if x < 17 else I[2])
    fill(img, 7, 15, 22, 17, I[3]); fill(img, 7, 15, 22, 16, G[1]); px(img, 7, 15, G[2])
    fill(img, 11, 22, 18, 23, I[1])
    finish(img, I[0], I[4])
    fire(img, 14, 15, frame, 11, 3)
    px(img, 9, 14, G[2]); px(img, 19, 13 - frame % 2, G[2])
    return img


def b_gauntlet_torch(frame=0):
    """Kinkiet: zelazna rekawica trzyma pochodnie, tarcza z runą na scianie."""
    img = canvas(16, 36)
    for y in range(20, 34):                                      # tarcza (plyta)
        hw = 6 - max(0, y - 27) * .8
        for x in range(int(8 - hw), int(8 + hw)):
            f = (x - (8 - hw)) / (2 * hw)
            img[y, x] = I[4] if f < .2 else I[3] if f < .6 else I[2]
    fill(img, 3, 20, 13, 21, I[4]); fill(img, 4, 22, 12, 23, I[1])
    for (x, y) in ((4, 22), (11, 22), (8, 31)):
        px(img, x, y, I[4])
    for (dx, dy) in ((0, 0), (0, 1), (0, 2), (-1, 1), (1, 1), (-1, 0), (1, 0)):
        px(img, 8 + dx, 25 + dy, G[1])
    vshade(img, 7, 10, 7, 17, W, 1, 4)                           # trzon pochodni
    vshade(img, 5, 11, 4, 10, BURLAP, 1, 5)
    for x in range(5, 11):
        px(img, x, 7, BURLAP[0]); px(img, x, 9, PITCH[2])
    for k in range(5):                                           # piesc
        fill(img, 4 + (k < 1), 15 + k, 12 - (k > 3), 16 + k, I[4] if k == 0 else I[3])
    for x in (6, 8, 10):
        for y in range(15, 20):
            px(img, x, y, I[1] if y == 18 else I[3])
    fill(img, 3, 19, 13, 20, I[4]); fill(img, 3, 20, 13, 21, I[2]) if False else None
    for y in range(19, 23):                                      # mankiet
        fill(img, 4 - (y > 20), y, 12 + (y > 20), y + 1, I[3] if y < 21 else I[2])
    fill(img, 3, 22, 14, 23, I[1])
    finish(img, I[0], I[4])
    fire(img, 8, 4, frame, 8, 2)
    return img


# ------------------------------------------------------------------------------------------ ploty
def b_fence_iron():
    """Kute pręty z grotami miedzy kamiennymi filarami, dwie poprzeczki z kółkami."""
    img = canvas(16, 26)
    ashlar_b(img, 0, 6, 6, 26, 5, 5, 3)
    fill(img, 0, 3, 6, 6, S[4]); fill(img, 0, 3, 6, 4, S[6]); fill(img, 0, 5, 6, 6, S[1])
    fill(img, 1, 1, 5, 3, S[4]); fill(img, 2, 0, 4, 1, S[5])
    for x in (8, 11, 14):                                        # pręty
        for y in range(7, 26):
            img[y, x] = I[4] if y % 6 else I[3]
        px(img, x - 1, 6, I[2]); px(img, x + 1, 6, I[2]); px(img, x, 5, I[4]); px(img, x, 4, I[3]); px(img, x - 1, 7, I[3]); px(img, x + 1, 7, I[1])
        px(img, x, 3, I[4])
    for y in (11, 20):
        fill(img, 6, y, 16, y + 2, I[3]); fill(img, 6, y, 16, y + 1, I[4]); fill(img, 6, y + 1, 16, y + 2, I[1])
    for y in (11, 20):
        for x in (8, 11, 14):
            px(img, x, y, I[4]); px(img, x, y + 1, I[1])
    for (cx, cy) in ((9.5, 15.5), ):                             # kółko ozdobne
        for (dx, dy) in ((0, -1), (1, 0), (0, 1), (-1, 0), (1, -1), (-1, 1)):
            pass
    for x, y in ((9, 15), (10, 14), (11, 15), (10, 16), (12, 14), (12, 16), (13, 15)):
        px(img, x, y, I[4] if x < 11 else I[2])
    px(img, 2, 14, G[1]); px(img, 3, 14, G[1]); px(img, 2, 15, G[0])    # intarsja na filarze
    moss(img, 0, 18, 6, 26, 7, .45, True, 16)
    for x in range(6, 16, 3):
        px(img, x, 25, L[3])
    return finish(img, S[0], S[5])


def b_fence_stonecap():
    """Niski mur z ciosu z nakrywa i panelem herbowym, filar z kula."""
    img = canvas(16, 26)
    ashlar_b(img, 0, 8, 7, 26, 9, 5, 3)
    ball(img, 3, 3, 3.2, S)
    fill(img, 0, 6, 7, 8, S[4]); fill(img, 0, 6, 7, 7, S[6]); fill(img, 0, 7, 7, 8, S[2])
    ashlar_b(img, 7, 15, 16, 26, 11, 5, 3)
    fill(img, 7, 12, 16, 15, S[4]); fill(img, 7, 12, 16, 13, S[6]); fill(img, 7, 14, 16, 15, S[1])
    fill(img, 9, 17, 15, 23, S[1]); fill(img, 10, 18, 14, 22, S[2])      # wneka panelu
    fill(img, 10, 18, 14, 19, S[1])
    for (x, y) in ((12, 19), (11, 20), (13, 20), (12, 21)):
        px(img, x, y, G[1] if (x + y) % 2 else G[2] if False else G[1])
    px(img, 12, 20, G[0])
    moss(img, 0, 18, 16, 26, 5, .5, True, 16)
    return finish(img, S[0], S[5])


def b_fence_chain():
    """Kamienne slupki z kutym lancuchem, zwisajacym miedzy zelaznymi uszami."""
    img = canvas(16, 24)
    stone_block(img, 0, 8, 6, 24, 3, 3)
    for y in (13, 18):
        fill(img, 0, y, 6, y + 1, S[1])
    fill(img, 0, 6, 6, 9, S[4]); fill(img, 1, 5, 5, 6, S[5]); fill(img, 0, 6, 6, 7, S[6]); fill(img, 0, 8, 6, 9, S[1])
    fill(img, 2, 11, 5, 14, I[3]); px(img, 2, 11, I[4]); px(img, 3, 12, I[1])     # ucho
    for i in range(0, 11):
        t = i / 10
        x = 6 + i
        y = 11 + int(math.sin(t * math.pi) * 6)
        for dy in (0, 1):
            px(img, x, y + dy, I[4] if (i + dy) % 2 else I[2])
        if i % 2 == 0:
            px(img, x, y + 2, I[1])
    fill(img, 11, 10, 15, 12, I[3]) if False else None
    return finish(img, S[0], S[5])


# ----------------------------------------------------------------------------- beczki i skrzynie
def b_barrel_banded():
    """Wąska, ciemna beczka z czterema nitowanymi obreczami i plakietką ze zlotą runą."""
    img, m = barrel_v(15, 23, W, 0, 4, ((4, 'i'), (9, 'i'), (15, 'i'), (20, 'i')), 'closed', seed=12, lid_tone=3, bulge=.7)
    for y in range(11, 15):
        fill(img, 6, y, 11, y + 1, I[3])
    fill(img, 6, 11, 11, 12, I[4]); fill(img, 6, 14, 11, 15, I[1])
    for (x, y) in ((8, 12), (8, 13), (7, 12), (9, 13)):
        px(img, x, y, G[1])
    px(img, 8, 11, G[2]) if False else None
    for x in (5, 8, 11):
        px(img, x, 3, I[3])
    return finish(img, W[0], W[4])


def b_barrel_tar():
    """Niska beczka ze smoła: czarna, z zaciekami, czerwona pieczęć woskowa na wieku."""
    img, m = barrel_v(16, 16, TAR, 0, 4, ((5, 'i'), (11, 'i')), 'closed', seed=2, lid_tone=3, bulge=.8)
    for x, ln in ((4, 7), (7, 5), (12, 9), (10, 3)):             # zacieki smoly
        for y in range(4, 4 + ln):
            if img[y, x, 3]:
                img[y, x] = TAR[4] if y % 3 else TAR[2]
    px(img, 4, 4 + 7, PITCH[3])
    for (x, y) in ((6, 4), (7, 3), (8, 3), (9, 4), (7, 4), (8, 4)):
        px(img, x + 1, y, WAX[2] if (x + y) % 3 else WAX[3])
    px(img, 7, 3, WAX[3]); px(img, 8, 5, WAX[1]); px(img, 9, 5, WAX[0])
    for x in range(2, 14):                                       # polysk po lewej
        if img[7, x, 3] and x < 6:
            px(img, x, 7, PITCH[3])
    return finish(img, PITCH[0], PITCH[3])


def b_cask_tun():
    """Duza leżaca beczka-tun na kamiennej kołysce: obręcze, herb, kran."""
    w, h = 38, 26
    img = canvas(w, h)
    for x0 in (4, 25):                                           # kolyska
        for k in range(6):
            fill(img, x0 - k // 3, 19 + k, x0 + 11 + k // 3, 20 + k, S[3 + (k < 2)])
        stone_block(img, x0 - 2, 20, x0 + 13, 26, x0, 3)
    body = np.zeros((h, w), bool)
    for x in range(2, 36):
        t = (x - 2) / 33
        hh = 8.6 + math.sin(t * math.pi) * 1.8
        for y in range(int(11 - hh), int(11 + hh) + 1):
            f = (y - (11 - hh)) / (2 * hh)
            ti = 4 if f < .13 else 3 if f < .36 else 2 if f < .64 else 1 if f < .88 else 0
            if x % 4 == 0:
                ti = max(0, ti - 1)
            img[y, x] = W[ti + 1 if ti < 4 else 4]
            body[y, x] = True
    for x in (7, 12, 25, 30):                                    # obreczy
        for y in range(h):
            if body[y, x]:
                img[y, x] = I[4]; img[y, x + 1] = I[3] if body[y, x + 1] else img[y, x + 1]
                img[y, x + 2] = I[1] if body[y, x + 2] else img[y, x + 2]
    disc(img, 19, 11, 5, 4.5, lambda x, y, dx, dy: I[3] if dx * dx + dy * dy > .7 else I[4] if dx < 0 else I[2])    # medalion
    disc(img, 19, 11, 3.4, 3, lambda x, y, dx, dy: SL[2] if dx * dx + dy * dy > .4 else G[1])
    for (x, y) in ((19, 9), (19, 10), (19, 11), (19, 12), (18, 10), (20, 10)):
        px(img, x, y, G[2])
    fill(img, 33, 14, 37, 16, I[3]); fill(img, 35, 16, 37, 19, I[2]); px(img, 33, 14, I[4])
    px(img, 36, 20, WATER[4])
    return finish(img, W[0], W[5])


def b_chest_iron():
    """Okuta skrzynia: zelazne obramowanie, narozniki z nitami, zamek z klapką."""
    w, h = 22, 20
    img = canvas(w, h)
    for y in range(0, 5):                                        # wieko z gory
        for x in range(2 + (4 - y) // 2, 20 - (4 - y) // 2):
            img[y, x] = W[4] if y < 2 else W[3]
    planks_h(img, 1, 5, 21, 19, 3)
    for y in range(5, 19):
        pass
    for y0, y1 in ((4, 6), (17, 19)):
        fill(img, 1, y0, 21, y1, I[3]); fill(img, 1, y0, 21, y0 + 1, I[4]); fill(img, 1, y1 - 1, 21, y1, I[1])
    for x0 in (1, 19):
        fill(img, x0, 4, x0 + 2, 19, I[3]); fill(img, x0, 4, x0 + 1, 19, I[4]); fill(img, x0 + 1, 4, x0 + 2, 19, I[2])
    for x0 in (7, 14):
        fill(img, x0, 5, x0 + 2, 18, I[2]); fill(img, x0, 5, x0 + 1, 18, I[3])
    for (x, y) in ((2, 6), (19, 6), (2, 15), (19, 15), (8, 12), (14, 12)):
        px(img, x, y, I[4]); px(img, x + (1 if x < 10 else -1), y + 1, I[1]) if False else None
    fill(img, 8, 9, 14, 15, I[3]); fill(img, 8, 9, 14, 10, I[4]); fill(img, 8, 14, 14, 15, I[1]); fill(img, 13, 9, 14, 15, I[2])
    fill(img, 10, 11, 12, 14, PITCH[0]); px(img, 10, 10, PITCH[0]) if False else None
    px(img, 10, 11, G[1]); px(img, 11, 11, G[1])
    return finish(img, W[0], W[5])


def b_chest_arched():
    """Kufer z lukowym wiekiem, zelazne pasy, zlote narozniki i zamek."""
    w, h = 24, 24
    img = canvas(w, h)
    planks_v(img, 1, 11, 23, 23, 8, 4)
    disc(img, 12, 11, 11, 7, lambda x, y, dx, dy: (W[4] if dx < -.3 else W[3] if dx < .3 else W[2]) if y <= 11 else None)
    for y in range(3, 12):
        for x in range(1, 23):
            if img[y, x, 3] and h2(x, y) > .9 and y <= 11:
                img[y, x] = W[2] if x > 9 else W[4]
    for x0 in (4, 11, 18):                                       # pasy
        for y in range(5 if x0 == 11 else 6 if x0 == 4 else 6, 23):
            if img[y, x0, 3] or img[y, x0 + 1, 3]:
                img[y, x0] = I[4]; img[y, x0 + 1] = I[3]; img[y, x0 + 2] = I[1] if img[y, x0 + 2, 3] else img[y, x0 + 2]
    band(img, 1, 23, 11, I, 2)
    for (x, y) in ((1, 11), (21, 11), (1, 20), (21, 20)):        # zlote narozniki
        fill(img, x, y, x + 2, y + 3, G[1]); px(img, x, y, G[2]); px(img, x + 1, y + 2, G[0])
    fill(img, 10, 11, 14, 17, G[1]); fill(img, 10, 11, 14, 12, G[2]); fill(img, 13, 11, 14, 17, G[0])
    px(img, 11, 14, PITCH[0]); px(img, 11, 15, PITCH[0])
    return finish(img, W[0], W[5])


def b_crate_sealed():
    """Skrzynia kupiecka: sznur na krzyz, lakowa pieczec ze wstegą i runa wypalona na desce."""
    w, h = 20, 20
    img = canvas(w, h)
    for y in range(0, 4):
        for x in range(2 + (3 - y) // 2, 18 - (3 - y) // 2):
            img[y, x] = W[4] if y < 2 else W[3]
    box(img, 1, 4, 19, 19, W, 3)
    planks_h(img, 2, 5, 18, 18, 17, 4)
    for x0 in (1, 17):
        fill(img, x0, 4, x0 + 2, 19, W[3]); fill(img, x0, 4, x0 + 1, 19, W[5]); fill(img, x0 + 1, 4, x0 + 2, 19, W[1])
    for i in range(14):                                          # sznur na krzyz
        px(img, 3 + i, 6 + i if 6 + i < 19 else 18, ROPE[3] if i % 2 else ROPE[2])
        px(img, 16 - i, 6 + i if 6 + i < 19 else 18, ROPE[2] if i % 2 else ROPE[1])
    for (dx, dy) in ((0, 0), (0, 1), (0, 2), (1, 1), (-1, 1)):    # runa wypalona
        px(img, 5 + dx, 14 + dy, W[0])
    disc(img, 10, 12, 3, 3, lambda x, y, dx, dy: WAX[3] if dx * dx + dy * dy < .2 else WAX[2] if dx < .3 else WAX[1])
    px(img, 9, 11, WAX[3]); px(img, 10, 12, WAX[0]); px(img, 9, 12, WAX[0]); px(img, 11, 12, WAX[0])
    for y in range(15, 19):                                      # wstega
        px(img, 9, y, WAX[2]); px(img, 11, y, WAX[1])
    px(img, 9, 19, WAX[1]) if False else None
    return finish(img, W[0], W[5])


# -------------------------------------------------------------------------------------------- lawki
def b_bench_stone():
    """Kamienna lawa: plyta siedziska na dwoch rzezbionych podporach z cokolem."""
    w, h = 36, 16
    img = canvas(w, h)
    for x0 in (2, 26):
        stone_block(img, x0 - 1, 12, x0 + 9, 16, x0, 3)
        box(img, x0, 5, x0 + 8, 12, S, 3)
        fill(img, x0 + 2, 7, x0 + 6, 11, S[2]); fill(img, x0 + 2, 7, x0 + 6, 8, S[1]); px(img, x0 + 4, 9, S[4])
        fill(img, x0 - 1, 4, x0 + 9, 6, S[4])
        moss(img, x0, 10, x0 + 8, 16, x0, .5, True, 36)
    fill(img, 0, 0, 36, 3, S[5]); fill(img, 0, 3, 36, 6, S[3]); fill(img, 0, 5, 36, 6, S[2])
    for x in range(1, 35):
        if h2(x, 4) > .85:
            px(img, x, 1, S[5]); px(img, x, 4, S[3])
    for x in (12, 24):
        px(img, x, 4, S[1]); px(img, x, 5, S[1])
    return finish(img, S[0], S[6])


def b_bench_iron():
    """Kuta lawka parkowa: zwoje na podłokietnikach, medalion w oparciu, lapy lwa u dolu."""
    w, h = 36, 24
    img = canvas(w, h)
    for x0 in (2, 31):                                           # nogi z lapami
        vshade(img, x0, x0 + 3, 14, 23, I, 1, 4)
        fill(img, x0 - 1, 22, x0 + 4, 24, I[3]); px(img, x0 - 1, 23, I[4]); px(img, x0 + 4, 23, I[1])
    for x0 in (2, 31):                                           # oparcie: slupki + zwoje
        vshade(img, x0, x0 + 3, 1, 15, I, 1, 4)
        px(img, x0 + 1, 0, I[4]); px(img, x0, 1, I[4]); px(img, x0 + 2, 1, I[2])
    fill(img, 3, 1, 33, 3, I[3]); fill(img, 3, 1, 33, 2, I[4]); fill(img, 3, 3, 33, 4, I[1])
    for x in range(6, 31, 3):
        if abs(x - 18) < 5:
            continue
        for y in range(4, 11):
            px(img, x, y, I[4] if y % 5 else I[3])
        px(img, x, 4, I[4]); px(img, x - 1, 10, I[2]); px(img, x + 1, 10, I[2])
    for y0 in (14, 17):                                          # lamele siedziska
        fill(img, 1, y0, 35, y0 + 3, W[3]); fill(img, 1, y0, 35, y0 + 1, W[5]); fill(img, 1, y0 + 2, 35, y0 + 3, W[1])
    for x in range(2, 34):
        if h2(x, 6) > .85:
            px(img, x, 15, W[4])
    for x in (5, 17, 29):
        px(img, x, 15, I[4]); px(img, x, 18, I[4])
    finish(img, W[0], I[4])
    for (dx, dy, c) in ((-1, -4, 4), (0, -4, 4), (1, -4, 4), (2, -3, 4), (3, -2, 3), (3, -1, 3), (3, 0, 3), (3, 1, 3), (3, 2, 2), (2, 3, 2), (1, 4, 2), (0, 4, 2), (-1, 4, 2), (-2, 3, 3), (-3, 2, 4), (-3, 1, 4), (-3, 0, 4), (-3, -1, 4), (-3, -2, 4), (-2, -3, 4)):
        px(img, 18 + dx, 7 + dy, I[c])
    for (dx, dy, c) in ((0, 0, 2), (-1, 0, 2), (1, 0, 1), (0, -1, 2), (0, 1, 1), (-1, -1, 2)):
        px(img, 18 + dx, 7 + dy, G[c])
    for (dx, dy) in ((-2, -2), (2, -2), (-2, 2), (2, 2)):
        px(img, 18 + dx, 7 + dy, I[3])
    return img


def b_bench_gothic():
    """Lawa gotycka: wysokie oparcie z ostrołukami, wieńczące szpice, okuty pas."""
    w, h = 38, 32
    img = canvas(w, h)
    planks_v(img, 3, 3, 35, 16, 5, 3)
    for i in range(3):                                           # ostroluki wyciete
        x0 = 6 + i * 10
        for y in range(5, 15):
            hw = 3 if y >= 9 else [0, 1, 1, 2][max(0, y - 5)] if y - 5 < 4 else 3
            for x in range(x0 + 3 - hw, x0 + 3 + hw + 1):
                if 0 <= x < w:
                    img[y, x] = (0, 0, 0, 0)
        px(img, x0 + 3, 4, W[1]); px(img, x0 + 3, 3, W[2]) if False else None
    fill(img, 3, 3, 35, 5, W[4]); fill(img, 3, 3, 35, 4, W[5]); fill(img, 3, 15, 35, 17, W[2])
    for x0 in (1, 33):                                           # slupki z szpicami
        vshade(img, x0, x0 + 4, 3, 30, W, 0, 4)
        for k in range(3):
            fill(img, x0 + 1 + k // 2 * 0 + (1 if k == 2 else 0) if False else x0 + 1 + (k == 2), 2 - k if False else 2 - k, x0 + 3 - (k == 2), 3 - k, W[4 - k])
        px(img, x0 + 2, 0, W[5]); px(img, x0 + 2, 1, W[4])
        band(img, x0, x0 + 4, 9, I, 2)
    fill(img, 1, 18, 37, 22, W[5]); fill(img, 1, 22, 37, 26, W[3]); fill(img, 1, 25, 37, 26, W[1])
    for x in range(2, 36):
        if h2(x, 8) > .86:
            px(img, x, 20, W[4]); px(img, x, 23, W[2])
    for x0 in (7, 19, 30):                                       # tri-listki na fartuchu
        for (dx, dy) in ((0, 0), (-1, 1), (1, 1), (0, 1), (0, 2)):
            px(img, x0 + dx, 22 + dy, W[1])
    for x0 in (3, 31):
        vshade(img, x0, x0 + 4, 26, 32, W, 0, 3)
    for x in (2, 34):
        px(img, x, 21, I[3])
    return finish(img, W[0], W[5])


# ------------------------------------------------------------------------------------------ studnie
def _chain(img, x, y0, y1):
    for y in range(y0, y1):
        px(img, x, y, I[4] if y % 2 else I[2])
        if y % 2:
            px(img, x + 1, y, I[1])


def _ibucket(img, x0, y0, w=7, h=6):
    for y in range(h):
        hw = w / 2 - y * .15
        for x in range(int(x0 + w / 2 - hw), int(x0 + w / 2 + hw)):
            f = (x - (x0 + w / 2 - hw)) / (2 * hw)
            img[y0 + y, x] = I[4] if f < .2 else I[3] if f < .6 else I[2]
    fill(img, x0, y0, x0 + w, y0 + 1, I[4]); fill(img, x0, y0 + h - 2, x0 + w, y0 + h - 1, I[1])
    px(img, x0 + w // 2, y0 + 1, G[1])


def b_well_arch():
    """Gotycka studnia: kamienna cembrowina, dwa filary i ostroluk, lancuch z zelaznym wiadrem."""
    w, h = 38, 56
    img = canvas(w, h)
    _well_ring(img, 19, 46, 13, 5, 8, 4)
    for x0 in (4, 28):
        ashlar_b(img, x0, 16, x0 + 6, 49, x0, 5, 3)
        for y in (16, 40):
            fill(img, x0 - 1, y, x0 + 7, y + 2, S[5] if y == 16 else S[4])
    R = 15
    for side in (0, 1):
        for x in range(4, 20):
            xx = x if side == 0 else w - 1 - x
            cx = 4 + R
            top = 16 - math.sqrt(max(0, R * R - (x - cx) ** 2)) * 1.0
            for k in range(7):
                y = int(top) + k
                tone = 6 if k == 0 else 5 if k == 1 else 4 if k < 4 else 3 if k < 6 else 1
                if side == 1:
                    tone = max(1, tone - 2)
                if 0 <= y < h:
                    img[y, xx] = S[tone]
    fill(img, 16, 1, 22, 5, S[5]); fill(img, 16, 1, 22, 2, S[6]); fill(img, 21, 1, 22, 5, S[2])
    px(img, 19, 0, S[6]); px(img, 18, 0, S[5])
    for (x, y) in ((6, 22), (8, 22), (7, 27)):
        pass
    fill(img, 4, 30, 5, 36, S[1]) if False else None
    _chain(img, 19, 5, 36)
    _ibucket(img, 15, 36, 8, 7)
    for y in range(36, 38):
        px(img, 16, y, I[3]); px(img, 22, y, I[3])
    return finish(img, S[0], S[6])


def b_well_canopy():
    """Studnia pod lupkowym dachem: smukle kamienne slupy, dach z szpicem i choragiewka, zuraw z korba."""
    w, h = 42, 56
    img = canvas(w, h)
    _well_ring(img, 21, 46, 14, 5, 8, 6)
    for x0 in (5, 33):
        ashlar_b(img, x0, 17, x0 + 5, 49, x0 + 3, 5, 3)
    fill(img, 3, 16, 39, 20, S[4]); fill(img, 3, 16, 39, 17, S[6]); fill(img, 3, 19, 39, 20, S[1])
    roof = canvas(w, 20)
    shingles(roof, 0, 0, w, 20, SL, 3, rowh=3, sw=4, light_x=21)
    for y in range(0, 17):                                       # trapez dachu
        hw = 21 - (16 - y) * 1.05 if False else 6 + y * .95
        for x in range(w):
            if abs(x + .5 - 21) <= hw and y >= 0:
                img[y + 3, x] = roof[y, x]
    for y in range(3, 20):                                       # grzbiet + krawedz
        hw = 6 + (y - 3) * .95
        px(img, int(21 - hw), y, SL[5]); px(img, int(21 + hw) - 1, y, SL[1])
    fill(img, 14, 3, 28, 4, SL[5])
    for y in range(0, 3):
        px(img, 21, y, I[3]); 
    px(img, 21, 0, G[1]); px(img, 22, 0, I[2]); px(img, 23, 1, I[3]); px(img, 22, 1, G[0])
    fill(img, 5, 24, 37, 26, W[2]); fill(img, 5, 24, 37, 25, W[4])    # belka z korbą
    vshade(img, 15, 27, 23, 27, W, 1, 4)
    for x in range(16, 27):
        px(img, x, 24, ROPE[3] if x % 2 else ROPE[2])
    fill(img, 37, 22, 40, 24, I[3]); fill(img, 39, 19, 41, 22, I[4]); px(img, 40, 18, I[3])
    _chain(img, 21, 27, 37)
    _ibucket(img, 17, 37, 8, 7)
    return finish(img, S[0], S[6])


def b_fountain_well():
    """Studnia-fontanna: ośmioboczna misa, kolumna z druga misa, wodotrysk i szyszka na szczycie."""
    w, h = 34, 48
    img = canvas(w, h)
    _well_ring(img, 17, 38, 15, 5.5, 8, 9)
    stone_block(img, 14, 20, 20, 40, 7, 4)
    for y in (24, 32):
        fill(img, 13, y, 21, y + 2, S[3]); fill(img, 13, y, 21, y + 1, S[5])
    for y in range(26, 36):
        px(img, 15, y, S[5] if y % 3 else S[4])
    # druga misa
    _well_ring(img, 17, 17, 8, 3, 3, 3)
    stone_block(img, 15, 5, 19, 13, 4, 4)
    ball(img, 17, 3, 3, S)
    px(img, 17, 0, S[6])
    finish(img, S[0], S[6])
    for sx in (-1, 1):                                           # strugi wody
        for i in range(10):
            x = 17 + sx * (4 + i * .9)
            y = 14 + i * .5 + (i * i) * .09
            px(img, int(x), int(y), WATER[5] if i % 2 == 0 else WATER[4])
            px(img, int(x) + 1 * sx, int(y) + 1, WATER[3])
    for i in range(6):
        px(img, 17, 12 + i * 2, WATER[4]) if False else None
    return img


LIGHTS = {'b_iron_lamp': b_iron_lamp, 'b_stone_brazier': b_stone_brazier, 'b_chain_cup': b_chain_cup, 'b_gauntlet_torch': b_gauntlet_torch}
FENCES = {'b_fence_iron': b_fence_iron, 'b_fence_stonecap': b_fence_stonecap, 'b_fence_chain': b_fence_chain}
BARRELS = {'b_barrel_banded': b_barrel_banded, 'b_barrel_tar': b_barrel_tar, 'b_cask_tun': b_cask_tun}
CRATES = {'b_chest_iron': b_chest_iron, 'b_chest_arched': b_chest_arched, 'b_crate_sealed': b_crate_sealed}
BENCHES = {'b_bench_stone': b_bench_stone, 'b_bench_iron': b_bench_iron, 'b_bench_gothic': b_bench_gothic}
WELLS = {'b_well_arch': b_well_arch, 'b_well_canopy': b_well_canopy, 'b_fountain_well': b_fountain_well}
ALL = {'Swiatla': LIGHTS, 'Ploty': FENCES, 'Beczki': BARRELS, 'Skrzynie': CRATES, 'Lawki': BENCHES, 'Studnie': WELLS}
