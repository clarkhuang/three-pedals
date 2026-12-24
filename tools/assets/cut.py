import os,sys,numpy as np
from PIL import Image,ImageDraw,ImageFilter
A='../../assets/';o=Image.new('RGB',(1600,1650),(34,38,44));ImageDraw.Draw(o).rectangle([800,0,1600,1650],fill=(236,234,229))
for j,n in enumerate(sys.argv[1:] or 'tsg'):
    x=np.asarray(Image.open(next(q for q in(f'../../reference/satin/{n}_Whiteroom_ext-low-side-left.jpg','../../reference/studio/s_black_low-side-left.jpg' if n=='s' else '',f'../../reference/configurator/{n}_Whiteroom_ext-low-side-left.jpg') if os.path.exists(q))).convert('RGB')).astype('f4');H,W=x.shape[:2];l=x[:,4:40].mean(1);r=x[:,-40:-4].mean(1);t=np.linspace(0,1,W)[None,:,None];bg=l[:,None]*(1-t)+r[:,None]*t
    k=np.clip(np.abs(1-x/bg).max(2),0,1);k=np.where(k<.02,0,k);b=Image.fromarray(((k>.10)*255).astype('u1'));q=b.copy();ImageDraw.floodfill(q,(2,2),128);M=(np.asarray(q)!=128)
    ys=np.where((k>.5).any(1))[0];g=ys.max();M[g-38:]=False
    yy,xx=np.mgrid[0:H,0:W];R={'t':[(495,644,124),(1392,644,127)],'s':[(495,644,124),(1392,644,127)],'g':[(500,644,124),(1396,644,127)]}[n]
    for cx_,cy_,r_ in R: M|=((xx-cx_)**2+(yy-cy_)**2<r_**2)&(yy>g-42)
    m0=Image.fromarray((M*255).astype('u1')).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(3)) # drop specks, stay a pixel inside
    m=np.asarray(m0.filter(ImageFilter.GaussianBlur(.7))).astype('f4')/255
    body=yy<g-38;k=np.where(body&(np.asarray(m0.filter(ImageFilter.MaxFilter(7)))==0),0,k)
    # glass: let the page show through, keep the tint
    w=Image.fromarray(((k<.42)*255).astype('u1'));cx=[(1010,400),(1200,415)];wm=np.zeros((H,W),bool)
    for sx,sy in cx:
        c=w.copy()
        for dx in range(0,60,6):
            if c.getpixel((sx+dx,sy))==255:ImageDraw.floodfill(c,(sx+dx,sy),90);break
        f=np.asarray(c)==90;print(n,sx,f.sum(),np.where(f)[0].min(),np.where(f)[0].max());wm|=f if f.sum()<60000 else False
    gl=np.asarray(Image.fromarray((wm*255).astype('u1')).filter(ImageFilter.GaussianBlur(.8))).astype('f4')/255
    a=np.maximum(m,np.clip(k*1.04,0,1));ag=np.clip(k*1.2+.06,0,1);a=a*(1-gl)+ag*gl;c=np.clip((x-bg*(1-a[...,None]))/np.maximum(a[...,None],.02),0,255)
    im=Image.fromarray(np.dstack([c,a*255]).round().astype('u1'),'RGBA');xs=np.where((M).any(0))[0];y0=np.where(M.any(1))[0].min();box=(xs.min()-45,y0-12,xs.max()+45,g+26);im=im.crop(box);print(n,box,im.size,'g',g)
    im=im.resize((1600,round(im.height*1600/im.width)),Image.LANCZOS);im.save(A+f'side_{n}.webp',quality=90,method=5)
    v=im.resize((790,round(im.height*790/1600)));o.paste(v,(5,j*270+5),v);o.paste(v,(805,j*270+5),v)
    z=im.crop((0,0,800,im.height)).resize((790,round(im.height*790/800)));
    if n!='g':o.paste(z,(5 if n=='t' else 805,830),z)
o.save('v.jpg')
