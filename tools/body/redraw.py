# redraw.py t|s|g : the photo sheets carry panel gaps and window edges as wobbly pixels, plus mirror shadows and studio light.
# This follows each gap on the sheet, smooths it, and writes how far every texel is from it, so the game can draw a sharp,
# bevelled gap at any distance. Reads sheets/skin_<c>_{a,m}.webp (what export.py made), writes assets/skin_<c>_{a,m,l}.webp.
#   l: R distance to the nearest gap, 0 to 20 mm. G signed distance to the window glass, 128 at its edge, 24 mm either way. B the same for lamps.
# Points are texels on the 1408 x 3072 sheet. Needs numpy and Pillow only.
import sys,json,base64,numpy as np
from PIL import Image,ImageDraw
from paths import CARS
A_='../../assets/';TH,TW=3072,1408;c=sys.argv[1];D=CARS[c]
b=base64.b64decode(json.load(open(f'{A_}body_{c}.json'))['b64']);H,W=map(int,np.frombuffer(b[:4],np.int16));P=np.frombuffer(b[8:8+H*W*6],np.int16).reshape(H,W,3)/1e4
def up(q): # grid -> texels, bilinear, texel centres
    y=(np.arange(TH)+.5)/TH*(H-1);x=(np.arange(TW)+.5)/TW*(W-1);i=np.clip(y.astype(int),0,H-2);j=np.clip(x.astype(int),0,W-2);u=(y-i)[:,None,None];v=(x-j)[None,:,None];q=q.astype(np.float32)
    return (q[i][:,j]*(1-u)+q[i+1][:,j]*u)*(1-v)+(q[i][:,j+1]*(1-u)+q[i+1][:,j+1]*u)*v
X=up(P).astype(np.float32);gy,gx=np.gradient(P,axis=(0,1));gy=up(gy)*(H-1)/TH;gx=up(gx)*(W-1)/TW;E=(gx**2).sum(-1);F=(gx*gy).sum(-1);G=(gy**2).sum(-1) # local size of a texel, metres
a=np.asarray(Image.open(f'sheets/skin_{c}_a.webp').convert('RGB')).astype(np.float32);m=np.asarray(Image.open(f'sheets/skin_{c}_m.webp').convert('RGB')).astype(np.float32)/255
def blur(q,s):
    r=int(3*s+1);g=np.exp(-.5*(np.arange(-r,r+1)/s)**2).astype(np.float32);g/=g.sum();q=q.astype(np.float32)
    for ax in(0,1):p=np.pad(q,[(r,r) if i==ax else (0,0) for i in range(q.ndim)],mode='edge');n=q.shape[ax];o=np.zeros_like(q);[np.add(o,p[(slice(None),)*ax+(slice(i,i+n),)]*w,out=o) for i,w in enumerate(g)];q=o
    return q
def spline(pts,closed=False,step=1.,corner=()):
    p=np.array(pts,float);n=len(p);o=[]
    for i in range(n if closed else n-1):
        g=lambda k:p[k%n] if closed else p[min(max(k,0),n-1)]
        p0,p1,p2,p3=g(i-1),g(i),g(i+1),g(i+2);k=max(2,int(np.hypot(*(p2-p1))/step));t=np.arange(k)[:,None]/k;t1=(p2-p0)/2;t2=(p3-p1)/2;L=np.hypot(*(p2-p1))
        if i in corner:t1=p2-p1
        if (i+1)%n in corner:t2=p2-p1
        t1=t1*min(1,1.2*L/max(np.hypot(*t1),1e-6));t2=t2*min(1,1.2*L/max(np.hypot(*t2),1e-6))
        o.append((2*t**3-3*t**2+1)*p1+(t**3-2*t**2+t)*t1+(-2*t**3+3*t**2)*p2+(t**3-t**2)*t2)
    if not closed:o.append(p[-1:])
    return np.concatenate(o)
