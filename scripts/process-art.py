#!/usr/bin/env python3
"""把 Gemini 畫的原圖轉成遊戲用的像素圖。
用法：把原圖放進 art/source/（檔名 = 英文代號，例如 CHEN_PINGWEI.png），執行 python3 scripts/process-art.py
輸出：art/humans/代號.png（112×112、透明背景、減色、加外框）
步驟：切掉底部字幕條 → 去掉白色背景 → 裁到人物大小 → 縮小 → 減色 → 加外框
"""
import sys, glob, os
from collections import deque
from PIL import Image

SIZE = 112          # 遊戲裡的大小（畫布像素）
COLORS = 48         # 減色後最多幾色
OUTLINE = (32, 30, 40, 255)
ROOT = os.path.join(os.path.dirname(__file__), '..')

# 被腳或手圍住、從四邊流不到的白色洞：代號 → 洞中心的相對位置 (x, y)
HOLES = {'BOSS_BOAR': [(0.7188, 0.5996), (0.3086, 0.3828)], 'BOSS_PENGUIN': [(0.3252, 0.3701)], 'NPC_MEETING': [(0.649, 0.401), (0.31, 0.445), (0.858, 0.834)], 'NPC_WOLF': [(0.735, 0.458)], 'COW_SIDE2': [(0.61706, 0.75101)], 'SHEEP_SIDE2': [(0.65472, 0.77004)], 'CHICKEN_BACK': [(0.54130, 0.82907)],
         'ANGLER': [(0.59798, 0.34293), (0.71614, 0.28883)],
         'TANG_KI': [(0.27126, 0.40420)],
         'LIFEGUARD': [(0.21486, 0.36312)],
         'IRON_FAN': [(0.29265, 0.72511), (0.80687, 0.79709)],
         'GAARA': [(0.877, 0.385), (0.242, 0.467), (0.832, 0.779)],
         'RAMSAY': [(0.62131, 0.18403)],
         'THE_ROCK': [(0.30439, 0.27266), (0.61355, 0.27266)],
         'CHEN_CAIYOU': [(0.49857, 0.63707), (0.16429, 0.18190), (0.23286, 0.55948)],
         'RONALD': [(0.26382, 0.26319), (0.22926, 0.26319), (0.28456, 0.29653), (0.20853, 0.30069)],
         'MUSTANG': [(0.21671, 0.51814)],
         'KISAME': [(0.24613, 0.49302)],
         'RYOTSU': [(0.58264, 0.52366), (0.56887, 0.64712)],
         'SUPERMAN': [(0.26227, 0.59637)],
         'TONGSHEN': [(0.38533, 0.77772), (0.59444, 0.76493), (0.83390, 0.57623), (0.15093, 0.56663)],
         'CHEN_PINGWEI': [(0.75000, 0.53565)],
         'RAFTING': [(0.32202, 0.47720), (0.83033, 0.37772), (0.75277, 0.24301), (0.74030, 0.53316), (0.61150, 0.21917)],
         'CHANGE': [(0.21906, 0.32445), (0.36957, 0.09283)],
         'THOR': [(0.64730, 0.55608)],
         'PHARAOH': [(0.24041, 0.45818)],
         'AMAZON': [(0.84679, 0.65296), (0.87292, 0.31530), (0.24109, 0.47547)],
         'OLD_MAGE': [(0.29822, 0.73801)],
         'GLADIATOR': [(0.67723, 0.70953)],
         'SPARTAN': [(0.75189, 0.65920)],
         'WINDOW_FLYER': [(0.66064, 0.49933), (0.21383, 0.48720), (0.59894, 0.65162)],
         'ASTRONAUT': [(0.72500, 0.59917)],
         'MINER': [(0.61373, 0.70826)],
         'NPC_TANG': [(0.68111, 0.53155)],
         'POSEIDON': [(0.18020, 0.51617)],
         'NUWA': [(0.77151, 0.67927)],
         'WINDY': [(0.65165, 0.07704), (0.81682, 0.47259)]}

