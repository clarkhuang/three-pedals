import sys,time;from geo import *;import torch.nn.functional as F, cv2
torch.set_num_threads(1 if len(sys.argv)>3 else 4);c=sys.argv[1];stage=sys.argv[2];t0=time.time()
Z=np.load('cams.npz');D=np.load(f'prep_{c}.npz');cams=[Cam(k) for k in Z['cams']];LM=torch.tensor(Z['X'],dtype=torch.float32);LN=list(Z['names'])
bad={'cam0','plA','plB','exh','hubF','hubR','sillB'}|({'miA','miB','inC','refA','refB','blA','blB','fbA','fbB','rwTop','rwLow','lidGr','lidLamp','psO','psI','fsO','fsI','tlTip'} if c!='t' or stage=='s' else set()) # those were clicked on the T's first nose
LM=LM[[i for i,n in enumerate(LN) if n not in bad]]
S=Surf(base(c),[(14,7),(36,18),(80,40)]);flip=torch.tensor([-1.,1,1])
lt=torch.zeros(6,9,requires_grad=True);sun=torch.tensor([[.55,.75,.35]]*4+[[-.4,.8,.2]]+[[.5,.75,-.35]],requires_grad=True);sk=torch.full((6,),.15,requires_grad=True);gain=torch.zeros(6,requires_grad=True);fr=torch.tensor(.5,requires_grad=True)
if stage=='resume':
    k=torch.load(f'fit_{c}.pt')
elif stage!='new': k=torch.load(f'fit_{stage}.pt')
if stage!='new':
    with torch.no_grad():
        for l,q in zip(S.L,k['C']):l['C'].copy_(q)
        for a,b in zip(cams,k['cam']):a.d.copy_(b)
def sh(n):
    x,y,z=n.unbind(-1);o=torch.ones_like(x);return torch.stack([o,y,z,x,x*y,y*z,(3*z*z-1)/2,x*z,x*x-y*y,y*(3*x*x-y*y),x*y*z*3,y*(5*z*z-1),z*(5*z*z-3)/2,x*(5*z*z-1),z*(x*x-y*y)*2,x*(x*x-3*y*y)],-1)
def feat(n,v,ix):
    q=1-(n*v).sum(-1).clamp(0,1);s=TR(n,ix);return torch.cat([s,s[:,:4]*(q**5)[:,None],s[:,:4]*(q**2)[:,None]],1)
LT=[None]*6
def solve(i,n,v,d,ix):
    A=feat(n,v,ix);w=torch.ones(len(d));kb=((n*4).round().long()+5);kb=kb[:,0]*400+kb[:,1]*20+kb[:,2]+(((n*v).sum(-1)*5).long())*8000;_,iv,ct=torch.unique(kb,return_inverse=True,return_counts=True);bal=1/ct[iv].float().clamp(min=6)**.5;bal=bal/bal.mean();R=torch.eye(24)*torch.tensor([.01]*9+[.15]*7+[.05]*8)*len(d)**.5*.1
    for _ in range(12):
        x=torch.linalg.lstsq(torch.cat([A*(w*bal)[:,None],R]),torch.cat([d*w*bal,torch.zeros(24)])[:,None]).solution[:,0];w=1/torch.sqrt(1+((A@x-d)/.08)**2)
    LT[i]=x
im=lambda k:torch.tensor(D[k][None,None].astype(np.float32))
Di=[im(v+'_D') for v in V];Mi=[D[v+'_M'] for v in V];In=[torch.tensor(cv2.erode(m,np.ones((7,7)))[None,None]) for m in Mi];dt=[im(v+'_dt') for v in V]
def smp(I,p):return F.grid_sample(I,torch.stack([p[...,0]/959.5-1,p[...,1]/539.5-1],-1).view(1,1,-1,2),align_corners=True,padding_mode='border').view(-1)
T=tris();N=H*W
OCC={'sd':[(768,405,892,492)],'fr':[(395,325,530,425),(1390,325,1525,425)],'fl':[(585,335,675,402),(1345,335,1505,447)],'rl':[(360,350,470,455)],'hr':[(588,408,664,496)],'rr':[(425,335,565,418),(1355,335,1495,418)]}
SHD={'rl':[(395,425,475,575)],'fl':[(1360,430,1490,530)]}
if c=='g':
    for a,b in {'sd':(1470,330,1735,452),'fl':(1500,240,1900,420),'rl':(1010,190,1920,330),'hr':(1370,270,1700,590),'rr':(420,270,1500,375)}.items():OCC[a]=OCC[a]+[b]
Va=[];Vs=[]
for v in V:
    m=np.ones((1080,1920),np.float32)
    for x0,y0,x1,y1 in OCC[v]:m[y0:y1,x0:x1]=0
    Va.append(torch.tensor(m[None,None].copy()))
    for x0,y0,x1,y1 in SHD.get(v,[]):m[y0:y1,x0:x1]=0
    Vs.append(torch.tensor(m[None,None]))
