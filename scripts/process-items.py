#!/usr/bin/env python3
"""背包道具的小圖：Gemini 一次畫一張 4×3 的大圖（白底、深色描邊），切開、去背、縮成 64×64，拼成 art/items/items.png（一排 6 個）。
順序就是 src/item-art.js 的 ITEM_ART。用法：python scripts/process-items.py"""
import os
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SHEETS = [('items1', 4, 3), ('items2', 4, 3)]   # art/source/sheets/ 裡的大圖：檔名、幾欄、幾列
SIZE, COLS, FIT = 64, 6, 58                      # 一格多大、一排幾個、圖最大畫多大

def cut(cell):
    """外面的白色變透明（裡面圍起來、夠大的白洞也算，例如提把中間），只留最大的那一塊和靠近它的小東西"""
    px = np.asarray(cell.convert('RGB')); h, w = px.shape[:2]
    white = (px > 226).all(axis=2)
    lab, n = ndimage.label(white)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    solid = ~np.isin(lab, list(edge))
    part, k = ndimage.label(ndimage.binary_opening(solid, iterations=1))
    if not k: return None
    area = ndimage.sum(np.ones_like(part), part, range(1, k + 1))
    keep = np.isin(part, [i + 1 for i in range(k) if area[i] > max(area) * 0.02])
    keep = ndimage.binary_dilation(keep, iterations=2) & solid
    return Image.fromarray(np.dstack([px, np.where(keep, 255, 0).astype('uint8')]), 'RGBA')

cells = []
for name, cols, rows in SHEETS:
    im = Image.open(os.path.join(ROOT, 'art/source/sheets', name + '.png')).convert('RGB'); w, h = im.size
    for r in range(rows):
        for c in range(cols):
            cells.append(cut(im.crop((round(c * w / cols), round(r * h / rows), round((c + 1) * w / cols), round((r + 1) * h / rows)))))
rows = -(-len(cells) // COLS)
out = Image.new('RGBA', (SIZE * COLS, SIZE * rows))
for i, cell in enumerate(cells):
    if cell is None: print('第', i + 1, '格是空的'); continue
    cell = cell.crop(cell.getbbox()); k = FIT / max(cell.size)
    small = cell.convert('RGBa').resize((max(1, round(cell.width * k)), max(1, round(cell.height * k))), Image.LANCZOS).convert('RGBA')
    a = small.getchannel('A').point(lambda v: 0 if v < 60 else min(255, int(v * 1.2))); small.putalpha(a)
    out.alpha_composite(small, (i % COLS * SIZE + (SIZE - small.width) // 2, i // COLS * SIZE + (SIZE - small.height) // 2))
os.makedirs(os.path.join(ROOT, 'art/items'), exist_ok=True)
p = os.path.join(ROOT, 'art/items/items.png'); out.save(p, optimize=True); print('items.png', out.size, os.path.getsize(p) // 1024, 'KB', len(cells), '個')