# 身體佔滿畫面下緣、會被誤認成字幕條的圖
NO_SUBTITLE = {'NPC_HAMSTER', 'NPC_QUEUE', 'NPC_TANK', 'NPC_FARMER', 'NPC_MEETING', 'NPC_HERON', 'NPC_WOLF', 'NPC_CLAW', 'NPC_TANG', 'VOLCANO', 'POSEIDON', 'NUWA', 'FRESH', 'BURNOUT', 'BOBA', 'TYCOON', 'WINDY', 'RES_PIG', 'RES_HEN', 'RES_DUCK', 'RES_GOAT', 'RES_COW', 'COW_SIDE1', 'PIG_SIDE1', 'DOG_SIDE1', 'SHEEP_SIDE1', 'CHICKEN_SIDE1', 'COW_SIDE2', 'PIG_SIDE2', 'DOG_SIDE2', 'SHEEP_SIDE2', 'CHICKEN_SIDE2', 'COW_UP', 'PIG_UP', 'DOG_UP', 'SHEEP_UP', 'CHICKEN_UP', 'ANGLER', 'FIREFIGHTER', 'CHEF', 'TANG_KI', 'LIFEGUARD', 'IRON_FAN', 'MASON', 'WEATHERMAN', 'ZHUGE', 'BULL_KING', 'HANZO', 'COW', 'PIG', 'DOG', 'SHEEP', 'CHICKEN', 'COW_BACK', 'PIG_BACK', 'DOG_BACK', 'SHEEP_BACK', 'CHICKEN_BACK', 'SANTA', 'CHANGE', 'THOR', 'PHARAOH', 'GLADIATOR', 'SPARTAN', 'HUO_YUANJIA', 'BEGGAR_CHIEF', 'AMAZON', 'OLD_MAGE', 'RETAKE_WITCH', 'WINDOW_FLYER', 'ASTRONAUT', 'MINER', 'CHEN_PINGWEI', 'RAFTING', 'BIAO_GE', 'DANCING_UNCLE', 'ACE', 'AKAINU', 'RENGOKU', 'MUSTANG', 'ASH', 'AOKIJI', 'AQUAMAN', 'KISAME', 'COLONEL', 'HULK', 'RYOTSU', 'GAARA', 'BATMAN', 'MOUNTAIN_MONKEY', 'SUPERMAN', 'STORM', 'RAMSAY', 'BRUCE_LEE', 'THE_ROCK', 'TONGSHEN', 'CHEN_CAIYOU', 'RONALD', 'WEATHERMAN', 'THING', 'ELSA', 'COLONEL', 'AKAINU', 'RENGOKU', 'MUSTANG', 'KISAME', 'RYOTSU', 'HULK', 'STORM', 'AQUAMAN', 'SUPERMAN', 'BOSS_BEAR', 'BOSS_PENGUIN', 'BOSS_BOAR', 'BOSS_EAGLE', 'NPC_STUDENT', 'NPC_DUCK', 'NPC_RABBIT', 'NPC_MONKEY',
               'NPC_TURTLE', 'NPC_FROG', 'STAFF', 'CAT_STAFF', 'SALES', 'RAT', 'PIGEON', 'NPC_RACCOON'}

def is_white(p): return p[0] > 228 and p[1] > 228 and p[2] > 228

