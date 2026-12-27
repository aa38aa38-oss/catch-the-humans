#!/usr/bin/env python3
"""把 Gemini 畫的招式特效圖切成遊戲用的圖。
用法：python scripts/process-fx.py
- art/source/fx/S1～S10.png（洋紅底，4×4，一格一個道具）→ art/fx/props1～4.png（去背、縮好，三張原圖排成一張）＋ src/data/fx-atlas.js（每個道具在哪裡）
- art/source/fx/B1、B2.png（4×4，一橫排是一段爆炸動畫）→ art/fx/bursts.png（8 排 × 4 格，一格 96×96）
要換某一個道具：重畫那一張、蓋掉原圖再跑一次。名字後面的數字是在畫面上的長邊（像素），- 代表左右翻面（道具一律朝右）。
"""
import glob, os
from PIL import Image, ImageChops, ImageEnhance, ImageFilter

ROOT = os.path.join(os.path.dirname(__file__), '..')
SRC = os.path.join(ROOT, 'art/source/fx')
SHEETS = {
    'S1': 'bull 76|cud 52|mud 84|ram 72|woolnote 58|beak 48|alarm 60|anger 62|milkpail 58|cape 80|cowballoon 80|steak 92|pigmate 72|slop 58|porkbelly 70|lard 54',
    'S2': 'roastpig 96|sweater 70|wolf 80|sheep 58-|felt 74|lamb 60-|pointwing 72|chick 58|nest 62|friedbag 60|flapchicken 62|jaws 84|puppyeyes 84|doghouse 82|butt 84|tongue 64',
    'S3': 'holewall 110|whisk 76|brawl 100|cracker 62|crackerring 88|kiln 90|sweetpotato 52|charskewer 88|sausage 60|gastank 66|elevator 84|wok 84|ladle 68|firefoot 44|incense 70|tongs 92',
    'S4': 'hothammer 92|chilioil 78|hotpot 84|rawsteak 70|oilpan 78|keyboard 88|blackpot 70|gauntlet 72|goatbento 62|firetrident 92|cheer 84|floorlamp 84|teacup 58|firehose 70|firstaid 52|shavedice 112',
    'S5': 'shutter 84|hook 66|stool 72|pipe 84|plunger 76|fishnet 88|fish 60|lifering 58|ecgheart 54|tuna 104|icebucket 70|icespikes 100|icewall 92|beardwater 84|waterfist 66|groutgun 80',
    'S6': 'blackgoo 84|giftsack 86|coalice 54|bamboo 86|gourd 56|waterarrow 80|python 88|rockfist 74|rockshield 92|demonfist 84|roar 88|shaker 56|cutlet 84|fridge 104|washer 92|handcart 92',
    'S7': 'cardboard 62|litterscoop 64|litterwall 92|ridge 100|taro 100|stonearm 74|barbell 100|brickwall 92|cement 84|selfie 72|pyramid 108|arrowshield 84|bbqspear 96|meteor 88|noodlecup 58|pickaxe 80',
    'S8': 'minecart 90|palmfan 84|sandcloud 110|cryballoon 66|redballoon 58|umbrib 70|umbrella 74|scooter 92|exhaust 82|shuriken 50|log 58|elecfan 76|beerbelly 74|glider 82|kite 78|hairdryer 66',
    'S10': 'volcano 104|cameraflash 78|trashwave 104|strawtrident 92|clayman 52|skystone 76|resume 50|diploma 62|firelaptop 84|coffee 56|boba 34|sealcup 60|cash 46|goldbrick 78|vane 78|unlike 58',
    'S9': 'hairspray 60|altar 80|bagua 96|siren 62|typhoonmap 72|mooncake 50|moon 84|fist 62|braid 92|wand 64|mop 84|boot 70|squeegee 78|coins 40|fence 72|feathers 48',
}

def cut_key(im):
    """去掉洋紅底：越接近洋紅越透明，邊緣混到的洋紅也一起還原"""
    im = im.convert('RGB'); w, h = im.size; src = im.load(); out = Image.new('RGBA', im.size); dst = out.load()
    for y in range(h):
        for x in range(w):
            r, g, b = src[x, y]; m = min(r, b) - g
            if m >= 200: continue
            if m <= 70 or r + b < 150: dst[x, y] = (r, g, b, 255); continue
            a = 1 - (m - 70) / 130
            dst[x, y] = tuple(max(0, min(255, round((v - (1 - a) * k) / a))) for v, k in ((r, 255), (g, 0), (b, 255))) + (round(a * 255),)
    # 貼著背景的那一圈還是會染到一點粉紅，把多出來的紅和藍拿掉
    near = out.getchannel('A').point(lambda v: 255 if v < 250 else 0).filter(ImageFilter.MaxFilter(7)).load()
    for y in range(h):
        for x in range(w):
            r, g, b, a = dst[x, y]; m = min(r, b) - g
            if a and near[x, y] and m > 14: d = round((m - 14) * 0.85); dst[x, y] = (r - d, g, b - d, a)
    return out

