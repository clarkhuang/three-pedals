import numpy as np
from PIL import Image,ImageDraw
# rim ellipse in full image: centre, half axes (from the crop at 0.914 scale)
f=700/640;E={'t':(690+293*f,180+344*f,266*f,300*f),'s':(690+295*f,180+344*f,270*f,300*f),'g':(690+290*f,180+344*f,262*f,300*f)}
o=Image.new('RGB',(1980,1560));d=ImageDraw.Draw(o)
for i,n in enumerate('tsg'):
    x=np.asarray(Image.open(f'../../reference/configurator/{n}_Whiteroom_ext-low-front-left-wheel.jpg').convert('RGB')).astype('f4');cx,cy,a,b=E[n]
    yy,xx=np.mgrid[0:660,0:660];u=(xx-330)/310;v=(yy-330)/310;X=np.clip((cx+u*a).round(),0,1919).astype(int);Y=np.clip((cy+v*b).round(),0,1079).astype(int);im=x[Y,X]
    if n=='g':im=np.clip(im*2.6,0,255)
    o.paste(Image.fromarray(im.astype('u1')),(660*i,0));d.ellipse([660*i+20,20,660*i+640,640],outline=(0,255,0))
    H=290;W=1980;th=np.linspace(0,2*np.pi,W,endpoint=False)[None];r=np.linspace(1.02,.1,H)[:,None];X=np.clip((cx+np.sin(th)*r*a).round(),0,1919).astype(int);Y=np.clip((cy-np.cos(th)*r*b).round(),0,1079).astype(int);p=x[Y,X]
    if n=='g':p=np.clip(p*2.6,0,255)
    o.paste(Image.fromarray(p.astype('u1')),(0,665+298*i))
    for k in range(36):d.line([(k*55,665+298*i),(k*55,665+298*i+(18 if k%6 else 40))],fill=(255,255,0))
    for q in (1,.75,.5,.25):d.line([(0,665+298*i+(1.02-q)/.92*H),(14,665+298*i+(1.02-q)/.92*H)],fill=(0,255,255),width=2)
o.save('v.jpg',quality=92)