def cut_subtitle(im):
    """從下往上找：左右兩端都是深色的橫條 = 字幕條，切掉"""
    w, h = im.size; px = im.load()
    dark = lambda p: sum(p[:3]) < 600   # 不是白色就算（字幕條本身有亮色邊線）
    xs = (int(w * 0.03), int(w * 0.97))
    y = h - 1
    while y > h * 0.9 and not all(dark(px[x, y]) for x in xs): y -= 1   # 跳過最下面的亮邊
    bottom = y
    while y > h * 0.5 and all(dark(px[x, y]) for x in xs): y -= 1
    if bottom - y < h * 0.05: return im, False   # 太薄，不是字幕條
    y -= max(2, h // 200)   # 再往上多切幾行，把條上緣的亮邊也切掉
    return im.crop((0, 0, w, y)), True

def remove_white(im, holes=()):
    """從四邊開始，把連在一起的白色背景變透明（人物身上的白衣服不會被去掉）"""
    im = im.convert('RGBA'); w, h = im.size; px = im.load()
    q = deque((x, y) for x in range(w) for y in (0, h - 1)) ; q.extend((x, y) for y in range(h) for x in (0, w - 1))
    q.extend((int(x * w), int(y * h)) for x, y in holes)
    seen = set()
    while q:
        x, y = q.popleft()
        if (x, y) in seen or not (0 <= x < w and 0 <= y < h): continue
        seen.add((x, y))
        if not is_white(px[x, y]): continue
        px[x, y] = (0, 0, 0, 0)
        q.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
    return im

# 去背後把「飄在旁邊的小碎片」（火星、斷掉的劍尖）去掉，免得人物被縮得太小
CLEAN = {'NPC_HAMSTER', 'NPC_QUEUE', 'NPC_TANK', 'NPC_FARMER', 'NPC_MEETING', 'NPC_HERON', 'NPC_WOLF', 'NPC_CLAW', 'NPC_TANG', 'VOLCANO', 'POSEIDON', 'NUWA', 'FRESH', 'BURNOUT', 'BOBA', 'TYCOON', 'WINDY', 'RES_PIG', 'RES_HEN', 'RES_DUCK', 'RES_GOAT', 'RES_COW', 'COW_SIDE1', 'PIG_SIDE1', 'DOG_SIDE1', 'SHEEP_SIDE1', 'CHICKEN_SIDE1', 'COW_SIDE2', 'PIG_SIDE2', 'DOG_SIDE2', 'SHEEP_SIDE2', 'CHICKEN_SIDE2', 'COW_UP', 'PIG_UP', 'DOG_UP', 'SHEEP_UP', 'CHICKEN_UP', 'ANGLER', 'FIREFIGHTER', 'CHEF', 'TANG_KI', 'LIFEGUARD', 'IRON_FAN', 'MASON', 'WEATHERMAN', 'ZHUGE', 'BULL_KING', 'HANZO', 'COW', 'PIG', 'DOG', 'SHEEP', 'CHICKEN', 'COW_BACK', 'PIG_BACK', 'DOG_BACK', 'SHEEP_BACK', 'CHICKEN_BACK', 'SANTA', 'CHANGE', 'THOR', 'PHARAOH', 'GLADIATOR', 'SPARTAN', 'HUO_YUANJIA', 'BEGGAR_CHIEF', 'AMAZON', 'OLD_MAGE', 'RETAKE_WITCH', 'WINDOW_FLYER', 'ASTRONAUT', 'MINER', 'CHEN_PINGWEI', 'RAFTING', 'BIAO_GE', 'DANCING_UNCLE', 'ACE', 'AKAINU', 'RENGOKU', 'MUSTANG', 'ASH', 'AOKIJI', 'AQUAMAN', 'KISAME', 'COLONEL', 'HULK', 'RYOTSU', 'GAARA', 'BATMAN', 'MOUNTAIN_MONKEY', 'SUPERMAN', 'STORM', 'RAMSAY', 'BRUCE_LEE', 'THE_ROCK', 'TONGSHEN', 'CHEN_CAIYOU', 'RONALD', 'THING', 'ELSA', 'COLONEL', 'AKAINU', 'RENGOKU', 'MUSTANG', 'KISAME', 'RYOTSU', 'HULK', 'STORM', 'AQUAMAN', 'SUPERMAN'}

def drop_specks(im, ratio=0.02):
    w, h = im.size; px = im.load(); seen = {}; sizes = []
    for y0 in range(h):
        for x0 in range(w):
            if px[x0, y0][3] == 0 or (x0, y0) in seen: continue
            comp = [(x0, y0)]; seen[(x0, y0)] = len(sizes); i = 0
            while i < len(comp):
                x, y = comp[i]; i += 1
                for dx in (-1, 0, 1):
                    for dy in (-1, 0, 1):
                        q = (x + dx, y + dy)
                        if 0 <= q[0] < w and 0 <= q[1] < h and q not in seen and px[q][3]:
                            seen[q] = len(sizes); comp.append(q)
            sizes.append(len(comp))
    keep = max(sizes) * ratio
    for (x, y), k in seen.items():
        if sizes[k] < keep: px[x, y] = (0, 0, 0, 0)
    return im

# 縮小後看不清楚的細節，直接在成品上補點：代號 -> [(x, y, 顏色)]
_D, _W = (38, 24, 58, 255), (255, 255, 255, 255)
TOUCHUP = {
    # 午夜氣球小丑：縮小後消失的氣球線（三條，收到手上）
    'RONALD': [(round(x0 + (38 - x0) * t / 10), 34 + t, _D) for x0 in (32, 39, 46) for t in range(11)],
    # 冰雪女魔頭：深色眼窩＋全白眼睛
    'ELSA': [(x, y, _D) for x, y in ((51, 17), (52, 18), (53, 18), (54, 19), (59, 17), (58, 18), (57, 18), (56, 19), (51, 18), (59, 18), (52, 20), (53, 20), (57, 20), (58, 20))]
            + [(x, 19, _W) for x in (51, 52, 53, 57, 58, 59)],
    # 亞馬遜女戰神：縮小後斷掉的弓弦
    'AMAZON': [(round(77 - 3 * (y - 6) / 98), y, (74, 58, 46, 255)) for y in range(6, 105) if not 47 <= y <= 54],
    # 釣客：縮小後消失的釣魚線
    'ANGLER': [(round(88 - 5 * (y - 22) / 26), y, _D) for y in range(22, 49)],
    # 手臂旁邊殘留的白點：改成透明
    'GLADIATOR': [(x, y, (0, 0, 0, 0)) for x, y in ((68, 57), (68, 58), (69, 58), (69, 59), (69, 60), (69, 61), (69, 62), (69, 65), (69, 66), (70, 66), (69, 67), (69, 68), (70, 68), (69, 69))],
    'MINER': [(x, y, (0, 0, 0, 0)) for x, y in ((65, 60), (65, 61), (65, 62), (65, 63), (65, 64), (64, 68))],
}

def process(path):
    name = os.path.splitext(os.path.basename(path))[0]
    im = Image.open(path).convert('RGB')
    im, had_bar = (im, False) if name in NO_SUBTITLE else cut_subtitle(im)
    im = remove_white(im, HOLES.get(name, ()))
    if name in CLEAN: im = drop_specks(im)
    im = im.crop(im.getbbox())
    w, h = im.size; k = (SIZE - 2) / max(w, h)
    small = im.resize((max(1, round(w * k)), max(1, round(h * k))), Image.LANCZOS)
    # 半透明邊緣：一半以上不透明就留，其餘全透明（像素圖不要半透明）
    alpha = small.getchannel('A').point(lambda a: 255 if a >= 128 else 0)
    rgb = small.convert('RGB').quantize(COLORS, method=Image.FASTOCTREE).convert('RGB')
    small = rgb.convert('RGBA'); small.putalpha(alpha)
    out = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
    out.paste(small, ((SIZE - small.width) // 2, SIZE - 1 - small.height), small)  # 置中、貼齊底部
    px = out.load(); add = []
    for y in range(SIZE):
        for x in range(SIZE):
            if px[x, y][3] == 0 and any(0 <= x + dx < SIZE and 0 <= y + dy < SIZE and px[x + dx, y + dy][3] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                add.append((x, y))
    for x, y in add: px[x, y] = OUTLINE
    for x, y, c in TOUCHUP.get(name, ()): out.putpixel((x, y), c)
    out.save(os.path.join(ROOT, 'art/humans', name + '.png'))
    print(f'{name}: {"切掉字幕條，" if had_bar else ""}輸出 {SIZE}×{SIZE}')

files = sys.argv[1:] or sorted(glob.glob(os.path.join(ROOT, 'art/source/*.png')))
for f in files: process(f)
