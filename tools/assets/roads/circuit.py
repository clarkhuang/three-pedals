# circuit.py work out [name ...]: US race circuits from OpenStreetMap ways, with heights from USGS 3DEP lidar.
# Input: work/<name>0.osm. Writes work/<name>.json (same form as stitch.py) and out/<name>.json (what the game loads).
# The lap is turned so the timing line sits at 160 m, where the game puts its gantry.
import json,math,sys,os,subprocess,numpy as np,xml.etree.ElementTree as ET
from PIL import Image
D,OUT=sys.argv[1:3];Rm=6371008.8;LINE=160
C={'laguna':dict(width=12.2,cell=12,margin=520,ysig=9,xsig=2.6,pits=['109859349'],
     ways='10464852 1315957508 1315957507 1315957502 1315957506 1315957503 1315957504 1315957505'.split(),line=(36.5864582,-121.7566371),
     names=[[0,'Start and finish'],[190,'Turn 1'],[560,'Andretti Hairpin'],[900,'Turn 3'],[1180,'Turn 4'],[1660,'Turn 5'],[2060,'Turn 6'],[2180,'Rahal Straight'],[2575,'The Corkscrew'],[2830,'Rainey Curve'],[3110,'Turn 10'],[3400,'Turn 11']]),
   'sebring':dict(width=13.4,cell=15,margin=520,ysig=12,xsig=3,pits=[],
     ways='426154257 426154259 1315957552 1315957553 1315957550 1315957551 426154258 1315957547 1315957548 1315957549 1315957546 1315957545 1315957544 1315957543 1315957541 1315957540 1315957539 1315957538 1315957537'.split(),line=(27.45035,-81.35370),
     names=[[0,'Start and finish'],[560,'Turn 1'],[1050,'Turn 3'],[1398,'Gurney Bend'],[2080,'Hairpin'],[2314,'Fangio'],[2890,'Cunningham Corner'],[3112,'Collier Curve'],[3400,'Tower Turn'],[3825,'Bishop Bend'],[4182,'Gendebien Bend'],[4400,'Le Mans Curve'],[4530,'Ullman Straight'],[5395,'Sunset Bend']]),
   'vir':dict(width=12.2,cell=15,margin=520,ysig=9,xsig=2.6,pits=['20265833'],
     ways='20293988 1315957517 1315957518 1315957519 1315957520 1315957521 1315957522 1315957523 1315957524 1315957525 1315957526 1315957527 1315957528 91012202 1315957529 1315957530 1315957516'.split(),line=(36.568816,-79.206685),
     names=[[0,'Start and finish'],[480,'Horseshoe'],[720,'Turn 3'],[975,'NASCAR Bend'],[1190,'Left Hook'],[1377,'The Snake'],[2000,'Climbing Esses'],[2545,'South Bend'],[2880,'Oak Tree'],[3150,'Back Straight'],[4190,'Roller Coaster'],[4560,'Hog Pen']]),
   'roadamerica':dict(width=12.2,cell=15,margin=520,ysig=9,xsig=2.6,pits=['110527554'],
     ways='122090289 122090268 122090299 122090258 122090260 122090240 122090275 122090272 122090284 122090298 110527567 122090265 122090279 122090248 122090267 122090239 122090291 122090276 122090286 122090295 122090252 122090243 122090251 122090282 122090297 122090270 122090263'.split(),line=(43.797925,-87.989629),
     names=[[0,'Start and finish'],[740,'Turn 1'],[1180,'Turn 3'],[1740,'Moraine Sweep'],[2380,'Turn 5'],[2690,'Turn 6'],[2950,'Turn 7'],[3040,'Hurry Downs'],[3340,'Turn 8'],[3540,'The Carousel'],[4290,'The Kink'],[4450,'Kettle Bottoms'],[5190,'Canada Corner'],[5330,'Thunder Valley'],[5540,'Bill Mitchell Bend'],[5830,'Turn 14']])}
