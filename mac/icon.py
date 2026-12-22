# three pedals, drawn: clutch, brake, throttle
import sys
from PIL import Image, ImageDraw, ImageFilter
S = 2048; im = Image.new('RGBA', (S, S)); p = 200; r = 370
g = Image.new('RGB', (1, S)); [g.putpixel((0, y), tuple(int(a + (b - a) * y / S) for a, b in zip((70, 84, 100), (20, 23, 27)))) for y in range(S)]
m = Image.new('L', (S, S)); ImageDraw.Draw(m).rounded_rectangle([p, p, S - p, S - p], r, fill=255)
sh = Image.new('RGBA', (S, S)); sh.paste((0, 0, 0, 110), (0, 24), m); im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(28))); im.paste(g.resize((S, S)), (0, 0), m)
def pedal(x, y, w, h, top, bot, stud):
    k = Image.new('L', (S, S)); ImageDraw.Draw(k).rounded_rectangle([x, y, x + w, y + h], 62, fill=255); a = Image.new('RGBA', (S, S)); a.paste((0, 0, 0, 170), (0, 26), k); im.alpha_composite(a.filter(ImageFilter.GaussianBlur(24)))
    q = Image.new('RGB', (1, h)); [q.putpixel((0, i), tuple(int(c + (d - c) * i / h) for c, d in zip(top, bot))) for i in range(h)]; im.paste(q.resize((w, h)), (x, y), k.crop((x, y, x + w, y + h))); d = ImageDraw.Draw(im); n = max(2, round(h / 150))
    for i in range(n):
        for cx in ((x + w * .3, x + w * .7)):
            cy = y + h * (i + .5) / n; d.ellipse([cx - 34, cy - 34, cx + 34, cy + 34], fill=stud)
al = ((236, 238, 240), (150, 157, 165)); pedal(400, 760, 330, 520, *al, (44, 49, 55)); pedal(859, 760, 330, 520, *al, (44, 49, 55)); pedal(1318, 620, 330, 860, (214, 34, 46), (140, 12, 22), (60, 6, 10))
im.resize((1024, 1024), Image.LANCZOS).save(sys.argv[1] + '/icon.png'); im.resize((1024, 1024), Image.LANCZOS).save(sys.argv[1] + '/icon.icns')
