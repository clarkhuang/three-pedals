# gloss.py : the surface directions that paint and glass reflect with. The fitted skin is right to a few millimetres, but a
# mirror finish shows waves far smaller than that. So reflections get their own smooth field; the shape itself does not move.
import numpy as np,cv2,scipy.sparse as sp
from scipy.sparse.linalg import splu
def d2(n,mir,odd): # second differences along one axis; mirrored over the centreline for the across direction
    r=[];q=0
    for i in range(-1 if mir else 0,n-2):
        for j,v in zip(range(i,i+3),(1,-2,1)):r.append((q,abs(j),-v if (j<0 and odd) else v))
        q+=1
    a=np.array(r);return sp.csr_matrix((a[:,2],(a[:,0].astype(int),a[:,1].astype(int))),(q,n))
def gloss(P,n,cls,L=.95,lim=14.):
    """P,n: H x W x 3. cls: which panel group each point belongs to (flush skin, or intakes and diffuser). lim: degrees a real crease must exceed"""
    H,W=P.shape[:2];hr=np.linalg.norm(np.diff(P,axis=0),axis=-1).mean();hc=np.linalg.norm(np.diff(P,axis=1),axis=-1).mean();lr,lc=(L/6.283/hr)**4,(L/6.283/hc)**4;E=sp.identity
    Dr=sp.kron(d2(H,False,False),E(W)).tocsr();C=[sp.kron(E(H),d2(W,True,o)).tocsr() for o in(True,False)];f=cls.ravel();n=n.copy();n[:,0,0]=0;n[:,1,0]*=.3;n[:,2,0]*=.7 # no ridge down the middle
    same=lambda D:np.asarray((abs(D).sign()@sp.diags((f*1.)**2)@np.ones(H*W))/3-((abs(D).sign()@(f*1.))/3)**2<1e-6)*1. # no smoothing across a change of panel
    sr=same(Dr)+1e-4;sc=[same(D)+1e-4 for D in C];w=np.ones((H,W));Q=n
    for it in range(5):
        A=[(sp.diags(w.ravel())+lr*Dr.T@sp.diags(sr)@Dr+lc*D.T@sp.diags(s)@D).tocsc() for D,s in zip(C,sc)];F=[splu(a) for a in A]
        Q=np.stack([F[0 if j==0 else 1].solve((w*n[...,j]).ravel()).reshape(H,W) for j in range(3)],-1);Q/=np.linalg.norm(Q,axis=-1,keepdims=True)
        e=np.degrees(np.arccos(np.clip((Q*n).sum(-1),-1,1)));e=cv2.GaussianBlur(e.astype(np.float32),(0,0),1.2);w=1+60*np.clip((e-lim)/lim,0,1)**2
    Q[:,0,0]=0;Q/=np.linalg.norm(Q,axis=-1,keepdims=True);return Q,e
if __name__=='__main__': # python3 gloss.py t [L] [lim] : redo only this field in assets/body_t.json
    import sys,json,base64;c=sys.argv[1];o=f'../../assets/body_{c}.json';b=base64.b64decode(json.load(open(o))['b64']);H,W=map(int,np.frombuffer(b[:4],np.int16));m=H*W
    P=np.frombuffer(b[8:8+m*6],np.int16).reshape(H,W,3)/1e4;k=np.pad(P,((1,1),(1,1),(0,0)),mode='edge');k[1:-1,0]=P[:,1]*[-1,1,1];k[0,1:-1]=2*P[0]-P[1];k[-1,1:-1]=2*P[-1]-P[-2];k[1:-1,-1]=2*P[:,-1]-P[:,-2];n=np.cross(k[1:-1,2:]-k[1:-1,:-2],k[2:,1:-1]-k[:-2,1:-1]);n/=np.linalg.norm(n,axis=-1,keepdims=True)+1e-9
    g=cv2.resize(cv2.imread(f'../../assets/skin_{c}_m.webp'),(W,H),interpolation=cv2.INTER_AREA);cls=np.where((g[...,2]>128)|(P[...,1]>.60),1,3) # glass and lamps sit flush with the paint; intakes do not
    Q,e=gloss(P,n,cls,*map(float,sys.argv[2:4]));print(c,'turned degrees: median %.1f p95 %.1f'%(np.median(e),np.percentile(e,95)));json.dump({'b64':base64.b64encode(b[:8+m*7]+np.round(Q*127).astype(np.int8).tobytes()).decode()},open(o,'w'))
