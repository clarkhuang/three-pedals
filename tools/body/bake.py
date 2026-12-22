# bake.py car : photos -> one texture sheet in the surface's own (along, across) coordinates, plus the surface itself
import sys;from geo import *;import cv2,torch.nn.functional as F;from scipy import ndimage as nd;from prep import V as VN,lin
torch.set_num_threads(2);c=sys.argv[1];TH,TW=3072,1408;k=torch.load(f'fit_{c}.pt');Z=np.load('cams.npz');D=np.load(f'prep_{c}.npz')
OCC={'sd':[(768,405,892,492)],'fr':[(395,325,530,425),(1390,325,1525,425)],'fl':[(585,335,675,402),(1345,335,1505,447)],'rl':[(360,350,470,455)],'hr':[(588,408,664,496)],'rr':[(425,335,565,418),(1355,335,1495,418)]}
if c=='g':
    for a,b in {'sd':(1470,330,1735,452),'fl':(1500,240,1900,420),'rl':(1010,190,1920,330),'hr':(1370,270,1700,590),'rr':(420,270,1500,375)}.items():OCC[a]=OCC[a]+[b]
P=k['P'].numpy();n=k['n'].numpy();fl=np.array([-1,1,1],np.float32)
up=lambda A,h,w:cv2.resize(A,(w,h),interpolation=cv2.INTER_CUBIC) # texel centres handled below
def grid(A,h,w):
    a,b=np.meshgrid((np.arange(h)+.5)/h*(H-1),(np.arange(w)+.5)/w*(W-1),indexing='ij');return np.stack([cv2.remap(A[...,q].astype(np.float32),b.astype(np.float32),a.astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT) for q in range(3)],-1)
XT=grid(P,TH,TW);NT=grid(n,TH,TW);NT/=np.linalg.norm(NT,axis=-1,keepdims=True)
Xv=np.concatenate([P.reshape(-1,3),P.reshape(-1,3)*fl]).astype(np.float32);T=tris()
img={v:cv2.imread(f'../../reference/studio/{c}_van_{VN[v]}.jpg').astype(np.float32) for v in V}
def det(v): # fine shading only: photo diffuse over its own blurred self, inside the paint
    d=D[v+'_D'].astype(np.float32);d=d.mean(2) if d.ndim==3 else d;m=(D[v+'_M']>.6).astype(np.float32);m=nd.minimum_filter(m,3);b=cv2.GaussianBlur(d*m,(0,0),16)/np.maximum(cv2.GaussianBlur(m,(0,0),16),1e-3);return np.where(m>0,np.clip(d/np.maximum(b,1e-3),.3,1.7),1).astype(np.float32)
DT={v:det(v) for v in V}
S=[] # per (view, side): colour, mask, weight
for i,v in enumerate(V):
    cm=Cam(Z['cams'][i]);cm.d.data=k['cam'][i]
    with torch.no_grad():
        p,z=cm.proj(torch.tensor(Xv));B,_=raster(p.numpy(),z.numpy(),T,1920,1080);B=cv2.dilate(np.where(B>1e8,0,B),np.ones((3,3)))
        for s in (1,-1):
            if s<0 and v in('sd','rl','hr'):continue
            if s<0 and v=='fl':pass
            Xs=(XT*(1 if s>0 else fl)).astype(np.float32);Ns=NT*(1 if s>0 else fl);p,z=cm.proj(torch.tensor(Xs.reshape(-1,3)));p=p.numpy().reshape(TH,TW,2).astype(np.float32);z=z.numpy().reshape(TH,TW);cp=cm.pos().numpy();vd=cp-Xs;vd/=np.linalg.norm(vd,axis=-1,keepdims=True);nv=(Ns*vd).sum(-1)
            ok=z<cv2.remap(B,p[...,0],p[...,1],cv2.INTER_NEAREST)+.02
            for x0,y0,x1,y1 in OCC[v]:ok&=~((p[...,0]>x0)&(p[...,0]<x1)&(p[...,1]>y0)&(p[...,1]<y1))
            w=np.clip(nv-.06,0,1)**1.5*(cm.f/z/400)*ok*(1 if s>0 else .9);w=nd.minimum_filter(w,9) if True else w;w=cv2.blur(w.astype(np.float32),(41,41))*(w>0)
            col=cv2.remap(img[v],p[...,0],p[...,1],cv2.INTER_CUBIC);M=cv2.remap(D[v+'_M'],p[...,0],p[...,1],cv2.INTER_CUBIC)
            S.append((v,s,col,np.clip(M,0,1),w,cv2.remap(DT[v],p[...,0],p[...,1],cv2.INTER_LINEAR)))
Wt=np.stack([q[4] for q in S]);Wn=(Wt/np.maximum(Wt.max(0),1e-6))**14;Wn/=np.maximum(Wn.sum(0),1e-9);A=sum(q[2]*w[...,None] for q,w in zip(S,Wn));M=sum(q[3]*w for q,w in zip(S,Wn));T_=sum(q[5]*w for q,w in zip(S,Wn));seen=Wt.max(0)>1e-4
np.savez(f'bk_{c}.npz',A=A.astype(np.float32),M=M.astype(np.float32),T=T_.astype(np.float32),seen=seen,X=XT.astype(np.float32),N=NT.astype(np.float32),best=Wt.argmax(0).astype(np.uint8))
a=A.copy();a[~seen]=(255,0,255);cv2.imwrite(f'bkA_{c}.jpg',cv2.resize(a,(704,1536),interpolation=3));m=np.where(seen,M*255,90);cv2.imwrite(f'bkM_{c}.jpg',cv2.resize(m.astype(np.uint8),(704,1536),interpolation=3))
