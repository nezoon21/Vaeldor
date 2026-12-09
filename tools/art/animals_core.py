"""Silnik zwierząt Vaeldoru: bryły cieniowane światłem z lewej-góry (jak hero.py / enemies.py), ale z
własną siatką (rozmiar sprite'a dowolny) i dwoma rendererami:
  render(g, mats, style='A')  A = bryłowy: dithering Bayera, obrys selektywny (STYLE.md)
                              B = „cel”: twarde 3 pasma bez ditheringu, obrys z kolorowej rampy + światło krawędziowe
Zwierzę składa się z części (g.draw) w widoku z boku, zwróconym w PRAWO; lewo = lustro.
Wzory umaszczenia: coat['pattern'](x, y, rng) -> nazwa materiału dla piksela 'fur'.
"""
import math
import numpy as np
from lib import BAYER4, LIGHT


def light(nx, ny, nz):
    l = nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]
    return np.clip(.42 + .62 * l, 0, 1)


class G:
    def __init__(self, w, h):
        self.W, self.H = w, h
        self.YY, self.XX = np.mgrid[0:h, 0:w]
        self.PX, self.PY = self.XX + .5, self.YY + .5
        self.mat = np.full((h, w), '', dtype=object)
        self.val = np.zeros((h, w))
        self.z = np.full((h, w), -1e9)
        self.part = np.full((h, w), -1)
        self.n = 0

    def draw(self, mask, mat, val, z, dark=0.0):
        m = mask & (z >= self.z)
        self.mat[m] = mat
        v = val if np.ndim(val) else np.full((self.H, self.W), val)
        self.val[m] = np.clip(v[m] - dark, 0, 1)
        self.z[m] = z
        self.part[m] = self.n
        self.n += 1
        return m

    def ell(self, cx, cy, rx, ry, rot=0.0):
        dx0, dy0 = self.PX - cx, self.PY - cy
        if rot:
            c, s = math.cos(rot), math.sin(rot)
            dx0, dy0 = dx0 * c + dy0 * s, -dx0 * s + dy0 * c
        dx, dy = dx0 / rx, dy0 / ry
        d2 = dx * dx + dy * dy
        nz = np.sqrt(np.clip(1 - d2, 0, 1))
        return d2 <= 1, light(dx, dy, nz)

    def cap(self, x0, y0, x1, y1, r, r1=None):
        r1 = r if r1 is None else r1
        vx, vy = x1 - x0, y1 - y0
        L2 = vx * vx + vy * vy or 1e-6
        t = np.clip(((self.PX - x0) * vx + (self.PY - y0) * vy) / L2, 0, 1)
        qx, qy = x0 + t * vx, y0 + t * vy
        rr = r + (r1 - r) * t
        dx, dy = (self.PX - qx) / rr, (self.PY - qy) / rr
        d2 = dx * dx + dy * dy
        nz = np.sqrt(np.clip(1 - d2, 0, 1))
        return d2 <= 1, light(dx, dy * .6 - .25, nz)

    def poly(self, pts):
        m = np.zeros((self.H, self.W), bool)
        n = len(pts)
        for i in range(n):
            (xa, ya), (xb, yb) = pts[i], pts[(i + 1) % n]
            cond = ((ya > self.PY) != (yb > self.PY))
            xint = xa + (self.PY - ya) * (xb - xa) / ((yb - ya) or 1e-9)
            m ^= cond & (self.PX < xint)
        xs = [p[0] for p in pts]
        cx, half = (min(xs) + max(xs)) / 2, (max(xs) - min(xs)) / 2 or 1
        dx = np.clip((self.PX - cx) / half, -1, 1)
        return m, light(dx * .9, -.15, np.sqrt(1 - dx * dx * .81))

    def rect(self, x0, y0, x1, y1):
        m = (self.PX >= x0) & (self.PX < x1) & (self.PY >= y0) & (self.PY < y1)
        cx, half = (x0 + x1) / 2, (x1 - x0) / 2
        dx = np.clip((self.PX - cx) / half, -1, 1)
        return m, light(dx * .85, -.1, np.sqrt(1 - dx * dx * .72))

    def dot(self, x, y, mat, v=.5, z=99):
        x, y = int(x), int(y)
        if 0 <= x < self.W and 0 <= y < self.H:
            self.mat[y, x] = mat
            self.val[y, x] = v
            self.z[y, x] = z
            self.part[y, x] = -2

    def fur(self, x0, y0, x1, y1, r, mat, z, dark=0.0, texture=None):
        m, v = self.cap(x0, y0, x1, y1, r)
        if texture:
            v = texture(v)
        return self.draw(m, mat, v, z, dark)


