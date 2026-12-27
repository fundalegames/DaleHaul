"""Charman Haulage signwriting, panel joins and weathering in local UV space."""
import cv2 as cv
import numpy as np
from PIL import Image, ImageFont, ImageDraw

W = 2048
RED = (219, 60, 24)
ORANGE = (248, 136, 27)
NAVY = (19, 35, 51)
WHITE = (237, 236, 228)
YELLOW = (248, 194, 35)
BLACK = (10, 15, 18)


def bake(assets, noise, encode, write):
    rng = np.random.default_rng(6683)
    image = Image.new('RGB', (W, W), WHITE)
    pen = ImageDraw.Draw(image)

    def word(text, x, y, width, height, fill, font='Ubuntu-BI', tracking=0):
        f = ImageFont.truetype(str(assets/(font+'.ttf')), 228)
        mask = Image.new('L', (int(f.getlength(text)+len(text)*tracking+120), 360))
        d = ImageDraw.Draw(mask)
        at = 44
        for c in text:
            d.text((at, 0), c, font=f, fill=255)
            at += f.getlength(c)+tracking
        mask = mask.crop(mask.getbbox()).resize((width, height), Image.Resampling.LANCZOS)
        image.paste(fill, (x, y, x+width, y+height), mask)

    def box(rect, fill):
        pen.rectangle(rect, fill)

    def strip(x, y, width, height, flip=False):
        # Diagonal retroreflective sections mirrored about the lorry centre.
        buf = Image.new('RGB', (width, height), (238, 184, 37))
        for pos in range(-height*2, width, height*2):
            ImageDraw.Draw(buf).polygon([(pos, height), (pos+height, 0),
                                         (pos+height*2, 0), (pos+height, height)], (205, 32, 22))
        if flip:
            buf = buf.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        image.paste(buf, (x, y))

    # Side. Carry the two colours and italic of the original Dale lettering.
    pen.polygon([(0, 724), (1621, 724), (2048, 363), (2048, 900), (0, 900)], RED)
    pen.polygon([(0, 701), (1616, 701), (2048, 338), (2048, 268),
                 (1594, 661), (0, 661)], ORANGE)
    for j in range(2):
        x = 196+j*99
        pen.polygon([(x, 172), (x+77, 172), (x+149, 308), (x+11, 440),
                     (x-66, 440), (x+67, 307)], ORANGE if j == 0 else RED)
    word('DALE', 423, 139, 1083, 313, NAVY)
    word('HAULAGE', 402, 491, 1047, 96, RED, tracking=92)
    word('CHARMAN', 107, 769, 216, 40, WHITE, tracking=21)
    for x in range(38, 2020, 156):
        box((x, 823, x+129, 837), (243, 215, 134))
    for x in range(34, 2040, 365):
        box((x, 14, x+1, 842), (194, 194, 188))
        box((x+2, 14, x+4, 842), WHITE)

    # Twin rear doors. The centre seal runs through the space between words.
    box((0, 896, 1023, 2047), WHITE)
    box((12, 921, 1011, 938), (191, 34, 19))
    for x in (15, 986):
        box((x, 925, x+19, 2034), (193, 30, 15))
    word('DALE', 179, 1165, 315, 141, NAVY)
    word('HAUL', 530, 1165, 311, 141, RED)
    word('CHARMAN', 265, 1370, 185, 31, NAVY, 'Ubuntu-B', tracking=14)
    word('HAULAGE', 569, 1370, 188, 31, NAVY, 'Ubuntu-B', tracking=14)
    box((164, 1336, 852, 1348), ORANGE)
    box((164, 1321, 852, 1335), RED)
    # Service notices, small hinge recesses, dirt behind locking bars.
    for x in (125, 898):
        for y in (972, 1268, 1583, 1982):
            box((x-17, y-14, x+17, y+18), (125, 126, 122))
    for x in (72, 550):
        box((x, 1898, x+400, 2025), (64, 64, 62))
        strip(x+6, 1905, 388, 113, x>500)
    box((203, 1559, 344, 1701), YELLOW)
    pen.polygon([(274, 1561), (239, 1621), (309, 1621)], (194, 43, 27))
    pen.polygon([(274, 1575), (250, 1615), (298, 1615)], WHITE)
    word('!', 271, 1587, 7, 23, BLACK, 'Ubuntu-B')
    word('CAUTION', 212, 1628, 121, 23, BLACK, 'Ubuntu-B')
    word('Blind spot', 219, 1663, 111, 23, BLACK, 'Ubuntu-B')
    word('26T', 735, 1650, 84, 43, NAVY, 'Ubuntu-B')
    word('DH 020', 729, 1704, 96, 26, NAVY, 'UbuntuMono-B')

    # Bonded translucent roof, rectangular perimeter and drainage channels.
    box((1024, 896, 1463, 2047), (221, 222, 213))
    for y in range(961, 2020, 139):
        box((1034, y-4, 1453, y+4), (210, 211, 202))
        box((1034, y, 1453, y+1), (202, 203, 192))
        box((1034, y+5, 1453, y+5), (230, 230, 222))
    for x in (1033, 1050, 1434, 1451):
        box((x, 896, x+3, 2047), (185, 185, 178))
    for x in (1042, 1444):
        for y in range(920, 2034, 31):
            pen.ellipse((x, y, x+2, y+2), (131, 130, 121))

    # Auxiliary UV islands used by bumper, grilles and badges.
    for y, colour in [(930, YELLOW), (1079, WHITE)]:
        box((1486, y, 2035, y+118), BLACK)
        box((1491, y+5, 2030, y+113), colour)
        word('DA20 FDG', 1524, y+17, 473, 83, BLACK, 'Ubuntu-B')
    box((1486, 1233, 2035, 1340), (26, 31, 34))
    word('CHARMAN', 1501, 1243, 519, 84, (217, 217, 206), tracking=12)
    for i in range(11):
        box((1486, 1395+i*23, 2035, 1410+i*23), (25, 31, 36))
        box((1486, 1411+i*23, 2035, 1418+i*23), BLACK)
    strip(1486, 1694, 550, 93)
    # Camera cover and running-light lens ribs.
    for j, tint in enumerate([(188, 28, 19), (248, 145, 39), (209, 212, 207)]):
        x = 1482+j*188
        box((x, 1828, x+175, 2017), (30, 31, 32))
        for i in range(3, 175):
            f = .91+.09*np.sin(i*1.7)+.16*np.sin(i*.22)
            shade = tuple(min(255, int(k*f)) for k in tint)
            pen.line([(x+i, 1834), (x+i, 2011)], shade)
        for y in range(1839, 2010, 7):
            pen.line([(x+4, y), (x+173, y)], tuple(int(k*.74) for k in tint))
    img = np.array(image).astype(np.float32)
    y, x = np.ogrid[:W, :W]
    fleck = rng.standard_normal((W, W), dtype=np.float32)
    vertical = cv.resize(rng.random((26, W), dtype=np.float32), (W, W), interpolation=cv.INTER_CUBIC)
    dirt = noise(W, [(9, 1), (43, .8), (160, .43), (580, .38)], 586)
    dirt = np.clip(.35+.22*dirt+.27*vertical+.11*fleck, 0, 1.)
    # Spray along the sill, runoff at the joints. Keep clean areas between.
    tail = (x<1024) & (y>=896)
    roof = (x>=1024) & (x<1464) & (y>=896)
    silt = np.where(y<896, .39*(y/896)**7 + .06, .035)
    silt = np.where(tail, .055+.58*(np.maximum(0, y-899)/1150)**6, silt)
    for seam in [20, 125, 505, 518, 898, 1004]:
        silt += tail*.33*np.exp(-abs(x-seam)/17.)
    silt = np.where(roof, .148+.49*np.exp(-np.abs(np.abs(x-1243)-197)/14.), silt)
    img = img*(1-(dirt*silt)[:, :, None]*[.79, .84, .91])
    img += fleck[:, :, None]*1.53
    write('signwriting', {'coach': encode(img, 95)})
