import json,math,sys,os,subprocess,numpy as np,io
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
G='../roads/work';A='../../../assets';Rm=6371008.8
nm=sys.argv[1];res=float(sys.argv[2])
rev=False
la0,lo0=json.load(open(f'{G}/{nm}.json'))['pts'][0];c0=math.cos(math.radians(la0))
T=json.load(open(f'{A}/geo/{nm}.json'))['terrain'];x0,z0=T['x0'],T['z0'];w=(T['nx']-1)*T['cell'];h=(T['nz']-1)*T['cell']
W,H=int(w/res),int(h/res);print(nm,'m',w,h,'px',W,H,flush=True)
def merc(x,z):
    lon=lo0+x/(Rm*c0)*180/math.pi;lat=la0-z/Rm*180/math.pi;r=np.radians(lat);R=6378137
    return np.radians(lon)*R,R*np.log(np.tan(math.pi/4+r/2))
mx0,my1=merc(x0,z0);mx1,my0=merc(x0+w,z0+h)
os.makedirs(f'raw_{nm}',exist_ok=True)
def get(p,u):
    for k in range(4):
        if os.path.exists(p) and os.path.getsize(p)>500: return p
        subprocess.run(['curl','-s','-m','40','-o',p,u])
    print('miss',p);return None
if nm=='ring':
    mp=res/c0*1.0; N=2000; nx=math.ceil((mx1-mx0)/mp/N); ny=math.ceil((my1-my0)/mp/N)
    def job(q):
        i,j=q;b=(mx0+i*N*mp,my1-(j+1)*N*mp,mx0+(i+1)*N*mp,my1-j*N*mp)
        return q,get(f'raw_{nm}/{res}_{i}_{j}.jpg',f"https://geo4.service24.rlp.de/wms/rp_dop20.fcgi?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=rp_dop20&STYLES=&CRS=EPSG:3857&BBOX={b[0]},{b[1]},{b[2]},{b[3]}&WIDTH={N}&HEIGHT={N}&FORMAT=image/jpeg")
    ox,oy=mx0,my1
else:
    z=16;N=256;mp=2*math.pi*6378137/256/2**z;O=math.pi*6378137
    ix0=int((mx0+O)/mp//256);iy0=int((O-my1)/mp//256);nx=int((mx1+O)/mp//256)-ix0+1;ny=int((O-my0)/mp//256)-iy0+1
    def job(q):
        i,j=q;return q,get(f'raw_{nm}/{z}_{i+ix0}_{j+iy0}.jpg',f"https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{j+iy0}/{i+ix0}")
    ox,oy=ix0*256*mp-O,O-iy0*256*mp
print('tiles',nx,ny,'mp',mp,flush=True)
M=np.zeros((ny*N,nx*N,3),np.uint8)
with ThreadPoolExecutor(12) as ex:
    for (i,j),p in ex.map(job,[(i,j) for j in range(ny) for i in range(nx)]):
        if p: M[j*N:(j+1)*N,i*N:(i+1)*N]=np.asarray(Image.open(p).convert('RGB'))
# resample to local grid (mercator is near-affine at this size: nearest+bilinear)
gx=x0+(np.arange(W)+.5)*res;gz=z0+(np.arange(H)+.5)*res
u,_=merc(gx,gz[:1].repeat(W));_,v=merc(gx[:1].repeat(H),gz)
u=(u-ox)/mp-.5;v=(oy-v)/mp-.5
i=np.clip(np.floor(u).astype(int),0,M.shape[1]-2);k=np.clip(np.floor(v).astype(int),0,M.shape[0]-2);fu=(u-i)[None,:,None].astype('f4');fv=(v-k)[:,None,None].astype('f4')
a=M[k][:,i]*(1-fu)+M[k][:,i+1]*fu;b=M[k+1][:,i]*(1-fu)+M[k+1][:,i+1]*fu
out=(a*(1-fv)+b*fv).astype(np.uint8);Image.fromarray(out).save(f'{nm}.png');Image.fromarray(out).resize((W*900//H if H>W else 1400,900 if H>W else H*1400//W)).save(f'{nm}_s.jpg')
