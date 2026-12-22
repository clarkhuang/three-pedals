# naip.py work name metres_per_pixel : aerial photo of a US circuit from the USGS NAIP server, on the game's own grid -> work/<name>.png
import json,math,subprocess,os,sys,time,numpy as np;from concurrent.futures import ThreadPoolExecutor;from PIL import Image
D,nm,res=sys.argv[1],sys.argv[2],float(sys.argv[3]);A='../../../assets';Rm=6371008.8;R=6378137
la0,lo0=json.load(open(f'{D}/{nm}.json'))['pts'][0];c0=math.cos(math.radians(la0));T=json.load(open(f'{A}/geo/{nm}.json'))['terrain'];w=(T['nx']-1)*T['cell'];h=(T['nz']-1)*T['cell'];W,H=int(w/res),int(h/res)
def merc(x,z):lon=lo0+x/(Rm*c0)*180/math.pi;r=np.radians(la0-z/Rm*180/math.pi);return np.radians(lon)*R,R*np.log(np.tan(math.pi/4+r/2))
mx0,my1=merc(T['x0'],T['z0']);mx1,my0=merc(T['x0']+w,T['z0']+h);n=4;os.makedirs(f'work/raw_{nm}',exist_ok=True);tw,th=round(W/n),round(H/n)
def get(q):
    i,j=q;p=f'work/raw_{nm}/{i}_{j}.jpg';a,b=(mx1-mx0)/n,(my1-my0)/n;u=f"https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPPlus/ImageServer/exportImage?bbox={mx0+i*a},{my1-(j+1)*b},{mx0+(i+1)*a},{my1-j*b}&bboxSR=3857&imageSR=3857&size={tw},{th}&format=jpg&compressionQuality=92&f=image"
    for t in range(9):
        if os.path.exists(p) and os.path.getsize(p)>5000:return q,p
        time.sleep(t*2);subprocess.run(['curl','-s','-m','55','-o',p,u])
    raise SystemExit('missing '+p)
o=Image.new('RGB',(tw*n,th*n))
with ThreadPoolExecutor(3) as ex:
    for (i,j),p in ex.map(get,[(i,j) for j in range(n) for i in range(n)]):o.paste(Image.open(p),(i*tw,j*th))
o=o.resize((W,H),Image.LANCZOS);o.save(f'work/{nm}.png');print(nm,o.size,'%.3f m'%(w/W))
