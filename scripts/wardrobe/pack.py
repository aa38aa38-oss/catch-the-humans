# 把每隻動物的底圖、衣服層、消除層、配件層裁邊後排進一張大圖。輸出 wear.webp + wear.json（代號 → [來源x,y,寬,高,放在 192×152 畫布的x,y]）
import sys,os,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from acc import *
ROOT=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')).replace('\\','/')+'/'; K=['TRAIN','NIGHT','SEA','BUILD','BOSS','WALK','FEAST','TOUR','KING']
out=sys.argv[1]; parts={}
for a in A:
    b=Image.new('RGBA',(192,152)); b.paste(Image.open(f'{ROOT}art/humans/{a}.png').convert('RGBA'),(PAD,PAD)); parts[a]=b
    for k in K:
        for p in ('hat','body'):
            parts[f'{a}-{k}-{p}']=Image.open(f'{SP}/layers/{k}_{p}_{a}.png'); parts[f'{a}-{k}-{p}-x']=Image.open(f'{SP}/layers/{k}_{p}_gone_{a}.png')
    for k in KIND: parts[f'{a}-{k}-back'],parts[f'{a}-{k}-acc']=layer(k,a)
crop=[]
for n,im in parts.items():
    bb=im.getchannel('A').point(lambda v:255 if v>0 else 0).getbbox()
    if bb: crop.append((n,im.crop(bb),bb))
crop.sort(key=lambda c:-c[1].height); W=1024; x=y=h=0; pos={}; sheet=Image.new('RGBA',(W,4096))
for n,im,bb in crop:
    if x+im.width+1>W: x=0; y+=h+1; h=0
    sheet.paste(im,(x,y)); pos[n]=[x,y,im.width,im.height,bb[0],bb[1]]; x+=im.width+1; h=max(h,im.height)
sheet=sheet.crop((0,0,W,y+h)); sheet.save(out+'/wear.webp',lossless=True,quality=80,method=4,exact=False); json.dump(pos,open(out+'/wear.json','w'),separators=(',',':'))
print(len(pos),'塊',sheet.size,os.path.getsize(out+'/wear.webp')//1024,'KB')
