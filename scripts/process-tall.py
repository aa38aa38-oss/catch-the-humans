#!/usr/bin/env python3
"""直著拿手機時的戰鬥背景：從同一張原圖裁中間直直的一條，art/source/bg/代號.png → art/bg/tall/代號.webp。
戰鬥背景的原圖有換過，就跑一次 python scripts/process-tall.py [代號…]（不寫就全部重做）。"""
import os, sys
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SHAPE = 0.8     # 寬 ÷ 高
SIZE = 512      # 最高多少點
CENTRE = {}     # 要裁的地方不在正中間時寫這裡：0 最左邊、1 最右邊
FIGHTS = ['TPE_PLAZA', 'TPE_HALL', 'TPE_PLATFORM', 'RANCH', 'TRAIN_GYM', 'NIGHT_MARKET', 'HARBOR', 'GORGE', 'TOWER101',
          'XIMEN', 'ZOO', 'YANGMING', 'PALACE', 'LOTUS', 'KENTING', 'QIXING', 'ALISHAN', 'JIUFEN', 'PINGXI', 'STREET',
          *('FLOOR_' + n for n in ('LOBBY', 'FOOD', 'FREEZER', 'BUILD', 'FAN', 'OFFICE', 'CANTEEN', 'CLINIC', 'ARCHIVE', 'BALL', 'TOP'))]

os.makedirs(os.path.join(ROOT, 'art/bg/tall'), exist_ok=True)
for name in sys.argv[1:] or FIGHTS:
    im = Image.open(os.path.join(ROOT, 'art/source/bg', name + '.png')).convert('RGB')
    w, h = im.size
    cw = min(w, round(h * SHAPE)); x = round((w - cw) * CENTRE.get(name, 0.5))
    im = im.crop((x, 0, x + cw, h))
    if h > SIZE: im = im.resize((round(cw * SIZE / h), SIZE), Image.LANCZOS)
    out = os.path.join(ROOT, 'art/bg/tall', name + '.webp')
    im.save(out, quality=80, method=6)
    print(name, (w, h), '→', im.size, os.path.getsize(out) // 1024, 'KB')
