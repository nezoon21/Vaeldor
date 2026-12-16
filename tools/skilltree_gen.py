# Generator sieci drzewka (data/skilltree.json) wg docs/drzewka_umiejetnosci.md. Uruchom: python3 tools/skilltree_gen.py
import json, math, os, collections
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
R0, STEP = 1100, 65
# stat: (pl, en, wartość, jednostka)
STATS = {'hpPct': ('Zdrowie', 'Health', 4, '%'), 'manaPct': ('Mana', 'Mana', 5, '%'), 'staPct': ('Kondycja', 'Stamina', 4, '%'),
  'atkPct': ('Obrażenia', 'Damage', 3, '%'), 'def': ('Obrona', 'Defence', 1, ''), 'crit': ('Trafienie krytyczne', 'Critical hit', 1, '%'),
  'carry': ('Udźwig', 'Carry weight', 4, ''), 'resFire': ('Odporność na ogień', 'Fire resistance', 2, ''),
  'resFrost': ('Odporność na mróz', 'Frost resistance', 2, ''), 'resStorm': ('Odporność na burzę', 'Storm resistance', 2, ''),
  'resEarth': ('Odporność na ziemię', 'Earth resistance', 2, '')}
P = lambda pl, en: {'pl': pl, 'en': en}
# kolejność = pierścień
REGIONS = [
 {'id': 'defender', 'color': '#8fa6c4', 'attr': 'con', 'small': ['hpPct', 'def', 'hpPct', 'resEarth'],
  'basic': [P('Prowokacja', 'Taunt'), P('Mur Tarcz', 'Shield Wall'), P('Kontra', 'Counter')],
  'mods': [P('Prowokacja: szerszy krąg', 'Taunt: wider circle'), P('Mur Tarcz: odbija strzały', 'Shield Wall: reflects arrows'), P('Kontra: ogłuszenie', 'Counter: stun')],
  'adv': [P('Taran Tarczy', 'Shield Ram'), P('Żelazna Przysięga', 'Iron Oath')],
  'key': (P('Żywa Forteca', 'Living Fortress'), P('Obrona +50%, ale unik kosztuje dwa razy więcej.', 'Defence +50%, but rolling costs twice as much.')),
  'mastery': [('hammer', P('Młot I: Głuchy Dzwon', 'Hammer I: Dull Bell')), ('mace', P('Buława II: Pęknięta Ziemia', 'Mace II: Cracked Earth')), ('hammer', P('Młot III: Ostatni Bastion', 'Hammer III: Last Bastion'))],
  'spec': [P('Bastion', 'Bastion'), P('Paladyn', 'Paladin')], 'named': {4: P('Żelazna Skóra', 'Iron Skin')}},
 {'id': 'warrior', 'color': '#d0603e', 'attr': 'str', 'small': ['atkPct', 'hpPct', 'atkPct', 'staPct'],
  'basic': [P('Szarża', 'Charge'), P('Wir Ostrzy', 'Blade Whirl'), P('Okrzyk Bojowy', 'War Cry')],
  'mods': [P('Szarża: dwa ładunki', 'Charge: two charges'), P('Wir zostawia krwawy ślad', 'Whirl leaves a bloody trail'), P('Okrzyk: dłuższy', 'War Cry: longer')],
  'adv': [P('Rozłupanie', 'Cleave'), P('Burza Stali', 'Steel Storm')],
  'key': (P('Krwawy Szał', 'Blood Frenzy'), P('Obrażenia +40% poniżej połowy zdrowia, ale nie można gardować.', 'Damage +40% below half health, but you cannot guard.')),
  'mastery': [('sword', P('Miecz I: Pewna Ręka', 'Sword I: Steady Hand')), ('katana', P('Katana II: Cięcie Opadających Płatków', 'Katana II: Falling Petals Cut')), ('greatsword', P('Wielki Miecz III: Wyrok', 'Greatsword III: Verdict'))],
  'spec': [P('Berserker', 'Berserker'), P('Mistrz Miecza', 'Blademaster')], 'named': {}},
 {'id': 'rogue', 'color': '#8d6bc0', 'attr': 'dex', 'small': ['crit', 'staPct', 'atkPct', 'crit'],
  'basic': [P('Skradanie', 'Stealth'), P('Cios w Plecy', 'Backstab'), P('Trucizna', 'Poison')],
  'mods': [P('Skradanie: szybszy krok', 'Stealth: faster steps'), P('Cios w Plecy: krwawienie', 'Backstab: bleeding'), P('Trucizna: rozlewa się', 'Poison: spreads')],
  'adv': [P('Krok Cienia', 'Shadow Step'), P('Taniec Noży', 'Knife Dance')],
  'key': (P('Ostrze Bez Litości', 'Merciless Blade'), P('Krytyki zadają dużo więcej, ale zdrowie -25%.', 'Criticals hit much harder, but health -25%.')),
  'mastery': [('dagger', P('Sztylet I: Krucze Pióro', 'Dagger I: Raven Feather')), ('dagger', P('Sztylet II: Stado Kruków', 'Dagger II: Raven Flock')), ('dagger', P('Sztylet III: Bezgłośna Śmierć', 'Dagger III: Silent Death'))],
  'spec': [P('Asasyn', 'Assassin'), P('Złodziej Cieni', 'Shadow Thief')], 'named': {}},
 {'id': 'hunter', 'color': '#b08a4a', 'attr': 'per', 'small': ['hpPct', 'carry', 'crit', 'resFrost'],
  'basic': [P('Pułapka', 'Trap'), P('Trop', 'Track'), P('Zew Bestii', 'Beast Call')],
  'mods': [P('Pułapka: dwie naraz', 'Trap: two at once'), P('Trop: widać słabe punkty', 'Track: shows weak spots'), P('Zew: bestia szarżuje', 'Call: beast charges')],
  'adv': [P('Zatruty Potrzask', 'Venom Snare'), P('Łowy w Sforze', 'Pack Hunt')],
  'key': (P('Jedna Dusza', 'One Soul'), P('Bestia dużo silniejsza, ale dzieli z tobą rany.', 'Your beast is far stronger but shares your wounds.')),
  'mastery': [('spear', P('Włócznia I: Długie Ramię', 'Spear I: Long Arm')), ('spear', P('Włócznia II: Oszczep Myśliwego', "Spear II: Hunter's Javelin")), ('spear', P('Włócznia III: Kieł Puszczy', 'Spear III: Fang of the Wild'))],
  'spec': [P('Tropiciel', 'Tracker'), P('Pogromca Bestii', 'Beastmaster')], 'named': {}},
 {'id': 'archer', 'color': '#6fae5a', 'attr': 'dex', 'small': ['atkPct', 'crit', 'staPct', 'atkPct'],
  'basic': [P('Celny Strzał', 'Aimed Shot'), P('Deszcz Strzał', 'Arrow Rain'), P('Odskok', 'Backflip')],
  'mods': [P('Celny Strzał: przebicie', 'Aimed Shot: pierce'), P('Deszcz Strzał: szerszy', 'Arrow Rain: wider'), P('Odskok: strzał w locie', 'Backflip: shot in the air')],
  'adv': [P('Strzała Rykoszet', 'Ricochet Arrow'), P('Sokole Oko', 'Hawk Eye')],
  'key': (P('Cierpliwość Łowcy', "Hunter's Patience"), P('Strzał z bezruchu +60%, w ruchu -20%.', 'Standing shots +60%, moving shots -20%.')),
  'mastery': [('bow', P('Łuk I: Napięta Cięciwa', 'Bow I: Taut String')), ('bow', P('Łuk II: Płatki na Wietrze', 'Bow II: Petals on the Wind')), ('bow', P('Łuk III: Strzała Świtu', 'Bow III: Dawn Arrow'))],
  'spec': [P('Snajper', 'Sniper'), P('Wiatrostrzelec', 'Windshot')], 'named': {}},
 {'id': 'mage', 'color': '#4e8fd0', 'attr': 'int', 'small': ['manaPct', 'resFire', 'manaPct', 'resStorm'],
  'basic': [P('Kula Ognia', 'Fireball'), P('Lodowa Pułapka', 'Frost Trap'), P('Teleport', 'Teleport')],
  'mods': [P('Kula Ognia: rykoszet', 'Fireball: ricochet'), P('Lodowa Pułapka: większy obszar', 'Frost Trap: larger area'), P('Teleport: dwa ładunki', 'Teleport: two charges')],
  'adv': [P('Łańcuch Piorunów', 'Chain Lightning'), P('Meteor', 'Meteor')],
  'key': (P('Moc bez Pocisku', 'Power Unbound'), P('Zaklęcia mocniejsze, ale pasek many znika: płacisz zdrowiem.', 'Spells hit harder, but there is no mana bar: you pay in health.')),
  'mastery': [('staff', P('Kostur I: Iskra', 'Staff I: Spark')), ('staff', P('Kostur II: Krąg Run', 'Staff II: Rune Circle')), ('staff', P('Kostur III: Gwiazda w Dłoni', 'Staff III: Star in Hand'))],
  'spec': [P('Piromanta', 'Pyromancer'), P('Runista', 'Runist')], 'named': {}},
 {'id': 'guardian', 'color': '#e3c45a', 'attr': 'cha', 'small': ['manaPct', 'hpPct', 'resEarth', 'manaPct'],
  'basic': [P('Uleczenie', 'Heal'), P('Kamienna Skóra', 'Stone Skin'), P('Dar Lasu', 'Gift of the Forest')],
  'mods': [P('Uleczenie: przeskakuje', 'Heal: leaps on'), P('Kamienna Skóra: dla drużyny', 'Stone Skin: for the party'), P('Dar Lasu: korzenie', 'Gift of the Forest: roots')],
  'adv': [P('Krąg Odnowy', 'Circle of Renewal'), P('Święta Tarcza', 'Holy Ward')],
  'key': (P('Ofiara Serca', "Heart's Offering"), P('Leczysz dwa razy mocniej, ale własne obrażenia -30%.', 'You heal twice as much, but deal 30% less damage.')),
  'mastery': [('totem', P('Totem I: Szept Liści', 'Totem I: Whispering Leaves')), ('amulet', P('Amulet II: Ciepłe Światło', 'Amulet II: Warm Light')), ('staff', P('Kostur III: Drzewo Życia', 'Staff III: Tree of Life'))],
  'spec': [P('Kapłan', 'Priest'), P('Druid', 'Druid')], 'named': {}},
]
CORE = [  # (id, nazwa, między którymi rejonami, opis)
 ('sphere', P('Wielka Kula Zasłony', 'Great Veil Sphere'), ('mage', 'guardian')),
 ('blades', P('Tańczące Ostrza', 'Dancing Blades'), ('warrior', 'rogue')),
 ('stars', P('Deszcz Gwiazd', 'Rain of Stars'), ('archer', 'mage')),
 ('wall', P('Mur Życia', 'Wall of Life'), ('defender', 'guardian')),
 ('shade', P('Cień na Polu Bitwy', 'Shade on the Battlefield'), ('rogue', 'hunter'))]

