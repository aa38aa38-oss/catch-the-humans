# Gemini 漏畫的幾塊，從別的角度借過來。layers.py 全部跑完之後跑一次
import sys, os
import numpy as np
from PIL import Image
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from look import SP
P=lambda k,p,n:f'{SP}/layers/{k}_{p}_{n}.png'
# 雨帽：公雞側面的帽子用戰鬥背面那一頂，往右移 8 點
for v in ('_SIDE1','_SIDE2'):
    for p in ('hat','hat_gone'):
        im=Image.open(P('SEA',p,'CHICKEN_BACK')); o=Image.new('RGBA',im.size)
        if p=='hat': o.paste(im,(8,-1))
        o.save(P('SEA',p,'CHICKEN'+v))
# 安全帽：公雞走第二步的時候沒畫到，用第一步那頂（頭的位置一樣）
for p in ('hat','hat_gone'): Image.open(P('BUILD',p,'CHICKEN_SIDE1')).save(P('BUILD',p,'CHICKEN_SIDE2'))
# 牛往上走：西裝、花襯衫、釣魚背心幾乎看不到，用列車長那件的形狀換顏色
src=np.array(Image.open(P('TRAIN','body','COW_UP'))).astype(float); l=src[...,:3].mean(2,keepdims=True)
gold=(src[...,0]>src[...,2]+20)[...,None]; dark=l<48; H,W=src.shape[:2]; yy,xx=np.mgrid[0:H,0:W]
def dye(col,trim,dots=False):
    q=src.copy(); c=np.array(col)*np.clip(l/78,.6,1.3); c=np.where(gold,np.array(trim),c)
    if dots:   # 白花黃心
        for x,y in ((72,66),(82,62),(94,60),(106,62),(117,67),(68,80),(121,80),(66,94),(124,94)):
            d=np.hypot(xx-x,yy-y); c=np.where((d<2.7)[...,None]&~gold,(246,240,226),c); c=np.where((d<1)[...,None]&~gold,(240,150,40),c)
    q[...,:3]=np.where(dark,src[...,:3],c); return Image.fromarray(q.clip(0,255).astype('uint8'))
for k,im in (('BOSS',dye((52,52,60),(96,96,106))),('TOUR',dye((58,124,176),(40,84,128),True)),('WALK',dye((158,142,100),(112,98,64)))):
    im.save(P(k,'body','COW_UP')); Image.open(P('TRAIN','body_gone','COW_UP')).save(P(k,'body_gone','COW_UP'))
