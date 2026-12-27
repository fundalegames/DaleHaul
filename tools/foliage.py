"""Build cutout clumps from individual CC0 leaves and sprigs plus branching rules.
The pivots on the bottom edge are shared with woodland.js and verge.js.
"""
from math import sin, cos, atan2, pi
import random

import cv2 as cv
import numpy as np

rng = random.Random()
rand, pick = rng.uniform, rng.choice
N = 512


def patches(poly, name, suffix, boxes):
    img = poly(name, suffix+'diff', category='Models')
    alpha = poly(name, suffix+'alpha', category='Models')[:, :, :1]
    buf = np.concatenate((img, alpha), axis=2)
    out = []
    for rect in boxes:
        x, y, x2, y2 = [round(p*1024/420) for p in rect]
        patch = buf[y:y2, x:x2].copy()
        patch[:, :, 3] = (patch[:, :, 3] > 135)*255
        # The scan contains differently exposed specimens. Normalise the
        # active pixels only, leaving colour differences within each leaf.
        val = patch[:, :, :3].astype(np.float32)
        mean = val[patch[:, :, 3] != 0].mean(axis=0)
        patch[:, :, :3] = np.clip(val * ([108, 131, 68]/mean), 0, 255)
        out.append(patch)
    return out


def stamp(dst, patch, x, y, angle, h, w, tone):
    """Rotate around the base of the stem. Positive angle is clockwise from up."""
    L = dst.shape[0]
    rows, cols = patch.shape[:2]
    r = round(max(w, h)*1.22 + 2)
    left, top = max(int(x)-r, 0), max(int(y)-r, 0)
    right, bottom = min(int(x)+r, L), min(int(y)+r, L)
    if right <= left or bottom <= top:
        return
    c, s = cos(angle), sin(angle)
    m = np.array([[w*c/cols, -h*s/rows, x-left-w*c*.5+h*s],
                  [w*s/cols, h*c/rows, y-top-w*s*.5-h*c]], np.float32)
    mtx = cv.warpAffine(patch, m, (right-left, bottom-top))
    mask = mtx[:, :, 3] > 110
    pixels = mtx[mask]
    pixels[:, :3] = np.clip(pixels[:, :3]*np.asarray(tone), 0, 255)
    pixels[:, 3] = 255
    dst[top:bottom, left:right][mask] = pixels


def blank():
    return np.zeros((N, N, 4), np.uint8)


def stroke(img, x, y, xx, yy, colour, width=1):
    cv.line(img, (round(x), round(y)), (round(xx), round(yy)),
            (*[min(255, max(0, int(k))) for k in colour], 255), max(1, round(width)))


def bough(leaves, mode):
    img = blank()
    sprouts = []
    fir = mode == 3
    slender = mode == 1
    n = 13 if fir else 9

    def limb(x, y, a, length, thick, depth):
        bend = rand(-.58, .58) if not fir else -.27*np.sign(a)
        segs = [5, 5, n][depth]
        for j in range(segs):
            t = (j+1)/segs
            a += bend/segs + rand(-.165, .165)
            xx = x+sin(a)*length/segs
            yy = y-cos(a)*length/segs
            if xx < 19 or xx > N-19 or yy < 12 or yy > N:
                break
            stroke(img, x, y, xx, yy, (82, 74, 47), thick*(1-.74*t))
            if depth:
                sign = -1 if j % 2 else 1
                if depth == 2:
                    size = rand(.36, .53)*(1-.72*t*t)
                    side = rand(.85, 1.63)*sign
                    if fir:
                        side = rand(1.37, 1.9)*sign
                    if t < .16:
                        size *= .6
                else:
                    size = rand(.3, .67)
                    side = rand(.46, 1.27)*sign
                if not fir or depth == 2:
                    limb(xx, yy, a+side, length*size, thick*.42, depth-1)
            if depth == 0 or (depth == 1 and t > .34) or t >= .92 or (fir and depth != 2):
                spread = rand(.81, 1.2)
                value = rand(.74, 1.18)*(.76+.31*t)
                sprouts.append((xx, yy, a, spread, value))
            x, y = xx, yy

    if fir:
        limb(N*.5, N-2, rand(-.17, .17), rand(394, 455), 8, 2)
    elif mode == 2:
        for a in [-.74, -.25, .33, .81]:
            limb(N*.5, N-3, a+rand(-.2, .2), rand(360, 426), 6, 2)
    else:
        limb(N*.5, N-2, rand(-.23, .23), 442, 9, 2)
        if not slender:
            limb(N*.5, N-16, pick([-1, 1])*rand(.36, .57), rand(295, 403), 6, 2)

    rng.shuffle(sprouts)
    for x, y, a, spread, value in sprouts:
        if fir:
            stamp(img, pick(leaves), x, y, a, rand(61, 116), rand(47, 105), value)
        else:
            count = 2 if slender else 3
            for j in range(count):
                h = spread*rand(17, 36) * [.94, .9, .95][mode]
                width = h*rand(.37, .84)
                spin = a+rand(-.8, .5)+1.09*(j-(count-1)*.5)
                stamp(img, pick(leaves), x, y, spin, h, width,
                      value*rand(.75, 1.27)*np.array([rand(.88, 1.1), 1, rand(.8, 1.13)]))
    return frame(img)


