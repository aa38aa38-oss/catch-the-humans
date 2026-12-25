#!/usr/bin/env python3
"""把網路上下載的免費音樂（都是 CC0）轉成遊戲用的循環 mp3。
用法：python scripts/process-music.py <下載資料夾> [版本代號 ...]
- 去掉頭尾空白、太長的曲子找出能接回去的地方剪短、音量統一、壓成 80 kbps
- 每個檔案結尾多接一小段開頭，所以播放時從 0.1 秒循環到「0.1＋長度」聽不出接縫
- 產生 audio/版本/場景.mp3 和 src/data/tracks.js（長度、作者、來源網址）
"""
import json, os, re, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SR, TAIL, MAX = 44100, 0.45, 100   # 取樣率、尾巴多接幾秒、超過幾秒就剪短
OGA = 'https://opengameart.org/content/'
IA = 'https://archive.org/details/'
RPG = ('Aureolus_Omicron', OGA + '15-melodic-rpg-chiptunes', '15-melodic-rpg-chiptunes/rpgchip')
ADV = ('Juhani Junkala', OGA + '4-chiptunes-adventure', '4-chiptunes-adventure/Juhani Junkala _Chiptune Adventures_ ')
ACT = ('Juhani Junkala', OGA + '5-chiptunes-action', '5-chiptunes-action/Juhani Junkala _Retro Game Music Pack_ ')
J = lambda n, name, folder: ('Juhani Junkala', f'{OGA}jrpg-pack-{n}-{name}', folder + '/')
EXP, TOWN, EVIL = J(1, 'exploration', 'jrpg-pack-1-exploration'), J(2, 'towns', 'jrpg-pack-2-towns'), J(3, 'evil', 'jrpg3')
CALM, FIGHT = J(4, 'calm', 'jrpg-pack-4-calm'), J(5, 'action', 'jrpg-pack-5-action')
one = lambda author, page, f: ((author, OGA + page, ''), f)
POUPI = ('Komiku', IA + 'Komiku-Poupis_incredible_adventures', 'komiku/')
HELICE = ('Komiku', IA + 'Komiku-HeliceAwesomeDanceAdventure', 'komiku/')
KEN = lambda n: (('Kenney', OGA + '85-short-music-jingles', 'kenney/jingles_'), n + '.ogg')

