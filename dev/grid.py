import sys,os
from PIL import Image
S=os.path.join(os.path.dirname(os.path.abspath(__file__)),'out/');out,cols,*pre=sys.argv[1:];cols=int(cols)
L=[f'{S}{p}{i}.png' for p in pre for i in range(30) if os.path.exists(f'{S}{p}{i}.png')]
w,h=Image.open(L[0]).size;o=Image.new('RGB',(w*cols,h*((len(L)+cols-1)//cols)))
for i,f in enumerate(L):o.paste(Image.open(f).convert('RGB').resize((w,h)),((i%cols)*w,(i//cols)*h))
o.save(S+out,quality=88)