def frame(img, edge=7):
    # Maintain the stem pivot. Shrinking uniformly also leaves an alpha
    # gutter between neighbouring tiles at oblique angles.
    out = blank()
    out[edge:-edge, edge:-edge] = cv.resize(img, (N-2*edge, N-2*edge), interpolation=cv.INTER_AREA)
    return out


def herb(patches, nettles, kind):
    img = blank()
    height = rand(.48, .83)
    flowers = kind in [8, 9, 10, 11]
    coarse = kind in [2, 3, 13, 15]
    hay = kind in [4, 5, 6, 7, 12]
    if kind in [0, 4, 8, 10, 12, 14]:
        for i in range(3):
            h = rand(127, 213)
            stamp(img, pick(patches), rand(151, 361), 510, rand(-.31, .31), h,
                  h*rand(1.27, 1.89), rand(.71, 1.19))
    lean = rand(-.22, .22)
    for i in range(11):
        x = rand(81, 431)
        H = height*rand(.64, 1.15)*N
        if flowers or coarse:
            H *= .68
        for j in range(rng.randint(12, 28)):
            h = H*rand(.26, 1)
            w = rand(1.6, 5.7)
            top = x+rand(-.35, .35)*h+h*lean
            start = x+rand(-34, 34)
            value = rand(.55, 1.36)
            base = np.array(pick([(139, 147, 60), (110, 138, 49), (178, 161, 84)
                                 if hay or rand(0, 1) < .17 else (110, 126, 56)]))
            if hay and rand(0, 1) < .56:
                base = np.array([168, 153, 88])
            if rand(0, 1) < .14:
                h *= .62
                top += (1 if top > start else -1)*64
            old = (start, 511)
            bend = rand(1.06, 2.5)
            for z in range(1, 6):
                t = z*.2
                pos = (start+(top-start)*t**bend, 511-h*(1.61*t-.61*t*t))
                if not 8 < pos[0] < 504:
                    break
                stroke(img, *old, *pos, base*value*(.52+.61*t), w*(1.21-t))
                old = pos
    if coarse:
        for j in range(7):
            h = rand(163, 428)
            x = rand(100, 409)
            angle = rand(-.46, .46)
            dx = h*sin(angle)
            stroke(img, x, 510, x+dx, 510-h, (108, 133, 64), 4)
            for i in range(11):
                t = .14+.084*i
                w = (1.35-t)*rand(65, 135)
                stamp(img, pick(nettles), x+t*dx, 510-h*t, angle+(-1)**i*rand(.6, 1.7),
                      w, w*.78, rand(.55, 1.07)*(.62+.54*t))
    if hay or flowers or kind == 14:
        for j in range(rng.randint(5, 14)):
            h = rand(226, 462)
            x = rand(95, 417)
            a = lean+rand(-.19, .19)
            xx = min(459, max(52, x+h*sin(a)))
            a = atan2(xx-x, h)
            y = N-h
            stroke(img, x, N, xx, y, (139, 145, 64), rand(1.6, 3))
            if flowers:
                colour = [(246, 242, 208), (230, 216, 166), (244, 197, 48), (168, 135, 179)][kind-8]
                for i in range(rng.randint(4, 9)):
                    px, py = xx+rand(-23, 23), y+rand(-3, 17)
                    stroke(img, xx, y+27, px, py, (121, 133, 56))
                    for _ in range(5):
                        c = tuple(int(v*rand(.81, 1.03)) for v in colour)+(255,)
                        cv.circle(img, (int(px+rand(-5, 5)), int(py+rand(-4, 4))), rng.randint(2, 5), c, -1)
            else:
                for i in range(12):
                    t = i/12
                    u, v = xx-46*sin(a)*t, y+46*cos(a)*t
                    sx = u + (1 if i%2 else -1)*rand(4, 17)*t
                    sy = v-rand(8, 29)
                    stroke(img, u, v, sx, sy, (188, 167, 94), 1)
                    stroke(img, sx, sy, sx+3, sy-6, (205, 178, 104), rand(1, 3))
    return frame(img, 5)