nodes, edges = {}, []
def pos(ang, r): return (round(math.cos(ang) * r), round(math.sin(ang) * r))
def node(id, reg, typ, ang, r, name=None, **kw):
    x, y = pos(ang, r)
    nodes[id] = {'id': id, 'r': reg, 't': typ, 'x': x, 'y': y, 'cost': {'key': 2, 'mastery': 2, 'great': 2, 'title': 3, 'start': 0}.get(typ, 1), **({'name': name} if name else {}), **kw}
    return id
def small(id, reg, ang, r, stat, mul=1, name=None):
    pl, en, v, u = STATS[stat]
    v *= mul
    return node(id, reg, 'small', ang, r, name or P(f'{pl} +{v}{u}', f'{en} +{v}{u}'), stats={stat: v})
def link(a, b): edges.append([a, b])

N = len(REGIONS); HALF = math.pi / N
centre = lambda i: -math.pi / 2 + i * 2 * HALF
rad = lambda d: R0 - d * STEP
for i, R in enumerate(REGIONS):
    g, c = R['id'], centre(i)
    node(f'{g}.start', g, 'start', c, rad(0), P('Początek ścieżki', 'Start of the path'))
    k = 0
    def st():
        global k
        k += 1
        return R['small'][k % len(R['small'])]
    mid = [f'{g}.start']
    for d in range(1, 14):
        id = f'{g}.m{d}'
        if d == 13: node(id, g, 'bridge', c, rad(d), P('Most od strony Zasłony', 'Bridge from the Veil'))
        else: small(id, g, c, rad(d), st(), 2 if d in (6, 12) else 1, R['named'].get(d))
        link(mid[-1], id); mid.append(id)
    sides = {}
    for s, tag in ((-1, 'l'), (1, 'r')):
        arr = {}
        for d in range(2, 12):
            id = f'{g}.{tag}{d}'
            if d == (9 if s < 0 else 10):
                node(id, g, 'active', c + s * .2, rad(d), R['adv'][0 if s < 0 else 1], adv=True)
            else: small(id, g, c + s * .2, rad(d), st())
            if d > 2: link(arr[d - 1], id)
            arr[d] = id
        sides[tag] = arr
        link(mid[1], arr[2]); link(arr[11], mid[12])
        for d in (5, 8): link(arr[d], mid[d])
    for n, (tag, d) in enumerate((('l', 2), ('r', 3), ('l', 5))):
        s = -1 if tag == 'l' else 1
        a = node(f'{g}.skill{n}', g, 'active', c + s * .31, rad(d), R['basic'][n], basic=True)
        link(sides[tag][d], a)
        m = node(f'{g}.mod{n}', g, 'mod', c + s * .33, rad(d + 1), R['mods'][n], needs=a)
        link(a, m)
    name, desc = R['key']
    node(f'{g}.key', g, 'key', c + .1, rad(10.6), name, desc=desc); link(mid[11], f'{g}.key')
    for n, (wt, nm) in enumerate(R['mastery']):
        tag, d = (('r', 6), ('r', 8), ('r', 11))[n]
        a = node(f'{g}.rank{n + 1}', g, 'mastery', c + .32, rad(d), nm, rank=[wt, n + 1])
        link(sides[tag][d], a)
    for n, nm in enumerate(R['spec']):
        a = node(f'{g}.spec{n}', g, 'spec', c + (-.1 if n == 0 else .1), rad(6.5), nm, spec=g, level=30)
        link(mid[6], a)
    R['_mid'], R['_sides'] = mid, sides

