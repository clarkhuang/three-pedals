# coast.py work out : Highway 1 at Big Sur, southbound, so the sea is on the right, past the edge of our own lane, from OpenStreetMap and USGS 3DEP heights.
# Input: work/bigsur0.osm (the CA 1 ways and the coastline). Writes work/bigsur.json (same form as stitch.py) and out/bigsur.json (what the game loads).
# Bridges are measured, not drawn on the heights: lidar has them taken out, so the road runs level from one abutment to the other and `spans` tells the game where.
import json,math,sys,os,time,subprocess,numpy as np,xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from PIL import Image,ImageDraw
D,OUT=sys.argv[1:3];nm='bigsur';Rm=6371008.8;WIDTH=7.0;CELL=20;WEST=900;EAST=1100;PAD=700;YSIG=22;XSIG=4
WAYS='349374502 349374503 120271129 120271130 120270833 120270844 121666414 121666418 552156208'.split() # north to south
LEAD,TAIL=700,900 # metres kept before the first bridge and after the last
NAME={'349374503':'Garrapata Creek','120271130':'Rocky Creek Bridge','120270844':'Bixby Creek Bridge','121666418':'Little Sur River'}
ARCH={'120271130','120270844','349374503'} # open-spandrel concrete arches of 1931 and 1932; the Little Sur crossing is a low girder
def smooth(a,sig):
    k=int(sig*4)+1;w=np.exp(-.5*(np.arange(-k,k+1)/sig)**2);w/=w.sum();return np.convolve(np.pad(a,k,mode='edge'),w,'valid')
r=ET.parse(f'{D}/{nm}0.osm').getroot();N={n.get('id'):(float(n.get('lat')),float(n.get('lon'))) for n in r.iter('node')}
W={w.get('id'):([x.get('ref') for x in w.iter('nd')],{x.get('k'):x.get('v') for x in w.iter('tag')}) for w in r.iter('way')}
dist=lambda a,b:math.hypot((a[0]-b[0])*math.pi/180*Rm,(a[1]-b[1])*math.pi/180*Rm*math.cos(math.radians(a[0])))
P=[];br={}
for w in WAYS:
    q=[N[i] for i in W[w][0]];q=q if q[0][0]>q[-1][0] else q[::-1]
    if P:assert dist(P[-1],q[0])<.5,w
    a=len(P)-1 if P else 0;P+=q[1:] if P else q;
    if w in NAME:br[w]=(a,len(P)-1)
la0,lo0=P[0];c0=math.cos(math.radians(la0));json.dump({'pts':P},open(f'{D}/{nm}.json','w'))
to=lambda la,lo:((lo-lo0)*math.pi/180*Rm*c0,-(la-la0)*math.pi/180*Rm)
X=np.array([to(*p) for p in P]);s=np.r_[0,np.cumsum(np.hypot(*np.diff(X,axis=0).T))];B=[(w,s[a],s[b]) for w,(a,b) in br.items()]
a,b=B[0][1]-LEAD,B[-1][2]+TAIL;n=int(round((b-a)/4))+1;f=np.linspace(a,b,(n-1)*4+1);xs=smooth(np.interp(f,s,X[:,0]),XSIG)[::4];zs=smooth(np.interp(f,s,X[:,1]),XSIG)[::4]
x0,x1=xs.min()-WEST,xs.max()+EAST;z0,z1=zs.min()-PAD,zs.max()+PAD;nx=int((x1-x0)/CELL)+1;nz=int((z1-z0)/CELL)+1;print('length',round(b-a),'n',n,'grid',nx,nz,'m',round(x1-x0),round(z1-z0))
# heights in strips, each asked for in map metres with matching proportions
def dem(za,zb,i):
    ll=lambda x,z:(lo0+x/(Rm*c0)*180/math.pi,la0-z/Rm*180/math.pi);lo,la=ll(np.array([x0-30,x1+30]),np.array([zb+30,za-30]));R=6378137;mx=np.radians(lo)*R;my=R*np.log(np.tan(math.pi/4+np.radians(la)/2));w=1000;h=round(w*(my[1]-my[0])/(mx[1]-mx[0]));p=f'{D}/{nm}_dem{i}.tif'
    for t in range(5):
        if os.path.exists(p) and os.path.getsize(p)>1e6:break
        time.sleep(t*3);subprocess.run(['curl','-s','-m','55','-o',p,f'https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage?bbox={mx[0]},{my[0]},{mx[1]},{my[1]}&bboxSR=3857&imageSR=3857&size={w},{h}&format=tiff&pixelType=F32&interpolation=RSP_BilinearInterpolation&f=image'])
    M=np.asarray(Image.open(p)).astype(float);return np.where((M<-100)|np.isnan(M),0,M)
