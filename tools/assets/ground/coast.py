# coast.py work : what the game shows around Highway 1 at Big Sur, from the NAIP photo (naip.py) and the heights in geo/bigsur.json.
# mask_bigsur.png   red: 0 open, 1 scrub, 2 woods, 3 sea (x85). green: distance out to sea, 0 at the shore to 255 at 500 m.
# ortho_bigsur_0_*.webp  the photo with the real road, the bridges and the trees beside it painted out, since the game draws its own.
import sys,json,os,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import pix as cv2
nm='bigsur';A='../../../assets';J=json.load(open(f'{A}/geo/{nm}.json'));T=J['terrain'];w=(T['nx']-1)*T['cell'];h=(T['nz']-1)*T['cell'];cell=4;mw,mh=int(w/cell),int(h/cell)
im=cv2.imread(f'work/{nm}.png').astype(np.float32);a=cv2.resize(im,(mw,mh),interpolation=cv2.INTER_AREA);B,G,R=[a[...,i] for i in range(3)];L=R*.3+G*.59+B*.11
H=np.array(T['h'],np.float32).reshape(T['nz'],T['nx'])/4;H=cv2.resize(np.pad(H,((0,1),(0,1)),mode='edge'),(mw,mh));sea=H<J['sea']+.2
f=lambda v,n=5:cv2.blur(v,(n,n));sd=np.sqrt(np.maximum(0,f(L*L)-f(L)**2));ex=G-(R+B)/2;woods=(f(L)<70)&(f(ex)>3)&(f(sd,7)>4)&~sea;scrub=(f(L)<104)&(f(ex)>7)&~woods&~sea;woods=cv2.morphologyEx(woods.astype(np.uint8),0,3)>0;scrub=cv2.morphologyEx(scrub.astype(np.uint8),0,3)>0
X=np.array(J['x'])/20;Z=np.array(J['z'])/20;P=np.round(np.c_[(X-T['x0'])/cell,(Z-T['z0'])/cell]).astype(int);road=np.full((mh,mw),255,np.uint8);cv2.polylines(road,[P],False,0,1);dist=cv2.distanceTransform(road)*cell
br=np.full((mh,mw),255,np.uint8)
for p,q,*_ in J['spans']:i,j=int(p/J['step']),int(q/J['step'])+1;cv2.polylines(br,[P[i:j]],False,0,1)
db=cv2.distanceTransform(br)*cell;out=cv2.distanceTransform(sea.astype(np.uint8))*cell;m=np.where(sea,3,np.where(woods,2,np.where(scrub,1,0))).astype(np.uint8)
cv2.imwrite(f'{A}/mask_{nm}.png',np.stack([m*0,np.clip(out/500*255,0,255).astype(np.uint8),m*85],-1));print(nm,'mask',mw,mh,'open/scrub/woods/sea %',[float(round((m==i).mean()*100,1)) for i in range(4)],os.path.getsize(f'{A}/mask_{nm}.png')//1024,'KB')
cv2.imwrite(f'work/{nm}_m.jpg',np.hstack([a,np.stack([sea*200,scrub*150,woods*220],-1)])[::2,::2])
S=3072;pxm=w/S;Hh=round(h/pxm);ny=-(-Hh//S);p=cv2.resize(im,(S,Hh),interpolation=cv2.INTER_AREA);up=lambda v:cv2.resize(v.astype(np.float32),(S,Hh))
d2=up(dist);k=((d2<J['width']/2+2.2)|((up(cv2.dilate(woods.astype(np.uint8),3))>.5)&(d2<45))|((up(db)<17))).astype(np.float32);keep=1-k
num,den=cv2.GaussianBlur(p*keep[...,None],0,9),cv2.GaussianBlur(keep,0,9)[...,None];n2,e2=cv2.GaussianBlur(p*keep[...,None],0,40),cv2.GaussianBlur(keep,0,40)[...,None];fill=np.where(den>.03,num/np.maximum(den,1e-3),n2/np.maximum(e2,1e-3));e=cv2.GaussianBlur(k,0,1.1)[...,None];p=p*(1-e)+fill*e
o=np.clip((up(out)-280)/160,0,1)[...,None];p=p*(1-o)+np.array([84,62,26],np.float32)*o # past the surf the game draws the sea itself
if ny*S>Hh:p=np.pad(p,((0,ny*S-Hh),(0,0),(0,0)),mode='reflect')
for j in range(ny):
    q=84;f=f'{A}/ortho_{nm}_0_{j}.webp'
    while True:
        cv2.imwrite(f,p[j*S:(j+1)*S].clip(0,255).astype(np.uint8),[64,q])
        if os.path.getsize(f)<980000:break
        q-=6
    print(j,'quality',q,os.path.getsize(f)//1024,'KB')
json.dump({'x0':T['x0'],'z0':T['z0'],'px':pxm,'nx':1,'ny':ny,'size':S,'mask':{'cell':cell,'w':mw,'h':mh}},open(f'{A}/ortho_{nm}.json','w'));open(f'{A}/buildings_{nm}.json','w').write('[]')
