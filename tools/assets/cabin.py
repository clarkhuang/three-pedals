import numpy as np
from PIL import Image,ImageDraw,ImageFilter,ImageChops
A='../../assets/';W,H=1920,1080
t=Image.open('../../reference/builds/images/t-029.jpg').convert('RGB');s_=Image.open('../../reference/builds/images/s_image_int-front-dashboard_desktop_Oasis.jpg').convert('RGB');g=Image.open('../../reference/builds/images/g-027.jpg').convert('RGB')
def poly(P,blur=0,s=3):
    m=Image.new('L',(W*s//2,H*s//2));ImageDraw.Draw(m).polygon([(x*s/2,y*s/2) for x,y in P],fill=255);m=m.resize((W,H),Image.LANCZOS);return m.filter(ImageFilter.GaussianBlur(blur)) if blur else m
wind=[(404,52),(408,42),(425,34),(600,31),(760,31),(900,24),(1019,12),(1012,40),(1014,66),(1030,88),(1062,94),(1120,88),(1290,84),(1345,79),(1395,58),(1440,40),(1500,36),(1700,64),(1885,78),(1870,96),(1760,176),(1620,276),(1500,349),(1440,336),(1330,322),(1200,314),(1100,316),(1000,318),(900,320),(800,326),(700,336),(650,345),(560,357),(490,374),(476,358),(446,290),(424,190),(409,110)]
mirr=[(1064,96),(1072,88),(1200,82),(1318,83),(1329,92),(1328,112),(1316,150),(1300,161),(1240,164),(1110,158),(1090,152),(1078,138)]
lw=[(-5,-5),(72,-5),(150,95),(235,205),(322,335),(312,372),(312,436),(220,480),(100,535),(-5,590)]
lm=[(-5,322),(40,321),(100,328),(170,350),(214,382),(232,402),(258,432),(252,446),(222,470),(178,492),(150,500),(130,484),(75,512),(40,523),(-5,525)]
rw=[(1925,232),(1880,250),(1820,282),(1745,322),(1735,345),(1732,372),(1800,392),(1925,410)]
rm=[(1925,280),(1870,287),(1800,306),(1760,326),(1742,350),(1738,372),(1800,390),(1925,412)]
fend=[(484,376),(492,360),(530,341),(560,334),(610,329),(640,333),(652,342),(640,350),(560,362)]
hood=[(640,338),(700,330),(800,322),(1000,316),(1200,312),(1330,320),(1450,334),(1500,350),(1440,344),(1200,322),(1000,324),(800,332),(700,342)]
def a(m):return np.asarray(m).astype('f4')/255
glass=np.clip(np.maximum(a(poly(wind))*(1-a(poly(mirr))),np.maximum(a(poly(lw))*(1-a(poly(lm))),a(poly(rw))*(1-a(poly(rm)))))-a(poly(fend)),0,1)
Lt=np.asarray(t.convert('L')).astype('f4');Lg=np.asarray(g.convert('L')).astype('f4')
near=np.asarray(Image.fromarray((glass*255).astype('u1')).filter(ImageFilter.MaxFilter(31))).astype('f4')/255
ex=((Lt>104)&(Lg>112)&(near>.5)).astype('u1')*255;ex=np.asarray(Image.fromarray(ex).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1))).astype('f4')/255
keep=a(poly(mirr,2))+a(poly([(-5,335),(60,335),(110,350),(100,470),(-5,520)],2))+a(poly([(1890,290),(1925,285),(1925,412),(1880,400)],2));glass=np.clip(np.maximum(glass,ex*(1-np.clip(keep,0,1))),0,1);glass[700:]=0;glass[395:,330:1600]=0
paint=np.clip(a(poly(fend,1))+a(poly([(-5,322),(40,321),(100,328),(170,350),(214,382),(232,402),(60,395),(66,350),(30,335),(-5,336)],1))+a(poly([(1925,280),(1870,287),(1800,306),(1760,326),(1742,350),(1738,360),(1890,372),(1895,310),(1925,290)],1)),0,1)
# wheel
cx,cy=780,568
def ell(rx,ry,dx=0,dy=0):
    s=2;m=Image.new('L',(W*s,H*s));ImageDraw.Draw(m).ellipse([(cx+dx-rx)*s,(cy+dy-ry)*s,(cx+dx+rx)*s,(cy+dy+ry)*s],fill=255);return a(m.resize((W,H),Image.LANCZOS))