dark=1-np.minimum(np.clip(m[...,0],0,1),np.clip(a.mean(-1)/128,0,1));dark=np.where(m[...,2]>.3,np.maximum(dark,.0),dark);dark=blur(dark,1.2)
def snap(pts,rad=13,sm=26): # slide each point sideways onto the darkest thread nearby, smoothly
    q=spline(pts);n=len(q);t=np.gradient(q,axis=0);t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-9;N=np.c_[-t[:,1],t[:,0]];k=np.arange(-rad,rad+1);s=q[:,None]+N[:,None]*k[None,:,None];xi=np.clip(s[...,0].round().astype(int),0,TW-1);yi=np.clip(s[...,1].round().astype(int),0,TH-1);v=dark[yi,xi];v=v-v.min(1,keepdims=True)
    C=np.zeros_like(v);B=np.zeros(v.shape,int);C[0]=-v[0]
    for i in range(1,n):
        best=np.stack([np.roll(C[i-1],d)+.10*abs(d)+(1e6 if 0 else 0) for d in(-1,0,1)]);best[0,-1]=best[2,0]=1e9;B[i]=best.argmin(0);C[i]=best.min(0)-v[i]+.0012*np.abs(k)
    j=C[-1].argmin();o=np.zeros(n)
    for i in range(n-1,-1,-1):o[i]=k[j];j=j-(B[i][j]-1) if i else j
    w=np.clip(v[np.arange(n),(o+rad).astype(int)],.02,1);g=np.exp(-.5*(np.arange(-3*sm,3*sm+1)/sm)**2);p=lambda z:np.convolve(np.pad(z,3*sm,mode='edge'),g,'valid');o=p(o*w)/p(w);return q+N*o[:,None]
def dist(q,R=22): # metres from each texel to a line, measured on the skin
    d=np.full((TH,TW),9.,np.float32);r=np.arange(-R,R+1)
    for x,y in q:
        xi,yi=int(x),int(y);x0,x1,y0,y1=max(0,xi-R),min(TW,xi+R+1),max(0,yi-R),min(TH,yi+R+1)
        if x0>=x1 or y0>=y1:continue
        dx=(np.arange(x0,x1)+.5-x)[None];dy=(np.arange(y0,y1)+.5-y)[:,None];s=slice(y0,y1),slice(x0,x1);e=E[s]*dx*dx+2*F[s]*dx*dy+G[s]*dy*dy;d[s]=np.minimum(d[s],np.sqrt(np.maximum(e,0)))
    return d
def inside(q):
    I=Image.new('L',(TW,TH));ImageDraw.Draw(I).polygon([tuple(z) for z in q],fill=1);return np.asarray(I)>0
def region(polys): # signed distance, positive inside
    s=np.full((TH,TW),-9.,np.float32)
    for pts,corner in polys:q=spline(pts,True,1.,corner);d=dist(q);s=np.maximum(s,np.where(inside(q),d,-d))
    return s
gap=np.full((TH,TW),9.,np.float32);thread=[]
for name,(pts,rad) in D['gaps'].items():q=snap(pts,rad) if rad else spline(pts);thread.append(q);gap=np.minimum(gap,dist(q))
for pts in D['loops']:gap=np.minimum(gap,dist(spline(pts,True)))
for x,y,r in D['rings']: # parking sensors: true circles on the skin
    xi,yi=int(x),int(y);d=np.linalg.norm(X-X[yi,xi],axis=-1);d[:, :max(0,xi-90)]=9;d[:,xi+90:]=9;d[:max(0,yi-90)]=9;d[yi+90:]=9;gap=np.minimum(gap,np.abs(d-r)+.0006)
gl=region(D['glass']);BAND=D['band']
# paint: whole again where gaps, shadows and badly cut window edges were
M=m.copy();near=np.zeros((TH,TW),bool)
for q in thread:
    I=Image.new('L',(TW,TH));ImageDraw.Draw(I).line([tuple(z) for z in q],fill=1,width=30);near|=np.asarray(I)>0
