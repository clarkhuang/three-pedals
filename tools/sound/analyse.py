import numpy as np,sys
sr=22050;N=8192
for f in ['148780','772802','570258','24324']:
    a=np.fromfile(sys.argv[1]+'/'+f+'.raw',dtype=np.float32);w=np.hanning(N);print('==',f,len(a)/sr)
    T=np.linspace(0,len(a)-N,14).astype(int)
    for t in T:
        s=np.abs(np.fft.rfft(a[t:t+N]*w));fr=np.arange(len(s))*sr/N;db=20*np.log10(s+1e-6)
        # estimate engine f (rpm/60): maximise harmonic comb at orders .5k
        best=(-1e9,0)
        fl=np.log(s+1e-4);
        for f0 in np.arange(12,150,.25):
            o=np.arange(1,13)*1.5;i=np.round(o*f0*N/sr).astype(int);i=i[i<len(s)-2]
            m=np.round((o+.75)*f0*N/sr).astype(int);m=m[m<len(s)-2]
            sc=fl[i].mean()-fl[m].mean()+.15*(fl[np.round(3*f0*N/sr).astype(int)]-fl.mean())
            if sc>best[0]:best=(sc,f0)
        f0=best[1];amps=[]
        for o in [.5,1,1.5,2,2.5,3,3.5,4,4.5,5,6,7.5,9,10.5,12,15,18]:
            c=int(round(o*f0*N/sr));amps.append(db[max(0,c-2):c+3].max() if c<len(db)-3 else -99)
        amps=np.array(amps);cent=(fr*s).sum()/s.sum()
        bands=[10*np.log10((s[(fr>=lo)&(fr<hi)]**2).sum()+1e-9) for lo,hi in [(40,120),(120,250),(250,500),(500,1000),(1000,2000),(2000,4000),(4000,8000)]]
        bands=np.array(bands)-max(bands)
        print(f'{t/sr:5.1f}s rpm~{f0*60:5.0f} sc{best[0]:.2f} cent{cent:5.0f} ord',' '.join('%4.0f'%x for x in amps-amps.max()),'| bands',' '.join('%4.0f'%x for x in bands))