SETS = {
    'chip': ('8 位元復古', {
        'title': (RPG, '01_title_screen.ogg'), 'town': (RPG, '03_town.ogg'), 'ranch': (RPG, '06_dungeon.ogg'), 'train': (ACT, 'Level 1.wav'),
        'night': (ADV, '2. Stage 2.ogg'), 'harbor': (RPG, '11_airship.ogg'), 'gorge': (RPG, '08_castle_on_the_mountain.ogg'), 'tower': (RPG, '07_the_shrine_of_mysteries.ogg'),
        'battle': (ACT, 'Level 2.wav'), 'trainer': (RPG, '14_battle_2.ogg'), 'boss': (ADV, '3. Boss Fight.ogg'), 'champion': (ACT, 'Ending.wav'),
    }, {'victory': one('congusbongus', 'glorious-victory-fanfare-nes', 'win/glorious-victory-fanfare-nes.ogg'), 'badge': one('Spring Spring', 'sega-mega-drivegenesis-victory-jingle', 'win/sega-mega-drivegenesis-victory-jingle.ogg'),
        'capture': KEN('NES08'), 'levelup': KEN('NES12'), 'rest': KEN('NES05')}),
    'jrpg': ('日系 RPG', {
        'title': (EXP, 'Exploration1 - Grasslands.ogg'), 'town': (TOWN, 'Town1 - Home Town.ogg'), 'ranch': (EVIL, 'Evil5 - Whispers From Beyond.ogg'), 'train': (EXP, 'Exploration2 - Military Base.ogg'),
        'night': (TOWN, 'Town4 - Bazaar.ogg'), 'harbor': (TOWN, 'Town3 - Sunshine Coast.ogg'), 'gorge': (EXP, 'Exploration3 - Tha_el Mines.ogg'), 'tower': (TOWN, 'Town2 - Where Time Stands Still.ogg'),
        'battle': (FIGHT, 'Action3 - Preparing For Battle.ogg'), 'trainer': (FIGHT, 'Action1 - Encounter With The Witches.ogg'), 'boss': (EVIL, 'Evil3 - Apocalypse.ogg'), 'champion': (CALM, 'Calm5 - Summer Memories.ogg'),
    }, {'victory': one('celestialghost8', 'victory', 'win/victory.mp3'), 'badge': one('Spring Spring', 'sega-mega-drivegenesis-victory-jingle', 'win/sega-mega-drivegenesis-victory-jingle.ogg'),
        'capture': KEN('STEEL15'), 'levelup': KEN('STEEL02'), 'rest': KEN('STEEL12')}),
    'epic': ('管弦冒險', {
        'title': one('Joth', 'fantasy-orchestral-theme', 'orch/fantasy.mp3'), 'town': one('cynicmusic', 'town-theme-rpg', 'cynic/TownTheme.mp3'), 'ranch': one('TAD', 'vampires-piano', 'orch/vampire.mp3'),
        'train': one('section31', 'winning-the-race', 'orch/race.ogg'), 'night': one('controllerhead', 'magic-town', 'orch/magictown.mp3'), 'harbor': one('Kistol', 'song-of-the-sea', 'orch/sea.ogg'),
        'gorge': one('yd', 'desert-theme', 'orch/desert.ogg'), 'tower': one('pauliuw', 'the-field-of-dreams', 'orch/dreams.mp3'), 'battle': one('cynicmusic', 'battle-theme-a', 'cynic/battleThemeA.mp3'),
        'trainer': one('CleytonKauffman', 'rpg-battle-theme-ii', 'orch/battle2.ogg'), 'boss': one('Emma_MA', 'determined-pursuit-epic-orchestra-loop', 'orch/pursuit.wav'), 'champion': one('TinyWorlds', 'happy-adventure-loop', 'orch/happy.mp3'),
    }, {'victory': one('cynicmusic', 'victory-fanfare-short', 'win/victory-fanfare-short.wav'), 'badge': one('RandomMind', 'medieval-victory-theme', 'med/victory.wav'),
        'capture': KEN('PIZZA15'), 'levelup': KEN('PIZZA02'), 'rest': KEN('PIZZA12')}),
    'funny': ('搞笑冒險', {
        'title': (POUPI, 'SUPER_POUPI.mp3'), 'town': (HELICE, 'Pop_City.mp3'), 'ranch': (POUPI, 'That_weird_feeling.mp3'), 'train': (POUPI, 'Gang_of_alley_cats.mp3'),
        'night': (POUPI, 'Disco_Cat.mp3'), 'harbor': (POUPI, 'I_m_on_a_boat.mp3'), 'gorge': (POUPI, 'The_adventure.mp3'), 'tower': (POUPI, 'The_Horizon.mp3'),
        'battle': (HELICE, 'Road_2_Fight.mp3'), 'trainer': (POUPI, 'Fighting_the_Sellers.mp3'), 'boss': (HELICE, 'Big_Boss.mp3'), 'champion': (HELICE, 'Everything_is_groovy.mp3'),
    }, {'victory': (('Komiku', IA + 'komiku-incredible-kart-game', 'win/'), 'youwin.mp3'), 'badge': one('Komiku', 'trop-la-win', 'win/trop-la-win.mp3'),
        'capture': KEN('SAX15'), 'levelup': KEN('SAX02'), 'rest': KEN('SAX12')}),
}
LOUD = {'battle': -16.5, 'trainer': -16.5, 'boss': -16, 'ranch': -20, 'tower': -19}   # 沒寫的是 -18.5
JLEN = {'victory': 6, 'badge': 6}                                                     # 短曲最長幾秒

