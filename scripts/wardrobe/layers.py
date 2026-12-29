# 從「穿好衣服的五隻」拆出帽子層、衣服層（對齊遊戲裡 112×112 的圖）。用法：layers.py <代號> [_BACK 或 _WALKS]（_WALKS 一張有往上、側面兩步三個方向）
import sys, json, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
SP=os.path.join(os.path.dirname(os.path.abspath(__file__)),'work'); ROOT=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')).replace('\\','/')+'/'
A=['DOG','COW','PIG','SHEEP','CHICKEN']; PAD=40; OUT=(32,30,40)
# 帽子和衣服的分界：臉中間那一行（在 330 高的圖裡佔幾成）
FACE={'':{'DOG':.42,'COW':.36,'PIG':.36,'SHEEP':.27,'CHICKEN':.32},'_BACK':{'DOG':.28,'COW':.12,'PIG':.15,'SHEEP':.13,'CHICKEN':.20},
  '_UP':{'DOG':.28,'COW':.15,'PIG':.165,'SHEEP':.145,'CHICKEN':.26},'_SIDE1':{'DOG':.31,'COW':.165,'PIG':.21,'SHEEP':.16,'CHICKEN':.27}}; FACE['_SIDE2']=FACE['_SIDE1']
# 頭的左右範圍（佔寬度幾成）：帽子和衣服連在一起時，只有這一段往上算帽子
HEAD={'':{'DOG':(.25,1),'COW':(.46,1),'PIG':(.36,1),'SHEEP':(.30,1),'CHICKEN':(.52,1)},'_BACK':{'DOG':(.45,1),'COW':(.5,1),'PIG':(.55,1),'SHEEP':(.5,1),'CHICKEN':(.55,1)},
  '_UP':dict.fromkeys(A,(.05,.95)),'_SIDE1':dict.fromkeys(A,(.5,1))}; HEAD['_SIDE2']=HEAD['_SIDE1']
THIN={'WALK','BUILD'}
# 帽子和衣服同色又黏在一起的：自己畫一條線（192×152 畫布的座標，左到右），線的上面、第一個點的右邊算帽子
CUT={'BUILD_UP':{'COW':[(50,59),(192,59)]},'TOUR_BACK':{'DOG':[(84,80),(192,80)],'COW':[(88,59),(192,59)],'PIG':[(82,61),(192,61)],'SHEEP':[(88,60),(192,60)]},
  'SEA_BACK':{'DOG':[(88,82),(192,82)],'COW':[(96,64),(192,64)],'PIG':[(88,62),(192,62)],'SHEEP':[(90,61),(192,61)]},'BOSS_BACK':{'PIG':[(94,58),(106,59),(113,66),(192,66)]}}
# 走路的三個方向：寬帽緣的三套（雨帽、遮陽帽、草帽）共用同一條線
LINE={'_UP':{'DOG':[(50,80),(192,80)],'COW':[(50,61),(192,61)],'PIG':[(50,61),(192,61)],'SHEEP':[(50,59),(192,59)]},
  '_SIDE1':{'DOG':[(94,91),(192,91)],'COW':[(106,84),(192,84)],'PIG':[(97,87),(110,87),(192,90)],'SHEEP':[(100,75),(110,75),(122,74),(192,80)]},
  '_SIDE2':{'DOG':[(94,91),(192,91)],'COW':[(105,81),(192,81)],'PIG':[(97,87),(110,87),(192,90)],'SHEEP':[(100,75),(110,75),(122,74),(192,80)]}}
for k in ('SEA','WALK','TOUR'):
    for v,l in LINE.items(): CUT.setdefault(k+v,l)
