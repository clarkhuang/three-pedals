import re,sys,json,glob
import xml.etree.ElementTree as ET
nodes={};ways={}
for f in sorted(glob.glob(sys.argv[1]+'/ring?.osm')):
    r=ET.parse(f).getroot()
    for n in r.iter('node'): nodes[n.get('id')]=(float(n.get('lat')),float(n.get('lon')))
    for w in r.iter('way'):
        t={x.get('k'):x.get('v') for x in w.iter('tag')}
        if t.get('highway')=='raceway': ways[w.get('id')]=([x.get('ref') for x in w.iter('nd')],t)
    for rel in r.iter('relation'):
        t={x.get('k'):x.get('v') for x in rel.iter('tag')}
        if 'ordschleife' in str(t): print('REL',rel.get('id'),t,len(list(rel.iter('member'))))
for i,(n,t) in ways.items(): print(i,len(n),t.get('name'),t.get('oneway'),t.get('ref'),n[0],n[-1])
