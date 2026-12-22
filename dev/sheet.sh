cd "$(dirname "$0")/.."; S=dev/out; mkdir -p $S; o=$1; u=$2; shift 2; timeout 100 node dev/shot.mjs "$u" $S/$o.png "$@"; python3 - $S/$o $# <<'P'
import sys;from PIL import Image
p,n=sys.argv[1],int(sys.argv[2]);a=[Image.open(f'{p}{i}.png').convert('RGB') for i in range(n)];w,h=a[0].size;c=2 if n>1 else 1;o=Image.new('RGB',(w*c,h*((n+c-1)//c)))
for i,m in enumerate(a):o.paste(m,((i%c)*w,(i//c)*h))
o.save(p+'.jpg',quality=92)
P
