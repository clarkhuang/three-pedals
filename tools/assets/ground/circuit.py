# circuit.py work name : what the game shows around a US race circuit, from the NAIP photo (naip.py) and the map.
# mask_<name>.png   red: 0 open, 1 trees, 2 dense trees, 3 water (x85). green: bare ground, meaning tarmac, concrete, sand or gravel.
# ortho_<name>_*.webp  the photo with trees painted out near the lap, buildings_<name>.json
import sys,json,os,math,re,numpy as np,xml.etree.ElementTree as ET
try:import cv2
except ImportError:sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import pix as cv2
D,nm=sys.argv[1:3];A='../../../assets';J=json.load(open(f'{A}/geo/{nm}.json'));T=J['terrain'];w=(T['nx']-1)*T['cell'];h=(T['nz']-1)*T['cell'];cell=2.5;mw,mh=int(w/cell),int(h/cell);Rm=6371008.8
im=cv2.imread(f'work/{nm}.png').astype(np.float32);a=cv2.resize(im,(mw,mh),interpolation=cv2.INTER_AREA);B,G,R=[a[...,i] for i in range(3)];L=R*.3+G*.59+B*.11;ex=G-(R+B)/2;sat=a.max(-1)-a.min(-1)
sd=np.sqrt(np.maximum(0,cv2.blur(L*L,(5,5))-cv2.blur(L,(5,5))**2))
if nm=='laguna':tree=(L<84)&(R<G+4);water=(np.abs(L-112)<22)&(B>R+14)&(sd<5);bare=((sat<34)&(L>112))|(L>158)
elif nm in('vir','roadamerica'): # woods are dark, green and rough at this scale; the Dan River at VIR is smooth, brown and nearly grey
    f=lambda v:cv2.blur(v,(7,7));tree=(f(L)<(124 if nm=='vir' else 117))&(f(R-G)<-7)&(f(sd)>5);water=(np.abs(f(L)-129)<11)&(f(sd)<3.4)&(f(sat)<16)&(nm=='vir');bare=((sat<16)&(L>150))|(L>188)
else:tree=(L<116)&(ex>-2)&(sat>12);water=(L<112)&(sd<4)&(B<G-14)&(G>=R);bare=(L>188)|((sat<16)&(L>120))
k=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n))
nodes={};ways=[];r=ET.parse(f'{D}/{nm}0.osm').getroot();la0,lo0=json.load(open(f'{D}/{nm}.json'))['pts'][0];c0=math.cos(math.radians(la0));to=lambda la,lo:((lo-lo0)*math.pi/180*Rm*c0,-(la-la0)*math.pi/180*Rm)
for n in r.iter('node'):nodes[n.get('id')]=to(float(n.get('lat')),float(n.get('lon')))
for q in r.iter('way'):ways.append((np.array([nodes[x.get('ref')] for x in q.iter('nd') if x.get('ref') in nodes]),{x.get('k'):x.get('v') for x in q.iter('tag')}))
px=lambda P,s:np.round((P-[T['x0'],T['z0']])/s).astype(np.int32)
W=np.zeros((mh,mw),np.uint8)
for P,t in ways:
    if t.get('natural')=='water' and len(P)>3:cv2.fillPoly(W,[px(P,cell)],1)
water=(W>0)|(water if nm=="vir" else False);tree=cv2.morphologyEx(tree.astype(np.uint8),cv2.MORPH_OPEN,k(2));tree&=~cv2.dilate(W,k(3))
for P,t in ways:
    if 'building' in t and len(P)>3: # a big roof throws a shadow that reads as trees
        b=np.zeros_like(tree);cv2.fillPoly(b,[px(P,cell)],1);tree[cv2.dilate(b,k(3 if cv2.contourArea(P.astype(np.float32))<500 else 11))>0]=0
