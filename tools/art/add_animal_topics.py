"""Dodaje temat rozmowy 'animals' (o zwierzętach) pięciu właścicielom: Pell, Brogan, Sera, Odo, Maeve.
Idempotentne. Teksty PL/EN wstawia do data/i18n/pl.json i en.json bez zmiany formatu pliku."""
import json

ROOT = '../..'
T = {
    'farmer': ('Co to za zwierzęta?', 'What are all these animals?',
               ['Sir Grzebień pilnuje kur lepiej niż straż bramy. Baron Boczek to świnia z manierami: je tylko to, co mu się należy, czyli wszystko. A Marudek... Marudek to osioł. Wystarczy, że na niego spojrzysz, a westchnie.',
                'Żar ciągnie wóz od lat i nie narzeka. Chcesz się z nimi zaprzyjaźnić? Przynieś marchewkę, jabłko albo garść pszenicy i podejdź spokojnie. Naciśnij E przed zwierzęciem.'],
               ["Sir Combwell guards the hens better than the gate guard guards the gate. Baron Bacon is a pig with manners: he eats only what he is owed, which is everything. And Grumble... Grumble is a donkey. Just look at him and he sighs.",
                "Ember has pulled the cart for years without a word. Want to make friends? Bring a carrot, an apple or a handful of wheat and walk up slowly. Press E in front of the animal."],
               'Zwierzęta lubią cierpliwych. Jak ty.', 'Animals like patient folk. Like you.'),
    'smith': ('Czyj to pies przy kuźni?', 'Whose dog is that by the forge?',
              ['Skra? Przybłąkała się zimą i spała pod miechem. Teraz pilnuje kuźni i podkrada kości od rzeźnika. Chleb weźmie od każdego, ale ufa tylko temu, kto poda go z ręki.'],
              ['Spark? Wandered in last winter and slept under the bellows. Now she guards the forge and steals bones from the butcher. She takes bread from anyone, but trusts only those who feed her by hand.'],
              'Skra to dobra suka. Gryzie tylko złodziei i buty.', 'Spark is a good girl. Only bites thieves and boots.'),
    'guard': ('Opowiedz o ogarze i koniu', 'Tell me about your hound and horse',
              ['Cień to ogar straży. Tropi lepiej niż połowa moich ludzi. Burza to mój koń; stoi na wybiegu u Pella, bo straż nie ma własnej stajni. Daj im chleb albo jabłko, a zapamiętają cię.'],
              ["Shade is the watch hound. Tracks better than half my men. Storm is my horse; she is kept in Pell's paddock, since the watch has no stable of its own. Give them bread or an apple and they will remember you."],
              'Zwierzęta nie kłamią. To już więcej niż mogę powiedzieć o większości ludzi.', 'Animals do not lie. That is more than I can say for most people.'),
    'innkeeper': ('Czyj to kot w tawernie?', 'Whose cat is that in the tavern?',
                  ['Kufel? Niczyj i wszystkich. Siedzi przy szynkwasie, odkąd otworzyłem pierwszą beczkę. Ser lubi, piwa nie rusza. Mądry kot.'],
                  ["Tankard? Nobody's and everybody's. Sat by the bar since I tapped the first barrel. Likes cheese, leaves the ale alone. A wise cat."],
                  'Kufel pilnuje piwnicy lepiej niż zamek.', 'Tankard guards the cellar better than any lock.'),
    'shopkeeper': ('Co z tym kotem?', 'What about that cat?',
                   ['Szelma pilnuje zapasów przed myszami, a swoją stawkę bierze serem, który „przypadkiem” spada z lady. Udaję, że nie widzę.'],
                   ['Rascal guards the stock from mice, and takes her wages in cheese that "accidentally" falls off the counter. I pretend not to see.'],
                   'Szelma jest droższa niż szczury, ale ładniej mruczy.', 'Rascal costs more than the mice, but purrs nicer.'),
}

p = f'{ROOT}/data/npcs.json'
raw = open(p, encoding='utf8').read()
n = json.loads(raw)
txt = {'pl': {}, 'en': {}}
for k, (lp, le, tp, te, ap, ae) in T.items():
    keys = [f'npc.{k}.animals{i + 1}' for i in range(len(tp))]
    tl = n[k]['topics']
    if not any(t['id'] == 'animals' for t in tl):
        tl.append({'id': 'animals', 'label': f'npc.{k}.t.animals', 'text': keys, 'gain': 2, 'again': f'npc.{k}.animals_again'})
    txt['pl'][f'npc.{k}.t.animals'] = lp
    txt['en'][f'npc.{k}.t.animals'] = le
    txt['pl'][f'npc.{k}.animals_again'] = ap
    txt['en'][f'npc.{k}.animals_again'] = ae
    for i, kk in enumerate(keys):
        txt['pl'][kk] = tp[i]
        txt['en'][kk] = te[i]
out = json.dumps(n, indent=1, ensure_ascii=False) + ('\n' if raw.endswith('\n') else '')
open(p, 'w', encoding='utf8').write(out)
for lang in ('pl', 'en'):
    pp = f'{ROOT}/data/i18n/{lang}.json'
    s = open(pp, encoding='utf8').read()
    d = json.loads(s)
    add = ''.join(f' {json.dumps(k, ensure_ascii=False)}: {json.dumps(v, ensure_ascii=False)},\n' for k, v in txt[lang].items() if k not in d)
    first = s.index('\n', s.index('"npc.innkeeper.name"')) + 1
    s = s[:first] + add + s[first:]
    json.loads(s)
    open(pp, 'w', encoding='utf8').write(s)
print('ok')
