#!/bin/bash
# bash native/look.sh name shot1 shot2 ... : one sheet, dev/out/n/name.jpg, from pictures native/play.sh saved
cd "$(dirname "$0")/../dev/out/n"; n=$1; shift; python3 -I - "$n" "$@" <<'P'
import sys; from PIL import Image
n,*f=sys.argv[1:]; I=[Image.open(x+'.png').convert('RGB') for x in f]; c=1 if len(I)==1 else 2; w=1600//c if c>1 else 1600; w=1000 if c>1 else 1600
I=[i.resize((w,round(i.height*w/i.width)),Image.LANCZOS) for i in I]; h=max(i.height for i in I); r=(len(I)+c-1)//c; S=Image.new('RGB',(w*c,h*r))
for k,i in enumerate(I): S.paste(i,(k%c*w,k//c*h))
S.save(n+'.jpg',quality=88)
P