K=6;zz=np.linspace(z0,z1,K+1)
with ThreadPoolExecutor(3) as ex:S=list(ex.map(lambda i:dem(zz[i],zz[i+1],i),range(K)))
def H_(x,z):
    x=np.asarray(x,float);z=np.asarray(z,float);o=np.zeros(x.shape);j=np.clip(((z-z0)/(z1-z0)*K).astype(int),0,K-1)
    for i in range(K):
        q=j==i
        if not q.any():continue
        M=S[i];h,w=M.shape;u=np.clip((x[q]-(x0-30))/(x1-x0+60)*w-.5,0,w-1.01);v=np.clip((z[q]-(zz[i]-30))/(zz[i+1]-zz[i]+60)*h-.5,0,h-1.01);a=u.astype(int);k=v.astype(int);e=u-a;g=v-k;o[q]=(M[k,a]*(1-e)+M[k,a+1]*e)*(1-g)+(M[k+1,a]*(1-e)+M[k+1,a+1]*e)*g
    return o
y=H_(xs,zs);S4=(b-a)/(n-1);spans=[]
for w,p,q in B: # level the road over each gap, with a little beyond each end where the lidar already falls away
    p-=a;q-=a;i,j=int((p-10)/S4),int(math.ceil((q+10)/S4));y0,y1=y[max(0,i-3):i+1].max(),y[j:j+4].max();lo=y[i:j].min();y[i:j+1]=np.linspace(y0,y1,j+1-i);spans.append([round(p),round(q),NAME[w],1 if w in ARCH else 0]);print(NAME[w],round(p),round(q),'road',round(y0,1),round(y1,1),'ground',round(lo,1))
y=smooth(y,YSIG/4);g=np.gradient(y)/4*100
gx,gz=np.meshgrid(x0+np.arange(nx)*CELL,z0+np.arange(nz)*CELL);H=H_(gx,gz)
# the sea: everything west of the mapped coastline
m=8;im=Image.new('L',(int((x1-x0)/m)+3,int((z1-z0)/m)+3),0);d=ImageDraw.Draw(im)
for nd,t in W.values():
    if t.get('natural')=='coastline':d.line([((to(*N[i])[0]-x0)/m+1,(to(*N[i])[1]-z0)/m+1) for i in nd],fill=1,width=1)
ImageDraw.floodfill(im,(0,im.height//2),2);sea=np.asarray(im)==2;u=np.clip(((gx-x0)/m+1).round().astype(int),0,im.width-1);v=np.clip(((gz-z0)/m+1).round().astype(int),0,im.height-1);wet=sea[v,u];print('sea',round(wet.mean()*100),'%')
dp=wet.astype(float) # shelving: deeper the further from land
for _ in range(14):q=np.pad(dp,1,mode='edge');dp=np.minimum(dp,(q[:-2,1:-1]+q[2:,1:-1]+q[1:-1,:-2]+q[1:-1,2:])/4)
H=np.where(wet,-1.5-24*dp**2,np.maximum(H,.6));base=math.floor(min(H.min(),y.min()));H=H-base;y=y-base;hd=np.unwrap(np.arctan2(np.gradient(zs),np.gradient(xs)));kp=np.abs(np.gradient(hd))/4
print('height',base,y.min().round(1),y.max().round(1),'grade %',g.min().round(1),g.max().round(1),'tightest radius',round(1/kp[4:-4].max()),'highest ground',H.max().round())
names=[[0,'Garrapata']]+[[max(0,a-30),t] if k else [max(1,a-30),t] for k,(a,_,t,_) in enumerate(spans)];names+=[[spans[0][1]+60,'Rocky Point'],[spans[1][1]+60,'Rocky Creek'],[spans[2][1]+60,'Hurricane Point'],[spans[3][1]+60,'Point Sur']];names.sort()
o={'name':nm,'closed':False,'step':S4,'width':WIDTH,'base':base,'sea':-base,'spans':spans,'x':[round(v*20) for v in xs],'z':[round(v*20) for v in zs],'y':[round(v*50) for v in y],'names':names,'terrain':{'x0':round(x0,1),'z0':round(z0,1),'cell':CELL,'nx':nx,'nz':nz,'h':[int(round(v*4)) for v in H.ravel()]}}
p=f'{OUT}/{nm}.json';json.dump(o,open(p,'w'),separators=(',',':'));print(p,os.path.getsize(p)//1024,'KB')
