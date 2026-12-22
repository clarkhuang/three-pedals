# The first icon's iOS copy: the Mac icon without its margin and rounded corners, which iOS adds itself: python3 icons/pedals/ios.py (needs Pillow)
from pathlib import Path
from PIL import Image
R = Path(__file__).parent; S = 1024; m = Image.open(R / 'icon.icns').convert('RGBA').resize((S, S)); m = m.crop((101, 101, S - 101, S - 101)).resize((S, S), Image.LANCZOS)
g = Image.new('RGB', (1, S)); [g.putpixel((0, y), tuple(int(a + (b - a) * y / S) for a, b in zip((65, 78, 93), (25, 29, 34)))) for y in range(S)]
g = g.resize((S, S)); g.paste(m, (0, 0), m.getchannel('A').point(lambda a: 255 * (a > 250)))  # solid part only: the Mac icon's soft shadow would show in the corners
g.save(R / 'ios.png')
