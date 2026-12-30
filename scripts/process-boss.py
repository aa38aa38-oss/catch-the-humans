#!/usr/bin/env python3
"""開打前的登場圖卡用的大張人像：從 art/source/ 的原圖去背、留住原本的細節（不減色、不縮成像素圖）。
用法：python3 scripts/process-boss.py [代號 …]（不寫就全部重做）→ art/boss/代號.webp
登場圖卡的畫面在 src/boss-card.js。要多一張人像：把代號加進下面的 WHO。
"""
import ast, os, re, sys
import numpy as np
from scipy import ndimage
from PIL import Image, ImageFilter, ImageChops

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
# 被手腳圍住的白洞，位置跟 process-art.py 共用（只讀那一段資料，不執行它）
HOLES = ast.literal_eval(re.search(r'^HOLES = (\{.*?\})$', open(os.path.join(ROOT, 'scripts/process-art.py'), encoding='utf-8').read(), re.M | re.S).group(1))

def subtitle(im):
    """最下面有一條深色字幕的原圖：切掉"""
    px = np.asarray(im).sum(axis=2); h, w = px.shape
    dark = (px[:, int(w * 0.03)] < 600) & (px[:, int(w * 0.97)] < 600)
    y = h - 1
    while y > h * 0.9 and not dark[y]: y -= 1
    end = y
    while y > h * 0.5 and dark[y]: y -= 1
    return im if end - y < h * 0.05 else im.crop((0, 0, w, y - max(2, h // 200)))

def cut(im, holes):
    """跟四邊（或 holes 那幾點）連在一起的白色變透明，身上的白衣服留著"""
    px = np.asarray(im); h, w = px.shape[:2]
    label, _ = ndimage.label((px > 228).all(axis=2))
    out = set(np.unique(np.concatenate([label[0], label[-1], label[:, 0], label[:, -1]]))) | {label[int(y * h), int(x * w)] for x, y in holes}
    alpha = np.where(np.isin(label, [i for i in out if i]), 0, 255).astype('uint8')
    return Image.fromarray(np.dstack([px, alpha]), 'RGBA')

WHO = ['PIGEON', 'BOSS_BEAR', 'BOSS_PENGUIN', 'BOSS_BOAR', 'BOSS_EAGLE',   # 每一關的館主和天王
       'COW', 'PIG', 'DOG', 'SHEEP', 'CHICKEN',                            # 最後一晚的勁敵
       'CHEF', 'COLONEL', 'KISAME', 'MUSTANG', 'RAMSAY']                   # 救援劇情的覺醒人類
TALL = 440

for who in sys.argv[1:] or WHO:
    im = Image.open(os.path.join(ROOT, 'art/source', who + '.png')).convert('RGB')
    if who in WHO[10:]: im = subtitle(im)
    im = cut(im, HOLES.get(who, ()))
    im = im.crop(im.getbbox())
    k = TALL / im.height
    if im.width * k > TALL * 1.15: k = TALL * 1.15 / im.width
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    a = im.getchannel('A')
    im.putalpha(ImageChops.multiply(a.filter(ImageFilter.MinFilter(3)), a.filter(ImageFilter.GaussianBlur(0.8))))  # 白邊往內收一點
    out = Image.new('RGBA', (im.width + 12, im.height + 12))
    edge = Image.new('L', out.size); edge.paste(im.getchannel('A'), (6, 6))
    edge = edge.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(0.8))
    out.paste(Image.new('RGBA', out.size, (24, 18, 26, 255)), (0, 0), edge)
    out.alpha_composite(im, (6, 6))
    os.makedirs(os.path.join(ROOT, 'art/boss'), exist_ok=True)
    p = os.path.join(ROOT, 'art/boss', who + '.webp')
    out.save(p, quality=88, method=6)
    print(who, out.size, os.path.getsize(p) // 1024, 'KB')
