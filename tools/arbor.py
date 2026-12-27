"""Small forked tree skeletons. Bake the two distant elevations of each
tree from exactly the same stems, crown sprigs and albedo as the near mesh."""
import math
from math import cos, sin, pi
from random import Random

import cv2 as cv
import numpy as np

Y = np.array([0, 1., 0])
SIZE = 512
EXTENT = 12.


def axis(a):
    return np.array([sin(a), 0, cos(a)])


def norm(v):
    return v/max(np.linalg.norm(v), 1.e-6)


def tree(index):
    rng = Random(index*217+70)
    rand = rng.uniform
    column = index in (4, 5)
    ash = index in (2, 3)
    fir = index >= 6
    stems, clusters = [], []

    def sprig(cell, start, growth, width, rotation, value):
        across = norm(np.cross(growth, axis(rotation)+Y*rand(-.7, .7)))
        clusters.append([cell, *start, *(across*width), *growth, value])

    a = rand(-pi, pi)
    leaning = axis(a)*rand(.025, .127)*(.42 if fir or column else 1)
    trunk = []
    # The basal flare is seated slightly below the terrain.
    for i, y in enumerate([-.24, .17, .84, 1.98, 2.77, 3.36, 4.1, 4.82, 5.6, 6.59, 7.53, 8.74]):
        r = [.51, .367, .29, .267, .247, .23, .205, .184, .156, .13, .093, .026][i]
        factor = .76 if column or fir else 1
        p = y*Y+y*leaning+axis(i*2.12)*rand(0, .057)*y*(.16 if fir else .56)
        trunk.append([*p, r*factor])
    stems.append(trunk)
    a0 = a+rand(.4, 2)
    if fir:
        for j in range(13):
            height = (j/12.)**1.06
            y = 1.18+height*7.53+rand(-.1, .1)
            base = Y*y+leaning*y
            radius = (1.96 if index == 6 else 2.31)*(1.02-height*.78)
            for i in range(7):
                az = a0 + j*1.29+i*.898+rand(-.27, .27)
                radial = axis(az)
                tip = base+radial*radius*rand(.75, 1.1)+Y*rand(-.65, .49)
                length = tip-base
                for n in range(2):
                    spin = az+(n-.5)*1.64
                    sprig(12+rng.randrange(4), base, length+axis(spin)*.46+Y*rand(-.17, .18),
                          .97+radius*.67, spin, rand(.69, 1.09))
        for i in range(7):
            sprig(12+rng.randrange(4), np.array(trunk[-1][:3])-.4*Y, Y*rand(1.38, 1.93)+axis(i)*.27, .94, i*1.29, 1.)
    else:
        branches = 12 if ash or column else 11
        for j in range(branches):
            u = j/(branches-1)
            h = min(10, int(3.5+6.7*u+rand(-.14, .66))+(1 if ash else 0))
            p = np.array(trunk[h][:3])
            az = a0+j*2.39996+rand(-.41, .41)
            direction = axis(az)
            width = [3.33, 3.21, 2.81, 3.17, 1.32, 1.44][index]
            radius = width*rand(.78, 1.18)*(1-.53*u**2)
            level = 4.26+u*3.99+rand(-.48, .38) + (.57 if ash else 0)
            end = leaning*level+direction*radius+Y*level
            end[1] = max(end[1], p[1]+.41)
            bend = [(p, .14*(1.-u*.61))]
            for k in range(1, 5):
                t = k/4
                wobble = rand(-.52, .52)*(1.-.7*u)
                q = p+(end-p)*t+axis(az+pi*.5)*wobble
                q += Y*(rand(-.31, .36)+.45*sin(t*pi))
                if column:
                    q[1] += .29
                bend.append((q, .13*(1.-u*.56)*(1.-.9*t)))
            stems.append([[*q, r] for q, r in bend])
            for k in [1, 2, 3, 4]:
                stem = bend[k][0]
                for n in range(3 if k in (2, 3) else 2):
                    spin = az+n*1.92+rand(-1.12, .41)-.26
                    up = rand(.25, 1.53) if k<4 else rand(-.69, 1.21)
                    length = rand(1.79, 2.68)
                    if column:
                        up = rand(1.37, 3.86)
                        length *= .81
                    if u > .74:
                        up = max(.66, up)
                        length *= .9
                    tilt = norm(Y*up+axis(spin)*rand(.47, 1.13)+direction*.46)
                    v = tilt*length
                    v[1] = min(v[1], 10.68-stem[1])
                    cell = rng.randrange(4)
                    if ash and rng.random() < .44:
                        cell += 4
                    elif column or (not ash and k != 4 and rng.random()<.31):
                        cell += 8
                    w = length*rand(.77, 1.17)
                    bright = rand(.63, 1.09) if k<3 else rand(.82, 1.18)
                    sprig(cell, stem, v, w, spin+rand(.13, 2.78), bright)
        for j in range(12):
            p = np.array(trunk[-2][:3])
            growth = norm(Y*rand(.6, 2.2)+axis(j*2.4)*.53)*rand(1.96, 3.1)
            sprig(8+rng.randrange(4), p, growth, rand(1.77, 2.51), 1.48*j, rand(.74, 1.11))

    def pack(row):
        return [round(float(x), 3) for x in row]
    return {'stems': [[pack(row) for row in line] for line in stems],
            'sprigs': [[int(row[0]), *pack(row[1:])] for row in clusters]}


def paint(model, patches, spin):
    img = np.zeros((SIZE, SIZE, 4), np.uint8)
    scale = SIZE/EXTENT
    matrix = np.array([[cos(spin), 0, -sin(spin)], [0, -1, 0]])*scale
    offset = np.array([SIZE*.5, SIZE*.974])

    def uv(pt):
        return matrix @ pt + offset

    for branch in model['stems']:
        for i, (x, y, z, r) in enumerate(branch[1:]):
            q = branch[i]
            a, b = uv(q[:3]), uv([x, y, z])
            cv.line(img, tuple(a.astype(int)), tuple(b.astype(int)),
                    (65, 60, 47, 255), max(1, round(scale*(r+q[3]))))

    for cell, *row in sorted(model['sprigs'], key=lambda a: np.dot(a[1:4], axis(spin))):
        p, u, v = np.array(row[:9]).reshape(3, 3)
        corners = np.array([uv(p-u*.5+v), uv(p+u*.5+v), uv(p-u*.5), uv(p+u*.5)])
        l, t = np.maximum(0, np.floor(corners.min(axis=0))).astype(int)
        r, b = np.minimum(SIZE, np.ceil(corners.max(axis=0))).astype(int)
        if l >= r or t >= b:
            continue
        m = cv.getAffineTransform(np.float32([[0, 0], [SIZE, 0], [0, SIZE]]),
                                  np.float32(corners[:3]-[l, t]))
        patch = cv.warpAffine(patches[cell], m, (r-l, b-t))
        # Model light loss towards the stem and the centre of the crown.
        keep = patch[:, :, 3] > 100
        centre = p+v*.5
        exposed = np.linalg.norm((centre - [0, 6.65, 0])*[1, .55, 1])
        gain = (.65+min(1., exposed*.28)*.35) * math.sqrt(row[-1])
        pixels = patch[keep]
        pixels[:, :3] = np.clip(pixels[:, :3]*gain, 0, 255)
        pixels[:, 3] = 255
        img[t:b, l:r][keep] = pixels
    return img