# 會發光、冒煙的道具：光暈和洋紅底混在一起，要去得乾淨一點（光由程式畫）
GLOW = set('floorlamp moon sandcloud hairspray exhaust gauntlet butt hothammer siren steak incense hotpot noodlecup log crackerring cracker wand ecgheart meteor brawl elecfan firetrident shaker volcano cameraflash skystone firelaptop coffee'.split())
def unglow(cell, hard=False):
    px = cell.load()
    for y in range(cell.height):
        for x in range(cell.width):
            r, g, b, a = px[x, y]; m = min(r, b) - g
            if hard and (m > 16 or (r > 150 and r > g + 25 and b > g - 14)): px[x, y] = (0, 0, 0, 0); continue
            if a and m > 10: d = round((m - 10) * 0.9); px[x, y] = (r - d // (2 if r > b + 40 else 1), g, b - d, round(a * max(0, 1 - max(0, m - 34) / 70)))

# 光、煙、水花染到的粉紅，改回它該有的顏色
FIX = {
    'warm': lambda r, g, b: (r, max(g, r * 0.84), r * 0.5), 'steam': lambda r, g, b: ((r + b) * 0.485,) * 3, 'earth': lambda r, g, b: (r * 0.86, r * 0.68, r * 0.46),
    'ash': lambda r, g, b: (r * 0.62, r * 0.5, r * 0.46), 'breeze': lambda r, g, b: (r * 0.82, r * 1.02, r * 0.93), 'sea': lambda r, g, b: (g * 0.55, g * 1.15, b),
}
USE = {n: k for k, names in {
    'warm': 'sandcloud gauntlet butt cracker crackerring hothammer firetrident meteor siren moon elec star', 'steam': 'steak incense hotpot noodlecup exhaust hairspray log shaker smoke',
    'earth': 'rock', 'ash': 'fire', 'breeze': 'wind', 'sea': 'water ice pipe icebucket waterfist waterarrow',
}.items() for n in names.split()}
def recolor(cell, name):
    if name not in USE: return
    fix = FIX[USE[name]]; px = cell.load()
    for y in range(cell.height):
        for x in range(cell.width):
            r, g, b, a = px[x, y]
            if a and r > g + 8 and b > g + 8: px[x, y] = tuple(min(255, round(v)) for v in fix(r, g, b)) + (a,)

def shrink(cell, size):
    small = cell.convert('RGBa').resize(size, Image.LANCZOS).convert('RGBA')   # 先乘透明度再縮，邊緣才不會泛色
    a = small.getchannel('A').point(lambda v: 0 if v < 70 else min(255, int(v * 1.3)))
    small = ImageEnhance.Contrast(ImageEnhance.Color(small).enhance(1.08)).enhance(1.05); small.putalpha(a)
    return small

props = []
for sheet, names in SHEETS.items():
    group = (int(sheet[1:]) + 2) // 3
    path = os.path.join(SRC, sheet + '.png')
    if not os.path.exists(path): print('缺', sheet); continue
    im = cut_key(Image.open(path)); n = im.width // 4
    for i, item in enumerate(names.split('|')):
        name, size = item.split(' '); flip = size.endswith('-'); size = int(size.rstrip('-'))
        cell = im.crop(((i % 4) * n, (i // 4) * n, (i % 4 + 1) * n, (i // 4 + 1) * n))
        if name in GLOW: unglow(cell, name == 'floorlamp')
        recolor(cell, name)
        a = cell.getchannel('A').point(lambda v: 255 if v > 90 else 0); box = a.getbbox()
        if box[0] == 0 or box[1] == 0 or box[2] == n or box[3] == n: print(f'  {sheet} {name} 碰到格子邊緣 {box}')
        cell = cell.crop(box); k = size / max(cell.size)
        cell = shrink(cell, (max(1, round(cell.width * k)), max(1, round(cell.height * k))))
        if flip: cell = cell.transpose(Image.FLIP_LEFT_RIGHT)
        props.append((group, name, cell.crop(cell.getchannel('A').getbbox())))

# 由高到低排進 1024 寬的圖。三張原圖一張，各自 256 色：看不出差別，檔案只要四分之一
W, place = 1024, {}
def save(im, name):
    im.quantize(256, method=Image.FASTOCTREE, dither=Image.Dither.NONE).save(os.path.join(ROOT, 'art/fx', name), optimize=True)
    print(name, im.size, round(os.path.getsize(os.path.join(ROOT, 'art/fx', name)) / 1024), 'KB')
for group in (1, 2, 3, 4):
    x = y = row = 0; mine = []
    for _, name, im in sorted((p for p in props if p[0] == group), key=lambda p: -p[2].height):
        if x + im.width > W: x, y, row = 0, y + row + 1, 0
        place[name] = (group, x, y, im.width, im.height); mine.append((im, x, y)); x += im.width + 1; row = max(row, im.height)
    if not mine: continue
    atlas = Image.new('RGBA', (W, y + row))
    for im, px, py in mine: atlas.paste(im, (px, py))
    save(atlas, f'props{group}.png')
with open(os.path.join(ROOT, 'src/data/fx-atlas.js'), 'w', encoding='utf-8', newline='\n') as f:
    f.write('// 由 scripts/process-fx.py 自動產生，不要手改。道具在 art/fx/props?.png 的位置：[第幾張, x, y, 寬, 高]\nexport const PROPS = {\n')
    for _, name, _ in props: f.write(f'  {name}: [{", ".join(map(str, place[name]))}],\n')
    f.write('};\n')
print(len(props), '個道具')

rows = []
for sheet in ('B1', 'B2'):
    path = os.path.join(SRC, sheet + '.png')
    if not os.path.exists(path): print('缺', sheet); continue
    im = cut_key(Image.open(path)); n = im.width // 4
    for r in range(4):
        name = {'B1': ['fire', 'water', 'rock', 'wind'], 'B2': ['ice', 'elec', 'smoke', 'star']}[sheet][r]
        cells = [im.crop((c * n, r * n, (c + 1) * n, (r + 1) * n)) for c in range(4)]
        for cell in cells: recolor(cell, name)
        rows.append([shrink(cell, (96, 96)) for cell in cells])
if rows:
    out = Image.new('RGBA', (384, 96 * len(rows)))
    for r, line in enumerate(rows):
        for c, im in enumerate(line): out.paste(im, (c * 96, r * 96))
    save(out, 'bursts.png')
