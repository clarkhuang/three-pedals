#!/bin/bash
# Where the last native crash happened: the newest report, its names shortened
f=$(ls -t ~/Library/Logs/DiagnosticReports/Three*Pedals*.ips | head -1); echo "$f"; python3 - "$f" <<'P'
import json,sys,re
t=open(sys.argv[1]).read(); j=json.loads(t[t.index('\n')+1:]); print(j['exception'].get('subtype') or j['exception'], j.get('asi'))
th=j['threads'][j['faultingThread']]; im=j['usedImages']; print(th.get('name'), th.get('queue'))
for f in th['frames'][:16]: print(' ', im[f['imageIndex']].get('name'), str(f.get('symbol'))[:140], f.get('symbolLocation'))
P