def bleed(a):
    """Propagate real colours into transparent texels for bilinear filtering."""
    mask = a[:, :, 3] > 35
    if not mask.any():
        return a
    _, indices = cv.distanceTransformWithLabels((~mask).astype(np.uint8), cv.DIST_L2, 5,
                                                 labelType=cv.DIST_LABEL_PIXEL)
    a[~mask, :3] = a[mask, :3][indices[~mask]-1]
    return a


def atlas(encode, tiles, size, cutoff=.4):
    """Resample premultiplied, then preserve alpha coverage per cell through the mip chain."""
    side = round(len(tiles)**.5)
    data = np.concatenate([np.concatenate(tiles[j:j+side], axis=1)
                           for j in range(0, len(tiles), side)])
    data = data.astype(np.float32)
    data[:, :, :3] *= data[:, :, 3:4]/255
    levels = []
    coverage = {}
    while size:
        buf = cv.resize(data, (size, size), interpolation=cv.INTER_AREA)
        alpha = buf[:, :, 3]
        buf[:, :, :3] *= 255/np.maximum(1, alpha[:, :, None])
        if size >= side*4:
            n = size//side
            for i in range(side):
                for j in range(side):
                    cell = alpha[i*n:i*n+n, j*n:j*n+n]
                    if not levels:
                        coverage[i, j] = np.mean(cell > 255*cutoff)
                    else:
                        pct = np.quantile(cell, 1.-coverage[i, j])
                        cell *= np.clip(255*cutoff/max(1, pct), .71, 1.8)
        img = np.clip(buf+.5, 0, 255).astype(np.uint8)
        levels.append(encode(bleed(img), 87 if size >= 512 else 94))
        size //= 2
    return levels


def bake(poly, encode, write):
    rng.seed(15089)
    broad = patches(poly, 'shrub_01', '', [(181, 1, 293, 172), (297, 49, 375, 151),
                                          (85, 167, 209, 339), (293, 157, 393, 326)])
    narrow = patches(poly, 'shrub_04', '', [(52, 35, 99, 139), (177, 167, 232, 268),
                                            (95, 265, 143, 392), (156, 282, 205, 395)])
    fronds = patches(poly, 'fir_tree_01', 'twig_', [(73, 8, 187, 137), (271, 7, 406, 160),
                                                    (123, 168, 279, 326), (266, 180, 416, 366)])
    tufts = patches(poly, 'grass_medium_01', '', [(84, 303, 201, 372), (244, 308, 340, 362),
                                                 (6, 362, 79, 419), (82, 367, 214, 419)])
    nettles = patches(poly, 'nettle_plant', '', [(148, 67, 225, 137), (205, 147, 280, 249),
                                                (159, 260, 249, 365), (243, 267, 325, 328)])
    trees = [bough([broad, narrow, broad+narrow, fronds][i//4], i//4) for i in range(16)]
    herbs = [herb(tufts, nettles, i) for i in range(16)]
    from arbor import tree, paint
    models = [tree(i) for i in range(8)]
    elevation = [paint(model, trees, a) for a in (0, pi*.5) for model in models]
    write('cutouts', dict(bough=atlas(encode, trees, 1024), herb=atlas(encode, herbs, 1024),
                          copse=atlas(encode, elevation, 1024), trees=models))
