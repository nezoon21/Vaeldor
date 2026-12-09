"""Generuje data/i18n/bg_pl.json i bg_en.json (teksty NPC tła i przechodniów). Edytuj tu, uruchom: python3 tools/gen_bg_texts.py"""
import json, os
T = {}
def add(prefix, lines):
    for i, (pl, en) in enumerate(lines, 1):
        T[f'{prefix}{i}'] = (pl, en)
def npc(id, name, title, bark):
    T[f'npc.{id}.name'] = name; T[f'npc.{id}.title'] = title
    for i, (pl, en) in enumerate(bark, 1):
        T[f'npc.{id}.bark{i}'] = (f'{{who}}: „{pl}”', f'{{who}}: "{en}"')

npc('dicer1', ('Gracz w kości', 'Dice player'), ('gość tawerny', 'tavern guest'), [
 ('Szóstka! Nie, czekaj, to piątka. Kość się przechyliła.', 'Six! No, wait, five. The die tilted.'),
 ('Gram z tym pijakiem od miesiąca. Jestem mu winien dwa kufle i dwa lata życia.', 'I have been playing this drunk for a month. I owe him two ales and two years of my life.'),
 ('Kości kłamią. Ale ładnie stukają.', 'Dice lie. But they clatter nicely.'),
 ('Postaw pół korony na parzyste, a oddam ci kufel. Albo nie oddam.', 'Bet half a crown on even and I will return your ale. Or I will not.')])
npc('benchman', ('Zmęczony gość', 'Weary guest'), ('gość tawerny', 'tavern guest'), [
 ('Cały dzień na nogach. Ta ława jest lepsza niż łóżko króla.', 'On my feet all day. This bench is better than a king\'s bed.'),
 ('Nie gadam przed drugim kuflem. Po trzecim nie przestanę.', 'I do not talk before my second mug. After the third I never stop.'),
 ('Wozy z Westerdale znów się spóźniają. Jak zawsze.', 'The wagons from Westerdale are late again. As always.'),
 ('Odo dolewa, a ja liczę monety. Jedno do drugiego nie pasuje.', 'Odo pours, and I count coins. The two never match.')])
npc('leaner', ('Pijak przy ladzie', 'Drunk at the bar'), ('gość tawerny', 'tavern guest'), [
 ('Jeszcze jeden. Potem jeszcze jeden. Potem pójdę do domu. Chyba.', 'One more. Then one more. Then I go home. Probably.'),
 ('Lada jest równa tylko wtedy, gdy się o nią opieram.', 'The bar is level only when I lean on it.'),
 ('Odo, ty to masz zawód! Wszyscy do ciebie przychodzą ze smutkiem, a wychodzą ze śpiewem.', 'Odo, what a trade! Everyone comes to you sad and leaves singing.'),
 ('Ciii. Podobno ktoś tu dziś zasnął pod płaszczem i nikt nie wie, kiedy przyszedł.', 'Shh. They say someone fell asleep under a cloak here and nobody saw them come in.')])
npc('sleeper', ('Śpiący włóczęga', 'Sleeping vagrant'), ('w kącie tawerny', 'in a corner of the tavern'), [
 ('Chrrr… zostaw… moją… zupę…', 'Snrrk... leave... my... soup...'),
 ('Mmm… korona… dwie korony… nie, zabrali…', 'Mmm... a crown... two crowns... no, they took them...'),
 ('…Varyn? To ty? Nie… to tylko… wiatr…', '...Varyn? Is that you? No... just... wind...'),
 ('Zzz… zimno… daj… jeszcze… pół płaszcza…', 'Zzz... cold... give... another... half a cloak...')])
