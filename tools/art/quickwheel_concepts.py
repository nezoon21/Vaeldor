"""Dwie koncepcje koła szybkiego plecaka (makiety na zrzucie gry), do wyboru przez właściciela.
python3 tools/art/quickwheel_concepts.py katalog_ze_zrzutami(przed.png, kolo_trzymane.png, edytor.png)"""
import sys, math, random
from PIL import Image, ImageDraw, ImageFont, ImageEnhance
src = sys.argv[1]; random.seed(7)
load = lambda n: Image.open(f'{src}/{n}.png').convert('RGB')
ed = load('edytor')
def ico(cx, cy):                                        # ikona z edytora, tło wycięte, siatka 16x16
    im = ed.crop((cx - 16, cy - 16, cx + 16, cy + 16)).resize((16, 16), Image.NEAREST).convert('RGBA')
    bg = im.getpixel((0, 0))
    im.putdata([(0, 0, 0, 0) if sum(abs(a - b) for a, b in zip(p[:3], bg[:3])) < 14 else p for p in im.getdata()])
    return im
I = [ico(*p) for p in [(162, 247), (212, 247), (262, 247), (162, 173), (212, 173), (262, 173), (162, 321), (212, 321)]]
# skoki, wir, rozbicie, ser, jabłko, piwo, żar, mróz
def font(n, b=False):
    for f in ['/System/Library/Fonts/Supplemental/Georgia Bold.ttf' if b else '/System/Library/Fonts/Supplemental/Georgia.ttf']:
        return ImageFont.truetype(f, n)
INK, DARK, BRASS, LIT, GOLD, PALE = (10, 7, 11), (28, 19, 25), (138, 106, 58), (212, 172, 92), (255, 224, 138), (236, 224, 196)
W = 240                                                  # rysunek 240x240, potem x2
C = 120
def pt(r, a): return (C + math.cos(a) * r, C + math.sin(a) * r)
def base():
    bg = ImageEnhance.Brightness(load('przed').crop((240, 80, 720, 560))).enhance(0.42)
    return bg.resize((W, W), Image.BOX).convert('RGBA')
def text(d, y, s, f, col):
    w = d.textlength(s, font=f); d.text((480 / 2 - w / 2, y), s, font=f, fill=col, stroke_width=2, stroke_fill=INK)

