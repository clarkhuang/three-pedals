# Satin film on Porsche's gloss pictures, and the S from Vanadium to Ice Grey: python3 satin.py t s g -> reference/satin/*.jpg, which photos.py and cut.py prefer. Same cameras as reference/studio, so white minus black there says which pixels are paint.
import sys,os,glob,numpy as np
from PIL import Image
def G(q,s): # gaussian blur; wide ones run on a smaller copy
    k=max(1,int(s/6));h,w=q.shape
    if k>1: p=np.pad(q,((0,-h%k),(0,-w%k)),mode='edge');t=G(p.reshape(p.shape[0]//k,k,-1,k).mean((1,3)),s/k);return np.asarray(Image.fromarray(t).resize((p.shape[1],p.shape[0]),Image.BICUBIC))[:h,:w]
    r=int(4*s+.5);g=np.exp(-.5*(np.arange(-r,r+1)/s)**2).astype('f4');g/=g.sum();q=q.astype('f4')
    for ax in(0,1): p=np.pad(q,[(r,r) if i==ax else(0,0) for i in(0,1)],mode='symmetric');q=sum(p[(slice(None),)*ax+(slice(i,i+q.shape[ax]),)]*c for i,c in enumerate(g))
    return q
ICE=np.array([1.93,1.86,1.77],'f4') # Vanadium to Ice Grey under Porsche's lights, matched by eye to the PAINTS entry in js/carbody.js
R='../../reference/';os.makedirs(R+'satin',exist_ok=True)
lin=lambda p:(lambda x:np.where(x<.04045,x/12.92,((x+.055)/1.055)**2.4))(np.asarray(Image.open(p).convert('RGB')).astype('f4')/255)
srgb=lambda x:np.where(x<.0031308,x*12.92,1.055*np.clip(x,1e-6,1)**(1/2.4)-.055)
st=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
for n in sys.argv[1:]:
    for p in sorted(glob.glob(R+f'configurator/{n}_*_ext-*.jpg')):
        v=p.split('_ext-')[1][:-4];w,b=(R+f'studio/{n}_{c}_{v}.jpg' for c in('white','black'))
        if 'Whiteroom' in p and v!='low-side-left': continue
        x=lin(p);W=lin(w).mean(-1);B=lin(b).mean(-1);d=np.clip(W-B,0,1);m=G(st(.13,.32,d/np.maximum(W,.02))*st(.004,.02,d),.8) # paint
        def soft(a,s): k=G(m,s)+1e-4;return np.stack([G(a[...,i]*m,s)/k for i in range(3)],-1) if a.ndim==3 else G(a*m,s)/k
        s=x.shape[1]/1920;y=.75*soft(x,20*s)+.25*soft(x,60*s);c=np.clip(d/np.maximum(soft(d,10*s),.01),.25,1.25) # reflections spread wide, creases and gaps kept
        g,hz=(.60,.008) if n=='t' else (.90,.016);haze=hz*np.clip(d/.5,0,1.2)[...,None];y=y*g*c[...,None]*(ICE if n=='s' else 1)+haze
        o=x*(1-m[...,None])+y*m[...,None];Image.fromarray((srgb(o)*255+.5+np.random.default_rng(1).normal(0,.6,x.shape)).clip(0,255).astype('u1')).save(R+'satin/'+os.path.basename(p),quality=93)
        print(n,v,'paint share %.2f'%m.mean())
