# unpack.py : restores the finished fits and the starting nets, so any later step can be run without refitting
import gzip,io,glob;from geo import *
for f in glob.glob('base_*.json.gz'):open(f[:-3],'wb').write(gzip.decompress(open(f,'rb').read()))
for f in glob.glob('fit_*.pt.gz'):
    k=torch.load(io.BytesIO(gzip.decompress(open(f,'rb').read())));n=normals(k['P']);k['n']=n[0] if isinstance(n,tuple) else n;torch.save(k,f[:-3]);print(f[:-3])
