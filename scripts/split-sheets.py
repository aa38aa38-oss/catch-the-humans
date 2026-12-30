#!/usr/bin/env python3
"""把 Gemini 一次畫好幾隻的大圖切成一隻一張（art/source/代號.png），之後照常跑 process-art.py。"""
import os, sys
from PIL import Image

ROOT = os.path.join(os.path.dirname(__file__), '..')
SHEETS = {
    'bosses': (2, 2, ['BOSS_BEAR', 'BOSS_PENGUIN', 'BOSS_BOAR', 'BOSS_EAGLE']),
    'npcs': (4, 3, ['NPC_STUDENT', 'NPC_DUCK', 'NPC_RABBIT', 'NPC_MONKEY',
                    'NPC_TURTLE', 'NPC_FROG', 'STAFF', 'CAT_STAFF',
                    'SALES', 'RAT', 'PIGEON', 'NPC_RACCOON']),
    'teachers': (2, 2, ['NPC_MANTIS', 'NPC_BEETLE', 'NPC_BAT', 'NPC_OTTER']),
}
for sheet, (cols, rows, names, *m) in SHEETS.items():
    if sys.argv[1:] and sheet not in sys.argv[1:]: continue   # 後面可以指定只切哪幾張
    pad = m[0] if m else 0
    im = Image.open(os.path.join(ROOT, 'art/source/sheets', sheet + '.png'))
    w, h = im.size
    for i, name in enumerate(names):
        c, r = i % cols, i // cols
        im.crop((c * w // cols + pad, r * h // rows + pad, (c + 1) * w // cols - pad, (r + 1) * h // rows - pad)).save(os.path.join(ROOT, 'art/source', name + '.png'))
        print(name)
