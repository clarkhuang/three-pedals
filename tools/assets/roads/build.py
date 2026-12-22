import json,math,sys,os,subprocess,numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
D=sys.argv[1];OUT=sys.argv[2];Rm=6371008.8;Z=13
def tile(tx,ty):
    p=f'{D}/tiles/{Z}_{tx}_{ty}.png'
    if not os.path.exists(p): subprocess.run(['curl','-s','-m','30','-o',p,f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{tx}/{ty}.png'],check=True)
    a=np.asarray(Image.open(p).convert('RGB')).astype(float);return a[...,0]*256+a[...,1]+a[...,2]/256-32768
def smooth(a,sig,closed):
    k=int(sig*4)+1;w=np.exp(-.5*(np.arange(-k,k+1)/sig)**2);w/=w.sum()
    return np.convolve(np.pad(a,k,mode='wrap' if closed else 'edge'),w,'valid')
def go(nm,closed,width,crop,ysig,xsig,cell,margin,rev=False):
    j=json.load(open(f'{D}/{nm}.json'));P=j['pts']
    if rev:P=P[::-1]
    la0,lo0=P[0];c0=math.cos(math.radians(la0))
    to=lambda la,lo:((lo-lo0)*math.pi/180*Rm*c0,-(la-la0)*math.pi/180*Rm)
    X=np.array([to(*p) for p in P]);cum0=None
    if closed:X=np.vstack([X,X[:1]])
    keep=np.r_[True,np.hypot(*np.diff(X,axis=0).T)>.3];idx=np.cumsum(keep)-1;X=X[keep]
    s=np.r_[0,np.cumsum(np.hypot(*np.diff(X,axis=0).T))];L=s[-1]
    a,b=crop or (0,L);n=int(round((b-a)/4));t=np.linspace(a,b,n,endpoint=not closed)
    # Catmull-like: linear resample fine then gaussian
    f=np.linspace(a,b,n*4,endpoint=not closed);xs=np.interp(f,s,X[:,0]);zs=np.interp(f,s,X[:,1])
    xs=smooth(xs,xsig,closed)[::4];zs=smooth(zs,xsig,closed)[::4]
    x0,x1=xs.min()-margin,xs.max()+margin;z0,z1=zs.min()-margin,zs.max()+margin
    nx=int((x1-x0)/cell)+1;nz=int((z1-z0)/cell)+1
    N=2**Z
    def px(x,z):
        lon=lo0+x/(Rm*c0)*180/math.pi;lat=la0-z/Rm*180/math.pi;r=np.radians(lat)
        return (lon+180)/360*N*256-.5,(1-np.log(np.tan(r)+1/np.cos(r))/math.pi)/2*N*256-.5
    gx,gz=np.meshgrid(x0+np.arange(nx)*cell,z0+np.arange(nz)*cell);u,v=px(gx,gz)
    tx0,tx1=int(u.min()//256),int(u.max()//256)+1;ty0,ty1=int(v.min()//256),int(v.max()//256)+1
    jobs=[(x,y) for y in range(ty0,ty1+1) for x in range(tx0,tx1+1)]
    with ThreadPoolExecutor(8) as ex:R=list(ex.map(lambda q:tile(*q),jobs))
    M=np.zeros(((ty1-ty0+1)*256,(tx1-tx0+1)*256))
    for (x,y),r in zip(jobs,R):M[(y-ty0)*256:(y-ty0+1)*256,(x-tx0)*256:(x-tx0+1)*256]=r
    def samp(u,v):
        u=u-tx0*256;v=v-ty0*256;i=np.floor(u).astype(int);k=np.floor(v).astype(int);fu=u-i;fv=v-k
        return (M[k,i]*(1-fu)+M[k,i+1]*fu)*(1-fv)+(M[k+1,i]*(1-fu)+M[k+1,i+1]*fu)*fv
    H=samp(u,v);y=smooth(samp(*px(xs,zs)),ysig/4,closed)
    for _ in range(3):
        gg=np.clip(np.gradient(y)/4,-.115,.165);y2=np.cumsum(gg)*4;y=y2+smooth(y-y2,60,closed) if not closed else (lambda e:y2+smooth(e,60,True))(y-y2)
    base=math.floor(min(H.min(),y.min()));H-=base;y-=base
    g=np.gradient(y)/4*100;dx=np.gradient(xs);dz=np.gradient(zs);h=np.unwrap(np.arctan2(dz,dx));kap=np.gradient(h)/np.hypot(dx,dz)
    print(nm,'L',b-a,'n',n,'elev',base,y.min(),y.max(),'grade%',g.min().round(1),g.max().round(1),'minR',(1/np.abs(kap[3:-3]).max()).round(1),'grid',nx,nz)
    names=[]
    if 'names' in j:
        for i,nmx in j['names']:
            if nmx: names.append([round(float(s[idx[min(i,len(idx)-1)]]-a),0),nmx])
    o={'name':nm,'closed':closed,'step':(b-a)/n if closed else (b-a)/(n-1),'width':width,'base':base,'x':[round(v*20) for v in xs],'z':[round(v*20) for v in zs],'y':[round(v*50) for v in y],'names':names,'terrain':{'x0':round(x0,1),'z0':round(z0,1),'cell':cell,'nx':nx,'nz':nz,'h':[int(round(v*4)) for v in H.ravel()]}}
    p=f'{OUT}/{nm}.json';json.dump(o,open(p,'w'),separators=(',',':'));print(p,os.path.getsize(p)//1024,'KB')
go('ring',True,9.0,None,48,2.5,30,900)
go('drag',False,6.6,(3000,13000),34,2.0,30,1200)
go('pike',False,6.4,(5000,15000),45,6.0,40,1300)
