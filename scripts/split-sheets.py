#!/usr/bin/env python3
"""把 Gemini 一次畫好幾隻的大圖切成一隻一張（art/source/代號.png），之後照常跑 process-art.py。"""
import os
from PIL import Image

ROOT = os.path.join(os.path.dirname(__file__), '..')
SHEETS = {
    'bosses': (2, 2, ['BOSS_BEAR', 'BOSS_PENGUIN', 'BOSS_BOAR', 'BOSS_EAGLE']),
    'npcs': (4, 3, ['NPC_STUDENT', 'NPC_DUCK', 'NPC_RABBIT', 'NPC_MONKEY',
                    'NPC_TURTLE', 'NPC_FROG', 'STAFF', 'CAT_STAFF',
                    'SALES', 'RAT', 'PIGEON', 'NPC_RACCOON']),
}
for sheet, (cols, rows, names) in SHEETS.items():
    im = Image.open(os.path.join(ROOT, 'art/source/sheets', sheet + '.png'))
    w, h = im.size
    for i, name in enumerate(names):
        c, r = i % cols, i // cols
        im.crop((c * w // cols, r * h // rows, (c + 1) * w // cols, (r + 1) * h // rows)).save(os.path.join(ROOT, 'art/source', name + '.png'))
        print(name)
