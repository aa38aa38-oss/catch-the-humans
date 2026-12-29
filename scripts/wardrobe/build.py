# 把圖和清單塞進 try.html，做成一個可以單獨打開的檔案。用法：build.py <輸出.html>
import sys,os,io,json,base64
from PIL import Image
S=os.path.join(os.path.dirname(os.path.abspath(__file__)),'work'); R=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')).replace('\\','/')+'/'
u=lambda b,m='webp':f'data:image/{m};base64,'+base64.b64encode(b).decode()
def webp(p,box=None,**k): im=Image.open(p).convert('RGB'); im=im.crop(box) if box else im; b=io.BytesIO(); im.save(b,'WEBP',**k); return u(b.getvalue())
items=json.load(open(R+'scripts/wardrobe/items.json',encoding='utf8')); bgs={d['bg']:webp(f"{R}art/bg/{d['bg']}.png",quality=82,method=6) for d in items}
t=open(R+'scripts/wardrobe/try.html',encoding='utf8').read()
guard=open(os.path.expanduser('~/.claude/skills/mobile-game-fit/assets/mobile-guard.js'),encoding='utf8').read(); assert guard.count(', viewport-fit=cover')==1
guard=guard.replace(', viewport-fit=cover','').replace('</script>','<\\/script>')   # 這頁不用延伸到瀏海下面
for k,v in {'__GUARD__':guard,'__ITEMS__':json.dumps(items,ensure_ascii=False),'__POS__':open(S+'/wear.json').read(),'__BGS__':json.dumps(bgs),'__ATLAS__':u(open(S+'/wear.webp','rb').read()),
 '__WEAR__':webp(S+'/mock/wear.png',lossless=True),'__BATTLE__':webp(S+'/mock/battle.png',lossless=True),'__MAP__':webp(S+'/mock/map.png',(57,37,297,217),lossless=True)}.items():
    assert t.count(k)==1,(k,t.count(k)); t=t.replace(k,v)
os.makedirs(os.path.dirname(sys.argv[1]),exist_ok=True); open(sys.argv[1],'w',encoding='utf8',newline='\n').write(t); print(len(t)//1024,'KB')

# 兩張提案圖（聊天裡直接看）：九套總覽、混搭＋遊戲示意
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from mix import dress
def png(im): b=io.BytesIO(); im.save(b,'PNG'); return u(b.getvalue(),'png')
M={'TRAIN':'DOG','NIGHT':'PIG','SEA':'COW','BUILD':'SHEEP','BOSS':'COW','WALK':'DOG','FEAST':'PIG','TOUR':'DOG','KING':'SHEEP'}
def card(d):
    k=d['k']; b=Image.open(f"{R}art/bg/{d['bg']}.png").convert('RGBA').crop((d['bx'],42,d['bx']+192,192)); a=dress(M[k],k,k,k); b.alpha_composite(a.crop((0,4,192,152)),(0,0)); return png(b.crop((16,0,176,150)))
MIX=[('PIG','BOSS','TOUR','SEA'),('DOG','TRAIN','KING','BOSS'),('COW','FEAST','BUILD','BOSS'),('SHEEP','KING','NIGHT','WALK'),('CHICKEN','BUILD','BOSS','TRAIN'),('PIG','NIGHT','BOSS','NIGHT'),('COW','TOUR','SEA','FEAST'),('SHEEP','BOSS','WALK','TOUR')]
css='<meta charset=utf-8><link rel=stylesheet href="https://fonts.googleapis.com/css2?family=DotGothic16&display=swap"><style>*{box-sizing:border-box;margin:0}body{width:540px;background:#2c2c3c;color:#fff;font:15px/1.4 DotGothic16,"Microsoft JhengHei"}img{display:block;width:100%;image-rendering:pixelated}h1{font-weight:400;font-size:32px;line-height:1.2}.p{padding:20px 14px}.g{display:grid;gap:10px;margin-top:14px}b{font-weight:400;font-size:20px;display:block;margin-top:5px;line-height:1.2}i{font-style:normal;color:#cfdca8}img{border-radius:5px}</style>'
A=css+'<div class=p><h1>家畜服飾提案：九套</h1><div class=g style="grid-template-columns:repeat(3,1fr)">'+''.join(f'<div><img src="{card(d)}"><b>{d["set"]}</b><i>{d["from"].replace("，","，<br>")}</i></div>' for d in items if 'set' in d)+'</div></div>'
B=css+'<div class=p style="background:#cfdca8;color:#2c2c3c"><h1>帽子、衣服、配件自由搭</h1><div class=g style="grid-template-columns:repeat(4,1fr);gap:0">'+''.join(f'<img src="{png(dress(*m).crop((26,16,166,152)))}">' for m in MIX)+'</div></div><div class=p><h1>做進遊戲的樣子</h1><div class=g style="grid-template-columns:1fr 1fr"><div><img src="'+webp(S+'/mock/wear.png',lossless=True)+'"><b>換衣服</b>左右切換就穿上</div><div><img src="'+webp(S+'/mock/battle.png',lossless=True)+'"><b>戰鬥</b>人類看到制服，會多講一句</div></div></div>'
for n,h in (('A',A),('B',B)): open(f'{S}/poster_{n}.html','w',encoding='utf8').write('<!DOCTYPE html>'+h+'<script>Promise.all([...document.images].map(i=>i.decode())).then(()=>document.body.dataset.ok=1)</script>')
