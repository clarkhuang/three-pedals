import numpy as np
from PIL import Image,ImageDraw,ImageFilter
A='../../assets/'
def find(big,sm):
    B=np.asarray(big.convert('L')).astype('f4');S=np.asarray(sm.convert('L')).astype('f4');best=None
    ref=S[200:300:7,300:1300:13]
    for y in range(0,B.shape[0]-S.shape[0]+1):
        for x in range(0,B.shape[1]-S.shape[1]+1,1):
            e=np.abs(B[y+200:y+300:7,x+300:x+1300:13][::3,::9]-ref[::3,::9]).mean()
            if best is None or e<best[0]:best=(e,x,y)
    return best
for n in 'tg':
    c=Image.open(f'../../reference/builds/images/{n}-000.png').convert('RGB');a=Image.open(f'../../reference/builds/images/{n}-001.png').convert('L');s=Image.open(f'../../reference/builds/images/{n}_side.png').convert('RGB');e,X,Y=find(c,s);print(n,c.size,e,X,Y)
    box=(X-40,Y-10,X+s.width+40,Y+s.height+22);im=c.crop(box);al=a.crop(box);w,h=im.size;W=1000;sz=(W,round(W*h/w))
    o=im.convert('RGBA');o.putalpha(al);o.resize(sz,Image.LANCZOS).save(A+f'side_{n}.webp',quality=86)
    if n=='t':
        k=w/1000;P=lambda q:[(x*k,y*k) for x,y in q]
        x=np.asarray(im).astype('f4')/255;m=Image.new('L',(w,h),255);d=ImageDraw.Draw(m)
        for cx,cy,r in ((246,220,75),(767,220,73)): d.ellipse([(cx-r)*k,(cy-r)*k,(cx+r)*k,(cy+r)*k],fill=0)
        for q in ([(248,84),(265,72),(300,58),(340,47),(385,40),(440,37),(500,42),(540,55),(590,80),(612,108),(575,112),(560,104),(410,102),(395,98),(300,93),(255,90)],
                  [(540,36),(560,42),(620,72),(690,101),(660,107),(606,100),(585,82),(545,50)],[(48,121),(95,117),(154,129),(140,140),(55,138),(46,130)],[(44,196),(99,199),(99,212),(48,210)],[(842,122),(862,119),(900,150),(906,166),(880,160),(850,136)],[(830,162),(868,167),(868,175),(836,173)],[(919,204),(966,199),(968,270),(845,275),(852,256),(922,247)],[(30,205),(48,212),(110,232),(108,250),(30,250)]): d.polygon(P(q),fill=0)
        d.polygon(P([(549,88),(560,80),(590,84),(606,98),(600,107),(575,106),(553,100)]),fill=255)
        m=np.asarray(m.filter(ImageFilter.GaussianBlur(1.2))).astype('f4')/255;L=x@np.array([.3,.59,.11],'f4');m=m*np.clip((x[...,2]-x[...,0]-.015)/.05,0,1)*np.clip((L-.07)/.10,0,1)
        hi=np.clip((L-.60)*2.0,0,1);r=np.stack([np.clip(L*1.15+.06,0,1),hi*.75+L*.05,hi*.75+L*.06],2);y=x*(1-m[...,None])+r*m[...,None]
        o=Image.fromarray((y*255).clip(0,255).astype('u1')).convert('RGBA');o.putalpha(al);o.resize(sz,Image.LANCZOS).save(A+'side_s.webp',quality=86)
v=Image.new('RGB',(1000,1000),(225,222,215))
for i,n in enumerate('tsg'):
    q=Image.open(A+f'side_{n}.webp').convert('RGBA');v.paste(q,(0,i*330),q)
v.save('v.jpg')