rim=ell(225.5,219,-1,0)*(1-ell(178,170,1,-4))
hub=[(597,549),(610,540),(700,535),(722,512),(752,503),(815,503),(842,512),(866,535),(955,528),(970,545),(968,580),(905,600),(916,640),(906,658),(888,660),(872,650),(842,672),(836,700),(838,770),(822,782),(748,782),(752,740),(752,672),(720,650),(700,612),(604,612),(596,585)]
wh=np.clip(rim+a(poly(hub)),0,1)
def inpaint(im,mask,it=900):
    # coarse-to-fine diffusion fill
    x=np.asarray(im).astype('f4');out=None
    for s in (32,16,8,4,2,1):
        w,h=W//s,H//s;m=np.asarray(Image.fromarray((mask*255).astype('u1')).resize((w,h),Image.BOX)).astype('f4')[...,None]/255;k=(m>.02);v=np.asarray(im.resize((w,h),Image.BOX)).astype('f4')
        c=v.copy() if out is None else np.where(k,np.asarray(Image.fromarray(np.clip(out,0,255).astype('u1')).resize((w,h),Image.BILINEAR)).astype('f4'),v)
        if out is None:c=np.where(k,(v*(~k)).sum((0,1))/(~k).sum((0,1)),v)
        for _ in range(60 if s>2 else 14):
            p=np.pad(c,((1,1),(1,1),(0,0)),mode='edge');q=(p[:-2,1:-1]+p[2:,1:-1]+p[1:-1,:-2]+p[1:-1,2:])/4;c=np.where(k,q,v)
        out=c
    return out
for nm,im in (('s',s_),):
    x=np.asarray(im).astype('f4');box=np.zeros((H,W),'f4');
    m2=np.asarray(Image.fromarray((wh*255).astype('u1')).filter(ImageFilter.MaxFilter(9))).astype('f4')/255
    base=inpaint(im,np.clip(m2,0,1));base=np.where((m2>.02)[...,None],base*.82,base)
    # darken the hidden footwell and binnacle so nothing pale shows through the spokes
    alpha=1-glass;rgba=np.dstack([np.clip(base,0,255),alpha*255]).astype('u1');rgba[alpha<.003,:3]=20
    Image.fromarray(rgba,'RGBA').save(A+f'cabin_{nm}.webp',quality=86,method=5)
    b=(cx-240,cy-240,cx+240,cy+240);w=np.dstack([x,wh*255]).astype('u1');wi=Image.fromarray(w,'RGBA').crop(b);wi.save(A+f'wheel_{nm}.webp',quality=90,method=5)
0 and Image.fromarray((np.dstack([paint,a(poly(mirr)),a(poly([(-5,345),(48,352),(60,392),(66,430),(50,490),(-5,510)],1))])*255).astype('u1')).resize((960,540),Image.LANCZOS).save(A+'cabin_mask.png')
bg=Image.new('RGBA',(W,H),(90,170,90,255));o=Image.new('RGB',(1920,1080))
for i,nm in enumerate('ts'):
    c=bg.copy();c.alpha_composite(Image.open(A+f'cabin_{nm}.webp').convert('RGBA'));o.paste(c.convert('RGB').resize((960,540)),(i*960,0));w=Image.open(A+f'wheel_{nm}.webp').convert('RGBA').rotate(35);c.alpha_composite(w,(cx-240,cy-240));o.paste(c.convert('RGB').resize((960,540)),(i*960,540))
o.save('cab.jpg',quality=92)
