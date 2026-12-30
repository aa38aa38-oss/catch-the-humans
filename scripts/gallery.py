#!/usr/bin/env python3
"""整理「美術圖庫」（在專案資料夾的上一層，不進 git）：把 art/source 的原圖用中文名字分類放好。
有新圖或改名後再跑一次即可；Gemini 下載的大圖請放「06_Gemini原始大圖」，不要留在下載資料夾。"""
import os, re, shutil, io

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT = os.path.join(ROOT, '..', '美術圖庫')
EL = {'FIRE': '火系', 'WATER': '水系', 'EARTH': '土系', 'WIND': '風系'}
ANIMAL = {'COW': '牛', 'PIG': '豬', 'SHEEP': '羊', 'CHICKEN': '雞', 'DOG': '奇異果（柯基）'}
NPC = {'BOSS_BEAR': '天王・黑熊夜市老闆', 'BOSS_PENGUIN': '天王・企鵝港口船長', 'BOSS_BOAR': '天王・山豬工頭', 'BOSS_EAGLE': '天王・老鷹董事長',
       'NPC_STUDENT': '路人・學生', 'NPC_DUCK': '路人・鴨子', 'NPC_RABBIT': '路人・兔子', 'NPC_MONKEY': '路人・猴子', 'NPC_TURTLE': '路人・烏龜',
       'NPC_FROG': '路人・青蛙', 'NPC_RACCOON': '路人・浣熊', 'NPC_MANTIS': '師傅・螳螂理髮師', 'NPC_BEETLE': '師傅・糞金龜搬家公司', 'NPC_BAT': '師傅・蝙蝠座艙長', 'NPC_OTTER': '師傅・水獺游泳教練', 'STAFF': '店員', 'CAT_STAFF': '貓店員', 'SALES': '業務員', 'RAT': '老鼠', 'PIGEON': '鴿子',
       'RES_PIG': '救援・松露豬滷蛋', 'RES_HEN': '救援・老母雞九層塔', 'RES_DUCK': '救援・番鴨薑母', 'RES_GOAT': '救援・黑山羊當歸', 'RES_COW': '救援・老乳牛蔥花',
       'NPC_TANG': '主線・唐先生', 'NPC_HAMSTER': '支線・早餐店倉鼠', 'NPC_QUEUE': '支線・排隊的人類', 'NPC_TANK': '支線・斷網的水族箱', 'NPC_FARMER': '支線・牛的舊主人',
       'NPC_MEETING': '支線・開會的石頭', 'NPC_HERON': '支線・無菜單料理夜鷺', 'NPC_WOLF': '支線・披著狼皮的羊', 'NPC_CLAW': '支線・夾娃娃機'}
BG = {'GORGE': '太魯閣峽谷', 'HARBOR': '高雄港', 'NIGHT_MARKET': '士林夜市', 'RANCH': '牧場', 'TOWER101': '台北101樓頂',
      'TPE_HALL': '台北車站大廳', 'TPE_PLATFORM': '台北車站月台', 'TPE_PLAZA': '台北車站廣場', 'TRAIN_GYM': '列車道館',
      'TAIWAN': '旅行地圖_台灣', 'STAGE_TRAIN': '關卡劇情1_自強號', 'STAGE_NIGHT': '關卡劇情2_士林夜市', 'STAGE_HARBOR': '關卡劇情3_高雄港',
      'STAGE_GORGE': '關卡劇情4_太魯閣', 'STAGE_TOWER': '關卡劇情5_台北101',
      **{f'INTRO{i}': f'開場{i}_{n}' for i, n in enumerate(('牧場生活', '半夜偷聽', '台北車站跳車', '四大天王', '出發', '懸賞海報', '想長生不老的主角'), 1)}}
for k, n in (('TRAIN', '列車長'), ('BEAR', '黑熊'), ('PENGUIN', '企鵝'), ('BOAR', '山豬'), ('EAGLE', '老鷹')):
    for i, t in ((1, '陷阱'), (2, '線索')): BG[f'CARD_{k}{i}'] = f'主線圖卡_{n}{i}_{t}'
