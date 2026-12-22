# pack.py : the reverse of unpack.py, after a refit you want to keep
import gzip,io,glob,torch
for f in glob.glob('fit_*.pt'):k=torch.load(f);k.pop('n',None);b=io.BytesIO();torch.save(k,b);open(f+'.gz','wb').write(gzip.compress(b.getvalue(),9));print(f+'.gz')
