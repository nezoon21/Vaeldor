# Wstawia do index.html listę <link rel="modulepreload"> dla wszystkich modułów gry (spłaszcza kaskadę importów przy starcie).
# Uruchamiaj po dodaniu lub usunięciu pliku .js w src/: python3 tools/preload_list.py
import os, re
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
mods = []
for d, _, fs in os.walk(os.path.join(ROOT, 'src')):
    mods += [os.path.relpath(os.path.join(d, f), ROOT).replace(os.sep, '/') for f in fs if f.endswith('.js')]
mods.sort(key=lambda m: (m != 'src/main.js', m))
block = '<!-- preload:start -->\n  <link rel="modulepreload" href="vendor/three.module.js">\n' + ''.join(f'  <link rel="modulepreload" href="{m}">\n' for m in mods) + '  <!-- preload:end -->'
p = os.path.join(ROOT, 'index.html'); s = open(p, encoding='utf-8').read()
if '<!-- preload:start -->' in s: s = re.sub(r'<!-- preload:start -->.*?<!-- preload:end -->', lambda m: block, s, flags=re.S)
else: s = s.replace('</head>', '  ' + block + '\n</head>', 1)
open(p, 'w', encoding='utf-8').write(s); print(len(mods), 'modułów')
