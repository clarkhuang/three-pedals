# fair.py car : take the ripples out of the fitted surface. Penalises third differences, but lets go of the
# penalty wherever the measured surface really departs from the smooth one (creases, lamp bowls, intake edges).
import sys;from geo import *;import scipy.sparse as sp;from scipy.sparse.linalg import splu;import cv2
c=sys.argv[1];k=torch.load(f'fit_{c}.pt');P=k.get('raw',k['P']).numpy().astype(np.float64);N=H*W
def d3(n,mir):
    r=[];q=0
    for i in range(-2 if mir else 0,n-3):
        for j,v in zip(range(i,i+4),(-1,3,-3,1)):r.append((q,abs(j) if mir else j,v*(1 if j>=0 else 1),j<0))
        q+=1
    return q,r
def mat(n,mir,odd):
    q,r=d3(n,mir);a=np.array([(i,j,-v if (neg and odd) else v) for i,j,v,neg in r]);return sp.csr_matrix((a[:,2],(a[:,0].astype(int),a[:,1].astype(int))),(q,n))
hr=np.linalg.norm(np.diff(P,axis=0),axis=-1).mean();hc=np.linalg.norm(np.diff(P,axis=1),axis=-1).mean();L=float(sys.argv[2]) if len(sys.argv)>2 else .36
lr,lc=(L/6.283/hr)**6,(L/6.283/hc)**6;w=np.ones((H,W));w[:3]=w[-3:]=1e3;w[:,-3:]=1e3;Q=P
# nobody photographs the middle of the diffuser from below: hold it inside the bumper, falling away underneath
t=(P[...,2]<-1.9)&(P[...,1]<.42);P=P.copy();raw=P.copy();P[...,2]=np.where(t,np.maximum(P[...,2],-2.262+np.clip(.42-P[...,1],0,1)*.32),P[...,2])
Mc=[mat(W,True,o) for o in(True,False)];Mr=mat(H,False,False);E=sp.identity
# glass, roof and door skins are stiff panels: much longer waves are taken out there, and nothing is let through
nn=k['n'].numpy();x,y,z=P[...,0],P[...,1],P[...,2];mk=cv2.imread(f'../../assets/skin_{c}_m.webp').astype(np.float32)/255;g=cv2.resize(mk[...,1],(W,H),interpolation=cv2.INTER_AREA)>.6
door=(z>-.78)&(z<.80)&(y>.36)&(y<.88)&(nn[...,0]>.6);roof=(y>1.12)&(z<.35)&(z>-1.);hood=(z>.85)&(z<1.75)&(y>.62)&(x<.50)
st=np.ones((H,W));st[hood]=3;st[door]=10;st[roof]=4;st[g]=5;st=np.exp(cv2.GaussianBlur(np.log(st),(0,0),2.5));stiff=cv2.GaussianBlur((door|roof|g).astype(np.float64),(0,0),2)
Kr=sp.kron(Mr,E(W)).tocsr();sr=st[2:2+Mr.shape[0]].ravel();R=Kr.T@sp.diags(sr*lr)@Kr
C=[]
for m in Mc:kc=sp.kron(E(H),m).tocsr();q=st[:,:m.shape[0]];q=np.pad(q,((0,0),(0,max(0,m.shape[0]-W))),mode='edge');C.append(kc.T@sp.diags(q.ravel()*lc)@kc)
for it in range(4):
    D=sp.diags(w.ravel());f=[splu((D+R+q).tocsc()) for q in C];Q=np.stack([f[0 if j==0 else 1].solve((w*P[...,j]).ravel()).reshape(H,W) for j in range(3)],-1);e=np.linalg.norm(Q-P,axis=-1);e=cv2.GaussianBlur(e,(0,0),1.5);w=1+30*np.clip((e-.004)/.006,0,1)**2*(1-.6*stiff);w[:3]=w[-3:]=1e3;w[:,-3:]=1e3
k['raw']=torch.tensor(raw,dtype=torch.float32);k['P']=torch.tensor(Q,dtype=torch.float32);n=normals(k['P']);k['n']=n[0] if isinstance(n,tuple) else n;torch.save(k,f'fit_{c}.pt');e=np.linalg.norm(Q-P,axis=-1)*1000;print(c,'moved mm: median %.2f p95 %.2f max %.2f'%(np.median(e),np.percentile(e,95),e.max()),k['n'].shape)
