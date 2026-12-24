# Both app icons from one square, opaque picture: python3 icons/make.py <artwork.png>   (needs Pillow, and a Mac for iconutil)
# iOS gets the whole square, because the phone rounds the corners. The Mac icon sits in Apple's grid: an 824-point rounded square on a 1024 canvas, with a soft shadow.
# Every size is one Lanczos step from the original pixels. The picture is never cropped or stretched.
import struct, subprocess, sys, tempfile
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
R = Path(__file__).resolve().parent.parent; art = Image.open(sys.argv[1]).convert('RGB'); n = art.width; assert art.size == (n, n), 'the artwork must be square'
art.resize((1024, 1024), Image.LANCZOS).save(R / 'native/ios/Assets.xcassets/AppIcon.appiconset/icon.png', optimize=True)
S = round(n * 1024 / 824); p = (S - n) // 2; k = 4; m = Image.new('L', (n * k, n * k)); ImageDraw.Draw(m).rounded_rectangle((0, 0, n * k - 1, n * k - 1), round(n * k * 185 / 824), fill=255); m = m.resize((n, n), Image.LANCZOS)
im = Image.new('RGBA', (S, S)); im.paste((0, 0, 0, 77), (p, p + round(S * 12 / 1024)), m); im = im.filter(ImageFilter.GaussianBlur(S * 14 / 1024)); a = art.convert('RGBA'); a.putalpha(m); im.alpha_composite(a, (p, p))
with tempfile.TemporaryDirectory() as t:
    s = Path(t) / 'icon.iconset'; s.mkdir(); by = {}  # no 512: macOS halves the 1024 for it, and with a stored copy the file is over 1 MB
    for px, f in ((16, '16x16'), (32, '16x16@2x'), (64, '32x32@2x'), (128, '128x128'), (256, '128x128@2x'), (1024, '512x512@2x')): im.resize((px, px), Image.LANCZOS).save(s / f'icon_{f}.png', optimize=True); by[px] = (s / f'icon_{f}.png').read_bytes()
    subprocess.run(['iconutil', '-c', 'icns', s, '-o', s / 'a.icns'], check=True); d = (s / 'a.icns').read_bytes(); out = b''; i = 8
    while i < len(d):  # iconutil packs its PNGs loosely, so put the tight ones back
        k, l = struct.unpack('>4sI', d[i:i + 8]); b = d[i + 8:i + l]; i += l
        if b[:4] == b'\x89PNG': b = by[struct.unpack('>I', b[16:20])[0]]
        if k != b'info': out += struct.pack('>4sI', k, len(b) + 8) + b
    (R / 'native/mac/icon.icns').write_bytes(struct.pack('>4sI', b'icns', len(out) + 8) + out)
