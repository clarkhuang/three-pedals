# wheelref.py out.jpg [t s g] : the configurator's wheel close-ups flattened to a straight-on view (top), the game's wheel below
import sys,cv2,numpy as np
E={'t':((1011,552),(291,332)),'s':((1012,550),(290,330)),'g':((1012,550),(290,330))};o=[]
for c in sys.argv[2:]:
    (x,y),(a,b)=E[c];im=cv2.imread(f'../../reference/studio/{c}_van_low-front-left-wheel.jpg');S=330;M=np.float32([[a/S,0,x-a/S*400],[0,b/S,y-b/S*400]]);r=cv2.warpAffine(im,M,(800,800),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP)
    g=cv2.imread(f'../../dev/out/wheel_{c}.png');h=g.shape[0];g=cv2.resize(g[:,(g.shape[1]-h)//2:(g.shape[1]+h)//2],(800,800),interpolation=3);o.append(np.vstack([r,g]))
cv2.imwrite(sys.argv[1],np.hstack(o),[1,88])