bare=cv2.morphologyEx((bare&(tree==0)&~water).astype(np.uint8),cv2.MORPH_OPEN,k(3))
X=np.array(J['x'])/20;Z=np.array(J['z'])/20;road=np.full((mh,mw),255,np.uint8);cv2.polylines(road,[px(np.c_[X,Z],cell)],True,0,1);dist=cv2.distanceTransform(road,cv2.DIST_L2,5)*cell
m=np.where(water,3,np.where(tree>0,np.where(cv2.blur(tree.astype(np.float32),(9,9))>.8,2,1),0)).astype(np.uint8);out=np.stack([m*0,cv2.GaussianBlur(bare*255,(0,0),.8),m*85],-1).astype(np.uint8)
cv2.imwrite(f'{A}/mask_{nm}.png',out,[cv2.IMWRITE_PNG_COMPRESSION,9]);print(nm,'mask',mw,mh,'open/tree/dense/water %',[float(round((m==i).mean()*100,1)) for i in range(4)],'bare',round(bare.mean()*100,1),os.path.getsize(f'{A}/mask_{nm}.png')//1024,'KB')
cv2.imwrite(f'work/{nm}_m.jpg',np.hstack([a,np.stack([W*200,bare*170,tree*220],-1)]))
# photo tiles: the lap is drawn by the game, so its own painted lines and nearby tree shadows would double up
n=2;S=2048;pxm=w/(n*S);H=round(h/pxm);ny=-(-H//S);p=cv2.resize(im,(n*S,H),interpolation=cv2.INTER_AREA);d2=cv2.resize(dist,(n*S,H));t2=cv2.resize(cv2.dilate(tree,k(5)),(n*S,H),interpolation=cv2.INTER_NEAREST)
f=((d2<J['width']/2+.6)|((t2>0)&(d2<70))).astype(np.float32);keep=1-f;num=cv2.GaussianBlur(p*keep[...,None],(0,0),14);den=cv2.GaussianBlur(keep,(0,0),14)[...,None];num2=cv2.GaussianBlur(p*keep[...,None],(0,0),60);den2=cv2.GaussianBlur(keep,(0,0),60)[...,None];fl=np.where(den>.03,num/np.maximum(den,1e-3),num2/np.maximum(den2,1e-3));fs=cv2.GaussianBlur(f,(0,0),1.2)[...,None];p=p*(1-fs)+fl*fs
if ny*S>H:p=np.pad(p,((0,ny*S-H),(0,0),(0,0)),mode='edge')
for j in range(ny):
    for i in range(n):
        f=f'{A}/ortho_{nm}_{i}_{j}.webp';q=78
        while True:
            cv2.imwrite(f,p[j*S:(j+1)*S,i*S:(i+1)*S].clip(0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q])
            if os.path.getsize(f)<980000:break
            q-=6
        print(i,j,'quality',q,os.path.getsize(f)//1024,'KB')
json.dump({'x0':T['x0'],'z0':T['z0'],'px':pxm,'nx':n,'ny':ny,'size':S,'mask':{'cell':cell,'w':mw,'h':mh}},open(f'{A}/ortho_{nm}.json','w'))
out=[]
for P,t in ways:
    if 'building' not in t or len(P)<4:continue
    c=P.mean(0);d=np.hypot(X-c[0],Z-c[1]).min()
    if d>520:continue
    (cx,cz),(bw,bh),an=cv2.minAreaRect(P.astype(np.float32));th=math.radians(an);ar=bw*bh
    if ar<14 or d<J['width']/2+4:continue
    g=t['building'];lv=t.get('building:levels');H=min(12,float(lv)*3.3+.6) if lv else 6.5 if g=='grandstand' else 9 if g=='hangar' else 7 if ar>700 else 5 if ar>120 else 3;ty=3 if g=='grandstand' else 1 if ar>160 or g in('hangar','garage','roof') else 0
    out.append([round(cx,1),round(cz,1),round(bw,1),round(bh,1),round(th,3),round(H,1),ty])
json.dump(out,open(f'{A}/buildings_{nm}.json','w'),separators=(',',':'));print('buildings',len(out))
# how pale the surface is every 8 m along the lap (0 fresh tarmac, 255 bright concrete); median across the middle of the road
k=im.shape[1]/w;N=np.stack([np.cos(np.arctan2(np.gradient(X),np.gradient(Z))),-np.sin(np.arctan2(np.gradient(X),np.gradient(Z)))],-1);V=[]
for i in range(0,len(X),2):
    q=[[X[a%len(X)]+N[a%len(X),0]*o,Z[a%len(X)]+N[a%len(X),1]*o] for a in(i-1,i,i+1) for o in(-4,-2.7,-1.3,0,1.3,2.7,4)];q=((np.array(q)-[T['x0'],T['z0']])*k).astype(int);V.append(np.median(im[q[:,1],q[:,0]].mean(-1)))
J['tone']=[int(v) for v in V];json.dump(J,open(f'{A}/geo/{nm}.json','w'),separators=(',',':'));print('tone',J['tone'][::12])