# mosty w pierścieniu: dwa przejścia (rząd 7 i 9), każde to para węzłów Most — po jednym w każdym rejonie,
# więc pierwszy cudzy węzeł z dowolnej strony jest zawsze Mostem
for i, A in enumerate(REGIONS):
    B = REGIONS[(i + 1) % N]; edge = centre(i) + HALF
    for d in (7, 9):
        a = node(f"{A['id']}.to_{B['id']}{d}", A['id'], 'bridge', edge - .055, rad(d), P('Most', 'Bridge'))
        b = node(f"{B['id']}.to_{A['id']}{d}", B['id'], 'bridge', edge + .055, rad(d), P('Most', 'Bridge'))
        link(A['_sides']['r'][d], a); link(a, b); link(b, B['_sides']['l'][d])

# Rdzeń: pierścień ośmiu kroków wokół środka + zaawansowane skille wspólne
ring = []
for i, R in enumerate(REGIONS):
    a = node(f"core.{R['id']}", 'core', 'small', centre(i), 180, P('Próg Zasłony', 'Threshold of the Veil'), stats={'hpPct': 2, 'manaPct': 2})
    link(R['_mid'][13], a); ring.append(a)
for i in range(N): link(ring[i], ring[(i + 1) % N])
ang = {R['id']: centre(i) for i, R in enumerate(REGIONS)}
for id, nm, (p, q) in CORE:
    a, b = ang[p], ang[q]
    m = math.atan2(math.sin(a) + math.sin(b), math.cos(a) + math.cos(b))
    n = node(f'core.{id}', 'core', 'active', m, 88, nm, adv=True)
    link(f'core.{p}', n); link(f'core.{q}', n)

