#!/bin/bash
# compare.sh <car t|s|g> <out name> <views sd fr fl rl hr rr ...> : photo left, game right, same camera. Writes compare_<car><out>.jpg
set -e; cd "$(dirname "$0")"; c=$1; o=$2; shift 2; mkdir -p ../../dev/out; mapfile -t A < <(python3 views.py $c "$@")
(cd ../..; W=1920 H=1080 node dev/shot.mjs "car.html?c=$c&studio=1" dev/out/cmp_$c$o.png "${A[@]}")
python3 - $c $o "$@" <<'P'
import cv2,sys,numpy as np
from prep import V as N
c,o,*v=sys.argv[1:];D=np.load(f'prep_{c}.npz');r=[]
for i,q in enumerate(v):
    a=cv2.imread(f'../../reference/studio/{c}_van_{N[q]}.jpg');b=cv2.imread(f'../../dev/out/cmp_{c}{o}{i}.png');y=np.where(D[q+'_M'].max(1)>.5)[0];x=np.where(D[q+'_M'].max(0)>.5)[0];s=slice(max(0,y[0]-30),y[-1]+90),slice(max(0,x[0]-40),x[-1]+40);h=np.hstack([a[s],b[s]]);r.append(cv2.resize(h,(1900,int(h.shape[0]*1900/h.shape[1])),interpolation=3))
cv2.imwrite(f'compare_{c}{o}.jpg',np.vstack(r),[1,88])
P
