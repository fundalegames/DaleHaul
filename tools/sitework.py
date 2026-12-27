"""Window joinery, curtained interiors, door panels and road furniture."""
import numpy as np
from PIL import Image, ImageDraw, ImageFont


def bake(assets, encode, write):
    rng = np.random.default_rng(873)
    canvas = Image.new('RGBA', (1024, 1024), (60, 57, 54, 255))
    pen = ImageDraw.Draw(canvas)
    # Alpha doubles as a glass mask. Keep it nonzero for WebP's RGB padding.
    white, cream = (228, 226, 211), (182, 181, 173)
    black, rubber, inside = (19, 22, 23), (49, 45, 41), (33, 33, 31)
    metal = (192, 186, 162)

    def inset(x, y, w, h, c, depth=3):
        for i in range(depth+1):
            u, v, r, b = x+i, y+i, x+w-i, y+h-i
            m = i/depth
            bright = tuple(int(min(255, t*(.64+m*.54))) for t in c)
            dark = tuple(int(t*(.45+m*.42)) for t in c)
            pen.rectangle((u, v, r, b), c)
            pen.line([(u, b), (u, v), (r, v)], bright)
            pen.line([(r, v), (r, b), (u, b)], dark)

    # Two sash, two casement and four smaller divided lights.
    y, x = np.mgrid[:256, :256]
    for k in range(8):
        a, b = k % 4 * 256, k // 4 * 256
        pen.rectangle((a, b, a+255, b+255), rubber)
        frame = [white, white, cream, (179, 185, 166)][k % 4]
        inset(a+2, b+3, 251, 250, frame, 5)
        # Soft inner jamb darkening, folds and slatted blinds behind the frame.
        lum = np.full((256, 256), 26., dtype=np.float32)
        if k % 3 == 2:
            stop = rng.integers(99, 232)
            lum += (y < stop)*(63+11*np.sin(y*.73))
            lum += 24*(y > 218)
        else:
            draw = rng.integers(37, 98)
            pleat = 47+24*np.sin(x*.31+y*.024)+12*np.cos(x*.73-y*.031)
            lum += (np.minimum(x, 255-x) < draw+10*np.sin(y*.021))*pleat
            lum += np.exp(-((y-131)**2/109))*18
        lum *= np.clip((y-5)/39, .46, 1.)
        lum += rng.normal(0, 3, lum.shape)
        rgba = np.zeros((256, 256, 4), dtype=np.uint8)
        rgba[:, :, :3] = np.clip(lum[:, :, None]*[.98, .98, .88]+[2, 6, 9], 0, 255)
        rgba[:, :, 3] = 51 if k in (1, 6) else 85
        canvas.paste(Image.fromarray(rgba[17:239, 16:240]), (a+16, b+17))
        pen.rectangle((a+14, b+15, a+241, b+240), outline=inside, width=3)
        xm = [128] if k in (1, 3, 6) else [83, 172] if k in (4, 7) else []
        ym = [84, 157] if k in (3, 7) else [123] if k in (0, 4, 5) else [75]
        for u in xm:
            pen.rectangle((a+u-6, b+14, a+u+7, b+240), rubber)
            inset(a+u-5, b+9, 10, 236, frame, 2)
        for v in ym:
            pen.rectangle((a+14, b+v-6, a+240, b+v+9), rubber)
            inset(a+9, b+v-5, 236, 11, frame, 2)
        if k in (0, 5):
            for u in (92, 165):
                for v in (60, 181):
                    inset(a+u-3, b+v-45, 6, 108, frame, 2)
        pen.rectangle((a+6, b+241, a+250, b+246), white)

    for k, paint in enumerate(((25, 62, 63), (86, 94, 73), (121, 45, 29), (42, 57, 73))):
        x, y = k*128, 512
        pen.rectangle((x, y, x+127, y+255), rubber)
        inset(x+2, y+3, 122, 249, white, 4)
        pen.rectangle((x+10, y+8, x+117, y+253), black)
        inset(x+12, y+11, 103, 239, paint, 3)
        for u in (x+23, x+69):
            for v in (y+23, y+140):
                inset(u, v, 36, 95, tuple(round(t*1.31) for t in paint), 5)
                if v < y+100:
                    pen.rectangle((u+4, v+4, u+32, v+90), (52, 62, 64, 67))
                    for j in (28, 57):
                        inset(u+3, v+j, 29, 6, paint, 2)
        inset(x+40, y+124, 48, 8, metal, 2)
        pen.rectangle((x+104, y+123, x+109, y+146), metal)
        pen.ellipse((x+99, y+123, x+110, y+133), metal)

    def text(text, area, fill, font='Ubuntu-B'):
        x, y, w, h = area
        typ = ImageFont.truetype(str(assets/(font+'.ttf')), 226)
        mask = Image.new('L', (int(typ.getlength(text)+80), 300))
        ImageDraw.Draw(mask).text((26, 0), text, font=typ, fill=255)
        mask = mask.crop(mask.getbbox()).resize((w, h), Image.Resampling.LANCZOS)
        canvas.paste(fill, (x, y, x+w, y+h), mask)

    # Retroreflective speed roundels, triangular Give Way sign and chevrons.
    red, reflective = (199, 30, 32), (232, 232, 218)
    for k, v in enumerate(('35', '40', '45', '50', '55', '60')):
        x = 2+k*136
        pen.rectangle((x, 782, x+133, 914), red)
        pen.ellipse((x+11, 793, x+120, 902), reflective)
        text(v, (x+23, 818, 87, 59), black)
    pen.rectangle((512, 512, 767, 767), red)
    pen.polygon(((553, 552), (727, 552), (640, 710)), reflective)
    text('GIVE', (587, 561, 106, 31), black)
    text('WAY', (602, 601, 76, 28), black)
    pen.rectangle((768, 512, 1023, 766), black)
    pen.polygon(((790, 533), (909, 533), (1009, 639), (909, 746),
                 (790, 746), (891, 639)), reflective)
    # Small white and yellow registration plates.
    for j, label in enumerate(('DG13 ZHR', 'HA19 HUL', 'BD67 EYE')):
        for k, color in enumerate((reflective, (238, 173, 36))):
            x, y = 5+j*335, 919+k*53
            pen.rectangle((x, y, x+324, y+50), color)
            text(label, (x+21, y+4, 280, 41), black)
    img = np.array(canvas, np.float32)
    img[:, :, :3] += rng.normal(0, 2, (1024, 1024, 1))
    write('joinery', {'fixtures': encode(img, 95)})
