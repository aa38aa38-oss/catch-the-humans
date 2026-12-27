#!/usr/bin/env python3
"""把 Gemini 畫的徽章（洋紅底，3×2）切成一個一張。用法：python scripts/process-badges.py
art/source/sheets/badges.png → art/badges/代號.png（144×144、透明背景）。順序跟 src/data/badges.js 一樣。"""
import os
from PIL import Image, ImageEnhance

ROOT = os.path.join(os.path.dirname(__file__), '..')
SIZE = 144
NAMES = ['TRAIN', 'FLAME', 'TIDE', 'ROCK', 'SKY', 'TOP']

def cut_key(im):
    """去掉洋紅底，邊緣混到的洋紅也一起還原"""
    im = im.convert('RGB'); w, h = im.size; src = im.load(); out = Image.new('RGBA', im.size); dst = out.load()
    for y in range(h):
        for x in range(w):
            r, g, b = src[x, y]; m = min(r, b) - g
            if m >= 190: continue
            if m <= 60: dst[x, y] = (r, g, b, 255); continue
            a = 1 - (m - 60) / 130
            dst[x, y] = tuple(max(0, min(255, round((v - (1 - a) * k) / a))) for v, k in ((r, 255), (g, 0), (b, 255))) + (round(a * 255),)
    return out

os.makedirs(os.path.join(ROOT, 'art/badges'), exist_ok=True)
im = cut_key(Image.open(os.path.join(ROOT, 'art/source/sheets/badges.png'))); cw, ch = im.width // 3, im.height // 2
for i, name in enumerate(NAMES):
    cell = im.crop((i % 3 * cw, i // 3 * ch, (i % 3 + 1) * cw, (i // 3 + 1) * ch))
    box = cell.getchannel('A').point(lambda v: 255 if v > 90 else 0).getbbox(); cell = cell.crop(box)
    k = (SIZE - 4) / max(cell.size)
    small = cell.convert('RGBa').resize((round(cell.width * k), round(cell.height * k)), Image.LANCZOS).convert('RGBA')
    a = small.getchannel('A').point(lambda v: 0 if v < 80 else 255 if v > 170 else v)
    small = ImageEnhance.Contrast(ImageEnhance.Color(small).enhance(1.1)).enhance(1.06); small.putalpha(a)
    out = Image.new('RGBA', (SIZE, SIZE)); out.paste(small, ((SIZE - small.width) // 2, (SIZE - small.height) // 2))
    out.quantize(200, method=Image.FASTOCTREE, dither=Image.Dither.NONE).save(os.path.join(ROOT, f'art/badges/{name}.png'), optimize=True)
    print(name, os.path.getsize(os.path.join(ROOT, f'art/badges/{name}.png')) // 1024, 'KB')
