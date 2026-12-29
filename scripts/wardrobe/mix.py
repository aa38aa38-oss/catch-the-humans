# 穿戴合成 + 混搭樣張
import sys,os
from PIL import Image
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from acc import *
ROOT=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')).replace('\\','/')+'/'
L=lambda k,p,a,side='':Image.open(f'{SP}/layers/{k}_{p}_{a}{side}.png')
def dress(a,hat=None,body=None,acc=None,side=''):
    o=Image.new('RGBA',(112+2*PAD,112+PAD)); o.paste(Image.open(f'{ROOT}art/humans/{a}{side}.png').convert('RGBA'),(PAD,PAD))
    for k,p in ((body,'body'),(hat,'hat')):
        if k: o.paste((0,0,0,0),(0,0),L(k,p+'_gone',a,side).getchannel('A'))
    b,f=layer(acc,a,side) if acc else (None,None)
    if body: o.alpha_composite(L(body,'body',a,side))
    if f: o.alpha_composite(f)
    if hat: o.alpha_composite(L(hat,'hat',a,side))
    if b: b.alpha_composite(o); o=b
    return o
if __name__=='__main__':
    ks=['TRAIN','NIGHT','SEA','BUILD','BOSS','WALK','FEAST','TOUR','KING']; W,H=150*2,152*2
    o=Image.new('RGB',(W*8,H*4),(84,120,140)); i=0
    todo=[('DOG',None,None,k) for k in ['TRAIN','NIGHT','SEA','BUILD','WALK','FEAST','TOUR','TAG']]
    todo+=[('PIG','BOSS','TOUR','SEA'),('COW','FEAST','BUILD','BOSS'),('CHICKEN','BUILD','BOSS','TRAIN'),('SHEEP','KING','NIGHT','WALK'),('DOG','TRAIN','KING','BOSS'),('PIG','NIGHT','BOSS','NIGHT'),('COW','TOUR','SEA','FEAST'),('SHEEP','BOSS','WALK','TOUR')]
    todo+=[('CHICKEN','KING','KING','SEA'),('DOG','SEA','NIGHT','BUILD'),('PIG','FEAST','TRAIN','KING'),('COW','BOSS','BOSS','BOSS'),('SHEEP','BUILD','BUILD','BUILD'),('CHICKEN','WALK','WALK','WALK'),('DOG','TOUR','TOUR','TOUR'),('PIG','KING','KING','KING')]
    todo+=[('COW','TRAIN','TRAIN','TRAIN'),('SHEEP','NIGHT','NIGHT','NIGHT'),('CHICKEN','SEA','SEA','SEA'),('DOG','BOSS','BOSS','BOSS'),('PIG','FEAST','FEAST','FEAST'),('COW','WALK','TOUR','TAG'),('SHEEP','TOUR','KING','TRAIN'),('CHICKEN','FEAST','NIGHT','NIGHT')]
    for a,h,b,c in todo:
        t=dress(a,h,b,c).crop((21,0,171,152)).resize((W,H),0); o.paste(t,(i%8*W,i//8*H),t); i+=1
    o.save(sys.argv[1]); print(o.size)
