#!/usr/bin/env python3
"""把 Gemini 畫的場景原圖轉成遊戲用的圖。
用法：python3 scripts/process-scenes.py [bg tiles rooms habitats full objects]（不寫就全部重做）
- art/source/bg/地圖代號.png → art/bg/地圖代號.png（戰鬥背景 384×192）
- art/source/rooms/地圖代號.png（16:9，一格 84 像素）→ art/rooms/地圖代號.png（整張地圖一張圖，一格 32 像素）
  有 代號_FRONT.png（同一張圖多畫了前景，例如鐵欄杆）的話，比對兩張圖，把前景單獨取出來蓋在人物前面
- art/source/tiles/habitats.png、specials.png（各 4×4）→ art/tiles/habitats.png：遇敵區的地面和擺設，一塊 64×64，順序見 src/scenes.js 的 HABITAT
- art/source/tiles/objects.png（白底，4×3）→ art/tiles/objects.png：地圖物件（樹、石頭、寶箱、工廠、交通工具），去背，一格 64×64，順序見 src/scenes.js 的 OBJECTS
- art/source/full/代號.png（4:3）→ art/bg/代號.png（整個畫面 384×288，例如合成機）
- art/source/tiles/taipei.png（4×4 白邊分隔的圖塊表）→ art/tiles/atlas.png（一排 32×32 圖塊，順序見 src/scenes.js）
"""
import glob, os, sys
from PIL import Image, ImageChops, ImageEnhance, ImageFilter

ROOT = os.path.join(os.path.dirname(__file__), '..')
T = 32

