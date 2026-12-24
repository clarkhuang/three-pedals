import numpy as np,sys
from PIL import Image,ImageFilter,ImageDraw
A='../../assets/';V=['ext-low-front-left','ext-low-side-left','ext-low-rear-left','ext-high-rear-left','ext-low-front','ext-low-rear','ext-low-front-left-wheel','int-front-dashboard','int-front-seats','int-rear-seats'];E={'t':'Oasis','s':'Oasis','g':'WindTunnel'}
import os;os.makedirs(A+'photos',exist_ok=True);tot=0
n=sys.argv[1];src=lambda f:next(q for q in(f'../../reference/satin/{f}',f'../../reference/studio/{n}_black_'+f.split('_ext-')[-1] if n=='s' else '',f'../../reference/configurator/{f}') if os.path.exists(q)) # a satin film version first, if satin.py made one; then the S in Jet Black, which Porsche's studio pictures have
for i,v in enumerate(V):
    im=Image.open(src(f'{n}_{E[n]}_{v}.jpg')).convert('RGB');p=A+f'photos/{n}{i}.webp';im.save(p,quality=88,method=5);im.resize((320,180),Image.LANCZOS).save(A+f'photos/{n}{i}s.webp',quality=78);tot+=os.path.getsize(p)
print(n,tot//1024,'KB')
# side view: car solid, its own soft shadow kept as black with alpha
im=Image.open(src(f'{n}_Whiteroom_ext-low-side-left.jpg')).convert('RGB');x=np.asarray(im).astype('f4');H,W=x.shape[:2]
bg=np.empty_like(x);l=x[:,4:40].mean(1);r=x[:,-40:-4].mean(1);t=np.linspace(0,1,W)[None,:,None];bg[:]=l[:,None]*(1-t)+r[:,None]*t
d=np.clip(1-x/bg,-1,1);k=np.abs(d).max(2);chroma=(x.max(2)-x.min(2))-(bg.max(2)-bg.min(2))
np.save(f'work_{n}.npy',k.astype('f2'));print(n,'corner',k[:50].max(),k[-30:].max())
Image.fromarray((np.clip(k*4,0,1)*255).astype('u1')).resize((960,540)).save(f'k_{n}.png')