hull=lambda box:(slice(box[1],box[3]),slice(box[0],box[2]))
pt=M[...,0]>.45
for bx in D['fill']:s=hull(bx);M[s][...,0]=1;M[s][...,1:]=0
solid=blur((M[...,0]>.4).astype(np.float32),9)>.72;hit=(near&solid)|((M[...,0]>.45)&solid);M[hit]=(1,0,0)
rim=np.zeros_like(near)
for bx in D['rim']:rim[hull(bx)]=True
out=rim&(gl<=-BAND);M[out]=(1,0,0) # paint reaches the rubber
band=rim&(gl>-BAND)&(gl<=0);M[band]=(0,0,.5)
for bx in D['black']:s=hull(bx);w_=rim[s]&(gl[s]<=0)&(gl[s]>-.03);M[s]=np.where(w_[...,None],np.array([0,0,.5],np.float32),M[s])
out&=M[...,0]>.5;M[gl>0]=(0,1,0);old=(m[...,1]>.3)&(gl<=0)&~out;M[old]=(0,0,.5)
lamp=np.full((TH,TW),-9.,np.float32)
if D['lamps']:
    lamp=region(D['lamps'])
    for pts,k in D['lamps']:pass
    for bx in D['lamprim']:s=hull(bx);L=lamp[s];M[s]=np.where((L>0)[...,None],np.array([0,0,.5],np.float32),np.where((M[s][...,2]>.2)[...,None]|(M[s][...,0]>.3)[...,None],np.array([1,0,0],np.float32),M[s]))
M=np.clip(blur(M,.7),0,1);M[...,1]=np.clip(gl/.006+.5,0,1) # the glass edge itself is sharp in l
# paint shading: keep only the soft creases, drop shadows and streaks; trim keeps its photo colour
sh=np.where(m[...,0]>.6,a.mean(-1)/128,1.);w=blur(((gap>.012)&(m[...,0]>.95)).astype(np.float32),2)*(blur((m[...,0]>.95).astype(np.float32),6)>.995);sh=blur(1+(np.clip(sh,.8,1.12)-1)*w,3.);k=np.ones((TH,TW),np.float32)
for bx in D['calm']:k[hull(bx)]=0
sh=1+(sh-1)*blur(k,8)*.55;pm=np.clip((M[...,0]-.5)/.3,0,1)[...,None];C=a.copy();tr=(m[...,0]>.4)&(M[...,0]<.6);C[tr]=(12,12,13);C[band]=(9,9,10);bad=blur((m[...,0]>.5).astype(np.float32),4)>.06;C=np.where((bad&(M[...,2]<.2))[...,None],np.minimum(C,26),C);C=C*(1-pm)+(sh*128)[...,None]*pm
Image.fromarray(np.clip(C,0,255).astype('u1')).save(f'{A_}skin_{c}_a.webp',quality=88,method=6);Image.fromarray((M*255+.5).clip(0,255).astype('u1')).save(f'{A_}skin_{c}_m.webp',quality=92,method=6)
q8=lambda v,r:np.clip(128+v/r*127,0,255).round().astype('u1');L=np.stack([np.clip(gap/.020*255,0,255).round().astype('u1'),q8(gl,.024),q8(lamp,.024)],-1);Image.fromarray(L).save(f'{A_}skin_{c}_l.webp',lossless=True,quality=100,method=6)
v=np.stack([np.where(gap<.002,0,sh*.6)*(M[...,0]>.5),(gl>0)*.6+(M[...,0]>.5)*np.where(gap<.002,0,sh*.6),M[...,2]+(M[...,0]>.5)*np.where(gap<.002,0,sh*.6)],-1);I=Image.fromarray((np.clip(v,0,1)*255).astype('u1'));I.crop((0,0,1408,1536)).save(f'../../dev/out/r_{c}0.png');I.crop((0,1536,1408,3072)).save(f'../../dev/out/r_{c}1.png')