def background(path):
    im = Image.open(path).convert('RGB'); w, h = im.size
    ch = min(h, w // 2); top = int((h - ch) * 0.6)          # 裁成 2:1（下面那一截是對話框，用不到）
    im = im.crop((0, top, w, top + ch)).resize((384, 192), Image.LANCZOS)
    im = ImageEnhance.Brightness(im).enhance(1.04)           # 稍微打亮，讓角色跳出來
    im = im.quantize(96, method=Image.MEDIANCUT)
    name = os.path.basename(path)
    im.save(os.path.join(ROOT, 'art/bg', name), optimize=True)
    print(name, '→ 384×192')

def segments(im, axis):
    """找出圖塊在某一軸上的範圍（整排都是白色 = 分隔線）"""
    w, h = im.size; px = im.load(); n = w if axis == 0 else h; m = h if axis == 0 else w
    used = []
    for i in range(n):
        white = sum(1 for j in range(0, m, 4) if min(px[(i, j) if axis == 0 else (j, i)]) > 238)
        used.append(white < len(range(0, m, 4)) * 0.97)
    segs, start = [], None
    for i, u in enumerate(used + [False]):
        if u and start is None: start = i
        if not u and start is not None:
            if i - start > n // 10: segs.append((start, i))
            start = None
    assert len(segs) == 4, f'圖塊表應該是 4×4，實際找到 {len(segs)} 段'
    return segs

def tiles(path):
    im = Image.open(path).convert('RGB')
    xs, ys = segments(im, 0), segments(im, 1)
    cell = []
    for y0, y1 in ys:
        for x0, x1 in xs:
            cell.append(im.crop((x0 + 6, y0 + 6, x1 - 6, y1 - 6)))
    def cut(i, l=0, t=0, r=1, b=1):
        c = cell[i]; w, h = c.size
        return c.crop((int(l * w), int(t * h), int(r * w), int(b * h)))
    # 長椅要放在室內地板上：把紅磚背景換成地板
    # 室內地板取柱子旁邊那塊素面地磚（跟柱子、閘門同色）
    floor = cut(13, 0.02, 0.02, 0.27, 0.52)
    bench = cut(5, 0.2, 0.28, 0.8, 0.69).convert('RGBA')
    px = bench.load()
    for y in range(bench.height):
        for x in range(bench.width):
            r, g, b, _ = px[x, y]
            if r > b + 30: px[x, y] = (r, g, b, 0)
    benchf = floor.resize(cell[5].size, Image.LANCZOS).convert('RGBA')
    benchf.alpha_composite(bench, (int(0.2 * cell[5].width), int(0.28 * cell[5].height)))
    order = [
        # grass, brick：只取一部分放大（整塊縮小會糊成一片），再打亮
        ImageEnhance.Brightness(cut(0, 0, 0, 0.46, 0.46)).enhance(1.14),
        ImageEnhance.Brightness(cut(1, 0.02, 0.02, 0.42, 0.42)).enhance(1.16),
        cut(2), cut(2, 0.3, 0.12, 0.62, 0.40),   # road（有線）, asphalt（素面）
        cut(3, 0, 0.2, 0.84, 1),                 # wall
        cut(4), cut(5), cut(6),                  # tree, bench, door
        floor, cut(8, 0, 0, 0.5, 0.5),           # floor, checker
        cut(9), cut(10), cut(11), cut(12),       # iwall, counter, ticket, board
        cut(13), cut(14, 0.18, 0, 0.9, 1), cut(15),  # pillar, gate, stairs
        benchf.convert('RGB'),                   # benchf
    ]
    atlas = Image.new('RGB', (T * len(order), T))
    for i, c in enumerate(order):
        atlas.paste(c.resize((T, T), Image.LANCZOS), (i * T, 0))
    atlas.quantize(128, method=Image.MEDIANCUT).save(os.path.join(ROOT, 'art/tiles/atlas.png'), optimize=True)
    print(f'atlas.png：{len(order)} 個圖塊')

def region_tiles(path):
    """四大天王地圖的圖塊表（4×4）→ art/tiles/regions.png，順序見 src/scenes.js 的 REGION"""
    im = Image.open(path).convert('RGB')
    xs, ys = segments(im, 0), segments(im, 1)
    out = Image.new('RGB', (T * 16, T))
    for r, (y0, y1) in enumerate(ys):
        for c, (x0, x1) in enumerate(xs):
            tile = im.crop((x0 + 6, y0 + 6, x1 - 6, y1 - 6)).resize((T, T), Image.LANCZOS)
            if c < 2 and not (r == 2 and c == 1):   # 走得到的地面：降低對比，角色才看得清楚
                tile = ImageEnhance.Brightness(ImageEnhance.Contrast(tile).enhance(0.55)).enhance(1.08)
            elif c > 1:                             # 牆和障礙：壓暗一點，一眼看出走不過去
                tile = ImageEnhance.Brightness(tile).enhance(0.9)
            out.paste(tile, ((r * 4 + c) * T, 0))
    out.quantize(128, method=Image.MEDIANCUT).save(os.path.join(ROOT, 'art/tiles/regions.png'), optimize=True)
    print('regions.png：16 個圖塊')

GROUND = [(0, 0), (0, 1), (1, 0), (1, 1), (2, 0), (2, 1), (3, 0), (3, 1)]          # habitats：每排前兩格是地面
GROUND_SP = [(0, 0), (0, 2), (1, 0), (1, 2), (2, 0), (2, 2), (3, 0), (3, 2), (3, 3)]  # specials：每排第 1、3 格是地面，最後多一格溪流

def habitats(paths, S=64):
    """遇敵區的圖塊：兩張 4×4 併成一張 8×4。地面一塊給 2×2 格用，所以留大一點"""
    out = Image.new('RGB', (S * 8, S * 4))
    for k, (path, ground) in enumerate(zip(paths, (GROUND, GROUND_SP))):
        im = Image.open(path).convert('RGB'); xs, ys = segments(im, 0), segments(im, 1)
        for r, (y0, y1) in enumerate(ys):
            for c, (x0, x1) in enumerate(xs):
                t = im.crop((x0 + 5, y0 + 5, x1 - 5, y1 - 5)).resize((S, S), Image.LANCZOS)
                if (r, c) in ground:                             # 地面：對比低一點、亮一點，角色站上去才清楚
                    t = ImageEnhance.Contrast(t).enhance(0.82); lum = sum(t.convert('L').getdata()) / S / S
                    t = ImageEnhance.Brightness(t).enhance(1.05 if lum > 95 else min(1.5, 100 / lum))
                out.paste(t, ((k * 4 + c) * S, r * S))
    out.quantize(200, method=Image.MEDIANCUT).save(os.path.join(ROOT, 'art/tiles/habitats.png'), optimize=True)
    print('habitats.png：32 個圖塊')

def full(path):
    """整個畫面大小的場景（4:3）"""
    im = Image.open(path).convert('RGB').resize((384, 288), Image.LANCZOS).quantize(160, method=Image.MEDIANCUT)
    im.save(os.path.join(ROOT, 'art/bg', os.path.basename(path)), optimize=True); print(os.path.basename(path), '→ 384×288')

FRONT_BAND = {'RANCH': (238, 322)}   # 前景（柵欄）在原圖的上下範圍，範圍外的差異不要
FRONT_KEEP = {'RANCH': [(220 + 231 * i, 276, 240 + 231 * i, 296) for i in range(4)]}   # 不是灰色、但也要留的前景：黃銅鎖頭
CLOSEUP = {'RANCH': ('RANCH_PEN', (526, 0, 1190, 332))}   # 從同一張原圖裁一塊放大，當選單背景（384×192）

def front_mask(im, fg, band, keep_boxes=()):
    """比對「沒有前景」和「有前景」兩張圖，找出前景在哪裡。前景是灰色的鐵，黃色的稻草不要"""
    w, h = im.size
    r, g, b = ImageChops.difference(im, fg).split()
    mask = ImageChops.lighter(ImageChops.lighter(r, g), b).point(lambda v: 255 if v > 26 else 0)
    fr, _, fb = fg.split()
    iron = ImageChops.subtract(fr, fb).point(lambda v: 255 if v < 34 else 0)       # 紅減藍很小 = 灰色
    dark = fg.convert('L').point(lambda v: 255 if v < 62 else 0)                   # 黑色描邊
    iron = ImageChops.lighter(iron, dark)
    for box in keep_boxes: iron.paste(255, box)
    mask = mask.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5))   # 補滿欄杆裡的小洞
    mask = ImageChops.darker(mask, iron)
    mask = mask.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3))   # 去掉零星雜點
    keep = Image.new('L', im.size, 0)
    keep.paste(mask.crop((0, band[0], w, band[1])), (0, band[0]))
    return keep

