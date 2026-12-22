# gridv.py out car paint view x0 y0 w h : zoomed crop with a pixel grid, for reading landmarks
import sys
from PIL import Image,ImageDraw,ImageFont
out,car,paint,v,*b=sys.argv[1:];x0,y0,w,h=map(int,b);im=Image.open(f'../../reference/studio/{car}_{paint}_{v}.jpg').crop((x0,y0,x0+w,y0+h));k=1900/w;im=im.resize((1900,int(h*k)),Image.LANCZOS);d=ImageDraw.Draw(im,'RGBA');f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',15)
st=20 if w<=700 else 50
for x in range((x0+st-1)//st*st,x0+w,st):
    m=x%100==0;d.line([((x-x0)*k,0),((x-x0)*k,im.height)],fill=(0,160,255,170 if m else 70));
    if x%(st*2)==0 or st==50:d.text(((x-x0)*k+2,0),str(x),fill=(255,0,120),font=f)
for y in range((y0+st-1)//st*st,y0+h,st):
    m=y%100==0;d.line([(0,(y-y0)*k),(1900,(y-y0)*k)],fill=(0,160,255,170 if m else 70));d.text((0,(y-y0)*k+1),str(y),fill=(255,0,120),font=f)
im.save(out)
