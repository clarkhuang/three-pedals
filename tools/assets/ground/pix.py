# The few OpenCV calls that circuit.py makes, in numpy and Pillow, for a machine without OpenCV. Same names and arguments; colours are BGR, as there.
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
Image.MAX_IMAGE_PIXELS=None
INTER_AREA=Image.BOX;INTER_LINEAR=Image.BILINEAR;INTER_NEAREST=Image.NEAREST;MORPH_ELLIPSE=MORPH_OPEN=DIST_L2=0;IMWRITE_PNG_COMPRESSION=16;IMWRITE_WEBP_QUALITY=64
def _each(a,f):return np.stack([f(a[...,i]) for i in range(a.shape[2])],-1) if a.ndim==3 else f(a)
def imread(p):return np.asarray(Image.open(p).convert('RGB'))[...,::-1]
def imwrite(p,a,o=()):
    a=a if a.dtype==np.uint8 else np.clip(np.round(a),0,255).astype(np.uint8)
    im=Image.fromarray(np.ascontiguousarray(a[...,::-1]) if a.ndim==3 else a);p=str(p);im.save(p,**(dict(quality=o[1],method=4) if p.endswith('webp') else dict(optimize=True) if p.endswith('png') else {}));return True
def resize(a,wh,interpolation=Image.BILINEAR):return _each(a,lambda c:np.asarray(Image.fromarray(c.astype(np.float32),'F').resize(wh,interpolation,reducing_gap=None))).astype(a.dtype)
def _box(a,k,ax):
    l=k//2;c=np.cumsum(np.pad(a.astype(np.float64),[(l+1,k-1-l) if q==ax else (0,0) for q in range(2)],mode='reflect' if min(a.shape)>k+1 else 'edge'),axis=ax);return (np.take(c,np.arange(k,c.shape[ax]),ax)-np.take(c,np.arange(0,c.shape[ax]-k),ax))/k
def blur(a,k):return _box(_box(a,k[1],0),k[0],1).astype(np.float32)
def GaussianBlur(a,_,s):
    def one(c):
        c=c.astype(np.float32)
        if s<6:
            n=int(np.ceil(s*4));w=np.exp(-.5*(np.arange(-n,n+1)/s)**2);w/=w.sum()
            for ax in(0,1):
                p=np.pad(c,[(n,n) if q==ax else (0,0) for q in(0,1)],mode='edge');c=sum(v*(p[i:i+c.shape[0]] if ax==0 else p[:,i:i+c.shape[1]]) for i,v in enumerate(w.astype(np.float32)))
            return c
        k=int(round(np.sqrt(4*s*s+1)))|1 # three boxes are close to a bell curve
        for _ in range(3):c=blur(c,(k,k))
        return c
    return _each(a,one).astype(a.dtype if a.dtype!=np.uint8 else np.uint8)
def getStructuringElement(_,n):return n[0]
def _mm(a,k,f):return np.array(Image.fromarray(a.astype(np.uint8)).filter(f(k|1 if k>1 else 3)))
def dilate(a,k):return _mm(a,k,ImageFilter.MaxFilter)
def morphologyEx(a,_,k):return dilate(_mm(a,k,ImageFilter.MinFilter),k)
def _draw(a,f):im=Image.fromarray(a);f(ImageDraw.Draw(im));a[...]=np.asarray(im)
def fillPoly(a,P,v):_draw(a,lambda d:[d.polygon([tuple(map(int,q)) for q in p],fill=v) for p in P])
def polylines(a,P,closed,v,w):_draw(a,lambda d:[d.line([tuple(map(int,q)) for q in (list(p)+[p[0]] if closed else p)],fill=v,width=w) for p in P])
def distanceTransform(a,*_): # cells to the nearest zero, exact along rows then columns
    h,w=a.shape;x=np.arange(w);z=a==0;L=np.maximum.accumulate(np.where(z,x,-10**6),1);R=np.minimum.accumulate(np.where(z,x,10**6)[:,::-1],1)[:,::-1];g=np.minimum(x-L,R-x).astype(np.float32);g=np.minimum(g,4e3)**2;o=np.full_like(g,1e9);m=min(h-1,260)
    for d in range(-m,m+1):
        s=slice(max(0,-d),min(h,h-d));q=slice(max(0,d),min(h,h+d));o[s]=np.minimum(o[s],g[q]+d*d)
    return np.sqrt(o)
def contourArea(P):x,y=P[:,0],P[:,1];return abs(np.dot(x,np.roll(y,1))-np.dot(y,np.roll(x,1)))/2
def minAreaRect(P):
    b=None
    for d in np.diff(np.vstack([P,P[:1]]),axis=0):
        if np.hypot(*d)<1e-3:continue
        t=np.arctan2(d[1],d[0]);c,s=np.cos(t),np.sin(t);q=P@np.array([[c,-s],[s,c]]);lo,hi=q.min(0),q.max(0);w=hi-lo
        if b is None or w[0]*w[1]<b[0]:m=(lo+hi)/2;b=(w[0]*w[1],(m[0]*c-m[1]*s,m[0]*s+m[1]*c),tuple(w),np.degrees(t))
    return tuple(map(float,b[1])),tuple(map(float,b[2])),float(b[3])