for k, n in (('MEET', '1_倒垃圾遇到他'), ('LABEL', '2_領子裡的標籤'), ('COUNT', '3_按計算機'), ('BITE', '4_咬一口'), ('WALK', '5_一起散步'), ('KEYS', '6_交出鑰匙')): BG[f'FIN_{k}'] = f'最後一晚{n}'
for k, n in (('FIRE', '火焰人的火山口'), ('SEA', '海神'), ('EARTH', '女媧'), ('WIND', '風神')): BG[f'GOD_{k}'] = f'神級人類_{n}'
BG['STREET'] = '最後一晚_巷口'; BG['AUCTION'] = '人類拍賣場'
for k, n in (('PIG', '滷蛋'), ('HEN', '九層塔'), ('DUCK', '薑母'), ('GOAT', '當歸'), ('COW', '蔥花')): BG[f'COOK_{k}'] = f'救援_{n}_煮飯'; BG[f'TRUTH_{k}'] = f'救援_{n}_真相'
BG['END_TABLE'] = '結局_圓桌'; BG['END_DOOR'] = '結局_門開了'
for k, n in (('LIFT', '00_電梯'), ('LOBBY', '01_迎賓大廳'), ('FOOD', '02_美食街'), ('FREEZER', '03_冷凍倉庫'), ('BUILD', '04_裝潢樓層'), ('FAN', '05_空調機房'), ('OFFICE', '06_人事部'),
             ('CANTEEN', '07_員工餐廳'), ('CLINIC', '08_健檢中心'), ('ARCHIVE', '09_檔案室'), ('BALL', '10_阻尼器大廳'), ('TOP', '11_第101層')): BG[f'FLOOR_{k}'] = f'101層挑戰_{n}'
TRIP = {k: f'{i:02}_{n}' for i, (k, n) in enumerate((('XIMEN', '西門町'), ('ZOO', '木柵動物園'), ('YANGMING', '陽明山北投'), ('PALACE', '故宮博物院'), ('LOTUS', '蓮池潭'),
        ('KENTING', '墾丁'), ('QIXING', '七星潭'), ('ALISHAN', '阿里山'), ('JIUFEN', '九份'), ('PINGXI', '平溪十分')), 1)}
for k, n in TRIP.items(): BG[k] = f'景點_{n}'
BG['TRIP_BUS'] = '景點_飛天客運'; BG['TRIP_ALBUM'] = '景點_紀念章冊'
ROOM = {'RANCH': '人類養殖場', 'RANCH_FRONT': '人類養殖場_加柵欄'}
TILE = {'regions': '四大天王地圖圖塊', 'taipei': '台北地圖圖塊', 'habitats': '遇敵區圖塊', 'specials': '特殊地點圖塊', 'objects': '石頭小樹寶箱工廠天燈'}

want = {}
s = io.open(os.path.join(ROOT, 'src/data/humans.js'), encoding='utf-8').read()
for i, no, name, el in re.findall(r"h\('(\w+)', (\d+), '([^']+)', '(\w+)'", s):
    want[f'01_人類角色/{EL[el]}/{int(no):02d}_{name}.png'] = f'art/source/{i}.png'
for k, n in ANIMAL.items():
    want[f'02_主角動物/{n}_正面.png'] = f'art/source/{k}.png'; want[f'02_主角動物/{n}_背面.png'] = f'art/source/{k}_BACK.png'
    for t, z in (('UP', '走路_往上'), ('SIDE1', '走路_側面第一步'), ('SIDE2', '走路_側面第二步')): want[f'02_主角動物/{n}_{z}.png'] = f'art/source/{k}_{t}.png'
for k, n in NPC.items(): want[f'03_天王與路人/{n}.png'] = f'art/source/{k}.png'
for k, n in BG.items(): want[f'04_戰鬥背景/{n}.png'] = f'art/source/bg/{k}.png'
want['04_戰鬥背景/合成機.png'] = 'art/source/full/SYNTH.png'
for k, n in ROOM.items(): want[f'05_地圖圖塊/整張房間_{n}.png'] = f'art/source/rooms/{k}.png'
for k, n in TRIP.items(): want[f'05_地圖圖塊/景點大地圖_{n}.png'] = f'art/source/maps/{k}.png'
for k, n in TILE.items(): want[f'05_地圖圖塊/{n}.png'] = f'art/source/tiles/{k}.png'

BADGE = {'TRAIN': '1_列車徽章', 'FLAME': '2_火焰徽章', 'TIDE': '3_海潮徽章', 'ROCK': '4_磐石徽章', 'SKY': '5_蒼空徽章', 'TOP': '6_頂樓徽章'}
for k, n in BADGE.items(): want[f'07_徽章/{n}.png'] = f'art/badges/{k}.png'
want['05_地圖圖塊/發財樹（剪票口）.png'] = 'art/source/tiles/moneytree.png'
for i, n in ((1, '球、補品'), (2, '其他、線索')): want[f'08_背包道具/道具第{i}張（{n}）.png'] = f'art/source/sheets/items{i}.png'

miss = [v for v in want.values() if not os.path.exists(os.path.join(ROOT, v))]
for dst, src in want.items():
    if src in miss: continue
    d = os.path.join(OUT, dst); os.makedirs(os.path.dirname(d), exist_ok=True); shutil.copyfile(os.path.join(ROOT, src), d)
os.makedirs(os.path.join(OUT, '06_Gemini原始大圖'), exist_ok=True)
print('已整理', len(want) - len(miss), '張', '｜缺圖：' + '、'.join(miss) if miss else '')
