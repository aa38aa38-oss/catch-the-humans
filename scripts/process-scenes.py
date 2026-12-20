#!/usr/bin/env python3
"""把 Gemini 畫的場景原圖轉成遊戲用的圖。
用法：python3 scripts/process-scenes.py
- art/source/bg/地圖代號.png → art/bg/地圖代號.png（戰鬥背景 384×192）
- art/source/tiles/taipei.png（4×4 白邊分隔的圖塊表）→ art/tiles/atlas.png（一排 32×32 圖塊，順序見 src/scenes.js）
"""
import glob, os
from PIL import Image, ImageEnhance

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

for d in ('art/bg', 'art/tiles'): os.makedirs(os.path.join(ROOT, d), exist_ok=True)
for f in sorted(glob.glob(os.path.join(ROOT, 'art/source/bg/*.png'))): background(f)
tiles(os.path.join(ROOT, 'art/source/tiles/taipei.png'))
if os.path.exists(os.path.join(ROOT, 'art/source/tiles/regions.png')):
    region_tiles(os.path.join(ROOT, 'art/source/tiles/regions.png'))
