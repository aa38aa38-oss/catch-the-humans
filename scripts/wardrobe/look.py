# 對照圖：上排 Gemini 原圖，下排 = 遊戲原圖 + 消 + 衣 + 帽（只穿帽、只穿衣、都穿）。用法：look.py <代號> <輸出> [_BACK]
import sys,os
from PIL import Image
SP=os.path.join(os.path.dirname(os.path.abspath(__file__)),'work'); ROOT=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')).replace('\\','/')+'/'
A=['DOG','COW','PIG','SHEEP','CHICKEN']; PAD=40
def wear(a,hat=None,body=None,side='',extra=None):
    o=Image.new('RGBA',(112+2*PAD,112+PAD)); o.paste(Image.open(f'{ROOT}art/humans/{a}{side}.png').convert('RGBA'),(PAD,PAD))
    L=lambda k,p:Image.open(f'{SP}/layers/{k}_{p}_{a}{side}.png')
    for k,p in ((body,'body'),(hat,'hat')):
        if k: o.paste((0,0,0,0),(0,0),L(k,p+'_gone').getchannel('A'))
    if body: o.alpha_composite(L(body,'body'))
    if hat: o.alpha_composite(L(hat,'hat'))
    return o
if __name__=='__main__':
    k,out=sys.argv[1:3]; side=sys.argv[3] if len(sys.argv)>3 else ''
    raw=Image.open(f'{SP}/raw/{k}{side}.png').convert('RGB'); S=2; w,h=192*S,152*S
    sheet=Image.new('RGB',(w*5,raw.height*w*5//raw.width+h*2),(84,120,140)); sheet.paste(raw.resize((w*5,raw.height*w*5//raw.width),Image.LANCZOS),(0,0)); y=raw.height*w*5//raw.width
    for i,a in enumerate(A):
        for r,(hh,bb) in enumerate(((k,k),(None,k))):
            t=wear(a,hh,bb,side).resize((w,h),0); sheet.paste(t,(i*w,y+r*h),t)
    sheet.save(out)
