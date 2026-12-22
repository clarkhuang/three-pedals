import numpy as np, torch, json, numba as nb
from scipy.ndimage import map_coordinates
from scipy.spatial.transform import Rotation as Rt
V=['sd','fr','fl','rl','hr','rr'];H,W=241,111
def base(c):
    j=json.load(open(f'base_{"g" if c=="g" else "t"}.json'));P=np.array(j['p']).reshape(j['R'],j['C'],3)
    a,b=np.meshgrid(np.linspace(0,j['R']-1,H),np.linspace(0,j['C']-1,W),indexing='ij')
    return np.stack([map_coordinates(P[...,q],[a,b],order=3,mode='nearest') for q in range(3)],-1)
def bs(x):
    x=np.abs(x);return np.where(x<1,2/3-x*x+x**3/2,np.where(x<2,(2-x)**3/6,0))
def basis(n,m): # n samples, m spans
    t=np.linspace(0,m,n)[:,None];return bs(t-np.arange(-1,m+2)[None])
def foldb(n,m,s):
    t=np.linspace(0,m,n)[:,None];k=np.arange(-1,m+2)[None];return bs(t-k)+s*bs(-t-k)
class Surf:
    def __init__(s,P0,levels):
        s.P0=torch.tensor(P0,dtype=torch.float32);s.L=[]
        for m,n in levels:
            s.L.append(dict(U=torch.tensor(basis(H,m),dtype=torch.float32),E=torch.tensor(foldb(W,n,1),dtype=torch.float32),O=torch.tensor(foldb(W,n,-1),dtype=torch.float32),C=torch.zeros(3,m+3,n+3,requires_grad=True)))
    def off(s,k=None):
        o=0
        for l in s.L[:k]:
            o=o+torch.stack([l['U']@l['C'][0]@l['O'].T,l['U']@l['C'][1]@l['E'].T,l['U']@l['C'][2]@l['E'].T],-1)
        return o
    def P(s,k=None):return s.P0+s.off(k)
def normals(P):
    m=P[:,1:2]*torch.tensor([-1.,1,1]);Q=torch.cat([m,P,2*P[:,-1:]-P[:,-2:-1]],1);Q=torch.cat([2*Q[:1]-Q[1:2],Q,2*Q[-1:]-Q[-2:-1]],0)
    du=Q[2:,1:-1]-Q[:-2,1:-1];dv=Q[1:-1,2:]-Q[1:-1,:-2];n=torch.linalg.cross(dv,du);return n/(n.norm(dim=-1,keepdim=True)+1e-9)
@nb.njit(cache=True)
def raster(p,z,tri,w,h):
    Z=np.full((h,w),1e9,np.float32)
    I=np.full((h,w),-1,np.int32)
    for t in range(tri.shape[0]):
        a,b,c=tri[t];x0,y0,x1,y1,x2,y2=p[a,0],p[a,1],p[b,0],p[b,1],p[c,0],p[c,1]
        d=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0)
        if abs(d)<1e-9:continue
        xa=max(0,int(np.ceil(min(x0,x1,x2))));xb=min(w-1,int(max(x0,x1,x2)));ya=max(0,int(np.ceil(min(y0,y1,y2))));yb=min(h-1,int(max(y0,y1,y2)))
        for y in range(ya,yb+1):
            for x in range(xa,xb+1):
                u=((x-x0)*(y2-y0)-(x2-x0)*(y-y0))/d;v=((x1-x0)*(y-y0)-(x-x0)*(y1-y0))/d
                if u>=-1e-6 and v>=-1e-6 and u+v<=1+1e-6:
                    q=1/((1-u-v)/z[a]+u/z[b]+v/z[c])
                    if q<Z[y,x]:Z[y,x]=q;I[y,x]=t
    return Z,I
def tris(n=H,m=W):
    a=np.arange((n-1)*m).reshape(n-1,m)[:,:-1].ravel();t=np.concatenate([np.stack([a,a+1,a+m],1),np.stack([a+1,a+m+1,a+m],1)])
    return np.concatenate([t,t+n*m]).astype(np.int64)
class Cam:
    def __init__(s,c):
        s.R=torch.tensor(Rt.from_rotvec(c[:3]).as_matrix(),dtype=torch.float32);s.T=torch.tensor(c[3:6],dtype=torch.float32);s.f=float(np.exp(c[6]))
        s.d=torch.zeros(7,requires_grad=True) # small per-view refinement
    def pos(s):return s.T+s.d[3:6]
    def proj(s,X):
        w=s.d[:3];K=torch.stack([torch.stack([w[0]*0,-w[2],w[1]]),torch.stack([w[2],w[0]*0,-w[0]]),torch.stack([-w[1],w[0],w[0]*0])])
        R=(torch.eye(3)+K+K@K/2)@s.R;q=(X-s.pos())@R.T;f=s.f*torch.exp(s.d[6]);return torch.stack([960+f*q[...,0]/q[...,2],540+f*q[...,1]/q[...,2]],-1),q[...,2]
