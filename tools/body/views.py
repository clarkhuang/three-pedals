import numpy as np,sys,torch;from geo import *
Z=np.load('cams.npz')
def spec(c,v):
    i=V.index(v);k=torch.load(f'fit_{c}.pt');cm=Cam(Z['cams'][i]);d=k['cam'][i].numpy();R=(Rt.from_rotvec(d[:3])*Rt.from_matrix(cm.R.numpy())).as_matrix();p=cm.T.numpy()+d[3:6];f=cm.f*np.exp(d[6]);o=p+R[2]*8
    return ','.join(f'{q:.4f}' for q in p)+'|'+','.join(f'{q:.4f}' for q in o)+f'|{2*np.degrees(np.arctan(540/f)):.4f}'
if __name__=='__main__':print('\n'.join(spec(sys.argv[1],v) for v in sys.argv[2:]))