def concept_a():                                         # „Pas wędrowca”: skórzany pas zwinięty w krąg, sakwy z klapami
    im = base(); d = ImageDraw.Draw(im)
    for r, col in [(84, INK), (82, (58, 34, 24)), (79, (92, 56, 34)), (73, (112, 70, 40)), (68, (80, 48, 30)), (64, (50, 30, 22)), (62, INK)]:
        d.ellipse((C - r, C - r, C + r, C + r), fill=col)
    d.ellipse((C - 61, C - 61, C + 61, C + 61), fill=(16, 11, 14, 232))
    for r in (77, 66):                                   # szwy
        for k in range(96):
            a = k / 96 * math.tau; d.line([pt(r, a), pt(r, a + 0.028)], fill=(206, 170, 112))
    for k in range(6):                                   # mosiężne nity między sakwami
        x, y = pt(72, -math.pi / 2 + (k + .5) * math.tau / 6); d.ellipse((x - 3, y - 3, x + 3, y + 3), fill=INK); d.ellipse((x - 2, y - 2, x + 2, y + 2), fill=BRASS); d.point((x - 1, y - 1), fill=GOLD)
    items = [(I[0], None), (I[1], None), (I[3], '2'), (I[4], '1'), (I[6], None), (None, None)]
    for k, (icon, n) in enumerate(items):
        x, y = map(round, pt(74, -math.pi / 2 + k * math.tau / 6)); sel = k == 2
        if sel: y -= 3
        body = [(x - 15, y - 10), (x + 15, y - 10), (x + 16, y + 11), (x + 11, y + 17), (x - 11, y + 17), (x - 16, y + 11)]
        d.polygon([(px + 2, py + 3) for px, py in body], fill=(0, 0, 0, 130))
        d.polygon(body, fill=(74, 45, 30) if icon else (40, 28, 24), outline=GOLD if sel else INK)
        d.line([(x - 13, y + 12), (x - 9, y + 15), (x + 9, y + 15), (x + 13, y + 12)], fill=(150, 104, 62))
        d.rectangle((x - 11, y - 6, x + 11, y + 13), fill=DARK, outline=(44, 26, 18))
        if icon is not None: im.alpha_composite(icon, (x - 8, y - 4))
        flap = [(x - 16, y - 16), (x + 16, y - 16), (x + 16, y - 9), (x + 8, y - 5), (x, y - 3), (x - 8, y - 5), (x - 16, y - 9)]
        d.polygon(flap, fill=(128, 82, 46) if icon else (72, 50, 38), outline=GOLD if sel else INK)
        d.line([(x - 13, y - 14), (x + 13, y - 14)], fill=(184, 134, 82))
        d.rectangle((x - 3, y - 9, x + 3, y - 3), fill=LIT, outline=INK); d.point((x, y - 6), fill=INK)    # klamerka
        if n:                                            # pergaminowa zawieszka z ilością
            d.line([(x + 12, y - 8), (x + 17, y + 6)], fill=(206, 170, 112))
            d.polygon([(x + 13, y + 6), (x + 22, y + 5), (x + 23, y + 16), (x + 14, y + 17)], fill=PALE, outline=INK)
        if sel:
            for dx, dy in [(-20, -18), (20, -18), (-21, 17), (19, 22)]:
                d.line([(x + dx - 2, y + dy), (x + dx + 2, y + dy)], fill=GOLD); d.line([(x + dx, y + dy - 2), (x + dx, y + dy + 2)], fill=GOLD)
    d.ellipse((C - 40, C - 40, C + 40, C + 40), outline=(92, 56, 34)); d.ellipse((C - 37, C - 37, C + 37, C + 37), outline=(60, 40, 30))
    out = im.resize((480, 480), Image.NEAREST); o = ImageDraw.Draw(out)
    big = I[3].resize((48, 48), Image.NEAREST); out.alpha_composite(big, (216, 182))
    text(o, 236, 'Ser', font(20, True), GOLD); text(o, 262, '+10 zdrowia · +8 kondycji', font(11), PALE); text(o, 278, 'w sakwie: 2', font(11), (168, 152, 120))
    for k, n in [(2, '×2'), (3, '×1')]:
        x, y = pt(74, -math.pi / 2 + k * math.tau / 6); o.text((x * 2 + 29, (y - (3 if k == 2 else 0)) * 2 + 15), n, font=font(11, True), fill=INK)
    return out