# ---- Znaczące (mocne, nazwane pasywy; zastępują wybrane małe węzły) i Ścieżki Tytułów (2 na rejon: dwie Wielkie umiejętności → tytuł)
NOTABLE_AT = ['m3', 'm6', 'm9', 'l6', 'r9']
def N_(pl, en, **st): return (P(pl, en), st)
NOTABLES = {
 'defender': [N_('Mur z Kości i Stali', 'Wall of Bone and Steel', def_=3, hpPct=6), N_('Niewzruszony', 'Unmoved', hpPct=12), N_('Skóra z Żelaza', 'Hide of Iron', def_=4), N_('Ciężka Ręka', 'Heavy Hand', atkPct=10), N_('Płuca Kowala', "Smith's Lungs", staPct=12)],
 'warrior': [N_('Mistrz Zwarcia', 'Master of the Melee', atkPct=10), N_('Zahartowany w Bitwie', 'Battle-Tempered', hpPct=8, atkPct=4), N_('Żądza Krwi', 'Bloodthirst', atkPct=10, crit=2), N_('Niestrudzony', 'Tireless', staPct=15), N_('Kat', 'Executioner', atkPct=8, crit=3)],
 'rogue': [N_('Czułe Punkty', 'Soft Spots', crit=5), N_('Kocie Ruchy', 'Cat Steps', staPct=15), N_('Zabójcze Ostrze', 'Deadly Edge', atkPct=10), N_('Oko Złodzieja', "Thief's Eye", crit=4, carry=8), N_('Zimna Krew', 'Cold Blood', atkPct=6, crit=4)],
 'hunter': [N_('Znawca Bestii', 'Beast Lore', atkPct=8, hpPct=6), N_('Długi Marsz', 'Long March', carry=12, staPct=8), N_('Zmysł Drapieżnika', "Predator's Sense", crit=5), N_('Twarda Skóra Łowcy', "Hunter's Hide", resFrost=4, hpPct=6), N_('Cios Myśliwego', "Hunter's Blow", atkPct=10)],
 'archer': [N_('Pewne Oko', 'Sure Eye', crit=5), N_('Mocny Naciąg', 'Heavy Draw', atkPct=10), N_('Lekki Krok', 'Light Step', staPct=15), N_('Deszczowa Dłoń', 'Rain Hand', atkPct=8, crit=2), N_('Przeszywający Grot', 'Piercing Head', atkPct=10)],
 'mage': [N_('Głęboka Studnia', 'Deep Well', manaPct=15), N_('Płonąca Wola', 'Burning Will', atkPct=10), N_('Runiczna Osłona', 'Rune Ward', resFire=3, resFrost=3, resStorm=3), N_('Umysł Arcymaga', "Archmage's Mind", manaPct=12, atkPct=4), N_('Szept Grobów', 'Whisper of Graves', manaPct=10, hpPct=5)],
 'guardian': [N_('Życiodajny', 'Lifegiver', hpPct=10, manaPct=6), N_('Spokój Gaju', 'Calm of the Grove', manaPct=15), N_('Kora Dębu', 'Oak Bark', def_=3, resEarth=4), N_('Krzepiące Słowo', 'Heartening Word', hpPct=8, staPct=8), N_('Gniew Natury', "Nature's Wrath", atkPct=10)],
}
def G(pl, en, dpl, den): return (P(pl, en), P(dpl, den))
def T(pl, en, dpl, den, **st): return (P(pl, en), P(dpl, den), st)
PATHS = {
 'defender': [
  (G('Wyzwanie Olbrzyma', "Giant's Challenge", 'Ryk, po którym każdy wróg w okolicy widzi tylko ciebie. Przez 6 s dostajesz o połowę mniej obrażeń.', 'A roar that leaves every nearby foe seeing only you. You take half damage for 6 s.'),
   G('Trzęsienie Ziemi', 'Earthshatter', 'Uderzenie tarczą o ziemię: pęknięcia powalają wszystko dookoła.', 'Slam your shield down: cracks knock over everything around you.'),
   T('Żywy Bastion', 'Living Bastion', 'Kto stoi za tobą, nie może zostać zraniony przez 4 s.', 'Whoever stands behind you cannot be hurt for 4 s.', def_=5, hpPct=10)),
  (G('Kolczasta Przysięga', 'Thorned Oath', 'Część każdego przyjętego ciosu wraca do napastnika.', 'Part of every blow you take returns to the attacker.'),
   G('Ostatnie Tchnienie', 'Last Breath', 'Śmiertelny cios zostawia cię na 1 punkcie życia i daje 5 s nietykalności.', 'A killing blow leaves you at 1 health and grants 5 s of invulnerability.'),
   T('Ten, Który Nie Pada', 'The Unfallen', 'Raz na walkę wstajesz z połową zdrowia.', 'Once per fight you rise with half health.', hpPct=20))],
 'warrior': [
  (G('Skok Kata', "Headsman's Leap", 'Wyskok i cięcie z góry; wrogów poniżej ćwierci zdrowia zabija od razu.', 'Leap and cleave; foes below a quarter health die at once.'),
   G('Tysiąc Cięć', 'Thousand Cuts', 'Seria cięć szybszych niż oko, w szerokim łuku przed tobą.', 'A flurry faster than the eye across a wide arc.'),
   T('Pogromca Królów', 'Kingslayer', 'Przeciw bossom zadajesz o 30% więcej obrażeń.', 'You deal 30% more damage to bosses.', atkPct=15)),
  (G('Aura Żądzy Mordu', 'Killing Intent', 'Słabsi wrogowie zamierają ze strachu, silniejsi biją wolniej.', 'Weaker foes freeze in terror, stronger ones strike slower.'),
   G('Czerwony Przypływ', 'Red Tide', 'Każde zabójstwo leczy i przyspiesza ciosy; efekt się kumuluje.', 'Each kill heals and speeds your blows; it stacks.'),
   T('Berło Wojny', 'Warlord', 'Sojusznicy w pobliżu biją mocniej, a ty rośniesz w siłę z każdym z nich.', 'Allies nearby hit harder and you grow stronger with each.', atkPct=10, hpPct=10))],
 'rogue': [
  (G('Zamiana z Cieniem', 'Shadow Swap', 'Zostawiasz cień i w każdej chwili możesz zamienić się z nim miejscami.', 'Leave a shadow behind and swap places with it at will.'),
   G('Sobowtóry', 'Doubles', 'Trzy cienie walczą obok ciebie i powtarzają twoje ciosy.', 'Three shadows fight beside you and repeat your strikes.'),
   T('Władca Cieni', 'Shadow Sovereign', 'Pokonany wróg może zostawić cień, który idzie za tobą.', 'A slain foe may leave a shadow that follows you.', atkPct=10, crit=5)),
  (G('Niewidzialna Dłoń', 'Unseen Hand', 'Chwytasz wroga lub przedmiot z daleka i ciskasz nim.', 'Seize a foe or object from afar and hurl it.'),
   G('Wyrok w Ciszy', 'Silent Verdict', 'Cios ze skradania w nieświadomego wroga zabija wszystko poza bossem.', 'A stealth strike on an unaware foe kills anything but a boss.'),
   T('Król Złodziei', 'King of Thieves', 'Możesz ukraść przeciwnikowi w walce jego umiejętność na jedno użycie.', "Steal a foe's skill mid-fight for a single use.", crit=8, carry=15))],
 'hunter': [
  (G('Wilcza Wataha', 'Wolf Pack', 'Przyzywasz trzy duchy wilków, które osaczają cel.', 'Call three spirit wolves that run down your target.'),
   G('Pradawna Bestia', 'Elder Beast', 'Twoja bestia na pewien czas przybiera olbrzymią, pradawną postać.', 'Your beast takes a huge ancient form for a while.'),
   T('Król Bestii', 'Beast King', 'Możesz oswoić pokonanego wielkiego potwora.', 'You may tame a defeated great monster.', hpPct=12, atkPct=8)),
  (G('Pole Potrzasków', 'Field of Snares', 'Cała polana zamienia się w pułapkę.', 'The whole clearing becomes a trap.'),
   G('Znak Łowów', "Hunt's Mark", 'Naznaczony cel nie ucieknie i nie ukryje się; wszyscy biją go mocniej.', 'The marked prey cannot flee or hide; all strike it harder.'),
   T('Pan Puszczy', 'Lord of the Wild', 'Zwierzęta nie atakują cię pierwsze, a niektóre stają po twojej stronie.', 'Beasts never strike first, and some take your side.', crit=5, carry=20))],
 'archer': [
  (G('Strzała Burzy', 'Storm Arrow', 'Strzał, który przeskakuje piorunem między wrogami.', 'A shot that arcs like lightning between foes.'),
   G('Niebo ze Stali', 'Sky of Steel', 'Setki strzał spadają na wielki obszar przez kilka sekund.', 'Hundreds of arrows fall over a wide area for seconds.'),
   T('Pogromca Smoków', 'Dragonbane', 'Jeden strzał ładowany przez 3 s przebija pancerz wielkich bestii.', 'A shot drawn for 3 s pierces the armour of great beasts.', atkPct=15)),
  (G('Wietrzny Krok', 'Windwalk', 'Biegniesz po powietrzu i strzelasz bez zatrzymywania.', 'Run on air and shoot without stopping.'),
   G('Zatrzymana Chwila', 'Stilled Moment', 'Świat zwalnia, a ty spokojnie wybierasz cele.', 'The world slows while you pick targets.'),
   T('Sokole Bóstwo', 'Hawk Sovereign', 'Widzisz i trafiasz wszystko na ekranie.', 'You see and strike anything on screen.', crit=10))],
 'mage': [
  (G('Wskrzeszenie Poległych', 'Raise the Fallen', 'Ożywiasz pokonanego wroga; walczy dla ciebie, dopóki nie rozsypie się w proch.', 'Raise a slain foe; it fights for you until it crumbles.'),
   G('Legion Zgasłych', 'Legion of the Quenched', 'Stała armia nieumarłych: przechowujesz poległych i przyzywasz ich naraz. Im silniejszy był za życia, tym więcej many kosztuje.', 'A standing army of the dead: store the fallen and summon them at once. The stronger in life, the more mana.'),
   T('Pan Umarłych', 'Lord of the Dead', 'Możesz wskrzesić bossa jako dowódcę swojej armii.', 'You may raise a boss to command your army.', manaPct=20, hpPct=8)),
  (G('Spadająca Gwiazda', 'Falling Star', 'Z nieba spada płonący głaz i zostawia krater.', 'A burning rock falls and leaves a crater.'),
   G('Domena Zimy', 'Winter Domain', 'W twoim kręgu pada śnieg, wrogowie zamarzają, a twoje czary nie mają odnowienia.', 'Snow falls in your circle, foes freeze and your spells have no cooldown.'),
   T('Arcymag Pięciu Koron', 'Archmage of Five Crowns', 'Łączysz dwa żywioły w jednym zaklęciu.', 'Weave two elements into one spell.', atkPct=15, manaPct=10))],
 'guardian': [
  (G('Powrót z Progu', 'Back from the Threshold', 'Przywracasz do życia powalonego sojusznika lub zwierzę.', 'Return a fallen ally or animal to life.'),
   G('Deszcz Łaski', 'Rain of Grace', 'Ciepły deszcz leczy wszystkich swoich i gasi klątwy.', 'A warm rain heals your own and washes away curses.'),
   T('Święty Westerdale', 'Saint of Westerdale', 'Twoje leczenie rani nieumarłych i demony.', 'Your healing harms the undead and demons.', hpPct=15, manaPct=10)),
  (G('Strażnik z Korzeni', 'Root Warden', 'Z ziemi wstaje drzewny olbrzym i broni cię.', 'A tree giant rises to defend you.'),
   G('Gaj, Który Pamięta', 'The Grove Remembers', 'Na chwilę wyrasta las: swoich leczy, obcych pęta.', 'A forest springs up: it heals friends and binds foes.'),
   T('Głos Puszczy', 'Voice of the Wild', 'Rozmawiasz ze zwierzętami, a plony rosną szybciej.', 'You speak with beasts and crops grow faster.', def_=4, resEarth=6))],
}
def stats(st): return {('def' if k == 'def_' else k): v for k, v in st.items()}
def stat_text(st, i):
    return ', '.join(f"{STATS[k][i]} +{v}{STATS[k][3]}" for k, v in st.items())
