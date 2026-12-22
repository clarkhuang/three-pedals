# export.py car : classify the sheet (paint / glass / lens / lit) and write what the game loads
import sys;from geo import *;import cv2;from scipy import ndimage as nd;from prep import V as VN;from light import transfer
torch.set_num_threads(1);c=sys.argv[1];O='../../assets/';k=torch.load(f'fit_{c}.pt');Z=np.load('cams.npz');b=np.load(f'bk_{c}.npz');A,M,seen,X,N=[b[q].copy() for q in('A','M','seen','X','N')];TH,TW=M.shape
q=X[~seen];M[~seen]=np.where((q[:,1]>.24)&(q[:,1]<1.0)&((q[:,2]>-1.75)|(q[:,1]>.46))&((q[:,2]<1.7)|(q[:,1]>.55)),1,0);A[~seen]=(24,22,20)
def cam(v):
    i=V.index(v);cm=Cam(Z['cams'][i]);cm.d.data=k['cam'][i];return cm
def pick(v,pts,ok,mir=False): # photo pixels -> surface points
    cm=cam(v);s=X[::6,::6].reshape(-1,3)*(np.array([-1,1,1]) if mir else 1);o=ok[::6,::6].ravel()
    with torch.no_grad():p,_=cm.proj(torch.tensor(s.astype(np.float32)))
    p=p.numpy();p[~o]=1e9;return np.stack([s[np.argmin(((p-q)**2).sum(1))] for q in np.array(pts,float)])
def curve(P3):
    x=np.abs(P3[:,0]);a=np.linalg.lstsq(np.stack([x*0+1,x**2,x**4],1),P3[:,2],rcond=None)[0];print(c,'curve',np.round(P3,3).tolist(),np.round(a,3));return lambda q:a[0]+a[1]*q**2+a[2]*q**4
