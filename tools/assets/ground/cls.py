import sys,json,os,numpy as np
from PIL import Image,ImageFilter
Image.MAX_IMAGE_PIXELS=None
nm=sys.argv[1];A='../../../assets'
T=json.load(open(f'{A}/geo/{nm}.json'))['terrain'];w=(T['nx']-1)*T['cell'];h=(T['nz']-1)*T['cell']
src=Image.open(f'{nm}.png').convert('RGB')
def box(a,k):
    for ax in (0,1):
        c=np.cumsum(np.pad(a,[(k+1,k) if q==ax else (0,0) for q in (0,1)],mode='edge'),axis=ax,dtype='f8')
        n=2*k+1
        a=((c[n:]-c[:-n]) if ax==0 else (c[:,n:]-c[:,:-n]))/n
    return a
# ---- class mask, 4 m cells (3 m for the farm country so lone trees survive)
cell={'ring':4,'drag':4,'pike':3}[nm];mw,mh=int(w/cell),int(h/cell)
hi=src.resize((mw*2,mh*2),Image.LANCZOS);a=np.asarray(hi).astype('f4');L=a@np.array([.3,.59,.11],'f4');R,G,B=a[...,0],a[...,1],a[...,2]
k=2 if nm=='ring' else 1
Lm=box(L,k);sd=np.sqrt(np.maximum(0,box(L*L,k)-Lm**2));Gm,Rm,Bm=box(G,k),box(R,k),box(B,k);gi=Gm-(Rm+Bm)/2
if nm=='ring':
    f=((Lm<72)&(gi>2.0))|((Lm<92)&(sd>9)&(gi>5)); water=np.zeros_like(f); con=Lm<56
elif nm=='pike':
    f=(Lm<86)&(gi>8)&(Gm>Bm+6); water=(Lm<74)&(gi<5)&(Bm>=Rm-2); con=np.zeros_like(f)
else:
    water=(Lm<88)&(Bm>Rm+8)&(box(sd,5)<5)&(Bm>=Gm-9); f=~water&~((Lm>128)&(gi<12)); con=(gi>9)&(Lm<70)
m=np.zeros(f.shape,'u1');m[f]=1;m[f&con]=2;m[water]=3
def maj(m,mask,k,t):return box(mask.astype('f4'),k)>t
if nm=='ring': ff=maj(m,m>0,2,.5);c2=box((m==2).astype('f4'),4)>.42;m=np.where(ff,np.where(c2,2,1),0).astype('u1')
if nm=='drag': wt=box((m==3).astype('f4'),6)>.62;m=np.where(wt,3,np.where(box(((m==1)|(m==2)|((m==3)&~wt)).astype('f4'),1)>.4,np.where(box((m==2).astype('f4'),4)>.5,2,1),0)).astype('u1')
if nm=='pike': wt=box((m==3).astype('f4'),7)>.8;m=np.where(wt,3,np.where(m==3,1,m)).astype('u1')
m=m[::2,::2][:mh,:mw];im=Image.fromarray((m*85).astype('u1'));im.save(f'{A}/mask_{nm}.png',optimize=True)
print(nm,'mask',m.shape,[round((m==i).mean()*100,1) for i in range(4)],os.path.getsize(f'{A}/mask_{nm}.png')//1024,'KB')
# ---- colour tiles
nxT={'ring':2,'drag':2,'pike':3}[nm];px=w/(nxT*2048);H=int(round(h/px));nyT=-(-H//2048)
im=src.resize((nxT*2048,H),Image.LANCZOS);a=np.asarray(im).astype('f4')/255
if nm=='ring':a=(a-.02)*np.array([1.22,1.2,1.02],'f4')
if nm=='pike':a=a*np.array([1.06,1.04,.94],'f4')
if nm=='drag':
    wm=np.asarray(Image.fromarray(((m==3)*255).astype('u1')).resize((nxT*2048,H),Image.BILINEAR)).astype('f4')[...,None]/255
    l=(a@np.array([.3,.59,.11],'f4'));lm=box(l,60);l=(l/np.maximum(lm,.05)).astype('f4')[...,None]*.21
    g=l*np.array([.92,1.14,.62],'f4')*(0.9+.2*np.asarray(Image.fromarray(np.random.default_rng(3).integers(0,255,(40,30),dtype='u1')).resize((nxT*2048,H),Image.BICUBIC)).astype('f4')[...,None]/255)
    a=g*(1-wm)+np.array([.10,.16,.17],'f4')*wm
a=(np.clip(a,0,1)*255).astype('u1')
if nyT*2048>H:a=np.pad(a,((0,nyT*2048-H),(0,0),(0,0)),mode='edge')
tot=0
for j in range(nyT):
    for i in range(nxT):
        p=f'{A}/ortho_{nm}_{i}_{j}.webp';q=70
        while True:
            Image.fromarray(a[j*2048:(j+1)*2048,i*2048:(i+1)*2048]).save(p,quality=q,method=4)
            if os.path.getsize(p)<1000000:break
            q-=8
        tot+=os.path.getsize(p);print(i,j,q,os.path.getsize(p)//1024)
json.dump({'x0':T['x0'],'z0':T['z0'],'px':px,'nx':nxT,'ny':nyT,'size':2048,'mask':{'cell':cell,'w':mw,'h':mh}},open(f'{A}/ortho_{nm}.json','w'))
c=np.array([[200,210,150],[60,130,50],[20,70,50],[40,80,160]],'u1')[m];Image.fromarray(c).resize((1100,int(1100*mh/mw)),0).save(f'{nm}_m.png');print('total',tot//1024)