In=[a*b for a,b in zip(In,Vs)]
from light import transfer
BA=torch.tensor([1.]+[2/3]*3+[.25]*5+[0.]*7);PR=[None,None]
def TR(n,q):return PR[0][q]+PR[0][q][:,:1]*BA*(sh(n)-PR[1][q])
EP=[]
for v in V:
    y,x=np.where(D[v+'_ed']);r=np.random.default_rng(0).permutation(len(x))[:500];EP.append(torch.tensor(np.c_[x,y][r].astype(np.float32)))
def full(P,n):return torch.cat([P.reshape(-1,3),P.reshape(-1,3)*flip]),torch.cat([n.reshape(-1,3),n.reshape(-1,3)*flip])
ga,gb=np.meshgrid(np.arange(H),np.arange(W),indexing='ij');G=(ga*W+gb);ed=np.concatenate([np.stack([G[:-1].ravel(),G[1:].ravel()],1),np.stack([G[:,:-1].ravel(),G[:,1:].ravel()],1)]);ed=np.concatenate([ed,ed+N])
def vis(X,n):
    o=[]
    for i,cm in enumerate(cams):
        p,z=cm.proj(X);p=p.numpy();z=z.numpy();q=(p/2).astype(np.float32);B,_=raster(q,z,T,960,540);Bd=cv2.erode(np.where(B>1e8,0,B)*-1,np.ones((3,3)))*-1
        qi=np.round(q).astype(int);ok=(qi[:,0]>0)&(qi[:,0]<959)&(qi[:,1]>0)&(qi[:,1]<539);bgm=cv2.dilate((B>1e8).astype(np.uint8),np.ones((7,7)))>0;ob=np.zeros(len(q),bool);ob[ok]=bgm[qi[ok,1],qi[ok,0]];w=np.zeros(len(q),bool);w[ok]=z[ok]<Bd[qi[ok,1],qi[ok,0]]+.012
        vd=F.normalize(cm.pos()-X,dim=-1);nv=(n*vd).sum(-1).numpy();sel=w&(nv>.12)
        s=nv[ed];cr=(s[:,0]*s[:,1]<0)&(ob[ed[:,0]]|ob[ed[:,1]]);e=ed[cr];t=s[cr,0]/(s[cr,0]-s[cr,1])
        cp=p[e[:,0]]*(1-t[:,None])+p[e[:,1]]*t[:,None];lm=D[V[i]+'_lim'][np.clip(cp[:,0],0,1919).astype(int)];kk=cp[:,1]<lm-6
        for x0,y0,x1,y1 in OCC[V[i]]:kk&=~((cp[:,0]>x0-8)&(cp[:,0]<x1+8)&(cp[:,1]>y0-8)&(cp[:,1]<y1+8))
        e=e[kk];t=t[kk]
        o.append((torch.tensor(np.where(sel)[0]),torch.tensor(e),torch.tensor(t.astype(np.float32))[:,None],torch.tensor(sel)))
    return o
def rob(x,s):return torch.sqrt(1+(x/s)**2)-1
ZONE=stage=='s' and c=='t'
sched={'new':[(1,220,.004,14,8,0,3e2),(2,260,.0015,7,4,2,2e2),(3,300,.0006,4,2.2,4,8e1)]}.get(stage,[(2,150,.0012,9,5,.4,1.2e2),(3,450,.0006,4,2.2,1,3e1)])
if len(sys.argv)>3 and sys.argv[3]=='fine':sched=[(3,400,.0004,3,1.4,5,4e1)]
n0=normals(S.P0)
if ZONE: # the T with the SportDesign Package is the S's body with more of it painted: only the parts that were bare black there may move
    sched=[(3,500,.0006,4,2.2,3,5e1)]
    with torch.no_grad():
        P_=S.P(None);x_,y_,z_=P_.unbind(-1);sg=lambda q:torch.sigmoid(q)
        zone=torch.maximum(torch.maximum(sg((-1.72-z_)/.03)*sg((.52-y_)/.015),sg((.285-y_)/.01)*sg((.95-z_.abs())/.02)),sg((z_-1.70)/.02)*sg((.25-y_)/.01)*sg((x_-.62)/.02));print('zone share',float(zone.mean()))
        GM=[((l['U'].T@zone@l['E'])/(l['U'].sum(0)[:,None]*l['E'].sum(0)[None]+1e-6)).clamp(0,1) for l in S.L];GM=[(g>.15).float()*g for g in GM];S0=S.P(None).clone()