green=lambda a:(a[...,1]-np.maximum(a[...,0],a[...,2])>38)&(a[...,1]>80)
def shift(cell,base,m):
    d=np.abs(cell-base).sum(2)[m]; v=np.partition(d,len(d)*2//5)[:len(d)*2//5].mean()
    if v<34: return v,0,0   # 找出最合的位移：只看沒有被衣服蓋住、差最少的那一半
    best=(1e9,0,0)
    for step,R,c0 in ((4,16,(0,0)),(1,4,None)):
        cy,cx=c0 or best[1:]
        for dy in range(cy-R,cy+R+1,step):
            for dx in range(cx-R,cx+R+1,step):
                d=np.abs(np.roll(cell,(dy,dx),(0,1))[::2,::2]-base[::2,::2]).sum(2)[m[::2,::2]]
                v=np.partition(d,len(d)*2//5)[:len(d)*2//5].mean()
                if v<best[0]: best=(v,dy,dx)
    return best
def fill(m):   # 只補小洞
    lab,n=nd.label(nd.binary_fill_holes(m)&~m)
    if not n: return m
    s=nd.sum(np.ones_like(m),lab,range(1,n+1)); return m|np.isin(lab,[j for j,v in enumerate(s,1) if v<500])
def main(k,sheet=''):
    base=np.array(Image.open(f'{SP}/base{sheet}.png').convert('RGB')).astype(int); H,W=base.shape[:2]
    im=Image.open(f'{SP}/raw/{k}{sheet}.png').convert('RGB'); print(k+sheet,im.size,end=' ')
    got=np.array(im.resize((W,H),Image.LANCZOS)).astype(int); info=json.load(open(f'{SP}/base{sheet}.json'))
    walks=sheet=='_WALKS'; cols,rows=(5,3) if walks else (3,2); CW,CH=W//cols,H//rows
    for i,(a,side) in enumerate([(a,s) for s in ('_UP','_SIDE1','_SIDE2') for a in A] if walks else [(a,sheet) for a in A]):
        X,Y=int(W/cols*(i%cols)),CH*(i//cols); b=base[Y:Y+CH,X:X+CW]; g=got[Y:Y+CH,X:X+CW]; bm=~green(b)
        v,dy,dx=shift(g,b,bm); g=np.roll(g,(dy,dx),(0,1)); gm=~green(g)
        diff=np.abs(g-b).sum(2); strong=nd.binary_opening(gm&((diff>105)|~bm),iterations=2); weak=nd.binary_opening(gm&((diff>52)|~bm),iterations=1)
        ch=nd.binary_propagation(strong,mask=weak|strong)&nd.binary_dilation(strong,iterations=16)
        ch=nd.binary_opening(ch,iterations=2); ch=nd.binary_closing(ch,iterations=4)&gm; ch=nd.binary_dilation(ch,iterations=2)&gm
        lab,n=nd.label(ch); sz=nd.sum(ch,lab,range(1,n+1)) if n else []
        x,y,w,h=info[a+side if walks else a]; x-=X; y-=Y; line=round((y+h*FACE[side][a])/3)*3
        g=g.copy(); g[...,1]=np.minimum(g[...,1],np.maximum(g[...,0],g[...,2])+4)   # 去掉衣服邊緣沾到的綠光
        part={'hat':np.zeros_like(ch),'body':np.zeros_like(ch)}
        k3=110/max(w,h); ox,oy=(112-round(w*k3))//2,111-round(h*k3); cut=CUT.get(k+side,{}).get(a)
        if cut:
            px,py=zip(*cut); xs=np.arange(CW); lim=y+(np.interp((xs-x)*k3+PAD+ox,px,py)-PAD-oy)/k3; above=(np.arange(CH)[:,None]<lim[None])&((xs-x)*k3+PAD+ox>=px[0])[None]
        for j,s in enumerate(sz,1):
            if s<250: continue
            if k.endswith('_HAT'): part['hat']|=lab==j; continue   # 只戴帽子的那張，全部都是帽子
            if cut: c=lab==j; part['hat']|=c&above; part['body']|=c&~above; continue
            c=lab==j; cy=nd.center_of_mass(c)[0]
            ys=np.where(c.any(1))[0]
            if ys[0]<line-20 and ys[-1]>line+60:      # 帽子和衣服連在一起：從臉那一行切開
                hx0,hx1=(x+w*v for v in HEAD[side][a]); up=c.copy(); up[int(line):]=0; up[:,:int(hx0)]=0; up[:,int(hx1)+30:]=0; part['hat']|=up; part['body']|=c&~up
            else: part['hat' if cy<line else 'body']|=c
        hs=f'{SP}/layers/{k}_hatmask_{a}{side}.npy'
        if k.endswith('_HAT'): np.save(f'{SP}/layers/{k[:-4]}_hatmask_{a}{side}.npy',part['hat'])
        elif os.path.exists(hs): part['body']&=~nd.binary_dilation(np.load(hs),iterations=7)
        if k in THIN:   # 帽帶：細線去掉，帽子和衣服才能分開穿
            for p,m in part.items(): part[p]=nd.binary_dilation(nd.binary_opening(m,iterations=4),iterations=3)&m
        gone=nd.binary_opening(bm&~gm,iterations=1)
        gx={p:gone&nd.binary_dilation(m,iterations=14) for p,m in part.items()}
        size=(112+2*PAD,112+PAD)
        def small(rgb,mask):   # 縮成遊戲的大小，底下多留空間給高帽子
            ww,hh=round(CW*k3),round(CH*k3); mask=fill(mask)&gm if rgb is not None else mask
            src=np.dstack([rgb if rgb is not None else np.zeros((CH,CW,3),int),mask*255]).astype('uint8')
            pm=src.astype(float); pm[...,:3]*=pm[...,3:]/255
            t=np.array(Image.fromarray(pm.astype('uint8')).resize((ww,hh),Image.BOX)).astype(float); al=t[...,3:]/255
            t[...,:3]=np.where(al>.05,t[...,:3]/np.maximum(al,.05),0); t[...,3]=np.where(t[...,3]>=120,255,0)
            o=Image.new('RGBA',size); o.paste(Image.fromarray(t.clip(0,255).astype('uint8')),(round(PAD+ox-x*k3),round(PAD+oy-y*k3))); return o
        spr=Image.new('RGBA',size); spr.paste(Image.open(f'{ROOT}art/humans/{a}{side}.png').convert('RGBA'),(PAD,PAD)); sm=np.array(spr)[...,3]>0
        res={}
        only=k.endswith('_HAT'); kk=k[:-4] if only else k
        if only: part.pop('body'); gx.pop('body')
        elif os.path.exists(f'{SP}/raw/{k}_HAT{sheet}.png'): part.pop('hat'); gx.pop('hat')   # 帽子有另外重畫的，不要蓋掉
        for p,m in part.items():
            if p=='body': m=nd.binary_fill_holes(m)&gm   # 衣服圍起來的地方整塊用新圖，才不會破洞
            o=small(g,m); q=np.array(o); al=q[...,3]>0
            e=np.array(small(None,gx[p])); e[...,:3]=0; Image.fromarray(e).save(f'{SP}/layers/{kk}_{p}_gone_{a}{side}.png'); sm2=sm&~(e[...,3]>0)
            lab2,n2=nd.label(al,np.ones((3,3))); s2=nd.sum(al,lab2,range(1,n2+1)) if n2 else []   # 飛出去的小點不要
            for j,v2 in enumerate(s2,1):
                if v2<14: al=al&(lab2!=j)
            if al.any():
                q[...,:3]=np.array(Image.fromarray(q[...,:3]).quantize(40,method=Image.FASTOCTREE).convert('RGB'))
                ring=nd.binary_dilation(al)&~al&~sm2; q[ring]=(*OUT,255); q[~al&~ring]=0
            Image.fromarray(q).save(f'{SP}/layers/{kk}_{p}_{a}{side}.png'); res[p]=int(al.sum())
        print(f'{a}{side} 差{v:.0f} 移({dx},{dy}) {res} 消{int((e[...,3]>0).sum())}',end=' | ')
    if k.endswith('_HAT'): k=k[:-4]+'_hat'
    if not sheet: Image.fromarray(got[CH:,2*CW:].astype('uint8')).save(f'{SP}/layers/{k}_items.png')   # 右下角單獨畫的三件
    print()
if __name__=='__main__': main(*sys.argv[1:])
