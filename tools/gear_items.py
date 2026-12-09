"""Dopisuje wyglad (look) przedmiotom i zestaw czarnego rycerza do data/items.json oraz nazwy do i18n (idempotentne)."""
import json
LOOKS = {
    'leather_jerkin': {'mods': ['B_vest']},
    'thief_hood': {'mods': ['B_hood'], 'mats': {'cloth': 'leather2', 'cloth2': 'leather2'}},
    'traveler_cloak': {'mods': ['B_mantle']},
    'leather_gloves': {'mods': ['B_bracers'], 'body': {'hand': 'leather2'}},
    'short_sword': {'mods': ['B_sword']},
    'iron_sword': {'mods': ['B_sword']},
    'leather_cap': {'mods': ['C_cap']},
    'iron_cap': {'mods': ['C_kettle']},
    'mask': {'mods': ['C_mask'], 'mats': {'cloth': 'nightcloth'}},
    'chain_vest': {'mods': ['C_mail']},
    'wooden_shield': {'mods': ['C_round'], 'mats': {'lacq': 'e_wood', 'metal': 'e_iron'}},
    'iron_shield': {'mods': ['C_round'], 'mats': {'lacq': 'steel', 'metal': 'e_iron'}},
    'hunting_knife': {'mods': ['C_dagger']},
    'iron_dagger': {'mods': ['C_dagger']},
    'oak_club': {'mods': ['C_club'], 'mats': {'lacq': 'e_wood'}},
    'war_axe': {'mods': ['C_axe'], 'mats': {'lacq': 'e_wood'}},
    'hunting_spear': {'mods': ['C_spear'], 'mats': {'lacq': 'e_wood'}},
    'boar_spear': {'mods': ['C_spear'], 'mats': {'lacq': 'e_wood'}},
}
# Zestaw czarnego rycerza (wizja Anthony'ego): ciężka zbroja A + katana. Nie ma go w sklepach (łup / nagroda / kuźnia później).
BLACK = {
    'black_helm': ({'cat': 'armor', 'value': 420, 'slot': 'head', 'def': 4, 'w': 2.6, 'bonus': {'con': 1}, 'look': {'mods': ['A_helm']}},
                   'Hełm Czarnego Rycerza', 'Wielki hełm ze szczeliną na oczy i szkarłatną kitą. Świat widać przez niego jak przez wąską bramę.',
                   "Black Knight's helm", 'A great helm with an eye slit and a crimson plume. The world looks like a narrow gate through it.'),
    'black_plate': ({'cat': 'armor', 'value': 780, 'slot': 'chest', 'def': 11, 'w': 12, 'bonus': {'str': 1}, 'look': {'mods': ['A_plate'], 'body': {'shirt': 'gamb', 'sleeve': 'gamb'}}},
                    'Czarna płytówka', 'Napierśnik z lamami, naramienniki i tasset z czernionej stali. Pod spodem ciemny gambezon.',
                    'Black plate', 'Breastplate with lames, pauldrons and tassets of blackened steel, over a dark gambeson.'),
    'black_greaves': ({'cat': 'armor', 'value': 260, 'slot': 'legs', 'def': 4, 'w': 4, 'look': {'body': {'pants': 'darkpants'}}},
                      'Czarne nagolenniki', 'Ciemne spodnie wzmocnione płytami. Nie dzwonią, bo ktoś owinął złącza skórą.',
                      'Black greaves', 'Dark trousers reinforced with plates. They do not clank: someone wrapped the joints in leather.'),
    'black_boots': ({'cat': 'armor', 'value': 180, 'slot': 'boots', 'def': 3, 'w': 2.4, 'look': {'body': {'boot': 'darkboot'}}},
                    'Czarne buty', 'Wysokie buty z nasyconej smołą skóry.', 'Black boots', 'Tall boots of tar-soaked leather.'),
    'black_gauntlets': ({'cat': 'armor', 'value': 210, 'slot': 'hands', 'def': 3, 'w': 1.6, 'look': {'body': {'hand': 'blacksteel'}}},
                        'Czarne rękawice płytowe', 'Rękawice z czernionej stali. Zaciskają się z cichym kliknięciem.',
                        'Black gauntlets', 'Gauntlets of blackened steel. They close with a soft click.'),
    'black_cloak': ({'cat': 'armor', 'value': 300, 'slot': 'cloak', 'def': 2, 'w': 1.8, 'look': {'mods': ['A_cloak']}},
                    'Czarna peleryna', 'Długa peleryna koloru nocy, z karmazynową lamówką przy rąbku.', 'Black cloak', 'A long night-coloured cloak with a crimson hem.'),
    'katana': ({'cat': 'weapon', 'value': 640, 'slot': 'weapon', 'wtype': 'sword', 'hands': 1, 'atk': 11, 'w': 1.6, 'sockets': 1, 'look': {'mods': ['A_katana']}},
               'Katana', 'Jednosieczna klinga o delikatnym łuku. Pochwa w kolorze śliwkowej czerni, rękojeść owinięta karmazynem.',
               'Katana', 'A single-edged blade with a gentle curve. The scabbard is plum-black, the hilt wrapped in crimson.'),
}
SWING = {'war_axe': 'axe', 'katana': 'katana', 'iron_dagger': 'knife'}
d = json.load(open('data/items.json'))
for k, v in LOOKS.items():
    d[k]['look'] = v
for k, (it, npl, dpl, nen, den) in BLACK.items():
    d[k] = it
for k, v in SWING.items():
    d[k]['swing'] = v
open('data/items.json', 'w').write(json.dumps(d, indent=1, ensure_ascii=False))
for lang, idx in (('pl', 1), ('en', 3)):
    p = f'data/i18n/{lang}.json'
    raw = open(p).read()
    have = json.loads(raw)
    add = []
    for k, tup in BLACK.items():
        for key, val in ((f'item.{k}', tup[idx]), (f'item.{k}.d', tup[idx + 1])):
            if key not in have:
                add.append(' ' + json.dumps(key, ensure_ascii=False) + ': ' + json.dumps(val, ensure_ascii=False))
    if add:
        i = raw.rstrip().rfind('}')
        body = raw[:i].rstrip()
        raw = body + ',\n' + ',\n'.join(add) + '\n}' + raw[i + 1:]
        json.loads(raw)
        open(p, 'w').write(raw)
print('ok')