for nl,it,lr,sd,sm,wsh,wb in sched:
    fw={1:0,2:1.,3:2.6}[nl];low=(torch.sigmoid((.235-S.P0[...,1])/.012))[...,None]
    Mb=[torch.tensor(cv2.GaussianBlur(m,(0,0),sm)[None,None]) for m in Mi]
    par=[{'params':[l['C'] for l in S.L[:nl]],'lr':lr},{'params':[k.d for k in cams],'lr':2e-5}];op=torch.optim.Adam(par)
    sch=torch.optim.lr_scheduler.CosineAnnealingLR(op,it,eta_min=lr*.1)
    for k in range(it):
        if k%40==0:
            with torch.no_grad():
                P=S.P(nl);n=normals(P);X,NN=full(P,n);vs=vis(X,NN)
                if k%120==0:PR[0]=torch.tensor(transfer(X.numpy(),NN.numpy(),T,192));PR[1]=sh(NN)
                for i,cm in enumerate(cams):
                    q=vs[i][0];pp=cm.proj(X[q])[0];g=smp(In[i],pp)>.9;q=q[g];solve(i,NN[q],F.normalize(cm.pos()-X[q],dim=-1),smp(Di[i],pp[g]),q)
                ps=torch.zeros(2*N);[ps.index_add_(0,v[0],(smp(In[i],cams[i].proj(X[v[0]])[0])>.9).float()) for i,v in enumerate(vs)];pw=(ps[:N]+ps[N:]>0).float().view(1,1,H,W);pw=F.avg_pool2d(pw,5,1,2)[0,0];bw=(1+12*(1-pw))[...,None];dv=torch.cdist(LM,X[:N]);ni=dv.argmin(1)
        P=S.P(nl);n=normals(P);X,NN=full(P,n);pj=[cm.proj(X)[0] for cm in cams];L={}
        L['sil']=sum(rob(smp(dt[i],pj[i][e[:,0]]*(1-t)+pj[i][e[:,1]]*t).clamp(max=60),sd).clamp(max=5).mean() for i,(q,e,t,_) in enumerate(vs))
        rv=0
        for i,(q,e,t,_) in enumerate(vs):
            cp=pj[i][e[:,0]]*(1-t)+pj[i][e[:,1]]*t;rv=rv+rob(torch.cdist(EP[i],cp).min(1)[0].clamp(max=60),sd).clamp(max=5).mean()
        L['rev']=rv
        mm=0
        ms=[smp(Mb[i],pj[i]) for i in range(6)]
        okv=[smp(Va[i],pj[i]).detach()>.9 for i in range(6)]
        for i in range(6):
            for j in range(i+1,6):
                w=vs[i][3]&vs[j][3]&okv[i]&okv[j]
                if w.sum()>200:mm=mm+rob(ms[i][w]-ms[j][w],.15).mean()
        L['mask']=mm*1.5
        if wsh:
            a=0
            for i,cm in enumerate(cams):
                q=vs[i][0];q=q[smp(In[i],pj[i][q]).detach()>.9];x=X[q];nn=NN[q];v=F.normalize(cm.pos()-x,dim=-1);a=a+rob(smp(Di[i],pj[i][q])-feat(nn,v,q)@LT[i],.035).mean()
            L['shade']=a*wsh*.5
        L['lm']=rob(((LM-P.reshape(-1,3)[ni])*n.reshape(-1,3)[ni]).sum(-1),.004).mean()*.3
        o=S.off(nl);b=(bw[1:-1]*(o[2:]-2*o[1:-1]+o[:-2])**2).sum(-1).mean()+(bw[:,1:-1]*(o[:,2:]-2*o[:,1:-1]+o[:,:-2])**2).sum(-1).mean()+2*((o[1:,1:]-o[1:,:-1]-o[:-1,1:]+o[:-1,:-1])**2).sum(-1).mean()
        L['bend']=b*wb*300;nm=torch.cat([n[:,1:3].flip(1)*flip,n],1);L['fair']=(rob((n[2:]-2*n[1:-1]+n[:-2]).norm(dim=-1)*bw[1:-1,:,0]**.5,.02).mean()+rob((nm[:,2:]-2*nm[:,1:-1]+nm[:,:-2]).norm(dim=-1)*bw[:,:,0].mean()**.0,.02)[:-3].mean())*fw;tn=o-(o*n.detach()).sum(-1,keepdim=True)*n.detach();L['tan']=(tn**2).mean()*30+(o[:,-8:]**2).mean()*900+(low*o**2).mean()*1500+(o[:6]**2).mean()*600+(o[-6:]**2).mean()*600+((o**2).sum(-1)*(bw[...,0]-1)).mean()*3;L['cam']=sum((k_.d[:3]**2).sum()*3e4+(k_.d[3:6]**2).sum()*100+k_.d[6]**2*300 for k_ in cams);L['fold']=(F.relu(.45-(n*n0).sum(-1))**2).mean()*400
        l=sum(L.values());op.zero_grad();l.backward();[l_['C'].grad.mul_(g_) for l_,g_ in zip(S.L,GM) if l_['C'].grad is not None] if ZONE else 0;[k_.d.grad.zero_() for k_ in cams if k_.d.grad is not None] if ZONE else 0;op.step();sch.step()
        if k%150==0 or k==it-1:print(nl,k,round(time.time()-t0,1),*([('moved mm %.1f'%(float((P.detach()-S0).norm(dim=-1).max())*1000))] if ZONE else []),{a:round(float(b),4) for a,b in L.items()},flush=True)
torch.save(dict(C=[l['C'].detach() for l in S.L],light=LT,cam=[k.d.detach() for k in cams],P=S.P(None).detach(),n=normals(S.P(None)).detach()),f'fit_{c}.pt')
