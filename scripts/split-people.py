#!/usr/bin/env python3
"""把一張好幾個人的大圖切成一人一張：找出最大的幾塊連在一起的圖案（左到右），道具伸到隔壁也不會切壞。
順便列出「被人物包住的白色區塊」，要變透明的就把座標加進 process-art.py 的 HOLES。"""
import os, sys
from PIL import Image

ROOT = os.path.join(os.path.dirname(__file__), '..')
SHEETS = {
    'new1': ['ACE', 'AKAINU', 'RENGOKU', 'MUSTANG'],
    'new2': ['AOKIJI', 'AQUAMAN', 'KISAME', 'COLONEL'],
    'new3': ['HULK', 'RYOTSU', 'GAARA', 'BATMAN'],
    'new4': ['MOUNTAIN_MONKEY', 'SUPERMAN', 'STORM'],
    'new5': ['ASH'],
    'new6': ['CHEN_PINGWEI', None, 'BIAO_GE', 'DANCING_UNCLE'],   # None＝這一個不用
    'new7': ['TONGSHEN'],
    'new8': ['RAFTING'],
    'new9': ['SANTA', 'CHANGE', 'THOR', 'PHARAOH'],
    'new10': ['GLADIATOR', 'SPARTAN', 'HUO_YUANJIA', 'BEGGAR_CHIEF'],
    'new11': ['AMAZON', 'OLD_MAGE', 'RETAKE_WITCH'],
    'new12': ['WINDOW_FLYER', 'ASTRONAUT', 'MINER'],
    'new13': ['ANGLER', 'FIREFIGHTER', 'CHEF', 'TANG_KI'],
    'new14': ['LIFEGUARD', 'IRON_FAN', 'MASON', 'WEATHERMAN'],
    'new15': ['ZHUGE', 'BULL_KING', 'HANZO'],
    'new16': ['COW', 'PIG', 'DOG', 'SHEEP', 'CHICKEN'],
    'new17': ['COW_BACK', 'PIG_BACK', 'DOG_BACK', 'SHEEP_BACK', 'CHICKEN_BACK'],
    'new18': ['COW_SIDE1', 'PIG_SIDE1', 'DOG_SIDE1', 'SHEEP_SIDE1', 'CHICKEN_SIDE1'],
    'new19': ['COW_SIDE2', 'PIG_SIDE2', 'DOG_SIDE2', 'SHEEP_SIDE2', 'CHICKEN_SIDE2'],
    'new20': ['COW_UP', 'PIG_UP', 'DOG_UP', 'SHEEP_UP', 'CHICKEN_UP'],
    'new21': ['NPC_TANG', 'VOLCANO', 'POSEIDON', 'NUWA'],
    'new22': ['FRESH', 'BURNOUT', 'BOBA', 'TYCOON', 'WINDY'],
}
# 一張裡有好幾個人是同一組的（排隊的人、開會的人）：照中間的空白分成幾組，一組切成一張
GROUPS = {
    'new23': ['NPC_HAMSTER', 'NPC_QUEUE', 'NPC_TANK', 'NPC_FARMER'],
    'new24': ['NPC_MEETING', 'NPC_HERON', 'NPC_WOLF', 'NPC_CLAW'],
}
for sheet, names in GROUPS.items():
    if sys.argv[1:] and sheet not in sys.argv[1:]: continue
    im = Image.open(os.path.join(ROOT, 'art/source/sheets', sheet + '.png')).convert('RGB')
    ink = im.convert('L').point(lambda v: 255 if v < 235 else 0)
    cols = [x for x in range(im.width) if ink.crop((x, 0, x + 1, im.height)).getbbox()]
    runs = []
    for x in cols:
        if runs and x - runs[-1][1] < 4: runs[-1][1] = x
        else: runs.append([x, x])
    while len(runs) > len(names): # 空白最窄的兩塊先併起來
        i = min(range(len(runs) - 1), key=lambda k: runs[k + 1][0] - runs[k][1]); runs[i][1] = runs[i + 1][1]; del runs[i + 1]
    for name, (x0, x1) in zip(names, runs):
        _, y0, _, y1 = ink.crop((x0, 0, x1 + 1, im.height)).getbbox()
        im.crop((x0 - 12, y0 - 12, x1 + 13, y1 + 13)).save(os.path.join(ROOT, 'art/source', name + '.png')); print(name, (x1 - x0 + 25, y1 - y0 + 24))

def blobs(w, h, ok, diag):
    near = [(1, 0), (-1, 0), (0, 1), (0, -1)] + ([(1, 1), (1, -1), (-1, 1), (-1, -1)] if diag else [])
    seen = bytearray(w * h); out = []
    for s in range(w * h):
        if seen[s] or not ok(s % w, s // w): continue
        seen[s] = 1; comp = [(s % w, s // w)]
        for x, y in comp:
            for dx, dy in near:
                a, b = x + dx, y + dy
                if 0 <= a < w and 0 <= b < h and not seen[b * w + a] and ok(a, b):
                    seen[b * w + a] = 1; comp.append((a, b))
        out.append(comp)
    return out

for sheet, names in SHEETS.items():
    if sys.argv[1:] and sheet not in sys.argv[1:]: continue   # 可只切指定的大圖：split-people.py new6
    im = Image.open(os.path.join(ROOT, 'art/source/sheets', sheet + '.png')).convert('RGB'); px = im.load()
    big = sorted(blobs(*im.size, lambda x, y: min(px[x, y]) < 235, True), key=len, reverse=True)[:len(names)]
    for name, comp in zip(names, sorted(big, key=lambda c: min(x for x, _ in c) + max(x for x, _ in c))):
        if not name: continue
        x0, x1 = min(x for x, _ in comp) - 12, max(x for x, _ in comp) + 13
        y0, y1 = min(y for _, y in comp) - 12, max(y for _, y in comp) + 13
        mine = set(comp); w, h = x1 - x0, y1 - y0
        # 人物外側的白＝背景；裡面的白照原圖留著
        out = Image.new('RGB', (w, h), 'white'); q = out.load()
        outside = max(blobs(w, h, lambda x, y: (x + x0, y + y0) not in mine, False), key=len); out_set = set(outside)
        for y in range(h):
            for x in range(w):
                if (x, y) not in out_set and 0 <= x + x0 < im.width and 0 <= y + y0 < im.height: q[x, y] = px[x + x0, y + y0]
        out.save(os.path.join(ROOT, 'art/source', name + '.png'))
        holes = [c for c in blobs(w, h, lambda x, y: (x, y) not in out_set and min(q[x, y]) >= 246, False) if len(c) > 220]
        print(name, (w, h), [(len(c), c[len(c) // 2]) for c in sorted(holes, key=len, reverse=True)[:9]])
