"""Pieczęć woskowa 24x24: wytłoczony rant, monogram V (lub X przy najechaniu), kropla wosku, połysk."""
import numpy as np
from lib import ramp, dither_pick
from epic import E

GD = E['gold']
INK = (20, 12, 14, 255)
N = 24
V_GLYPH = ['xxxx...xxxx', '.xxxx..xxx.', '..xxx.xxx..', '..xxxxxxx..', '...xxxxx...', '...xxxxx...', '....xxx....', '....xxx....']
X_GLYPH = ['xxx.....xxx', '.xxx...xxx.', '..xxx.xxx..', '...xxxxx...', '....xxx....', '...xxxxx...', '..xxx.xxx..', '.xxx...xxx.', 'xxx.....xxx']

VARIANTS = {
    'A': dict(wax=ramp('#2a0a10', '#561420', '#8a2030', '#b83a3c', '#dc6a58'), lobes=8, amp=.55, drip=(1, 1), gold=False, shine=.16),
    'B': dict(wax=ramp('#1c0610', '#42101c', '#6e1a2a', '#9c2c38', '#c85a52'), lobes=11, amp=.4, drip=(-1, 1), gold=True, shine=.12),
    'C': dict(wax=ramp('#150a18', '#3a1226', '#6a1c34', '#a02c44', '#e0705e'), lobes=6, amp=.75, drip=(1, 1), gold=False, cream=True, shine=.2),
}


def seal(variant='A', hover=False):
    P = VARIANTS[variant]
    W = P['wax']
    c = (N - 1) / 2 - 1.0
    cx = cy = c
    h = np.full((N, N), -1.0)       # wysokość, -1 = poza pieczęcią
    # kropla wosku pod spodem (z boku drip)
    dxs, dys = P['drip']
    dcx, dcy = cx + dxs * 6.2, cy + dys * 7.4
    for y in range(N):
        for x in range(N):
            dx, dy = x - cx, y - cy
            r = (dx * dx + dy * dy) ** .5
            ang = np.arctan2(dy, dx)
            edge = 10.2 + P['amp'] * np.sin(ang * P['lobes'] + .5)
            d = edge - r
            if d >= 0:
                if d < 1.2: z = .15 * d
                elif d < 3.2: z = 1.0           # wypukły rant
                else: z = .45                            # wklęsłe pole
                h[y, x] = z
            else:
                rd = ((x - dcx) ** 2 + (y - dcy) ** 2) ** .5
                if rd < 2.4 and (dy * dys > 7.6 or dx * dxs > 8.4):
                    h[y, x] = .35 + .15 * (2.4 - rd)
    # monogram
    glyph = X_GLYPH if hover else V_GLYPH
    gw, gh = len(glyph[0]), len(glyph)
    ox, oy = int(round(cx - gw / 2 + .5)), int(round(cy - gh / 2 + .5))
    gm = np.zeros((N, N), bool)
    for j, row in enumerate(glyph):
        for i, ch in enumerate(row):
            if ch == 'x' and 0 <= oy + j < N and 0 <= ox + i < N:
                gm[oy + j, ox + i] = True
    inside = h >= 0
    h2 = h.copy()
    h2[gm & inside] += 1.1
    img = np.zeros((N, N, 4), np.uint8)
    for y in range(N):
        for x in range(N):
            if not inside[y, x]:
                continue
            up = h2[y - 1, x - 1] if y > 0 and x > 0 and inside[y - 1, x - 1] else h2[y, x] - .3
            slope = h2[y, x] - up                       # światło z lewej-góry
            v = .5 + slope * .30 + (h2[y, x] - .6) * .06
            if hover: v += .12
            # połysk: mały jasny łuk w lewym górnym rancie
            if (x - cx) ** 2 + (y - cy) ** 2 > 5.8 ** 2 and (x - cx) < -2 and (y - cy) < -2 and (x - cx) ** 2 + (y - cy) ** 2 < 8.2 ** 2:
                v += P['shine'] * 2
            col = W[max(1, min(4, int(round(1 + max(0, min(1, v)) * 3))))]
            if gm[y, x]:
                if P['gold']:
                    col = GD[3] if slope > .3 else (GD[1] if slope < -.2 else GD[2])
                elif P.get('cream'):
                    col = (244, 228, 188, 255) if slope > .3 else ((120, 90, 70, 255) if slope < -.2 else (214, 190, 150, 255))
                else:
                    col = W[4] if slope > .3 else (W[1] if slope < -.2 else W[3])
            img[y, x] = col
    # ciemny obrys i cień pod literą
    out = img.copy()
    for y in range(N):
        for x in range(N):
            if not inside[y, x]:
                nb = any(0 <= y + j < N and 0 <= x + i < N and inside[y + j, x + i] for j in (-1, 0, 1) for i in (-1, 0, 1))
                if nb: out[y, x] = INK
    for y in range(N):
        for x in range(N):
            if inside[y, x] and not gm[y, x] and y > 0 and x > 0 and (gm[y - 1, x] or gm[y, x - 1]):
                out[y, x] = W[0]
    if hover:   # pęknięcie wosku
        for (x, y) in [(5, 4), (6, 5), (6, 6), (7, 7)]:
            if inside[y, x]: out[y, x] = W[0]
        for (x, y) in [(18, 19), (17, 18), (17, 17)]:
            if inside[y, x]: out[y, x] = W[0]
    return out


if __name__ == '__main__':
    from PIL import Image
    S = 10
    cols = []
    for v in 'ABC':
        for hv in (False, True):
            cols.append(seal(v, hv))
    W = (N + 4) * len(cols)
    prev = np.zeros((N + 4, W, 4), np.uint8); prev[..., :3] = (214, 186, 130); prev[..., 3] = 255
    for k, im in enumerate(cols):
        m = im[..., 3] > 0
        prev[2:2 + N, 2 + k * (N + 4): 2 + k * (N + 4) + N][m] = im[m]
    Image.fromarray(prev).resize((W * S, (N + 4) * S), Image.NEAREST).save('/Users/antoni/Documents/vaeldor/pieczec_warianty.png')
