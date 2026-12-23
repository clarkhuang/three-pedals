# python3 native/raw.py name x,y[,label] ... : true light at points of a picture taken with raw=2 (native/try.sh), to set beside the same points in another renderer
import sys; from PIL import Image
i = Image.open(f'dev/out/n/{sys.argv[1]}.png').convert('RGB').resize((960, 540)); lin = lambda v: v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
for a in sys.argv[2:]:
    x, y, *l = a.split(','); x, y = int(x), int(y); d = list(i.crop((x, y - 4, x + 8, y + 4)).get_flattened_data()); print(f'{(l or [a])[0]:8}', *[f'{2 * lin(sum(p[k] for p in d) / len(d) / 255) ** 2.2:.4f}' for k in range(3)])
