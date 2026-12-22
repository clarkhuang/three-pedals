import xml.etree.ElementTree as ET,glob,json,math,sys
d=sys.argv[1]
def load(fs):
    nodes={};ways={}
    for f in fs:
        r=ET.parse(d+'/'+f).getroot()
        for n in r.iter('node'): nodes[n.get('id')]=(float(n.get('lat')),float(n.get('lon')))
        for w in r.iter('way'): ways[w.get('id')]=([x.get('ref') for x in w.iter('nd')],{x.get('k'):x.get('v') for x in w.iter('tag')})
    return nodes,ways
def chain(segs):
    segs=[list(s) for s in segs];out=segs.pop(0);ch=True
    while ch and segs:
        ch=False
        for i,s in enumerate(segs):
            if s[0]==out[-1]: out+=s[1:]
            elif s[-1]==out[-1]: out+=s[::-1][1:]
            elif s[-1]==out[0]: out=s[:-1]+out
            elif s[0]==out[0]: out=s[::-1][:-1]+out
            else: continue
            segs.pop(i);ch=True;break
    return out,len(segs)
def ln(P):
    R=6371008.8;t=0
    for a,b in zip(P,P[1:]): t+=math.hypot((b[0]-a[0])*math.pi/180*R,(b[1]-a[1])*math.pi/180*R*math.cos(math.radians(a[0])))
    return t
for nm,fs,key in [('drag',['drag0.osm'],lambda t:'129' in t.get('ref','') and t.get('highway') in('primary','secondary','trunk')),('pike',['pike0.osm','pike1.osm'],lambda t:t.get('name')=='Old Frankfort Pike')]:
    N,W=load(fs);segs=[w for w,t in W.values() if key(t)]
    print(nm,len(segs),set((t.get('name'),t.get('ref'),t.get('highway')) for w,t in W.values() if key(t)))
    best=None
    for k in range(len(segs)):
        o,l=chain([segs[k]]+segs[:k]+segs[k+1:])
        P=[N[i] for i in o if i in N]
        if best is None or ln(P)>best[0]: best=(ln(P),P,l)
    print(best[0],len(best[1]),best[2],best[1][0],best[1][-1])
    json.dump({'pts':best[1]},open(d+'/'+nm+'.json','w'))
