# 配件：把單獨畫的那件縮成遊戲的大小，照每隻動物的脖子／眼睛／背的位置擺上去
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
SP=os.path.join(os.path.dirname(os.path.abspath(__file__)),'work'); PAD=40
A=['DOG','COW','PIG','SHEEP','CHICKEN']
green=lambda a:(a[...,1]-np.maximum(a[...,0],a[...,2])>30)&(a[...,1]>70)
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
def tag():   # 一開始就有的黃耳標：把金的那塊改成塑膠黃，加上看不清楚的號碼
    im=item('KING',2); q=np.array(im).astype(float); l=q[...,:3].mean(2,keepdims=True)/200; q[...,:3]=(np.array([[250,206,38]])*np.clip(l,.55,1.08)).clip(0,255)
    im=Image.fromarray(q.astype('uint8')); d=ImageDraw.Draw(im); w,h=im.size
    for x in (.26,.44,.62): d.rectangle((w*x,h*.6,w*(x+.09),h*.84),fill=(60,44,20,255))
    return im
def layer(k,a):   # 回傳 (後面那層, 前面那層)
    where,s,cord=KIND[k]; it=tag() if k=='TAG' else item(k,2); W,H=112+2*PAD,112+PAD; back=Image.new('RGBA',(W,H)); o=Image.new('RGBA',(W,H)); p=P[a]
    if a=='CHICKEN' and where!='pole': s=round(s*.8)
    if where=='eye': x,y,s=p['eye']; t=small(it,s); o.paste(t,(PAD+x-t.width//2,PAD+y-t.height//2),t)
    elif where=='ring':   # 套在脖子上：頭在圈圈前面
        x,y,_=p['chin']; t=small(it,s); o.paste(t,(PAD+x-t.width//2,PAD+y-t.height//2+3),t)
        cx,cy,rx,ry=p['head']; yy,xx=np.mgrid[0:H,0:W]; q=np.array(o); q[((xx-PAD-cx)/rx)**2+((yy-PAD-cy)/ry)**2<1]=0; o=Image.fromarray(q)
    elif where=='pole': x,y=p['pole']; t=small(it,s); back.paste(t,(PAD+x,PAD+y-t.height),t)
    elif where=='hang':   # 用一條繩子掛在脖子上
        x,y=p['chest']; y+=7 if k=='NIGHT' else 0; t=small(it,s); cx,cy,r=p['chin']; top=PAD+y-t.height//2+2; d=ImageDraw.Draw(o)
        for q in (-1,1):
            d.line([(PAD+cx+q*r,PAD+cy-1),(PAD+x+q*min(4,t.width//3),top)],fill=(32,30,40,255),width=3); d.line([(PAD+cx+q*r,PAD+cy-1),(PAD+x+q*min(4,t.width//3),top)],fill=(*cord,255),width=1)
        o.paste(t,(PAD+x-t.width//2,PAD+y-t.height//2),t)
    elif where=='pin': x,y=p['chest']; t=small(it,s); o.paste(t,(PAD+x+4,PAD+y-t.height//2-6),t)
    else: x,y=p[where]; t=small(it,s); o.paste(t,(PAD+x-t.width//2,PAD+y-t.height//2),t)
    return back,o