def smooth(a,sig,closed=True):
    k=int(sig*4)+1;w=np.exp(-.5*(np.arange(-k,k+1)/sig)**2);w/=w.sum();return np.convolve(np.pad(a,k,mode='wrap'),w,'valid')
for nm in sys.argv[3:] or C:
    q=C[nm];r=ET.parse(f'{D}/{nm}0.osm').getroot();N={n.get('id'):(float(n.get('lat')),float(n.get('lon'))) for n in r.iter('node')}
    W={w.get('id'):([x.get('ref') for x in w.iter('nd')],{x.get('k'):x.get('v') for x in w.iter('tag')}) for w in r.iter('way')}
    P=[];names=[]
    for a,b in zip(q['ways'],q['ways'][1:]+q['ways'][:1]):assert W[a][0][-1]==W[b][0][0],(a,b);names.append((len(P),W[a][1].get('name')));P+=[N[i] for i in W[a][0][:-1]]
    la0,lo0=P[0];c0=math.cos(math.radians(la0));json.dump({'pts':P,'names':names},open(f'{D}/{nm}.json','w'))
    to=lambda la,lo:((lo-lo0)*math.pi/180*Rm*c0,-(la-la0)*math.pi/180*Rm)
    X=np.array([to(*p) for p in P]+[to(*P[0])]);s=np.r_[0,np.cumsum(np.hypot(*np.diff(X,axis=0).T))];L=s[-1]
    ln=to(*q['line']);f=np.linspace(0,L,int(L*4),endpoint=False);d=np.hypot(np.interp(f,s,X[:,0])-ln[0],np.interp(f,s,X[:,1])-ln[1]);a=f[d.argmin()]-LINE;print(nm,'length',round(L,1),'line at',round(f[d.argmin()]),'off by',round(d.min(),1))
    n=int(round(L/4));f=(a+np.linspace(0,L,n*4,endpoint=False))%L;xs=smooth(np.interp(f,s,X[:,0]),q['xsig'])[::4];zs=smooth(np.interp(f,s,X[:,1]),q['xsig'])[::4]
    x0,x1=xs.min()-q['margin'],xs.max()+q['margin'];z0,z1=zs.min()-q['margin'],zs.max()+q['margin'];nx=int((x1-x0)/q['cell'])+1;nz=int((z1-z0)/q['cell'])+1
    ll=lambda x,z:(lo0+x/(Rm*c0)*180/math.pi,la0-z/Rm*180/math.pi)
    lo,la=ll(np.array([x0-30,x1+30]),np.array([z1+30,z0-30]));w=2000;R=6378137;mx=np.radians(lo)*R;my=R*np.log(np.tan(math.pi/4+np.radians(la)/2));h=round(w*(my[1]-my[0])/(mx[1]-mx[0])) # map metres: the server widens the box if its shape and the picture's differ
    p=f'{D}/{nm}_dem.tif'
    if not os.path.exists(p):subprocess.run(['curl','-s','-m','55','-o',p,f'https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage?bbox={mx[0]},{my[0]},{mx[1]},{my[1]}&bboxSR=3857&imageSR=3857&size={w},{h}&format=tiff&pixelType=F32&interpolation=RSP_BilinearInterpolation&f=image'],check=True)
    M=np.asarray(Image.open(p)).astype(float);h,w=M.shape;M=np.where(M<-100,np.nan,M);M=np.where(np.isnan(M),np.nanmedian(M),M)
    def H_(x,z):
        u=(x-(x0-30))/(x1-x0+60)*w-.5;v=(z-(z0-30))/(z1-z0+60)*h-.5;u=np.clip(u,0,w-1.01);v=np.clip(v,0,h-1.01);i=u.astype(int);k=v.astype(int);a=u-i;b=v-k;return (M[k,i]*(1-a)+M[k,i+1]*a)*(1-b)+(M[k+1,i]*(1-a)+M[k+1,i+1]*a)*b
    y=smooth(H_(xs,zs),q['ysig']/4);gx,gz=np.meshgrid(x0+np.arange(nx)*q['cell'],z0+np.arange(nz)*q['cell']);H=H_(gx,gz)
    base=math.floor(min(H.min(),y.min()));H-=base;y-=base;g=np.gradient(y)/4*100;hd=np.unwrap(np.arctan2(np.gradient(zs),np.gradient(xs)));kp=smooth(np.gradient(hd)/4,2)
    print(' n',n,'height',base,y.min().round(1),y.max().round(1),'grade %',g.min().round(1),g.max().round(1),'grid',nx,nz)
    pk=[i for i in range(n) if abs(kp[i])>.006 and abs(kp[i])==np.abs(kp[np.arange(i-9,i+10)%n]).max()];print(' bends (m, radius, + is right):',[(i*4,round(1/kp[i])) for i in pk])
    nmz=sorted([round((s[i]-a)%L),t] for i,t in names if t and 'Raceway' not in t);print(' ways:',nmz)
    # concrete walls, fences, bridges and single trees near the lap, from the map
    hw=q['width']/2;walls=[];trees=[];bridges=[];nrm=np.c_[-np.sin(hd),np.cos(hd)]
    def near(p):d=np.hypot(xs-p[0],zs-p[1]);i=int(d.argmin());return d[i],i
    for nd,t in W.values():
        k={'wall':0,'guard_rail':1,'fence':2}.get(t.get('barrier'),-1);Q=[to(*N[i]) for i in nd if i in N]
        if k>=0:
            run=[]
            for (x,z),(x2,z2) in zip(Q,Q[1:]+Q[-1:]):
                m=max(1,int(math.hypot(x2-x,z2-z)//6))
                for u in range(m):
                    px,pz=x+(x2-x)*u/m,z+(z2-z)*u/m;dd=near((px,pz))[0]
                    if hw+1.2<dd<110:run+=[round(px,1),round(pz,1)]
                    else:
                        if len(run)>3:walls.append([k]+run)
                        run=[]
            if len(run)>3:walls.append([k]+run)
        if t.get('bridge')=='yes' and t.get('highway')!='raceway':
            F=[(x+(x2-x)*u/20,z+(z2-z)*u/20) for (x,z),(x2,z2) in zip(Q,Q[1:]) for u in range(20)]
            if F:
                b=min(F,key=lambda p:near(p)[0]);d,i=near(b)
                if d<4:v=np.array(Q[-1])-np.array(Q[0]);bridges.append([i*4,round(float(np.arctan2(v[0],v[1])),3),round(float(np.hypot(*v)),1),2.6 if t.get('highway')=='footway' else 7,round((Q[0][0]+Q[-1][0])/2,1),round((Q[0][1]+Q[-1][1])/2,1)])
    for n in r.iter('node'):
        if any(x.get('k')=='natural' and x.get('v')=='tree' for x in n.iter('tag')):
            p=to(float(n.get('lat')),float(n.get('lon')));dd=near(p)[0]
            if hw+2<dd<400:trees.append([round(p[0],1),round(p[1],1)])
    print(' walls',len(walls),'points',sum(len(w)//2 for w in walls),'bridges',bridges,'trees',len(trees))
    o={'name':nm,'closed':True,'step':float(L/len(xs)),'width':q['width'],'base':base,'x':[round(v*20) for v in xs],'z':[round(v*20) for v in zs],'y':[round(v*50) for v in y],'names':q['names'],'walls':walls,'bridges':bridges,'trees':trees,'terrain':{'x0':round(x0,1),'z0':round(z0,1),'cell':q['cell'],'nx':nx,'nz':nz,'h':[int(round(v*4)) for v in H.ravel()]}}
    p=f'{OUT}/{nm}.json';json.dump(o,open(p,'w'),separators=(',',':'));print(' ',p,os.path.getsize(p)//1024,'KB')