def stripes(g, period=2.6, amp=.16, slant=.5, ph=0.0):
    """Faktura sierści: skośne smugi (zwraca funkcję val -> val)."""
    return lambda v: v + amp * np.sin((g.PX * 1.0 + g.PY * slant + ph) * math.tau / period)


def render(g, mats, style='A', pattern=None, seed=1):
    """mats: nazwa -> (rampa, lo, hi). Zwraca RGBA (H, W, 4)."""
    H, W = g.H, g.W
    img = np.zeros((H, W, 4), np.uint8)
    mt = g.mat
    rng = np.random.RandomState(seed)
    # wzór umaszczenia: podmiana materiału 'fur' na inne
    if pattern is not None:
        for y in range(H):
            for x in range(W):
                if mt[y, x] == 'fur':
                    mt[y, x] = pattern(x, y, g)
    for y in range(H):
        for x in range(W):
            n = mt[y, x]
            if not n:
                continue
            rmp, lo, hi = mats[n]
            f = lo + g.val[y, x] * (hi - lo)
            i = int(math.floor(f))
            if style == 'A':
                if f - i > BAYER4[y % 4, x % 4] * .9 + .05 and i < hi:
                    i += 1
            else:
                # cel: twarde pasma, przesunięcie progiem (3 tony)
                t = (g.val[y, x])
                i = lo + (0 if t < .36 else 1 if t < .62 else 2 if t < .84 else 3)
                i = min(i, hi)
            img[y, x] = rmp[max(lo, min(hi, i))]
    # kontur wewnętrzny: tylna część ciemnieje tam, gdzie styka się z przednią (inny materiał lub część)
    out = img.copy()
    for y in range(H):
        for x in range(W):
            n = mt[y, x]
            if not n or g.part[y, x] == -2:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < W and 0 <= ny < H and mt[ny, nx] and g.part[ny, nx] != g.part[y, x] \
                        and g.z[ny, nx] > g.z[y, x] + .5 and mt[ny, nx] != n and not mats[n][3:4] == ('noedge',):
                    rmp, lo, hi = mats[n][:3]
                    out[y, x] = rmp[max(0, lo - 1)]
                    break
    img = out
    # obrys zewnętrzny
    a = img[:, :, 3] > 0
    out = img.copy()
    for y in range(H):
        for x in range(W):
            if a[y, x]:
                continue
            best = None
            for dx, dy in ((-1, 0), (0, -1), (1, 0), (0, 1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < W and 0 <= ny < H and a[ny, nx]:
                    rmp = mats[mt[ny, nx]][0]
                    lit_side = dx > 0 or dy > 0
                    col = rmp[1] if (lit_side and style == 'A') else rmp[0]
                    if best is None or sum(col[:3]) < sum(best[:3]):
                        best = col
            if best is not None:
                out[y, x] = best
    img = out
    # światło krawędziowe (B): górny lewy brzeg jaśniejszy o stopień
    if style == 'B':
        for y in range(H):
            for x in range(W):
                if a[y, x] and (y == 0 or not a[y - 1, x]) and mt[y, x] and mt[y, x] not in ('eye', 'beak', 'hoof'):
                    rmp, lo, hi = mats[mt[y, x]][:3]
                    img[y, x] = rmp[min(hi, lo + 3)]
    return img


def mirror(img):
    return np.ascontiguousarray(img[:, ::-1])


def sheet_preview(rows, path, scale=5, bg=(52, 82, 52), label_h=0, pad=2):
    """rows: lista list klatek RGBA (różne rozmiary), kolejne wiersze; zapis PNG skalowany."""
    from PIL import Image
    rw = [sum(f.shape[1] + pad for f in r) + pad for r in rows]
    rh = [max(f.shape[0] for f in r) + pad for r in rows]
    Wd, Ht = max(rw), sum(rh) + pad
    big = np.zeros((Ht, Wd, 4), np.uint8)
    big[..., :3] = bg
    big[..., 3] = 255
    y = pad
    for r, hh in zip(rows, rh):
        x = pad
        for f in r:
            h, w = f.shape[:2]
            m = f[..., 3] > 0
            big[y + hh - pad - h:y + hh - pad, x:x + w][m] = f[m]
            x += w + pad
        y += hh
    Image.fromarray(big).resize((Wd * scale, Ht * scale), Image.NEAREST).save(path)
