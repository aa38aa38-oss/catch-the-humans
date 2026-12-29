# 配件：把單獨畫的那件縮成遊戲的大小，照每隻動物的脖子／眼睛／背的位置擺上去
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from functools import lru_cache
SP=os.path.join(os.path.dirname(os.path.abspath(__file__)),'work'); PAD=40
A=['DOG','COW','PIG','SHEEP','CHICKEN']
green=lambda a:(a[...,1]-np.maximum(a[...,0],a[...,2])>30)&(a[...,1]>70)
@lru_cache(None)
def item(k,n):   # n=0 帽 1 衣 2 配件；裁好、去綠底
    p=f'{SP}/raw/{k}_HAT.png' if n==0 and os.path.exists(f'{SP}/raw/{k}_HAT.png') else f'{SP}/raw/{k}.png'
    im=np.array(Image.open(p).convert('RGB')).astype(int); h,w=im.shape[:2]; im=im[h//2:,w*2//3:]
    m=~green(im); m=nd.binary_opening(m,iterations=1); lab,c=nd.label(nd.binary_dilation(m,iterations=5)); lab=lab*m
    box=[(s,j) for j,s in enumerate(nd.find_objects(lab),1) if s and (lab[s]==j).sum()>250]; box.sort(key=lambda b:b[0][1].start)
    s,j=box[0 if p.endswith('_HAT.png') else n]; q=im[s].copy(); q[...,1]=np.minimum(q[...,1],np.maximum(q[...,0],q[...,2])+4)
    return Image.fromarray(np.dstack([q,(lab[s]==j)*255]).astype('uint8'))
def small(im,wh,flip=False,rot=0):   # 縮小、減色、加外框
    if rot: im=im.rotate(rot,expand=True,resample=Image.BICUBIC)
    k=wh/max(im.size); a=np.array(im).astype(float); a[...,:3]*=a[...,3:]/255
    t=np.array(Image.fromarray(a.astype('uint8')).resize((max(1,round(im.width*k)),max(1,round(im.height*k))),Image.BOX)).astype(float); al=t[...,3:]/255
    t[...,:3]=np.where(al>.05,t[...,:3]/np.maximum(al,.05),0); t[...,3]=np.where(t[...,3]>=105,255,0)
    o=Image.new('RGBA',(t.shape[1]+2,t.shape[0]+2)); o.paste(Image.fromarray(t.clip(0,255).astype('uint8')),(1,1)); q=np.array(o); m=q[...,3]>0
    q[nd.binary_dilation(m)&~m]=(32,30,40,255); q[~m&~nd.binary_dilation(m)]=0
    o=Image.fromarray(q); return o.transpose(Image.FLIP_LEFT_RIGHT) if flip else o
from PIL import ImageDraw
# 每隻的位置（112×112 裡的座標）：眼睛中心+眼鏡寬、下巴+脖子半寬、胸口、旗桿、耳朵、頭（橢圓）
P={'DOG':dict(eye=(65,36,30),chin=(65,55,19),chest=(65,76),pole=(88,76),ear=(83,14),head=(65,36,27,24)),
   'COW':dict(eye=(69,25,32),chin=(69,56,15),chest=(68,74),pole=(86,78),ear=(95,18),head=(69,32,18,28)),
   'PIG':dict(eye=(66,30,32),chin=(66,56,20),chest=(66,74),pole=(87,78),ear=(88,14),head=(66,32,22,27)),
   'SHEEP':dict(eye=(64,23,27),chin=(64,46,19),chest=(65,68),pole=(88,74),ear=(84,14),head=(64,24,18,22)),
   'CHICKEN':dict(eye=(74,29,20),chin=(74,46,11),chest=(76,66),pole=(88,74),ear=(56,64),head=(74,28,12,18))}
# 種類：掛哪裡、多大、繩子顏色
KIND={'TRAIN':('hang',18,(150,40,38)),'NIGHT':('hang',30,(34,34,40)),'SEA':('ring',50,None),'BUILD':('hang',25,(34,34,40)),'BOSS':('eye',0,None),
      'WALK':('hang',27,(74,56,44)),'FEAST':('pin',22,None),'TOUR':('pole',48,None),'KING':('ear',13,None),'TAG':('ear',12,None)}
@lru_cache(None)
def tag():   # 一開始就有的黃耳標：把金的那塊改成塑膠黃，加上看不清楚的號碼
    im=item('KING',2); q=np.array(im).astype(float); l=q[...,:3].mean(2,keepdims=True)/200; q[...,:3]=(np.array([[250,206,38]])*np.clip(l,.55,1.08)).clip(0,255)
    im=Image.fromarray(q.astype('uint8')); d=ImageDraw.Draw(im); w,h=im.size
    for x in (.26,.44,.62): d.rectangle((w*x,h*.6,w*(x+.09),h*.84),fill=(60,44,20,255))
    return im
# 其他角度的位置：eye 眼鏡中心+寬、neck 繩子從脖子哪兩點垂下來、hang 吊在哪、ring 救生圈中心+大小、pole 旗桿插在哪+旗子往哪邊飄（-1 左）、ear、pin
V={'_BACK':{'DOG':dict(eye=(92,25,20),neck=(64,43,88,50),hang=(80,64),ring=(50,54,40),pole=(50,58,-1),ear=(66,20),pin=(80,58)),
   'COW':dict(eye=(87,19,20),neck=(58,28,80,42),hang=(68,58),ring=(46,48,42),pole=(42,32,-1),ear=(62,17),pin=(70,48)),
   'PIG':dict(eye=(87,22,20),neck=(58,28,80,46),hang=(68,62),ring=(46,50,42),pole=(42,34,-1),ear=(71,17),pin=(72,52)),
   'SHEEP':dict(eye=(92,17,20),neck=(62,26,88,40),hang=(78,60),ring=(50,50,42),pole=(44,28,-1),ear=(74,19),pin=(80,50)),
   'CHICKEN':dict(eye=(88,21,14),neck=(68,38,88,42),hang=(80,58),ring=(66,60,32),pole=(54,46,-1),ear=(70,66),pin=(82,52))},
 '_UP':{'DOG':dict(eye=None,neck=(31,36,66,38),hang=(48,56),ring=(48,60,40),pole=(38,52,-1),ear=(71,16),pin=(60,46)),
   'COW':dict(eye=None,neck=(42,22,72,22),hang=(57,46),ring=(57,54,40),pole=(74,36,1),ear=(83,17),pin=(68,34)),
   'PIG':dict(eye=None,neck=(40,30,71,30),hang=(55,50),ring=(55,56,40),pole=(74,42,1),ear=(80,16),pin=(68,40)),
   'SHEEP':dict(eye=None,neck=(41,24,70,24),hang=(55,46),ring=(55,54,40),pole=(74,36,1),ear=(78,16),pin=(68,36)),
   'CHICKEN':dict(eye=None,neck=(40,28,62,28),hang=(48,50),ring=(48,60,32),pole=(40,44,-1),ear=(38,64),pin=(44,42))},
 '_SIDE1':{'DOG':dict(eye=(94,43,19),neck=(64,56,92,66),hang=(82,80),ring=(48,74,36),pole=(38,60,1),ear=(70,31),pin=(86,72)),
   'COW':dict(eye=(92,37,19),neck=(66,46,88,62),hang=(76,74),ring=(42,64,36),pole=(36,45,1),ear=(72,37),pin=(76,62)),
   'PIG':dict(eye=(92,48,19),neck=(64,48,90,66),hang=(80,78),ring=(40,70,36),pole=(36,47,1),ear=(69,36),pin=(80,68)),
   'SHEEP':dict(eye=(94,31,19),neck=(66,38,92,56),hang=(82,70),ring=(44,64,36),pole=(38,39,1),ear=(72,29),pin=(82,58)),
   'CHICKEN':dict(eye=(95,21,14),neck=(74,42,98,46),hang=(88,64),ring=(62,62,30),pole=(50,46,1),ear=(60,66),pin=(90,54))}}
V['_SIDE2']=V['_SIDE1']
def cords(d,pts,to,w,top,cord):   # 兩條繩子：先深色外框再上色
    for col,lw in (((32,30,40),3),(cord,1)):
        for q,(x,y) in zip((-1,1),pts): d.line([(PAD+x,PAD+y),(PAD+to+q*min(4,w//3),top)],fill=(*col,255),width=lw)
def layer(k,a,v=''):   # 回傳 (後面那層, 前面那層)
    where,s,cord=KIND[k]; it=tag() if k=='TAG' else item(k,2); W,H=112+2*PAD,112+PAD; back=Image.new('RGBA',(W,H)); o=Image.new('RGBA',(W,H))
    if a=='CHICKEN' and where!='pole': s=round(s*.8)
    d=ImageDraw.Draw(o); put=lambda im,x,y,to=o: to.paste(im,(PAD+x-im.width//2,PAD+y-im.height//2),im)
    if v:
        p=V[v][a]
        if where=='eye':
            if p['eye']:   # 從旁邊看：鏡片壓扁，加一條往耳朵的鏡腳
                x,y,s=p['eye']; t=small(it.resize((max(1,round(it.width*.62)),it.height),Image.LANCZOS),s); d.line([(PAD+x-t.width//2-7,PAD+y-3),(PAD+x,PAD+y-2)],fill=(24,24,30,255),width=2); put(t,x,y)
        elif where=='ring': x,y,s=p['ring']; put(small(it,s),x,y)
        elif where=='pole': x,y,f=p['pole']; t=small(it,s,flip=f<0); o.paste(t,(PAD+x-(t.width if f<0 else 0),PAD+y-t.height),t)
        elif where=='hang': x,y=p['hang']; t=small(it,s); n=p['neck']; cords(d,(n[:2],n[2:]) if v=='_UP' else (n[:2],),x,t.width,PAD+y-t.height//2+2,cord); put(t,x,y)
        else: x,y=p[where]; put(small(it,s),x,y)
        return back,o
    p=P[a]
    if where=='eye': x,y,s=p['eye']; put(small(it,s),x,y)
    elif where=='ring':   # 套在脖子上：頭在圈圈前面
        x,y,_=p['chin']; put(small(it,s),x,y+3)
        cx,cy,rx,ry=p['head']; yy,xx=np.mgrid[0:H,0:W]; q=np.array(o); q[((xx-PAD-cx)/rx)**2+((yy-PAD-cy)/ry)**2<1]=0; o=Image.fromarray(q)
    elif where=='pole': x,y=p['pole']; t=small(it,s); back.paste(t,(PAD+x,PAD+y-t.height),t)
    elif where=='hang':   # 用一條繩子掛在脖子上
        x,y=p['chest']; y+=7 if k=='NIGHT' else 0; t=small(it,s); cx,cy,r=p['chin']; cords(d,((cx-r,cy-1),(cx+r,cy-1)),x,t.width,PAD+y-t.height//2+2,cord); put(t,x,y)
    elif where=='pin': x,y=p['chest']; t=small(it,s); o.paste(t,(PAD+x+4,PAD+y-t.height//2-6),t)
    else: x,y=p[where]; put(small(it,s),x,y)
    return back,o