def concept_b():                                         # „Astrolabium”: mosiężna tarcza z trzema łukami kategorii i wskazówką
    im = base(); d = ImageDraw.Draw(im)
    def disc(r, col): d.ellipse((C - r, C - r, C + r, C + r), fill=col)
    for r, col in [(106, INK), (104, (84, 62, 34)), (102, (164, 128, 68)), (99, (108, 82, 44)), (96, INK), (94, (30, 24, 34))]: disc(r, col)
    for k in range(72):                                  # podziałka
        a = k / 72 * math.tau; d.line([pt(98 if k % 6 else 96, a), pt(103, a)], fill=GOLD if k % 6 == 0 else (60, 44, 24))
    cats = [((206, 132, 60), -150), ((176, 60, 66), -30), ((76, 150, 170), 90)]    # zużywalne, skille, dodatki
    for col, a0 in cats:
        d.arc((C - 92, C - 92, C + 92, C + 92), a0 + 3, a0 + 117, fill=col, width=4)
        d.arc((C - 88, C - 88, C + 88, C + 88), a0 + 3, a0 + 117, fill=tuple(c // 2 for c in col), width=1)
        x, y = pt(94, math.radians(a0)); d.polygon([(x, y - 6), (x + 5, y), (x, y + 6), (x - 5, y)], fill=col, outline=INK); d.point((x - 1, y - 2), fill=(255, 255, 255))
        d.line([pt(44, math.radians(a0)), pt(88, math.radians(a0))], fill=BRASS, width=2)
    for k in range(48):                                  # „runy” na wewnętrznym pierścieniu
        x, y = pt(45, k / 48 * math.tau); 
        for _ in range(3): d.point((x + random.randint(-1, 1), y + random.randint(-2, 2)), fill=LIT)
    sel_a = math.radians(-15)
    d.polygon([pt(72, sel_a), pt(34, sel_a - 0.14), pt(34, sel_a + 0.14)], fill=GOLD, outline=INK)
    d.polygon([pt(60, sel_a + math.pi), pt(34, sel_a + math.pi - 0.1), pt(34, sel_a + math.pi + 0.1)], fill=BRASS, outline=INK)
    K = (None, 'lock')
    items = {-135: (I[3], '2'), -105: (I[4], '1'), -75: (I[5], '2'), -45: K, -15: (I[0], None), 15: (I[1], None), 45: (I[2], None), 75: K, 105: (I[6], None), 135: (I[7], None), 165: K, 195: K}
    for ang, (icon, n) in items.items():
        x, y = map(round, pt(70, math.radians(ang))); sel = ang == -15; r = 15 if sel else 13
        oct_ = [(x + math.cos(math.pi / 8 + k * math.pi / 4) * r, y + math.sin(math.pi / 8 + k * math.pi / 4) * r) for k in range(8)]
        d.polygon([(px + 1, py + 2) for px, py in oct_], fill=(0, 0, 0, 140))
        d.polygon(oct_, fill=(148, 114, 60) if not sel else GOLD, outline=INK)
        inner = [(x + (px - x) * .76, y + (py - y) * .76) for px, py in oct_]
        d.polygon(inner, fill=(18, 12, 18), outline=(70, 50, 30))
        d.line([oct_[4], oct_[5], oct_[6]], fill=(248, 214, 130))
        if icon is not None: im.alpha_composite(icon.resize((14, 14), Image.NEAREST) if not sel else icon, (x - (7 if not sel else 8), y - (7 if not sel else 8)))
        elif n == 'lock':                                # zamknięta migawka: miejsce do zdobycia
            for k in range(8): d.line([(x, y), inner[k]], fill=(108, 82, 44))
            d.ellipse((x - 3, y - 3, x + 3, y + 3), fill=BRASS, outline=INK)
    disc(32, INK); disc(30, (140, 108, 58)); disc(28, INK); disc(26, (26, 34, 52))
    d.arc((C - 22, C - 22, C + 22, C + 22), 200, 260, fill=(150, 180, 220), width=2)     # szkło soczewki
    for _ in range(14): d.point((C + random.randint(-18, 18), C + random.randint(-18, 18)), fill=(196, 214, 244))
    d.polygon([(C - 8, C - 112), (C + 8, C - 112), (C + 5, C - 104), (C - 5, C - 104)], fill=(164, 128, 68), outline=INK); d.ellipse((C - 4, C - 119, C + 4, C - 111), outline=LIT, width=2)
    out = im.resize((480, 480), Image.NEAREST); o = ImageDraw.Draw(out)
    out.alpha_composite(I[0].resize((48, 48), Image.NEAREST), (216, 216))
    o.rounded_rectangle((150, 446, 330, 476), 6, fill=(20, 13, 18), outline=BRASS, width=2)
    text(o, 448, 'Doskok', font(13, True), GOLD); text(o, 463, 'skok i ciężkie cięcie', font(10), PALE)
    return out

now = load('kolo_trzymane').crop((240, 80, 720, 560)).convert('RGBA')
panels = [('TERAZ (neutralne)', now), ('A · Pas wędrowca', concept_a()), ('B · Astrolabium', concept_b())]
sheet = Image.new('RGB', (1464, 520), INK); o = ImageDraw.Draw(sheet)
for i, (name, im) in enumerate(panels):
    sheet.paste(im.convert('RGB'), (6 + i * 486, 34)); o.text((10 + i * 486, 8), name, font=font(17, True), fill=GOLD)
sheet.save('docs/szybki_plecak_A_B.png')
