# Pakuje małe PNG gry w jeden atlas (assets/atlas/sprites.png + atlas.json): zamiast ~240 żądań HTTP przy starcie jedno.
# Uruchamiaj po każdym tools/art/export_game.py (i po dodaniu zwierząt): python3 tools/pack_atlas.py
# Pliki źródłowe zostają na miejscu (loader użyje ich, gdy atlasu brak albo nie zawiera pliku).
import json, os, sys
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
A = os.path.join(ROOT, 'assets')
MAXW = 4096          # szerokość strony atlasu
MAXFILE = 2048       # szersze pliki (wąskie pasy bohatera) zostają osobno

def listing(groups):
    out = []
    for g in groups:
        d = os.path.join(A, g)
        if os.path.isdir(d): out += [f'{g}/{n}' for n in sorted(os.listdir(d)) if n.endswith('.png')]
    return out

def pack(name, files):
    items = []
    for f in files:
        im = Image.open(os.path.join(A, f)).convert('RGBA')
        if im.width <= MAXFILE: items.append((f, im))
    items.sort(key=lambda t: (-t[1].height, -t[1].width))
    x = y = rowh = 0; place = {}
    for f, im in items:
        if x + im.width > MAXW: x, y, rowh = 0, y + rowh, 0
        place[f] = [x, y, im.width, im.height]; x += im.width; rowh = max(rowh, im.height)
    H = y + rowh
    page = Image.new('RGBA', (MAXW, H), (0, 0, 0, 0))
    for f, im in items: page.paste(im, tuple(place[f][:2]))
    os.makedirs(os.path.join(A, 'atlas'), exist_ok=True)
    page.save(os.path.join(A, 'atlas', f'{name}.png'), optimize=True)
    json.dump({'image': f'atlas/{name}.png', 'files': place}, open(os.path.join(A, 'atlas', f'{name}.json'), 'w'), separators=(',', ':'))
    print(name, len(place), 'plików', MAXW, 'x', H, os.path.getsize(os.path.join(A, 'atlas', f'{name}.png')) // 1024, 'KB')

root = [n for n in sorted(os.listdir(A)) if n.endswith('.png')]
pack('main', listing(['sprites']) + root)         # sprite'y, kafelki, bohater, NPC (tło i fabularni)
pack('animals', listing(['animals']))             # zwierzęta (ładowane po starcie)
