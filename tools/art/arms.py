"""Bronie startowe klas bez przedmiotu: laska maga (C_staff), łuk łucznika (C_bow), totem opiekuna (C_totem). Noszone na plecach/przy pasie jak C_axe/C_club.
Research (9.12.2026): ikony i sprite'y 16x16 łuku, laski i totemu: łuk to wygięty łuk z jasną cięciwą, laska ma kryształ w oprawie, totem to krótka kość/pałka z piórami."""
from hero import ellipsoid, capsule, poly, folds
from gear import px


def C_staff(c, g):
    """Laska maga na plecach: długie drzewce skosem, kryształ w mosiężnej oprawie nad ramieniem."""
    b, v = g['b'], g['view']
    if v == 'side':
        L = g['lean']
        m, val = capsule(9.6 + L, 2.4 + b, 6.4 + L, 38, .8)
        c.draw(m, 'lacq', val, -.2)
        cm, cv = ellipsoid(9.8 + L, 1.4 + b, 1.5, 1.9)
        c.draw(cm, 'void', cv + .2, -.1)
        px(c, 9 + L, 3 + b, 'metal', .8); px(c, 10 + L, 3 + b, 'metal', .5)
        return
    back = v == 'back'
    z = 11 if back else .4
    m, val = capsule(19.4, 3.2 + b, 5.6, 38, .75)
    c.draw(m, 'lacq', val, z)
    cm, cv = ellipsoid(19.9, 1.8 + b, 1.7, 2.3)
    c.draw(cm, 'void', cv + .25, z + .1)
    for x in (18, 19, 20, 21):
        px(c, x, 4 + b, 'metal', .85 - (x - 18) * .15)
    px(c, 19, 1 + b, 'trim', 1.0)


def C_bow(c, g):
    """Łuk na plecach: wygięty łuk, jasna cięciwa."""
    b, v = g['b'], g['view']
    if v == 'side':
        L = g['lean']
        for k in range(15):
            y = 5 + b + k
            x = int(round(8 + L - 2.2 * (1 - ((k - 7) / 7.5) ** 2)))
            px(c, x, y, 'lacq', .75 if k % 3 else .45)
            px(c, x + 2, y, 'fur', .9)
        return
    back = v == 'back'
    z = 11 if back else .4
    for k in range(19):
        t = (k - 9) / 9.5
        x = int(round(21.0 - 3.2 * (1 - t * t) - k * 0.15))
        y = int(2 + b + k)
        px(c, x, y, 'lacq', .8 if k % 4 else .4)
        px(c, x + 1, y, 'lacq', .5)
        px(c, x + 3 - int(k * .15), y, 'fur', .95)
    for k in range(19):                                   # wsad cięciwy ponad zakrzywieniem
        pass


def C_totem(c, g):
    """Totem opiekuna przy pasie: krótki kościany kij z piórami i rzemieniem."""
    b, v = g['b'], g['view']
    if v == 'side':
        L = g['lean']
        m, val = capsule(11.4 + L, 25.2 + b, 8.8 + L, 33.0, .9, 1.4)
        c.draw(m, 'fur', val, 3.45)
        px(c, 11 + L, 25 + b, 'trim', .9); px(c, 12 + L, 26 + b, 'cloth', .8)
        return
    x = 16.6 if v == 'front' else 7.4
    d = 1 if v == 'front' else -1
    m, val = capsule(x, 25.4 + b, x + d * 2.2, 33.2, .9, 1.5)
    c.draw(m, 'fur', val, 3.45 if v == 'front' else 6.9)
    px(c, x, 26 + b, 'trim', .9); px(c, x + d, 27 + b, 'cloth', .85); px(c, x - d, 27 + b, 'trim', .6)
    px(c, x + d * 2.2, 33, 'metal', .3)


MODS = {n: f for n, f in globals().items() if n.startswith('C_') and callable(f)}