npc('bard', ('Wędrowny bard', 'Wandering bard'), ('muzykant', 'minstrel'), [
 ('Znam pieśń o dwóch koronach. Trzy zwrotki prawdy i dziesięć dla rymu.', 'I know a song of two crowns. Three verses of truth and ten for the rhyme.'),
 ('Gram za strawę i kufel. Złoto też biorę, nie jestem dumny.', 'I play for a meal and a mug. I take gold too, I am not proud.'),
 ('Ta lutnia jest starsza ode mnie. Pamięta więcej imperatorów, niż ja chciałbym znać.', 'This lute is older than me. It remembers more emperors than I care to know.'),
 ('Prosisz o wesołą? Mam. O smutną? Też mam. Zwykle obie naraz.', 'Want a merry one? I have it. A sad one? I have that too. Usually both at once.')])

add('crowd.day.', [
 ('Dobry dzień na targ, nie sądzisz?', 'A fine day for the market, don\'t you think?'),
 ('Znowu ceny w górę. Ten świat jest do góry nogami.', 'Prices up again. This world is upside down.'),
 ('Spieszę się, żona czeka z obiadem.', 'In a hurry, my wife is waiting with lunch.'),
 ('Słyszałem, że kowal kuje coś dla straży.', 'I hear the smith is forging something for the guard.'),
 ('Odo dziś ma dobre piwo. Podobno.', 'Odo has good ale today. Supposedly.'),
 ('Wiatr od lasu niesie dziwny zapach.', 'The wind from the forest carries a strange smell.'),
 ('Maeve miała dziś nowe sukno. Piękne.', 'Maeve had new cloth today. Lovely.'),
 ('Pell znowu zjechał z plonem na rynek.', 'Pell has brought his harvest to the market again.')])
add('crowd.morning.', [
 ('Świt dopiero, a już praca czeka.', 'Barely dawn, and work already waits.'),
 ('Kogut pierwszy wstał, ja drugi.', 'The rooster rose first, I second.'),
 ('Jeszcze zimno w kościach, ale dzień będzie dobry.', 'Still cold in the bones, but it will be a good day.')])
add('crowd.evening.', [
 ('Czas do tawerny, zasłużyłem na kufel.', 'Time for the tavern, I have earned a mug.'),
 ('Słońce niżej, język luźniej.', 'The sun lower, the tongue looser.'),
 ('Dzień się kończy, a roboty jak nie było, tak nie ma.', 'The day ends, and the work is as undone as ever.'),
 ('Wracam do domu, zanim zrobi się ciemno.', 'Heading home before it gets dark.')])
add('crowd.night.', [
 ('Czemu nie śpisz o tej porze?', 'Why are you not asleep at this hour?'),
 ('Ciemno jak w worku. Trzymaj się drogi.', 'Dark as a sack. Keep to the road.'),
 ('Coś dziś w lesie wyje. Nie lubię tego.', 'Something is howling in the forest tonight. I don\'t like it.'),
 ('Straż dziś czujna. I dobrze.', 'The guard is watchful tonight. Good.')])
add('crowd.rain.', [
 ('Leje jak z cebra! Moje buty są mokre do kości.', 'Raining buckets! My boots are soaked through.'),
 ('Pogoda dla kaczek i karczmarzy.', 'Weather for ducks and innkeepers.'),
 ('Deszcz dobry dla plonów, zły dla pleców.', 'Rain is good for crops, bad for backs.'),
 ('Szybko, szybko, byle pod dach!', 'Quick, quick, anywhere under a roof!')])
add('crowd.snow.', [
 ('Śnieg po kolana. Wiosną będą powodzie.', 'Snow to the knees. Floods in spring.'),
 ('Zimno, aż kości trzeszczą.', 'So cold the bones creak.'),
 ('Najlepiej siedzieć przy kominku z kuflem grzańca.', 'Best to sit by the fire with a mug of mulled ale.'),
 ('Wilki zeszły z gór. Uważaj na trakcie.', 'Wolves came down from the mountains. Careful on the road.')])
add('crowd.summer.', [
 ('Upał jak w kuźni Brogana.', 'Hot as Brogan\'s forge.'),
 ('Żniwa idą dobrze, jeśli deszcz nie przyjdzie.', 'The harvest goes well, if the rain does not come.'),
 ('Najdłuższy dzień roku zbliża się. Czuję to w kościach.', 'The longest day approaches. I feel it in my bones.')])