top=(X[...,1]>.8)&(X[...,2]<1.2);up=N[...,1]>.2
sw=0 if c!='g' else 0
hd=curve(pick('fr',[(1246,231),(1179,218),(1090,210),(1010,207.5),(962,207)],top&(X[...,2]>-.25)&(X[...,2]<.5)))
rt=curve(pick('rr',[(693.4,224.5),(770,213),(850,207),(955,204)],top&(X[...,2]<-.4)&(X[...,2]>-1.4))) if c!='g' else (lambda q:-.905+.0*q)
rl=curve(pick('rr',[(654,340.6),(720,332),(801,325),(955,323)],top&(X[...,2]<-1.1)&(X[...,2]>-1.95))) if c!='g' else (lambda q:-1.60-.03*(1-q/.5))
cw=curve(np.concatenate([pick('hr',[(581,409),(590,364),(634,305.5),(688,264)],top&(X[...,2]>.4)),pick('hr',[(751,240),(800,223)],top&(X[...,2]>.4),True)]))
x,y,z=X[...,0],X[...,1],X[...,2];non=M<.5;dist=nd.distance_transform_edt(non).astype(np.float32) # texels are about 2.1 mm along, 1.8 mm across
side=non&(np.abs(N[...,0])>.45)&(y>.86)&(z>-1.35)&(z<.62)
lb,_=nd.label(side);sd=np.bincount(lb.ravel());sd[0]=0;side=lb==sd.argmax()
P0,P1=np.array([-.588,1.145]),np.array([-.505,.885]);d=(P1-P0)/np.linalg.norm(P1-P0);bp=np.abs((z-P0[0])*d[1]-(y-P0[1])*d[0])
g=np.zeros_like(M);g[side&(dist>7)&(bp>.016)]=1
g[non&up&(z>hd(x)+.012)&(z<cw(x)+.075)&(y>.84)&(dist>9)&~side]=1
g[non&up&(z<rt(x)-.012)&(z>rl(x)+.012)&(y>.9)&(dist>9)&~side]=1
L=np.zeros_like(M);lamp=non&(z>1.35)&(y>.5)&(y<.86)&(np.abs(x)>.40);tail=non&(z<-1.45)&(y>.66)&(y<.84);roof=non&(y>.84)&(z<1.2)
L[(lamp|tail|roof|side)&(g<.5)]=.5;L[(z>cw(x)+.075)&up&(z<1.2)&(L<.9)&~side&(np.abs(x)<.72)&(z<1.0)]=0;ref=non&(z<-1.7)&(y>.33)&(y<.46);lum=A.mean(-1);B_,G_,R_=[A[...,i] for i in range(3)];red=(R_>1.7*G_+12)
L[ref&red]=.5;L[lamp&(lum>150)]=1;L[tail&red&(R_>60)]=1
# colour outside the paint only: spread the nearest pure trim colour under the paint so edges never pick up blue
core=nd.binary_erosion(non&(M<.12),iterations=3)&seen;idx=nd.distance_transform_edt(~core,return_distances=False,return_indices=True);F=A[idx[0],idx[1]];w=cv2.GaussianBlur(F.astype(np.float32),(0,0),6);far=np.clip((nd.distance_transform_edt(~core)-6)/20,0,1)[...,None].astype(np.float32);C=np.where(core[...,None],A,F*(1-far)+np.array([15,14,14],np.float32)*far)
line=(M>.12)&~core # thin gaps keep their own dark line colour
C[side&(g<.5)]*=.6
if c!='g':L[non&up&(z<rl(x)+.012)&(z>-1.95)&(y>.84)&(L<.9)]=.12 # the engine grille is satin black, not glass
# under the paint the colour sheet is free: it carries the fine shading (128 = none)
dt=np.where(seen,b['T'],1);pm=np.clip((M-.6)/.2,0,1)[...,None];C=C*(1-pm)+(np.clip(dt,.3,1.7)*128)[...,None]*pm
C[(z>cw(x)+.075)&(np.abs(x)<.74)&(z<1.0)&(y>.8)&non&~side]=(13,12,12);lo=np.clip((.27-y)/.03,0,1)[...,None]*(~(M>.6))[...,None];C=C*(1-lo)+np.array([15,14,14])*lo
lm=C.mean(-1);dk=(y<.36)&(M<.6)&(np.abs(z)>1.55)&~red;C=np.where(dk[...,None],C*np.minimum(1,52/np.maximum(lm,1))[...,None],C) # studio floor that leaked onto the low black trim
# steady outlines: big edges are redrawn smooth, thin gaps, badges and sensors are left as photographed
Q=40;Mp=np.pad(M,Q,mode='symmetric')>.5;big=nd.binary_opening(nd.binary_closing(Mp,iterations=4),iterations=4)[Q:-Q,Q:-Q];gs=cv2.GaussianBlur(big.astype(np.float32),(0,0),5,borderType=cv2.BORDER_REFLECT);ed=np.clip((gs-.5)*5+.5,0,1);inn=np.clip((nd.distance_transform_edt(gs>.5)-7)/4,0,1);M=ed*(1-inn)+M*inn;M=np.where(gs<.5,ed,M);g[gs>.42]=0
mk=np.stack([cv2.GaussianBlur(q.astype(np.float32),(0,0),s) for q,s in((L,1.),(g,1.),(M,.6))],-1)
cv2.imwrite(f'sheets/skin_{c}_a.webp',np.clip(C,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,86]);cv2.imwrite(f'sheets/skin_{c}_m.webp',np.clip(mk*255,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,90])
# straight-on tiles: the tail (x .62 to -.62, y .82 to .20) for its lettering, and the crest on the nose
from scipy.interpolate import griddata
def tile(v,x0,x1,y0,y1,rw,rh,s,base):
    yy,xx=np.meshgrid(y0-(np.arange(rh)+.5)/rh*(y0-y1),x0-(np.arange(rw)+.5)/rw*(x0-x1),indexing='ij');pt=np.c_[x[s],y[s]][::base];q=np.c_[np.abs(xx[::4,::4]).ravel(),yy[::4,::4].ravel()]
    zz=griddata(pt,z[s][::base],q,'linear');zn=griddata(pt,z[s][::base],q,'nearest');zz=np.where(np.isfinite(zz),zz,zn).reshape(xx[::4,::4].shape).astype(np.float32);zz=cv2.resize(cv2.GaussianBlur(zz,(0,0),1.5),(rw,rh),interpolation=cv2.INTER_LINEAR)
    with torch.no_grad():p,_=cam(v).proj(torch.tensor(np.stack([xx,yy,zz],-1).reshape(-1,3).astype(np.float32)))
    p=p.numpy().reshape(rh,rw,2).astype(np.float32);im=cv2.imread(f'../../reference/studio/{c}_van_{VN[v]}.jpg').astype(np.float32);a=cv2.remap(im,p[...,0],p[...,1],cv2.INTER_CUBIC);m=np.clip(cv2.remap(D[v+'_M'],p[...,0],p[...,1],cv2.INTER_CUBIC),0,1);return a,m,yy
