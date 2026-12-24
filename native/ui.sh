#!/bin/bash
# bash native/ui.sh name "script" : like sheet.sh, with the live screens laid over the picture. Extra steps: key <mac key code> [seconds held, or down / up], tap x y (points from the top left)
cd "$(dirname "$0")/.."; n=$1; f=$(grep -oE 'shot [a-z0-9]+' <<<"$2" | cut -d' ' -f2); (cd dev/out/n && for x in $f; do rm -f $x.png ${x}_ui.png; done)
EXTRA=--ui bash native/play.sh "$2" 2>&1 | grep -E "FAIL|rror|ault|stopped|TIME|SAY|Pedals  "
python3 - "$n" $f <<'P'
import sys; from PIL import Image
o='dev/out/n/'; L=[]
for x in sys.argv[2:]:
    try: a=Image.open(o+x+'.png').convert('RGBA'); b=Image.open(o+x+'_ui.png').convert('RGBA').resize(a.size)
    except Exception as e: print('no picture:',x); continue
    a.alpha_composite(b); L.append(a.convert('RGB').resize((1000,1000*a.height//a.width)))
if L:
    h=L[0].height; S=Image.new('RGB',(2000 if len(L)>1 else 1000,(len(L)+1)//2*h))
    for i,a in enumerate(L): S.paste(a,(i%2*1000,i//2*h))
    S.save(o+sys.argv[1]+'.jpg',quality=88)
P
