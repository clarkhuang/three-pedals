# show.py car out views... : photo diffuse | model diffuse, with model outline points on the photo
import sys;sys.argv,a=[sys.argv[0],sys.argv[1],'new'],sys.argv
from geo import *;import cv2,torch.nn.functional as F
c=a[1];k=torch.load(f'fit_{c}.pt');Z=np.load('cams.npz');D=np.load(f'prep_{c}.npz');vs=a[3:] or V;rows=[]
P,n=k['P'],k['n'];fl=torch.tensor([-1.,1,1]);X=torch.cat([P.reshape(-1,3),P.reshape(-1,3)*fl]);NN=torch.cat([n.reshape(-1,3),n.reshape(-1,3)*fl]);T=tris()
def sh(n):
    x,y,z=n.unbind(-1);o=torch.ones_like(x);return torch.stack([o,y,z,x,x*y,y*z,(3*z*z-1)/2,x*z,x*x-y*y,y*(3*x*x-y*y),x*y*z*3,y*(5*z*z-1),z*(5*z*z-3)/2,x*(5*z*z-1),z*(x*x-y*y)*2,x*(x*x-3*y*y)],-1)
from light import transfer
PR=torch.tensor(transfer(X.numpy(),NN.numpy(),T,192))
def feat(n,v):
    q=1-(n*v).sum(-1).clamp(0,1);s=PR;return torch.cat([s,s[:,:4]*(q**5)[:,None],s[:,:4]*(q**2)[:,None]],1)
for v in vs:
    i=V.index(v);cm=Cam(Z['cams'][i])
    with torch.no_grad():
        cm.d.copy_(k['cam'][i]);p,z=cm.proj(X);B,I=raster(p.numpy(),z.numpy(),T,1920,1080)
        vd=F.normalize(cm.pos()-X,dim=-1);cc=(NN*vd).sum(-1);col=(feat(NN,vd)@k['light'][i]).clamp(0,1).numpy()
    im=np.where(I>=0,col[T[np.maximum(I,0)]].mean(-1),0);im[(I>=0)&(cc.numpy()[T[np.maximum(I,0)]].mean(-1)<0)]=1
    a_=(D[v+'_D']*255).astype(np.uint8);a_=cv2.cvtColor(a_,cv2.COLOR_GRAY2BGR);e=cv2.Canny(((I>=0)*255).astype(np.uint8),50,100)>0;a_=np.maximum(a_,(D[v+'_S']*40).astype(np.uint8)[...,None]);a_[cv2.dilate(e.astype(np.uint8),np.ones((2,2)))>0]=(0,0,255)
    M=D[v+'_M'];b=np.clip(im*255,0,255).astype(np.uint8);b=np.where((M>.5)|(I<0),b,b//3);b=cv2.cvtColor(b,cv2.COLOR_GRAY2BGR)
    ys,xs=np.where(D[v+'_S']);w=slice(max(0,np.where(I>=0)[0].min()-20),np.where(I>=0)[0].max()+30),slice(max(0,np.where(I>=0)[1].min()-20),np.where(I>=0)[1].max()+20);r=np.hstack([a_[w],b[w]]);rows.append(cv2.resize(r,(1900,int(r.shape[0]*1900/r.shape[1])),interpolation=cv2.INTER_AREA))
o=np.vstack(rows);cv2.imwrite(a[2],o)
