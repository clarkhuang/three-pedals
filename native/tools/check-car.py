# python3 native/tools/check-car.py t : do the triangles of every part face the way their normals say?
import json, sys, numpy as np
j = json.load(open(f'build/native/cars/{sys.argv[1]}.json')); b = open(f'build/native/cars/{sys.argv[1]}.bin', 'rb').read(); bad = 0
for m in j['meshes']:
    P = np.frombuffer(b, '<f4', m['nv'] * 3, m['p']).reshape(-1, 3); N = np.frombuffer(b, '<f4', m['nv'] * 3, m['n']).reshape(-1, 3); I = np.frombuffer(b, '<u4', m['ni'], m['i']).reshape(-1, 3)
    f = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); d = (f * N[I].sum(1)).sum(1); a = np.linalg.norm(f, axis=1); s = np.average(np.sign(d), weights=a + 1e-12)
    node = j['nodes'][m['node']]['name']; print(f"{node:8} {m['name'][:10]:10} mat {m['mat']:2} agree {s:+.2f} mean normal x {N[:,0].mean():+.2f}") if len(sys.argv) > 2 or 'cast' in node else 0