D=np.load(f'prep_{c}.npz');a,m,yy=tile('rr',.62,-.62,.82,.20,1512,756,(N[...,2]<-.2)&(z<-1.5)&(y>.17)&(y<.86),23);n2=m<.5
rd=(a[...,2]>1.7*a[...,1]+12)&n2&(yy>.68);l2=np.where(n2&(yy>.68),.5,0);l2[rd&(a[...,2]>60)]=1;l2[n2&(yy<.46)&(a[...,2]>1.7*a[...,1]+12)]=.5
co=nd.binary_erosion(n2&(m<.15),iterations=1);ix=nd.distance_transform_edt(~co,return_distances=False,return_indices=True);a=np.where(co[...,None],a,a[ix[0],ix[1]]);m2=np.stack([cv2.GaussianBlur(l2.astype(np.float32),(0,0),1),l2*0,m],-1)*255
fm=D['fr_M'][500:760,900:1020];lb,k2=nd.label(fm<.5);yc0,xc0=max(((nd.sum(lb==i,lb,1) or (lb==i).sum(),i) for i in range(1,k2+1) if (lb==i).sum()<3000),default=(0,1))[1],0
ys,xs=np.where(lb==yc0);yp,xp=ys.mean()+500,xs.mean()+900;f=(z>1.4)&(np.abs(x)<.12)&(y>.5)&(y<.9);cy=pick('fr',[(xp,yp)],f)[0][1];print(c,'crest px',xp,yp,len(ys),'y',cy)
ca,cm_,_=tile('fr',.05,-.05,cy+.045,cy-.045,256,256,(z>1.2)&(np.abs(x)<.3)&(y>cy-.2)&(y<cy+.2),7)
bt=np.zeros((256,1512,3),np.float32);bt[:,:256]=ca;bt[:,256:512]=np.stack([cm_*0+.3*(cm_<.5),cm_*0,cm_],-1)*255
cv2.imwrite(O+f'skin_{c}_r.webp',np.clip(np.vstack([a,m2,bt]),0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,90])
# surface: positions to a tenth of a millimetre, plus ray-traced sky visibility
Pp=k['P'].numpy();n=k['n'].numpy();fl=np.array([-1,1,1],np.float32);XV=np.concatenate([Pp.reshape(-1,3),Pp.reshape(-1,3)*fl]);NN=np.concatenate([n.reshape(-1,3),n.reshape(-1,3)*fl]);T=transfer(XV,NN,tris(),256)[:H*W,0].reshape(H,W);ao=cv2.GaussianBlur(np.clip(T,0,1),(0,0),1)
import base64,json;from gloss import gloss
g_=cv2.resize(M.astype(np.float32),(W,H),interpolation=cv2.INTER_AREA)>.5;Q_,_=gloss(Pp,n,np.where(g_|(Pp[...,1]>.60),1,3))
raw=np.concatenate([np.array([H,W,round(cy*10000),0],np.int16).view(np.uint8),np.round(Pp*10000).astype(np.int16).ravel().view(np.uint8),(ao*255).astype(np.uint8).ravel(),np.round(Q_*127).astype(np.int8).ravel().view(np.uint8)]).tobytes();json.dump({'b64':base64.b64encode(raw).decode()},open(O+f'body_{c}.json','w'))
v=cv2.resize(mk*255,(704,1536),interpolation=3);cv2.imwrite(f'ex_{c}.jpg',np.hstack([v,cv2.resize(C,(704,1536),interpolation=3)]).clip(0,255).astype(np.uint8))