for i, R in enumerate(REGIONS):
    g, c = R['id'], centre(i)
    for slot, (name, st) in zip(NOTABLE_AT, NOTABLES[g]):
        n = nodes[f'{g}.{slot}']; st = stats(st)
        n.update(t='notable', name=name, stats=st, desc=P(stat_text(st, 0), stat_text(st, 1)))
    for k, (g1, g2, tt) in enumerate(PATHS[g]):
        s = -1 if k == 0 else 1
        a = node(f'{g}.great{k}a', g, 'great', c + s * .1, rad(3.4), g1[0], desc=g1[1], adv=True, level=15); link(f'{g}.m3', a)
        b = node(f'{g}.great{k}b', g, 'great', c + s * .1, rad(8.4), g2[0], desc=g2[1], adv=True, level=30); link(f'{g}.m8', b)
        st = stats(tt[2])
        t_ = node(f'{g}.title{k}', g, 'title', c + s * .2, rad(12.4), tt[0], desc=P(tt[1]['pl'] + ' ' + stat_text(st, 0) + '.', tt[1]['en'] + ' ' + stat_text(st, 1) + '.'),
                  stats=st, level=45, needsAll=[a, b])
        link(f'{g}.m12', t_)

out = {'_note': 'Generowane: python3 tools/skilltree_gen.py (nie edytuj ręcznie). Liczby progów i punktów są tymczasowe.',
  'openLevel': 5, 'foreign': {'level': 30, 'attr': 25},
  'regions': [{'id': R['id'], 'color': R['color'], 'attr': R['attr'], 'angle': round(centre(i), 4),
               'trial': P('Próba u mistrza: ' + {'defender': 'tarczownika', 'warrior': 'miecza', 'rogue': 'cieni', 'hunter': 'łowów', 'archer': 'łuku', 'mage': 'piromantki', 'guardian': 'zielarki'}[R['id']],
                          "Master's trial: " + {'defender': 'the shield', 'warrior': 'the sword', 'rogue': 'shadows', 'hunter': 'the hunt', 'archer': 'the bow', 'mage': 'fire', 'guardian': 'herbs'}[R['id']])} for i, R in enumerate(REGIONS)],
  # tymczasowe źródła punktów z questów; te z "feat" działają już teraz (wpis w Księdze Czynów)
  'questPoints': [
    {'id': 'q1', 'feat': 'first_blood'}, {'id': 'q2', 'feat': 'first_order'}, {'id': 'q3', 'feat': 'archery_contest'},
    *[{'id': f'q{n}'} for n in range(4, 13)]],
  'nodes': list(nodes.values()), 'edges': edges}