def ff(args, data=None): return subprocess.run(['ffmpeg', '-v', 'error', *args], input=data, capture_output=True, check=True).stdout
def read(path): return np.frombuffer(ff(['-i', path, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-']), np.float32).reshape(-1, 2).astype(np.float64)
RAW = ['-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-']

def lufs(x):
    log = subprocess.run(['ffmpeg', '-hide_banner', *RAW, '-af', 'ebur128', '-f', 'null', '-'], input=x.astype(np.float32).tobytes(), capture_output=True).stderr.decode()
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', log)[-1])

def trim(x):
    env = np.abs(x).max(1); hop = 441
    e = env[:len(env) // hop * hop].reshape(-1, hop).max(1); on = np.where(e > e.max() * 0.004)[0]
    return x[on[0] * hop:(on[-1] + 1) * hop]

def find_loop(x):
    """太長的曲子：找兩個聽起來最像的時間點 s、e（相差 60～100 秒），從 e 跳回 s"""
    m = x.mean(1); n, h = 4096, 1024
    fr = np.lib.stride_tricks.sliding_window_view(m.astype(np.float32), n)[::h]; win = np.hanning(n).astype(np.float32)
    S = np.concatenate([np.log1p(np.abs(np.fft.rfft(fr[i:i + 400] * win, axis=1))[:, 6:700]).astype(np.float32) for i in range(0, len(fr), 400)])  # 分段算，省記憶體
    B = np.stack([c.mean(1) for c in np.array_split(S, 60, axis=1)], 1); B -= B.mean(0); B /= np.linalg.norm(B, axis=1, keepdims=True) + 1e-9
    r = SR / h; w = int(3 * r); best = (-9,)
    for lag in range(int(60 * r), min(int(MAX * r), len(B) - 2 * w)):
        c = (B[:-lag] * B[lag:]).sum(1); k = np.convolve(c, np.ones(w) / w, 'valid')[:int(40 * r)]
        i = int(k.argmax())
        if k[i] > best[0]: best = (k[i], i, i + lag)
    s, e = best[1] * h + 2 * SR // 3, best[2] * h + 2 * SR // 3
    a = m[s:s + SR]; q = 2 * h                                             # 對齊到取樣點
    cc = [np.dot(a, m[e + d:e + d + SR]) for d in range(-q, q, 4)]; e += -q + 4 * int(np.argmax(cc))
    return s, e, best[0]

def build(job):
    folder, key, scene, src, looping = job
    (author, page, prefix), name = src
    x = trim(read(os.path.join(folder, prefix + name))); note = ''
    if looping:
        if len(x) > (MAX + 15) * SR:
            s, e, sim = find_loop(x); f = int((0.04 if sim > 0.8 else 1.6) * SR)      # 兩段不夠像就慢慢淡入淡出
            if s < f: s, e = s + f, e + f
            y = x[s:e].copy(); k = np.linspace(0, 1, f)[:, None]
            y[-f:] = y[-f:] * np.sqrt(1 - k) + x[s - f:s] * np.sqrt(k); note = f' 剪成 {s/SR:.1f}~{e/SR:.1f}s 相似 {sim:.2f}'
        else:
            y = x.copy(); g = int(0.004 * SR); y[:g] *= np.linspace(0, 1, g)[:, None]; y[-g:] *= np.linspace(1, 0, g)[:, None]
    else:
        y = x[:int(JLEN.get(scene, 4) * SR)].copy()
        if len(y) < len(x): y[-SR:] *= np.linspace(1, 0, SR)[:, None] ** 1.5
    y *= 10 ** ((LOUD.get(scene, -18.5 if looping else -17) - lufs(y if len(y) > SR else np.tile(y, (4, 1)))) / 20)
    length = len(y) / SR
    if looping: y = np.concatenate([y, y[:int(TAIL * SR)]])
    out = os.path.join(ROOT, 'audio', key, scene + '.mp3'); os.makedirs(os.path.dirname(out), exist_ok=True)
    ff([*RAW, '-af', 'alimiter=limit=0.89:level=false:attack=2:release=60', '-c:a', 'libmp3lame', '-b:a', '80k', '-joint_stereo', '1', '-map_metadata', '-1', '-y', out], y.astype(np.float32).tobytes())
    return key, scene, looping, round(length, 5), author, page, os.path.getsize(out), note

SCENE = {'title': '標題', 'town': '台北車站', 'ranch': '養殖場', 'train': '自強號道館', 'night': '士林夜市', 'harbor': '高雄港', 'gorge': '太魯閣', 'tower': '101 樓頂',
         'battle': '野生戰鬥', 'trainer': '訓練家戰', 'boss': '天王戰', 'champion': '冠軍', 'victory': '勝利', 'badge': '徽章、進化', 'capture': '收服', 'levelup': '升級', 'rest': '回復'}

def docs():
    """把 SETS 寫成 docs/音樂來源.md"""
    lines = ['# 音樂來源', '', '全部是 CC0（公眾領域，可以免費使用、修改、商用，不用標示作者），還是把作者寫在這裡謝謝他們。',
             '由 `scripts/process-music.py docs` 產生。檔案剪成可以無縫循環的長度，並調成一樣的音量。', '']
    for key, (name, loops, jingles) in SETS.items():
        lines += [f'## {name}（`audio/{key}/`）', '', '| 場景 | 原曲檔名 | 作者 | 出處 |', '| --- | --- | --- | --- |']
        for scene, ((author, page, _), file) in {**loops, **jingles}.items(): lines.append(f'| {SCENE[scene]} | {file} | {author} | <{page}> |')
        lines.append('')
    open(os.path.join(ROOT, 'docs/音樂來源.md'), 'w', encoding='utf-8', newline='\n').write('\n'.join(lines))

if __name__ == '__main__':
    if sys.argv[1] == 'docs': docs(); sys.exit()
    folder, pick = sys.argv[1], sys.argv[2:] or list(SETS)
    jobs = [(folder, k, s, src, lp) for k in pick for lp, part in ((True, SETS[k][1]), (False, SETS[k][2])) for s, src in part.items()]
    with ProcessPoolExecutor(3) as ex: done = list(ex.map(build, jobs))
    for key, scene, _, length, _, _, size, note in done: print(f'{key:6}{scene:9}{length:7.2f}s {size // 1024:5} KB{note}')
    out = os.path.join(ROOT, 'src/data/tracks.js')
    info = json.loads(re.search(r'TRACKS = (\{.*\});', open(out, encoding='utf-8').read(), re.S)[1]) if os.path.exists(out) else {}
    info.update({k: {'name': SETS[k][0], 'loops': {}, 'jingles': {}, 'credits': []} for k in pick})
    for key, scene, looping, length, author, page, _, _ in done:
        info[key]['loops' if looping else 'jingles'][scene] = length
        if [author, page] not in info[key]['credits']: info[key]['credits'].append([author, page])
    rows = ',\n'.join(f'  {json.dumps(k)}: ' + json.dumps(info[k], ensure_ascii=False) for k in SETS if k in info)
    open(out, 'w', encoding='utf-8', newline='\n').write(f"""// 配樂清單（scripts/process-music.py 自動產生，不要手改）。音檔在 audio/版本/場景.mp3，全部是 CC0 免費授權。
// loops / jingles：場景 → 循環長度或短曲長度（秒）；credits：[作者, 來源網址]
export const TRACKS = {{\n{rows}\n}};
""")
    docs()
    print('總共', sum(d[6] for d in done) // 1024 // 1024, 'MB')
