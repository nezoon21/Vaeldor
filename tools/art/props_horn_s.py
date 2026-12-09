"""Male latarnie z rogu (do scian, kijow i beczek), te same 3 kształty co duze. 8-11 px szerokosci."""
from propkit import *


def lit_s(img, cx, y, h=3):
    for i in range(h):
        for x in (cx, cx + 1):
            px(img, x, y - i, G[3] if i < h - 1 else G[2])


def horn_wood_s(frame=0):
    img = canvas(10, 17)
    px(img, 4, 0, ROPE[2]); px(img, 5, 0, ROPE[1]); px(img, 4, 1, ROPE[2]); px(img, 5, 1, ROPE[1])
    for k, (x0, x1) in enumerate(((3, 7), (2, 8), (0, 10))):
        for x in range(x0, x1):
            img[2 + k, x] = W[4] if x < 5 else W[2]
        if k == 2:
            fill(img, 0, 4, 10, 5, W[3])
    fill(img, 1, 5, 9, 6, W[2])
    for y in range(6, 14):
        px(img, 1, y, W[4]); px(img, 8, y, W[1])
        px(img, 4, y, W[3]); px(img, 5, y, W[2])
        for x, c in ((2, G[2]), (3, G[1]), (6, G[2]), (7, G[1])):
            px(img, x, y, c)
    fill(img, 0, 14, 10, 15, W[4]); fill(img, 1, 15, 9, 16, W[1])
    finish(img, W[0], W[4])
    lit_s(img, 4, 12, 4)
    return img


def horn_tin_s(frame=0):
    img = canvas(10, 17)
    for (x, y) in ((4, 0), (5, 0), (3, 1), (6, 1)):
        px(img, x, y, I[4])
    for k, (x0, x1) in enumerate(((4, 6), (3, 7), (2, 8))):
        fill(img, x0, 2 + k, x1, 3 + k, I[4] if k == 2 else I[3])
    fill(img, 1, 5, 9, 6, I[3])
    for y in range(6, 14):
        px(img, 1, y, I[4]); px(img, 8, y, I[1])
        for x, c in ((2, G[2]), (3, G[2]), (4, G[2]), (5, G[2]), (6, G[1]), (7, G[1])):
            px(img, x, y, c)
        px(img, 4, y, G[1]) if y == 9 else None
    fill(img, 1, 14, 9, 15, I[3]); fill(img, 2, 15, 8, 16, I[2])
    finish(img, I[0], I[4])
    lit_s(img, 4, 12, 4)
    return img


def horn_hex_s(frame=0):
    img = canvas(12, 15)
    for (x, y) in ((4, 0), (5, 0), (6, 0), (7, 0), (3, 1), (8, 1), (3, 2), (8, 2)):
        px(img, x, y, I[3])
    fill(img, 2, 3, 10, 4, I[4]); fill(img, 1, 4, 11, 5, I[3])
    for y in range(5, 11):
        px(img, 1, y, I[4]); px(img, 3, y, I[3]); px(img, 8, y, I[2]); px(img, 10, y, I[1])
        for x, c in ((2, G[2]), (4, G[3]), (5, G[2]), (6, G[2]), (7, G[2]), (9, G[1])):
            px(img, x, y, c)
    fill(img, 1, 11, 11, 12, I[3]); fill(img, 2, 12, 10, 13, I[2])
    for x in (2, 9):
        px(img, x, 13, I[3]); px(img, x, 14, I[1])
    finish(img, I[0], I[4])
    lit_s(img, 5, 10, 4)
    return img
