# how well does ray-traced light transfer explain the measured diffuse shading?
import sys;from geo import *;import trimesh,cv2,torch.nn.functional as F,time
from trimesh.ray.ray_pyembree import RayMeshIntersector
def fib(n):
    i=np.arange(n)+.5;ph=np.arccos(1-2*i/n);th=np.pi*(1+5**.5)*i;return np.c_[np.cos(th)*np.sin(ph),np.cos(ph),np.sin(th)*np.sin(ph)]
def SH4(d):
    x,y,z=d.T;o=np.ones_like(x);return np.stack([o,y,z,x,x*y,y*z,(3*z*z-1)/2,x*z,x*x-y*y,y*(3*x*x-y*y),x*y*z*3,y*(5*z*z-1),z*(5*z*z-3)/2,x*(5*z*z-1),z*(x*x-y*y)*2,x*(x*x-3*y*y)],-1)
def transfer(X,N,F_,nd=256):
    """per point: sum over directions of visibility*cosine*SH basis, with a floor that bounces light"""
    m=trimesh.Trimesh(X,F_,process=False);r=RayMeshIntersector(m);D=fib(nd);S=SH4(D);T=np.zeros((len(X),16),np.float32);G=np.zeros(len(X),np.float32)
    for k in range(nd):
        c=N@D[k];i=np.where(c>0)[0];hit=r.intersects_any(X[i]+N[i]*.004,np.repeat(D[k:k+1],len(i),0));v=c[i]*~hit*4/nd;T[i]+=v[:,None]*S[k]
    return T
if __name__=='__main__':
    c='t';k=torch.load(f'fit_{c}.pt');Z=np.load('cams.npz');Dd=np.load(f'prep_{c}.npz');P=k['P'];n=k['n'];fl=torch.tensor([-1.,1,1]);X=torch.cat([P.reshape(-1,3),P.reshape(-1,3)*fl]).numpy();N=torch.cat([n.reshape(-1,3),n.reshape(-1,3)*fl]).numpy()
    t=time.time();T=transfer(X,N,tris());print('transfer',time.time()-t);tr=tris()
    for i,v in enumerate(V):
        cm=Cam(Z['cams'][i])
        with torch.no_grad():
            cm.d.copy_(k['cam'][i]);p,z=cm.proj(torch.tensor(X));vd=F.normalize(cm.pos()-torch.tensor(X),dim=-1).numpy()
        p=p.numpy();z=z.numpy();B,_=raster(p,z,tr,1920,1080);q=np.clip(np.round(p).astype(int),0,[1919,1079]);M=cv2.erode(Dd[v+'_M'],np.ones((9,9)));cc=(N*vd).sum(-1)
        w=(z<B[q[:,1],q[:,0]]+.01)&(cc>.15)&(M[q[:,1],q[:,0]]>.9);d=Dd[v+'_D'][q[:,1],q[:,0]][w];fr=(1-cc[w].clip(0,1))**5
        for nm,A in [('SH(n)',SH4(N[w])[:,:9]),('SH3(n)',SH4(N[w])),('PRT9',T[w][:,:9]),('PRT16',T[w])]:
            A=np.c_[A,A[:,:4]*fr[:,None]];W=np.ones(len(d))
            for _ in range(15):
                x=np.linalg.lstsq(A*W[:,None],d*W,rcond=None)[0];e=A@x-d;W=1/np.sqrt(1+(e/.02)**2)
            print(v,nm,len(d),'std',round(d.std(),4),'med abs err',round(np.median(abs(e)),4),'p80',round(np.percentile(abs(e),80),4),end=' | ')
        print()
