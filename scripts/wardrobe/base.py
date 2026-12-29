# 把五隻家畜排成 3×2 的綠底底圖，最後一格留白。用法：base.py <輸出資料夾> ""|_BACK|_UP|_SIDE1|_SIDE2
import sys, os, json, re
import numpy as np
from PIL import Image
from scipy import ndimage as nd
A=['DOG','COW','PIG','SHEEP','CHICKEN']
W,H=2016,1152; CW,CH=W//3,H//2; TALL=330; FOOT=60
GREEN=(0,177,64)
HOLES=eval(re.search(r'^HOLES = (\{.*?\]\})',open('scripts/process-art.py',encoding='utf8').read(),re.S|re.M)[1])
def cut(name):
    im=np.array(Image.open(f'art/source/{name}.png').convert('RGB')).astype(int); h,w=im.shape[:2]
    lab,n=nd.label((im>228).all(2))
    edge=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))|{lab[int(y*h),int(x*w)] for x,y in HOLES.get(name,())}
    fg=~np.isin(lab,list(edge-{0})); ys,xs=np.where(fg)
    c=Image.fromarray(np.dstack([im,fg*255]).astype('uint8'))
    return c.crop((xs.min(),ys.min(),xs.max()+1,ys.max()+1))
out,side=sys.argv[1],sys.argv[2]
# _WALKS：走路的三個方向（往上、側面兩步）排成 5×3 一張；其他是 3×2，最後一格空著
walks=side=='_WALKS'; cols,rows,tall,foot=(5,3,285,34) if walks else (3,2,TALL,FOOT)
cells=[a+s for s in ('_UP','_SIDE1','_SIDE2') for a in A] if walks else [a+side for a in A]
CW,CH=W/cols,H//rows; sheet=Image.new('RGB',(W,H),GREEN); info={}
for i,n in enumerate(cells):
    c=cut(n); k=tall/max(c.size); c=c.resize((round(c.width*k),round(c.height*k)),Image.LANCZOS)
    x,y=int(CW*(i%cols)+(CW-c.width)//2),CH*(i//cols)+CH-foot-c.height
    sheet.paste(c,(x,y),c.getchannel('A').point(lambda v:255 if v>127 else 0)); info[n if walks else A[i]]=[x,y,c.width,c.height]
sheet.save(f'{out}/base{side}.png'); json.dump(info,open(f'{out}/base{side}.json','w')); print(side or 'front',info)