# kontrola: odległości i nakładanie
adj = collections.defaultdict(list)
for a, b in edges: adj[a].append(b); adj[b].append(a)
def bfs(s):
    d = {s: 0}; q = [s]
    for x in q:
        for y in adj[x]:
            if y not in d: d[y] = d[x] + 1; q.append(y)
    return d
for i, R in enumerate(REGIONS):
    d = bfs(R['id'] + '.start'); assert len(d) == len(nodes)
    for j, B in enumerate(REGIONS):
        k = min((j - i) % N, (i - j) % N)
        near = min(d[n] for n in nodes if nodes[n]['r'] == B['id'] and n != B['id'] + '.start')
        if k == 1: assert 8 <= near <= 12, (R['id'], B['id'], near)
        if k == 3: assert d[B['id'] + '.start'] >= 25, (R['id'], B['id'], d[B['id'] + '.start'])
ids = list(nodes)
close = [(a, b) for i, a in enumerate(ids) for b in ids[i + 1:] if math.hypot(nodes[a]['x'] - nodes[b]['x'], nodes[a]['y'] - nodes[b]['y']) < 30]
assert not close, close[:8]
json.dump(out, open(os.path.join(ROOT, 'data/skilltree.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(nodes), 'węzłów,', len(edges), 'krawędzi')
