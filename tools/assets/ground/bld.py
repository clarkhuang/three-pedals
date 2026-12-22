import json,math,glob,re,sys,numpy as np,xml.etree.ElementTree as ET
G='../roads/work';A='../../../assets';Rm=6371008.8
for nm,rad in (('ring',520),('pike',420),('drag',300)):
    la0,lo0=json.load(open(f'{G}/{nm}.json'))['pts'][0];c0=math.cos(math.radians(la0));j=json.load(open(f'{A}/geo/{nm}.json'))
    X=np.array(j['x'])/20;Z=np.array(j['z'])/20;nodes={};ways={}
    for f in sorted(glob.glob(f'{G}/{nm}[0-9].osm')):
        r=ET.parse(f).getroot()
        for n in r.iter('node'):nodes[n.get('id')]=(float(n.get('lat')),float(n.get('lon')))
        for w in r.iter('way'):
            t={q.get('k'):q.get('v') for q in w.findall('tag')}
            ways[w.get('id')]=([q.get('ref') for q in w.findall('nd')],t)
    out=[];kinds={}
    for nd,t in ways.values():
        if 'building' not in t:continue
        P=np.array([((nodes[i][1]-lo0)*math.pi/180*Rm*c0,-(nodes[i][0]-la0)*math.pi/180*Rm) for i in nd if i in nodes])
        if len(P)<4:continue
        c=P.mean(0);dd=np.hypot(X-c[0],Z-c[1]);d=dd.min()
        if d>rad:continue
        best=None
        for a,b in zip(P[:-1],P[1:]):
            th=math.atan2(*(b-a)[::-1]);R=np.array([[math.cos(th),math.sin(th)],[-math.sin(th),math.cos(th)]]);q=P@R.T;mn,mx=q.min(0),q.max(0);ar=np.prod(mx-mn)
            if best is None or ar<best[0]:best=(ar,th,(R.T@((mn+mx)/2)),mx-mn)
        ar,th,ce,wh=best
        if ar<14 or d<max(wh)/2+j['width']/2+1:continue
        k=t['building'];kinds[k]=kinds.get(k,0)+1;lv=t.get('building:levels');hh=t.get('height')
        try:H=float(re.sub('[^0-9.]','',hh)) if hh else (float(lv)*3+.6 if lv else None)
        except:H=None
        big=ar>700;H=H or (8 if big else 5.6 if ar>70 else 2.8);ty=1 if big or k in('industrial','commercial','warehouse','retail','grandstand') else 2 if k in('barn','farm_auxiliary','stable','farm') or (nm!='ring' and ar>260) else 0
        out.append([round(ce[0],1),round(ce[1],1),round(float(wh[0]),1),round(float(wh[1]),1),round(th,3),round(min(H,24),1),ty])
    json.dump(out,open(f'{A}/buildings_{nm}.json','w'),separators=(',',':'));print(nm,len(out),sorted(kinds.items(),key=lambda q:-q[1])[:8])
