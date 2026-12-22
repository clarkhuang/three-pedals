# per car/view: linear diffuse image D, paint mask M, silhouette edge distance field
import cv2,numpy as np,sys
from scipy import ndimage as nd
V={'sd':'low-side-left','fr':'low-front','fl':'low-front-left','rl':'low-rear-left','hr':'high-rear-left','rr':'low-rear'}
lin=lambda x:np.where(x<.04045,x/12.92,((x+.055)/1.055)**2.4)
# mirrors and the wing are separate parts; keep them out of the body outline
EX={'fr':[(395,325,530,425)],'fl':[(585,335,675,402)],'rl':[(360,350,460,455)],'rr':[(425,335,560,415)]}
def rd(c,p,v):return lin(cv2.imread(f'../../reference/studio/{c}_{p}_{V[v]}.jpg').astype(np.float32)/255)
def prep(c):
    o={}
    for v in V:
        w,b=rd(c,'white',v),rd(c,'black',v);D=np.clip((w-b).mean(2),0,1);mx=cv2.dilate(cv2.GaussianBlur(D,(0,0),1),np.ones((9,9)))
        M=np.where(mx>.12,np.clip(D/np.maximum(mx,.12),0,1),0).astype(np.float32)
        bl=b.mean(2);bg=np.median(bl[20:60]);vn=rd(c,'van',v).mean(2);loc=cv2.GaussianBlur(np.median(np.stack([w.mean(2),bl,vn]),0).astype(np.float32),(0,0),1);S=(M>.5)|(bl<.8*bg)|(np.abs(w.mean(2)-bl)>.10)|(np.abs(vn-bl)>.10);S=nd.binary_fill_holes(S);S=nd.binary_closing(S,iterations=3);S=nd.binary_fill_holes(S);S=nd.binary_opening(S,iterations=2)
        lb,n=nd.label(S);S=lb==1+np.argmax(nd.sum(S,lb,range(1,n+1)))
        ed=S^nd.binary_erosion(S)
        for x0,y0,x1,y1 in EX.get(v,[]):
            ed[y0:y1,x0:x1]=0
            if v in('fr','rr'):ed[y0:y1,1920-x1:1920-x0]=0
        yy,xx=np.mgrid[:1080,:1920]
        lim={'sd':xx*0+690,'fr':xx*0+790,'fl':np.where(xx<700,765,np.where(xx>1200,690,0)),'rl':np.where(xx<330,505,np.where(xx>1500,755,300)),'hr':np.where(xx<400,525,np.where(xx>1440,890,300)),'rr':xx*0+685}[v]
        ed&=yy<lim;o[v+'_lim']=lim.max(0).astype(np.float32)
        if c=='g':
            for q,b in {'sd':(1480,340,1725,450),'fl':(1480,240,1900,420),'rl':(1000,120,1900,425),'hr':(1200,120,1920,480),'rr':(400,180,1520,400)}.items():
                if q==v:
                    x0,y0,x1,y1=b;ed[y0:y1,x0:x1]=0
                    if v=='rr':pass
        dt=nd.distance_transform_edt(~ed).astype(np.float32)
        o[v+'_D']=D.astype(np.float32);o[v+'_M']=M;o[v+'_dt']=dt;o[v+'_S']=S;o[v+'_ed']=ed
    np.savez(f'prep_{c}.npz',**o);return o
if __name__=='__main__':
    o=prep(sys.argv[1]);cv2.imwrite(f'p_{sys.argv[1]}.jpg',np.vstack([np.hstack([cv2.resize((o[v+'_S']*90+o[v+'_M']*100+cv2.dilate(o[v+'_ed'].astype(np.uint8),np.ones((3,3)))*60).astype(np.uint8),(640,360)) for v in r]) for r in (['sd','fr','fl'],['rl','hr','rr'])]))
