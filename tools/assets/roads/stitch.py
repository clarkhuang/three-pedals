import xml.etree.ElementTree as ET,glob,json,math,sys
d=sys.argv[1];nodes={};ways={};members=[]
for f in sorted(glob.glob(d+'/ring?.osm')):
    r=ET.parse(f).getroot()
    for n in r.iter('node'): nodes[n.get('id')]=(float(n.get('lat')),float(n.get('lon')))
    for w in r.iter('way'): ways[w.get('id')]=([x.get('ref') for x in w.iter('nd')],{x.get('k'):x.get('v') for x in w.iter('tag')})
    for rel in r.iter('relation'):
        if rel.get('id')=='38566': members=[(m.get('ref'),m.get('role')) for m in rel.iter('member') if m.get('type')=='way']
print(len(members),[m for m in members if m[0] not in ways])
seg={m:ways[m][0] for m,_ in members if m in ways}
start={v[0]:k for k,v in seg.items()}
cur=list(seg)[0];out=[];names=[];seen=set()
while cur and cur not in seen:
    seen.add(cur);v=seg[cur];names.append((len(out),ways[cur][1].get('name')));out+=v[:-1];cur=start.get(v[-1])
print(len(out),len(seen),cur in seen if cur else None)
P=[nodes[i] for i in out]
la0,lo0=P[0];R=6371008.8
xy=[((lo-lo0)*math.pi/180*R*math.cos(math.radians(50.35)),(la-la0)*math.pi/180*R) for la,lo in P]
L=sum(math.dist(xy[i],xy[(i+1)%len(xy)]) for i in range(len(xy)));print('len',L)
print(names)
json.dump({'pts':P,'names':names},open(d+'/ring.json','w'))