def cut_front(fg, mask, box, size):
    """前景縮小成透明圖。先乘上透明度再縮小，邊緣才不會混到後面的顏色"""
    rgb = Image.composite(fg, Image.new('RGB', fg.size), mask).crop(box).resize(size, Image.BOX).load()
    a = mask.crop(box).resize(size, Image.BOX).load()
    out = Image.new('RGBA', size); po = out.load()
    for y in range(size[1]):
        for x in range(size[0]):
            k = a[x, y]
            if k > 40: po[x, y] = tuple(min(255, round(c * 255 / k)) for c in rgb[x, y]) + (k,)
    return out

def room(path):
    """整間房間畫成一張圖的地圖；前景（鐵柵欄）另外存成透明圖，蓋在人物前面"""
    im = Image.open(path).convert('RGB'); w, h = im.size
    name = os.path.basename(path)[:-4]
    views = [(name, (0, 0, w, h), (512, round(h * 512 / w / T) * T))]
    if name in CLOSEUP: views.append((*CLOSEUP[name], (384, 192)))
    front = path[:-4] + '_FRONT.png'
    fg = Image.open(front).convert('RGB') if os.path.exists(front) else None
    mask = fg and front_mask(im, fg, FRONT_BAND.get(name, (0, h)), FRONT_KEEP.get(name, ()))
    for out, box, size in views:
        im.crop(box).resize(size, Image.LANCZOS).save(os.path.join(ROOT, f'art/rooms/{out}.png'), optimize=True)
        if fg: cut_front(fg, mask, box, size).save(os.path.join(ROOT, f'art/rooms/{out}_FRONT.png'), optimize=True)
        print(out, '→ 房間', size)

