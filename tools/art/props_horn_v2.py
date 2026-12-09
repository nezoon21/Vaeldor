"""Latarnie z rogu v2 (male, wg inspiracji): zwezone szklo z jasnym rdzeniem, szeroki okap, uchwyt-kolo.
Os symetrii miedzy kolumnami 6 i 7 (szerokosc 14)."""
from propkit import *

CX = 7


def row(img, y, hw, c0, c1=None, c2=None):
    """Wiersz symetryczny: lewa krawedz c0 (jasna), prawa c2 (ciemna), srodek c1."""
    c1 = c0 if c1 is None else c1
    c2 = c0 if c2 is None else c2
    for x in range(CX - hw, CX + hw):
        img[y, x] = c0 if x == CX - hw else c2 if x == CX + hw - 1 else c1


FY = 14   # wiersz plomienia (szyba jasna wokol niego, gasnie ku gorze i dolowi)


def pane(img, y, hw, core, dim=0):
    """Szyba z rogu: zar skupiony przy plomieniu (kierunkowy spadek, nie pierscienie),
    cieniowana strona prawa, pionowe zylki rogu."""
    dy = abs(y - FY)
    for x in range(CX - hw + 1, CX + hw - 1):
        d = min(abs(x - (CX - 1)), abs(x - CX))
        lvl = 3 - (1 if dy >= 2 else 0) - (1 if d >= 2 else 0) - (1 if dy >= 4 else 0)
        if x >= CX + 2 and lvl > 1:
            lvl -= 1                                             # cien po prawej
        if x == CX - hw + 1 and lvl < 3:
            lvl += 1 if dy < 4 else 0                            # odbicie przy lewej listwie
        if x % 4 == 1 and lvl > 1 and dy >= 1:
            lvl -= 1                                             # zylka rogu (pionowa)
        img[y, x] = G[max(1, min(3, lvl))]


def ring(img, y0, w=3, h=3):
    for k in range(h):
        row(img, y0 + k, w, I[4] if k == 0 else I[3]) if False else None
    for dx in range(-w, w):
        px(img, CX + dx, y0, I[4]); px(img, CX + dx, y0 + h - 1, I[2])
    for dy in range(1, h - 1):
        px(img, CX - w, y0 + dy, I[4]); px(img, CX + w - 1, y0 + dy, I[2])


def horn_classic(frame=0):
    """Szesciokatna, zwezajaca sie ku dolowi, pelny daszek-piramida, kolnierz, rozszerzona stopka."""
    img = canvas(14, 22)
    ring(img, 0, 3, 3)
    for k, hw in enumerate((1, 2, 3, 4, 5)):                     # dach
        row(img, 3 + k, hw, I[4], I[3], I[2])
    row(img, 8, 6, I[4], I[3], I[1])                             # okap
    row(img, 9, 5, I[2], I[2], I[1])
    for y, hw in zip(range(10, 18), (5, 5, 5, 4, 4, 4, 4, 4)):   # korpus zwezony
        row(img, y, hw, I[4], I[1], I[1])
        pane(img, y, hw, 1)
        if y >= 10:
            img[y, CX - hw + 2 + 0 if False else CX - 3] = I[2]; img[y, CX + 2] = I[1]
    row(img, 18, 5, I[4], I[3], I[1])
    row(img, 19, 6, I[4], I[3], I[1]); row(img, 20, 5, I[2], I[2], I[1])
    finish(img, I[0], I[4])
    for y in range(12, 17):                                      # plomien w rdzeniu
        px(img, CX - 1, y, G[3]); px(img, CX, y, G[3])
    px(img, CX - 1, 11, G[2]); px(img, CX, 11, G[2]) if frame % 2 else None
    return img


def horn_bell(frame=0):
    """Dzwonowa: stozkowy dach z kulka, wybrzuszone szklo, waska podstawa."""
    img = canvas(14, 22)
    ring(img, 0, 2, 3)
    for k, hw in enumerate((1, 2, 3, 4)):
        row(img, 3 + k, hw, I[4], I[3], I[2])
    row(img, 7, 6, I[4], I[3], I[1]); row(img, 8, 5, I[3], I[2], I[1])
    for y, hw in zip(range(9, 18), (4, 5, 6, 6, 6, 6, 5, 5, 4)):  # wybrzuszone szklo
        row(img, y, hw, I[4], I[1], I[1])
        pane(img, y, hw, 2, 1 if y in (9, 17) else 0)
    row(img, 18, 4, I[3], I[2], I[1]); row(img, 19, 5, I[4], I[3], I[1]); row(img, 20, 4, I[2], I[2], I[1])
    finish(img, I[0], I[4])
    for y in (FY - 1, FY, FY + 1):
        px(img, CX - 1, y, G[3]); px(img, CX, y, G[3])
    return img


def horn_cage(frame=0):
    """Sztormowa: szeroki lukowy uchwyt, kopulka, walcowe szklo w druciananej klatce, podstawa-miska."""
    img = canvas(14, 22)
    for dx in range(-4, 4):                                      # uchwyt: luk
        y = 0 if abs(dx + .5) < 3 else 1
        px(img, CX + dx, y, I[4] if dx < 0 else I[2])
    px(img, CX - 5, 2, I[4]); px(img, CX + 4, 2, I[2]); px(img, CX - 5, 3, I[3]); px(img, CX + 4, 3, I[1])
    for k, hw in enumerate((2, 3, 4)):
        row(img, 3 + k, hw, I[4], I[3], I[2])
    row(img, 6, 5, I[4], I[3], I[1])
    for y in range(7, 17):                                       # szyba okragla w klatce
        row(img, y, 4, I[4], I[1], I[1])
        pane(img, y, 4, 1, 1 if y in (7, 16) else 0)
        if y in (9, 13):
            row(img, y, 4, I[4], I[3], I[2])
    for y in range(7, 17):
        px(img, CX - 1, y, I[3]) if y in (9, 13) else None
    row(img, 17, 5, I[3], I[2], I[1]); row(img, 18, 5, I[4], I[3], I[1]); row(img, 19, 4, I[2], I[2], I[1])
    finish(img, I[0], I[4])
    for y in range(10, 13):
        px(img, CX - 1, y, G[3]); px(img, CX, y, G[3])
    for y in (FY - 1, FY, FY + 1):
        px(img, CX - 1, y, G[3]); px(img, CX, y, G[3])
    return img
