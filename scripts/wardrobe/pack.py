# 全部的衣服排進三張圖：art/wear/front（正面）、back（戰鬥背面）、walk（地圖上走路的三個方向），位置表寫進 src/data/wear-atlas.js
# 一塊 = [圖上的 x,y,寬,高, 放在 192×152 畫布的 x,y]；hat 帽、body 衣、acc 配件（在前面）、back 配件（在身體後面）、hatx/bodyx 要從身體消掉的部分
import sys,os,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from acc import *
R=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')).replace('\\','/')+'/'; K=['TRAIN','NIGHT','SEA','BUILD','BOSS','WALK','FEAST','TOUR','KING']
os.makedirs(R+'art/wear',exist_ok=True); table={}
for name,views in (('front',['']),('back',['_BACK']),('walk',['_UP','_SIDE1','_SIDE2'])):
    parts=[]
    def add(a,v,k,p,im):
        bb=im.getchannel('A').point(lambda x:255 if x>0 else 0).getbbox()
        if bb: parts.append((a+v,k,p,im.crop(bb),bb))
    for v in views:
        for a in A:
            for k in K:
                for p in ('hat','body'):
                    add(a,v,k,p,Image.open(f'{SP}/layers/{k}_{p}_{a}{v}.png')); add(a,v,k,p+'x',Image.open(f'{SP}/layers/{k}_{p}_gone_{a}{v}.png'))
            for k in KIND:
                b,f=layer(k,a,v); add(a,v,k,'back',b); add(a,v,k,'acc',f)
    parts.sort(key=lambda c:(-c[3].height,-c[3].width)); W=1024; x=y=h=0; sheet=Image.new('RGBA',(W,8192)); seen={}
    for id_,k,p,im,bb in parts:
        key=(im.size,im.tobytes())   # 一模一樣的只放一次（例如耳標）
        if key not in seen:
            if x+im.width+1>W: x=0; y+=h+1; h=0
            sheet.paste(im,(x,y)); seen[key]=(x,y); x+=im.width+1; h=max(h,im.height)
        sx,sy=seen[key]; table.setdefault(id_,{}).setdefault(k,{})[p]=[sx,sy,im.width,im.height,bb[0],bb[1]]
    sheet=sheet.crop((0,0,W,y+h)); f=f'{R}art/wear/{name}.webp'; sheet.save(f,lossless=True,quality=80,method=4,exact=False); print(name,len(parts),'塊',sheet.size,os.path.getsize(f)//1024,'KB')
with open(R+'src/data/wear-atlas.js','w',encoding='utf8',newline='\n') as f:
    f.write('// 由 scripts/wardrobe/pack.py 產生，不要手改。角度 → 代號 → 哪一塊 → [圖上的 x,y,寬,高, 放在 192×152 畫布的 x,y]\nexport const ATLAS = {\n')
    for id_,d in table.items(): f.write(f"  {id_}: {json.dumps(d,separators=(',',':'))},\n".replace('"',''))
    f.write('};\n')
print(os.path.getsize(R+'src/data/wear-atlas.js')//1024,'KB')
