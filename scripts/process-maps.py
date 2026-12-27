#!/usr/bin/env python3
"""把 Gemini 畫的景點大地圖（art/source/maps/代號.png）縮成遊戲用的圖（art/rooms/代號.webp，一格 32 像素）。
用法：python3 scripts/process-maps.py [代號…]（不寫就全部重做）
橫的是 40×30 格，直的（九份）是 30×40 格。格子資料在 src/data/maps/trips.js。
"""
import glob, os, sys
from PIL import Image

ROOT = os.path.join(os.path.dirname(__file__), '..')
T = 32
# 圖上畫在遊戲裡會消失的東西（例如擋路的小樹）：拿旁邊的地板蓋掉。單位是格：(從 x, y, 寬, 高, 貼到 x, y)
COPY = {'LOTUS': [(31, 3, 1, 1, 33, 3)]}

def one(path):
    name = os.path.basename(path)[:-4]
    im = Image.open(path).convert('RGB')
    size = (40 * T, 30 * T) if im.width > im.height else (30 * T, 40 * T)
    k = im.width / size[0] * T
    for x, y, w, h, tx, ty in COPY.get(name, ()):
        im.paste(im.crop((round(x * k), round(y * k), round((x + w) * k), round((y + h) * k))), (round(tx * k), round(ty * k)))
    out = os.path.join(ROOT, f'art/rooms/{name}.webp')
    im.resize(size, Image.LANCZOS).save(out, quality=88, method=6)
    print(name, size, f'{os.path.getsize(out) // 1024} KB')

want = sys.argv[1:]
for f in sorted(glob.glob(os.path.join(ROOT, 'art/source/maps/*.png'))):
    if not want or os.path.basename(f)[:-4] in want: one(f)
