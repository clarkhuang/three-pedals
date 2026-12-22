import numpy as np,torch;from geo import *
Z=np.load('cams.npz')
def unp(c,v,pts,ax,val):
    i=V.index(v);k=torch.load(f'fit_{c}.pt');cm=Cam(Z['cams'][i]);d=k['cam'][i].numpy();R=(Rt.from_rotvec(d[:3])*Rt.from_matrix(cm.R.numpy())).as_matrix();p=cm.T.numpy()+d[3:6];f=cm.f*np.exp(d[6])
    # sign convention checked by projecting back
    out=[]
    for u,w in pts:
        best=None
        for sx,sy in((1,1),(1,-1),(-1,1),(-1,-1)):
            r=R[2]*f+R[0]*(u-960)*sx+R[1]*(w-540)*sy;q=p+r*(val-p[ax])/r[ax]
            with torch.no_grad():cm.d.data=k['cam'][i];b,_=cm.proj(torch.tensor(q[None].astype(np.float32)))
            e=np.abs(b.numpy()[0]-[u,w]).sum()
            if best is None or e<best[0]:best=(e,q)
        out.append(best[1]);assert best[0]<1,best
    return np.round(np.array(out),3)
if __name__=='__main__':
    p=lambda n,a:print(n,a.tolist())
    p('endplate',unp('g','sd',[(1569,387),(1591,365),(1691,365),(1707,387),(1693,415),(1680,415),(1591,403)],0,.86)[:,1:])
    p('upright',unp('g','sd',[(1518,417),(1546,367),(1564,356),(1675,354),(1682,365),(1587,405),(1587,430),(1540,430),(1555,403),(1572,403),(1564,422),(1547,421)],0,.42)[:,1:])
    f=lambda x,y:(400+x/1.25,250+y*170/300)
    p('blade rear view z-1.98',unp('g','rr',[f(150,20),f(150,85),f(710,5),f(710,60),f(1250,30),f(1250,90),f(120,150),f(1280,150),f(325,60),f(325,240),f(1080,60)],2,-1.98)[:,:2])
    p('mirror rear z.27',unp('t','rr',[f(45,220),f(70,175),f(165,170),f(182,200),f(178,270),f(130,290),f(75,270)],2,.27)[:,:2])
    p('mirror side x.95',unp('t','sd',[(784,446),(806,424),(830,416),(864,420),(868,440),(864,464),(824,462)],0,.95)[:,1:])
    p('arm side x.86',unp('t','sd',[(776,456),(780,480),(800,486),(820,480),(824,464)],0,.86)[:,1:])
    P=torch.load('fit_t.pt')['P'].numpy();G=torch.load('fit_g.pt')['P'].numpy()
    for z in(.9,.85,.8,.75):i=np.argmin(np.abs(P[:,0,2]-z)+(P[:,0,1]<.7)*9);print('t centre',P[i,0],P[i,30])
    for z in(-1.55,-1.7,-1.85,-2.0,-2.2):i=np.argmin(np.abs(G[:,0,2]-z)+(G[:,0,1]<.7)*9);print('g centre',G[i,0],G[i,20])
