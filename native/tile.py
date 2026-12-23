# python3 native/tile.py out.jpg name... : pictures from dev/out/n two to a row, each with its name
import sys
from PIL import Image, ImageDraw
d='dev/out/n/'; import os; F=lambda n: n if "/" in n else d+n+".png"; I=[(n,Image.open(F(n)).convert("RGB") if os.path.exists(F(n)) else Image.new("RGB",(960,540),(60,0,0))) for n in sys.argv[2:]]; w,h=960,540; o=Image.new('RGB',(w*2,h*((len(I)+1)//2)))
import os
for i,(n,p) in enumerate(I): o.paste(p.resize((w,h),Image.LANCZOS),(i%2*w,i//2*h)); ImageDraw.Draw(o).text((i%2*w+8,i//2*h+6),n.split('/')[-1],fill=(255,255,0),font_size=22)
o.save(d+sys.argv[1],quality=90)
