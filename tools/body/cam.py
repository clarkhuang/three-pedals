# cam.py : the studio cameras without torch, for machines that only have numpy and Pillow.
#   python3 cam.py views t fl rl       -> camera specs for dev/shot.mjs
#   python3 cam.py compare t fl rl ..  -> dev/out/cmp_t.jpg, Porsche's photo left, the game right, same camera
import gzip,io,zipfile,pickle,sys,os,subprocess,numpy as np
HERE=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.abspath(HERE+'/../..');V=['sd','fr','fl','rl','hr','rr'];NAME={'sd':'low-side-left','fr':'low-front','fl':'low-front-left','rl':'low-rear-left','hr':'high-rear-left','rr':'low-rear'}
def load(p): # reads the tensors of a torch file as arrays
    z=zipfile.ZipFile(io.BytesIO(gzip.open(p).read()));nm=z.namelist();pk=next(n for n in nm if n.endswith('data.pkl'));root=pk[:-8];T={'FloatStorage':np.float32,'DoubleStorage':np.float64,'LongStorage':np.int64}
    def rebuild(st,off,size,stride,*a):
        n=int(np.prod(size)) if len(size) else 1;x=st[off:];return np.lib.stride_tricks.as_strided(x,tuple(size),[s*x.itemsize for s in stride]).copy()
    class U(pickle.Unpickler):
        def find_class(s,m,n):
            if n in T:return T[n]
            if n=='_rebuild_tensor_v2':return rebuild
            if m=='collections':return dict
            if m.startswith('numpy'):return super().find_class(m,n)
            return lambda *a,**k:a
        def persistent_load(s,pid):return np.frombuffer(z.read(root+'data/'+pid[2]),pid[1])
    return U(io.BytesIO(z.read(pk))).load()
def rot(w):
    a=np.linalg.norm(w)
    if a<1e-12:return np.eye(3)
    k=w/a;K=np.array([[0,-k[2],k[1]],[k[2],0,-k[0]],[-k[1],k[0],0]]);return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
class Cam:
    def __init__(s,c,v):
        i=V.index(v);C=np.load(HERE+'/cams.npz')['cams'][i];d=load(f'{HERE}/fit_{c}.pt.gz')['cam'][i];s.R=rot(d[:3])@rot(C[:3]);s.p=C[3:6]+d[3:6];s.f=float(np.exp(C[6]+d[6]))
    def proj(s,X):q=(np.asarray(X)-s.p)@s.R.T;return np.stack([960+s.f*q[...,0]/q[...,2],540+s.f*q[...,1]/q[...,2]],-1),q[...,2]
    def ray(s,px):d=np.stack([(px[...,0]-960)/s.f,(px[...,1]-540)/s.f,np.ones(px.shape[:-1])],-1)@s.R;return d/np.linalg.norm(d,axis=-1,keepdims=True)
    def spec(s):o=s.p+s.R[2]*8;return ','.join(f'{q:.4f}' for q in s.p)+'|'+','.join(f'{q:.4f}' for q in o)+f'|{2*np.degrees(np.arctan(540/s.f)):.4f}'
if __name__=='__main__':
    m,c,*v=sys.argv[1:];S=[Cam(c,q).spec() for q in v]
    if m=='views':print('\n'.join(S));sys.exit()
    from PIL import Image
    subprocess.run(['node','dev/shot.mjs',f'car.html?c={c}&studio=1'+os.environ.get('Q',''),f'dev/out/cmp_{c}.png',*S],cwd=ROOT,env={**os.environ,'W':'1920','H':'1080'});box=os.environ.get('BOX');r=[]
    for i,q in enumerate(v):
        a=Image.open(f'{ROOT}/reference/studio/{c}_{os.environ.get("P","van")}_{NAME[q]}.jpg').convert('RGB');b=Image.open(f'{ROOT}/dev/out/cmp_{c}{i}.png').convert('RGB');bx=tuple(map(int,box.split(','))) if box else (100,180,1860,920);a,b=a.crop(bx),b.crop(bx);w=990;h=a.height*w//a.width;o=Image.new('RGB',(1980,h));o.paste(a.resize((w,h),3),(0,0));o.paste(b.resize((w,h),3),(990,0));r.append(o)
    O=Image.new('RGB',(1980,sum(x.height for x in r)));y=0
    for x in r:O.paste(x,(0,y));y+=x.height
    O.save(f'{ROOT}/dev/out/cmp_{c}.jpg',quality=90)