# 地圖物件：在遊戲裡的寬、高上限（像素），照這個大小縮，靠下置中放進 64×64 的格子
OBJECT_SIZE = [(38, 40), (30, 29), (26, 22), (27, 26), (64, 64), (44, 52), (14, 16), (28, 32), (60, 30), (50, 32), (58, 30), (30, 32)]

def objects(path, S=64):
    im = Image.open(path).convert('RGB'); w, h = im.size; cw, ch = w // 4, h // 3
    out = Image.new('RGBA', (S * 4, S * 3))
    for i, (mw, mh) in enumerate(OBJECT_SIZE):
        c, r = i % 4, i // 4
        cell = im.crop((c * cw, r * ch, (c + 1) * cw, (r + 1) * ch)).convert('RGBA')
        # 去背：從四個角落往內倒水，碰到深色描邊就停，物件裡面的白色會留著
        px = cell.load(); todo = [(0, 0), (cw - 1, 0), (0, ch - 1), (cw - 1, ch - 1)]; seen = set(todo)
        while todo:
            x, y = todo.pop()
            if min(px[x, y][:3]) < 222: continue
            px[x, y] = (0, 0, 0, 0)
            for n in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if 0 <= n[0] < cw and 0 <= n[1] < ch and n not in seen: seen.add(n); todo.append(n)
        # 樹枝之間、管線旁邊、吊環裡面圍起來的白底：這幾個物件本身沒有白色，直接整片去掉
        if i in (0, 4, 6):
            for y in range(ch if i != 6 else int(ch * 0.32)):
                for x in range(cw):
                    if min(px[x, y][:3]) > 226: px[x, y] = (0, 0, 0, 0)
        # 圖塊之間偶爾有零星雜點：只看成片的地方
        box = cell.getchannel('A').filter(ImageFilter.MinFilter(5)).getbbox()
        cell = cell.crop((max(0, box[0] - 3), max(0, box[1] - 3), min(cw, box[2] + 3), min(ch, box[3] + 3)))
        k = min(mw / cell.width, mh / cell.height); size = (max(1, round(cell.width * k)), max(1, round(cell.height * k)))
        small = cell.convert('RGBa').resize(size, Image.LANCZOS).convert('RGBA')   # 先乘透明度再縮，邊緣才不會泛白
        a = small.getchannel('A').point(lambda v: 0 if v < 70 else min(255, int(v * 1.25)))
        small = ImageEnhance.Contrast(ImageEnhance.Color(small).enhance(1.08)).enhance(1.06); small.putalpha(a)
        out.alpha_composite(small, (c * S + (S - size[0]) // 2, r * S + S - size[1]))
    out.save(os.path.join(ROOT, 'art/tiles/objects.png'), optimize=True); print('objects.png：12 個物件')

for d in ('art/bg', 'art/tiles', 'art/rooms'): os.makedirs(os.path.join(ROOT, d), exist_ok=True)
SRC = os.path.join(ROOT, 'art/source')
want = sys.argv[1:] or ['bg', 'tiles', 'rooms', 'habitats', 'full', 'objects']
if 'bg' in want:
    for f in sorted(glob.glob(os.path.join(SRC, 'bg/*.png'))): background(f)
if 'tiles' in want:
    tiles(os.path.join(SRC, 'tiles/taipei.png'))
    region_tiles(os.path.join(SRC, 'tiles/regions.png'))
if 'habitats' in want: habitats([os.path.join(SRC, 'tiles', n + '.png') for n in ('habitats', 'specials')])
if 'objects' in want: objects(os.path.join(SRC, 'tiles/objects.png'))
if 'full' in want:
    for f in sorted(glob.glob(os.path.join(SRC, 'full/*.png'))): full(f)
if 'rooms' in want:
    for f in sorted(glob.glob(os.path.join(SRC, 'rooms/*.png'))):
        if not f.endswith('_FRONT.png'): room(f)