add('crowd.autumn.', [
 ('Liście lecą, a ceny drewna rosną.', 'Leaves fall, and the price of firewood rises.'),
 ('Zbliża się zima. Trzeba kupić drwa.', 'Winter is coming. Time to buy firewood.'),
 ('Piękna jesień. Lubię zapach palonych liści.', 'A lovely autumn. I like the smell of burning leaves.')])
add('crowd.spring.', [
 ('Wiosna! Wreszcie można wyjść bez trzech płaszczy.', 'Spring! At last one can go out without three cloaks.'),
 ('Pachnie ziemią i pierwszymi kwiatami.', 'Smells of earth and first flowers.'),
 ('Siew w pełni, ręce bolą od świtu.', 'Sowing in full swing, hands ache since dawn.')])
add('crowd.market.', [
 ('Dziś targ! Wszyscy tłoczą się przy straganach.', 'Market day! Everyone crowds the stalls.'),
 ('Targowy dzień to dobry dzień. Dla kupca.', 'Market day is a good day. For the merchant.'),
 ('Idę po sukno, może uda się ubić interes.', 'Going for cloth, maybe I can strike a deal.')])
add('crowd.tavern.', [
 ('Do tawerny! Nie ma jak kufel po robocie.', 'To the tavern! Nothing like a mug after work.'),
 ('Bard dziś gra? Muszę to usłyszeć.', 'The bard plays tonight? I must hear it.'),
 ('Odo trzyma mi stołek. Przynajmniej taką mam nadzieję.', 'Odo keeps a stool for me. At least I hope so.'),
 ('Kości, piwo i plotki. Co więcej potrzeba?', 'Dice, ale and gossip. What more is needed?')])
add('crowd.hello.', [
 ('Witaj, wędrowcze.', 'Greetings, traveler.'),
 ('Dzień dobry.', 'Good day.'),
 ('O, nowa twarz. Witaj w Hollowmere.', 'Oh, a new face. Welcome to Hollowmere.'),
 ('Szczęść Boże.', 'Good fortune to you.'),
 ('Hm? Ach, to ty.', 'Hm? Ah, it\'s you.')])
add('crowd.dice.', [
 ('Szóstka!', 'Six!'), ('Pech!', 'Bad luck!'), ('Podwójne oczka!', 'Double eyes!'), ('Moja kolej!', 'My turn!'), ('Ha! Płać!', 'Ha! Pay up!')])

add('crowd.fight.', [
 ('Oberwałeś!', 'Gotcha!'), ('Ej! Za kołnierz!', 'Hey! Down my collar!'), ('Zaraz oddam!', 'I\'ll pay you back!'),
 ('Ha, prosto w ucho!', 'Ha, right in the ear!'), ('Zimno! Zimno! Hej!', 'Cold! Cold! Hey!'), ('Nie ze mną te numery!', 'Not with me, you don\'t!')])
add('crowd.snowman.', [
 ('Będzie najpiękniejszy bałwan w Westerdale!', 'This will be the finest snowman in Westerdale!'),
 ('Potrzebuję tylko marchewki.', 'All I need is a carrot.'),
 ('Raz, dwa, trzy kule. I gotowe.', 'One, two, three balls. And done.'),
 ('Pilnuj go, żeby nie uciekł.', 'Watch him, so he does not run off.')])

base = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'i18n')
pl = {k: (v[0] if isinstance(v, tuple) else v) for k, v in T.items()}
en = {k: (v[1] if isinstance(v, tuple) else v) for k, v in T.items()}
# dla kluczy name/title (nie tuple) zamieniamy ręcznie
for k, v in T.items():
    if isinstance(v, tuple) and k.startswith('npc.') and (k.endswith('.name') or k.endswith('.title')):
        pl[k], en[k] = v
for lang, d in (('pl', pl), ('en', en)):
    with open(os.path.join(base, f'bg_{lang}.json'), 'w') as f:
        json.dump(d, f, ensure_ascii=False, indent=1)
print(len(T), 'kluczy')
