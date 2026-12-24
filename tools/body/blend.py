# After `fit.py t s`: keeps the S's surface everywhere but the parts the SportDesign Package paints, holds those to 3 cm of it, then smooths them.
import sys;from geo import *;import cv2,shutil,subprocess
s=torch.load('fit_s.pt');t=torch.load('fit_t.pt');R=s.get('raw',s['P']).numpy();T=t['P'].numpy();x,y,z=R[...,0],R[...,1],R[...,2];sg=lambda q:1/(1+np.exp(-np.clip(q,-30,30)))
w=np.maximum(np.maximum(sg((-1.72-z)/.03)*sg((.52-y)/.015)*sg((x-np.interp(y,[.15,.42],[.60,.50])+.02)/.012*1.),sg((.285-y)/.01)*sg((.95-abs(z))/.02)),sg((z-1.70)/.02)*sg((.25-y)/.01)*sg((x-.66)/.02))
band=sg((-1.72-z)/.03)*sg((.52-y)/.012)*sg((y-.425)/.008);w=np.maximum(w,band) # the painted band over the diffuser too
w=cv2.GaussianBlur(w.astype(np.float32),(0,0),1.2)[...,None]
d=T-R;L=np.linalg.norm(d,axis=-1,keepdims=True);d*=np.minimum(1,.030/np.maximum(L,1e-9)) # nothing is 3 cm off
k=dict(t);k['raw']=torch.tensor((R+w*d).astype(np.float32));k['P']=k['raw'];n=normals(k['P']);k['n']=n;torch.save(k,'fit_t.pt')
subprocess.run([sys.executable,'fair.py','t'],check=True)
k=torch.load('fit_t.pt');W=cv2.GaussianBlur(cv2.dilate(w[...,0],np.ones((5,5))),(0,0),2)[...,None];P=s['P'].numpy()+W*(k['P'].numpy()-s['P'].numpy());k['P']=torch.tensor(P.astype(np.float32));k['n']=normals(k['P']);torch.save(k,'fit_t.pt')
nd=((P-s['P'].numpy())*s['n'].numpy()).sum(-1)*1000;print('final normal move mm p95 %.1f max %.1f'%(np.percentile(abs(nd)[W[...,0]>.3],95),abs(nd).max()))
