"""台詞三版本提案簡報的內容：每一頁的標題、放哪幾句。排法在 voices_deck.py，台詞在 voices/*.txt。"""
import os
from pptx.enum.dml import MSO_THEME_COLOR as T
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR
from pptx.oxml.ns import qn
from pptx.util import Inches, Pt
from lxml import etree
from build import BOTTOM, GAP, MARGIN, NS, SOFT, TOP, W
from voices_deck import COLOR, FULL, NAMES

GOLD = T.ACCENT_2
# 一頁放不下的拆開：頁標題 → [(新標題, 第幾句…)]
SPLIT = {
    '滷蛋：鍋子裡的松露豬': [('滷蛋：你到底要救我，還是要吃我？', (0, 1)), ('滷蛋：鍋子裡的松露豬', (2, 3, 4))],
    '九層塔：教人裹粉的老母雞': [('九層塔：粉要裹兩次', (0, 1)), ('九層塔：教人裹粉的老母雞', (2, 3, 4))],
    '薑母：喝到第三碗的番鴨': [('薑母：這鍋是我在泡澡', (0, 1)), ('薑母：喝到第三碗的番鴨', (2, 3, 4))],
    '當歸：幫忙核對藥方的黑山羊': [('當歸：少一味，就是我', (0, 1)), ('當歸：幫忙核對藥方的黑山羊', (2, 3, 4))],
    '蔥花：以為自己是貴賓的老乳牛': [('蔥花：主廚推薦第一名', (0, 1)), ('蔥花：以為自己是貴賓的老乳牛', (2, 3, 4))],
    '五隻都救回來，圍著圓桌坐下': [('五隻都救回來，圍著圓桌坐下', (0, 1, 2, 3)), ('把門打開，或是大家一起吃', (4, 5, 6))],
}
SIDE = ['台北車站：倉鼠店員、主動應徵', '士林夜市：排隊、雞開的炸雞店', '高雄港：斷網的水族箱、牛開的牛排店', '太魯閣：開不完的會、再養三天就好', '台北 101：無菜單料理、披著狼皮的羊']
CARDS = [('主線', '主線', '開場到兩個結局', 'STAGE_TRAIN'), ('救援', '五場救援', '坐在鍋子裡的牲畜', 'COOK_PIG'), ('路人支線', '十段路人支線', '路上遇到的事', 'NIGHT_MARKET'), ('神級人類', '四位神級人類', '全世界各只有一位', 'GOD_WIND'),
         ('破關之後', '破關之後', '再戰天王、第 101 層', 'FLOOR_TOP'), ('路上的角色', '路上的角色', '訓練家、店員、守衛、牲畜', 'STREET'), ('野生人類', '61 個野生人類', '出場的第一句話', 'ZOO'), ('怎麼選', '怎麼選', '比較、我的建議、混搭示範', 'FIN_WALK')]


def build(D, root):
    bg = lambda name: os.path.join(root, 'art', 'bg', name + '.png')
    front(D, bg)
    for sec in D.data: section(D, sec)
    choose(D, bg)


def section(D, sec):
    D.section(sec['name']); first = sec['name']
    if sec['name'] == '野生人類':
        wild(D, first); first = None
    pages = []
    if sec['name'] == '路人支線':  # 同一站的兩段放一頁
        L = sec['pages']
        for title, a, b in zip(SIDE, L[::2], L[1::2]): pages.append((title, '路人支線', '畫面', a['items'] + b['items']))
    else:
        for p in sec['pages']:
            for title, idx in SPLIT.get(p['title'], [(p['title'], range(len(p['items'])))]): pages.append((title, p['tag'], p['kind'], [p['items'][k] for k in idx]))
    # 頁數可以再少一點的：最後一晚的兩小段併一頁、天王退休分成三頁
    out = []
    for p in pages:
        if p[0] == '不可以吃他！': t, tag, k, L = out.pop(); out.append(('廚餘是倒哪一桶？', '最後一晚・樓下', k, L + p[3])); continue
        if p[0] == '天王退休之後（一）': kings = p; continue
        if p[0] == '天王退休之後（二）':
            L = kings[3] + p[3]
            out += [('天王退休之後：列車長、黑熊', '再戰天王・破關之後', '畫面', L[0:4]), ('天王退休之後：企鵝、山豬', '再戰天王・破關之後', '畫面', L[4:8]), ('天王退休之後：老鷹', '再戰天王・破關之後', '畫面', L[8:10])]; continue
        out.append(p)
    for title, tag, kind, items in out:
        if kind in ('表', '人類'): D.cast(title, tag, items, first)
        else: D.compare(title, tag, items, first)
        first = None


# ───────── 開頭 ─────────
def front(D, bg):
    D.section('開頭')
    s = D.new('封面', '同一個畫面，\v三種講法')
    D.put(s, 1, ['人類捕捉計畫　台詞提案：三個版本', '畫面、劇情、結局不動，只換講話的方式', '這是提案，遊戲裡的台詞還沒有改'])
    D.backdrop(s, bg('FIN_LABEL'))

    # 怎麼換
    s = D.new('畫面', '一句台詞有三份工作，只換第三份')
    D.put(s, 13, '怎麼換，畫面和劇情才不會跑掉')
    jobs = [('1', '說明畫面', '這張圖裡正在發生什麼事', '不動'), ('2', '留下線索', '屬性、地點、道具、伏筆、誰贏', '不動'), ('3', '講話的口氣', '怎麼講、理由、哪裡好笑', '換這個')]
    w = (FULL - 2 * .3) / 3
    for k, (n, name, line, tag) in enumerate(jobs):
        x = MARGIN + k * (w + .3); hot = k == 2
        c = card(s, x, TOP, w, 1.12, '工作 ' + n)
        disc(s, x + .2, TOP + .3, .5, n, T.ACCENT_1 if hot else SOFT)
        D.text(s, x + .88, TOP + .2, w - 1.95, .32, name, 18, True, name='工作')
        D.text(s, x + .88, TOP + .58, w - 1, .34, line, 14, color=SOFT, name='說明')
        D.text(s, x + w - 1.15, TOP + .2, .98, .32, tag, 16, True, T.ACCENT_1 if hot else SOFT, align=3, name='動不動')
    i = D.items['STAGES.HARBOR.pages.2.1']; y = TOP + 1.42; wp = 5.35
    h = D.paste(s, D.art(i, 192), MARGIN, y, wp, '畫面', '遊戲畫面：高雄港')
    D.paste(s, D.box(i, '現在'), MARGIN, y + h, wp, '對話框', '現在：' + D.words(i, '現在'))
    keep = ['水屬性', '企鵝屬水', '風屬性', '對岸', '會游泳', '騎著人類游過去', '騎人類游過去', '騎乘']
    x = MARGIN + wp + .45
    D.text(s, x, y - .04, 6.5, .3, '金色的是線索，每個版本都留著', 16, True, GOLD, name='例子')
    for k, v in enumerate(NAMES):
        yy = y + .42 + k * .87
        D.text(s, x, yy, 1.75, .3, NAMES[v], 14, True, COLOR[v], name='版本')
        lit(D, s, x + 1.72, yy - .02, W - MARGIN - x - 1.72, .7, D.words(i, v), keep)
    D.text(s, MARGIN, 6.7, FULL, .3, '其他不動的：每一張圖、角色長相、劇情順序、兩個結局、獎勵和數字。每句最多兩行、一行 21 個字，對話框不會跑版。', 14, color=SOFT, name='其他')
    D.mine(s, [i])

    # 三個版本
    s = D.new('畫面', '八點檔、動物頻道、口頭禪')
    D.put(s, 13, '三個版本是什麼')
    i = D.items['FINALE.truth.2.1']; gap = .3; w = (FULL - 2 * gap) / 3
    say = {'A': ['每個角色都有苦衷，小事講成大結局。', '旁白是預告片的聲音：打雷、慢動作、下集預告。'], 'B': ['旁白是生態節目，把人類當野生動物，越正經越荒謬。', '開場之後，旁白說的「牠」就是人類。'], 'C': ['每個角色有自己的講話習慣，聽一句就知道是誰。', '旁白是主角自己，肚子會一直叫。']}
    for k, v in enumerate('ABC'):
        x = MARGIN + k * (w + gap)
        D.text(s, x, TOP - .02, w, .32, NAMES[v], 20, True, COLOR[v], name='欄標題', anchor='ctr')
        h = D.paste(s, D.art(i, 192), x, TOP + .42, w, '畫面', '遊戲畫面：最後一晚')
        h += D.paste(s, D.box(i, v), x, TOP + .42 + h, w, '對話框', f'{v}：{D.words(i, v)}')
        D.text(s, x, TOP + .42 + h + .2, w, 1.6, say[v], 16, name='特色')
    D.text(s, MARGIN, 6.68, FULL, .3, '現在的台詞：' + D.words(i, '現在'), 14, color=SOFT, name='現在的台詞')
    D.mine(s, [i])

    # 主要角色
    s = D.new('畫面', '同一個角色，在三個版本裡是誰')
    D.put(s, 13, '主要角色')
    rows = [(None, '旁白', '預告片：什麼事都像大結局', '生態節目的解說員，觀察人類', '主角自己講，肚子一直叫'),
            ('SHEEP', '羊', '被辜負的人：「我等！」', '研究員：我和他是共生關係', '怕熱、愛欠帳：「先欠著」'),
            ('NPC_TANG', '唐先生', '沒有人叫他停，所以他不敢停', '全世界僅存的一隻', '什麼都「不急」，除了垃圾車'),
            ('PIGEON', '鴿子列車長', '爸爸三十年前去送信，沒有飛回來', '研究人類怎麼遷徙', '車站廣播，最後都有一聲「咕」'),
            ('BOSS_BEAR', '黑熊老闆', '被放回山上，三十年沒人打電話來', '餵食區管理員，把人類養胖', '夜市叫賣：「來來來！」'),
            ('BOSS_PENGUIN', '企鵝船長', '三千個貨櫃，裝不下他的寂寞', '以前聽解說，現在換他解說', '一次只講兩三個字'),
            ('BOSS_BOAR', '山豬工頭', '認出那條香腸是阿公，要報仇', '一邊開路，一邊講棲地保育', '「安全第一啦！」台語腔的工頭'),
            ('BOSS_EAGLE', '老鷹董事長', '遺囑寫好了，在等一個接班的孩子', '站在食物鏈頂端，缺點是沒有同事', '中英夾雜的老闆')]
    grid(D, s, TOP, [2.2] + [(FULL - 2.2) / 3] * 3, [[r[1], *r[2:]] for r in rows], .6, 15, [r[0] for r in rows])

    # 目錄
    s = D.new('畫面', '想先看哪一段，點圖就會跳過去', '目錄')
    D.put(s, 13, '目錄｜每一頁都是四欄：現在、A、B、C。想抄台詞，備忘稿裡有文字')
    w = (FULL - 3 * .3) / 4
    for k, (mark, name, line, art) in enumerate(CARDS):
        x, y = MARGIN + (k % 4) * (w + .3), TOP + .05 + (k // 4) * 2.75
        p = s.shapes.add_picture(D.plain(bg(art), 3), Inches(x), Inches(y), width=Inches(w))
        p.name = '圖'; p._element.nvPicPr.cNvPr.set('descr', name); D.jump(p, mark)
        h = p.height / 914400
        b = D.text(s, x, y + h + .1, w, .32, f'{name}　第 {{@{mark}}} 頁', 18, True, GOLD, name='名稱')
        D.links.append((s, b.text_frame.paragraphs[0].runs[0], mark))
        D.text(s, x, y + h + .45, w, .3, line, 14, name='介紹')


# ───────── 野生人類：先看兩個在戰鬥畫面裡的樣子 ─────────
def wild(D, mark):
    items = []
    for code in ('ANGLER', 'OLD_MAGE'):
        i = D.items['HUMANS.' + code]; f = os.path.join(D.boxes, f'battle-{code}.png')
        i['shot'] = {'file': f, 'text': i['now'], 'kind': 'say'}; items.append(i)
    D.compare('遇到他們的時候，畫面長這樣', '野生人類・釣客、退休老法師', items, mark)


# ───────── 怎麼選 ─────────
def choose(D, bg):
    D.section('怎麼選')
    s = D.new('畫面', 'A 熱鬧，B 冷面，C 好認', '怎麼選')
    D.put(s, 13, '怎麼選｜三個版本的好處和要注意的地方')
    gap = .3; w = (FULL - 2 * gap) / 3
    best = {'A': 'GORGE.npcs.2.trainer.intro.2', 'B': 'CARDS.BOSS_EAGLE.pages.2.1', 'C': 'HARBOR.npcs.2.trainer.win.0'}
    more = {'A': ('最熱鬧，每個天王都有理由。', '驚嘆號多，連續看會累。'), 'B': ('最貼近「捕捉人類」這個主題，荒謬感最強。', '旁白變多，角色自己的個性比較少。'), 'C': ('最好認，玩過就會學他們講話。', '同一句太常出現會煩，次數要控制。')}
    for k, v in enumerate('ABC'):
        x = MARGIN + k * (w + gap); i = D.items[best[v]]
        D.text(s, x, TOP - .02, w, .32, NAMES[v], 20, True, COLOR[v], name='欄標題', anchor='ctr')
        h = D.paste(s, D.art(i, 192), x, TOP + .42, w, '畫面', '遊戲畫面')
        h += D.paste(s, D.box(i, v), x, TOP + .42 + h, w, '對話框', f'{v}：{D.words(i, v)}')
        y = TOP + .42 + h + .22
        for head, line, color in (('好處', more[v][0], T.ACCENT_3), ('要注意', more[v][1], T.ACCENT_5)):
            D.text(s, x, y, w, .3, head, 14, True, color, name=head); D.text(s, x, y + .3, w, .6, line, 16, name=head); y += 1.0

    mix(D, '旁白用 B，有名字的角色用 C', '我的建議：混搭｜開場到第一站', [('OPENING.1', 'B'), ('OPENING.3', 'B'), ('STAGES.TRAIN_GYM.pages.0.1', 'B'), ('TRAIN_GYM.npcs.2.trainer.intro.0', 'C'), ('TRAIN_GYM.npcs.2.trainer.win.0', 'C'), ('CARDS.TRAIN_LEADER.pages.0.1', 'B'), ('CARDS.TRAIN_LEADER.pages.1.1', 'B'), ('RIVALS.SHEEP.first.0', 'C')])
    mix(D, '同一個混搭，最後一晚的樣子', '我的建議：混搭｜最後一晚', [('CARDS.BOSS_EAGLE.pages.2.1', 'B'), ('FINALE.meet.1.1', 'C'), ('RIVALS.SHEEP.block', 'C'), ('FINALE.truth.1.1', 'C'), ('FINALE.truth.2.1', 'B'), ('FINALE.truth.3.1', 'C'), ('FINALE.choices.1.pages.0.1', 'B'), ('FINALE.choices.1.pages.1.1', 'B')])

    s = D.new('畫面', '你選一個，我再放進遊戲')
    D.put(s, 13, '接下來')
    steps = [('你回我一個答案', 'A、B、C，或是「混搭」。也可以指定第幾頁用哪一個。'), ('我把選好的句子放進遊戲', '這份放了主要的 303 個地方。沒列出來的小句（告示牌、圖鑑、收服之後的話），用同一套規則補完。'),
             ('跑完全部測試', '每一句都放得進對話框，提示沒有漏掉，主線玩得完。'), ('更新遊戲網址', '在你選之前，遊戲裡的台詞不會動。')]
    for k, (head, line) in enumerate(steps):
        y = TOP + .12 + k * 1.2
        disc(s, MARGIN, y, .62, str(k + 1), T.ACCENT_1 if k == 0 else SOFT)
        D.text(s, MARGIN + .95, y - .04, 6.6, .36, head, 20, True, name='步驟')
        D.text(s, MARGIN + .95, y + .36, 6.6, .62, line, 16, color=SOFT, name='說明')
    i = D.items['FINALE.choices.1.pages.0.1']; x = 8.45; w = W - MARGIN - x; y = TOP + .12
    y += D.paste(s, D.art(i, 192), x, y, w, '畫面', '遊戲畫面：陪唐先生走一圈')
    y += D.paste(s, D.box(i, 'B'), x, y, w, '對話框', 'B：' + D.words(i, 'B'))
    D.text(s, x, y + .18, w, .6, ['圖不用重畫，', '換掉的只有下面這兩行字。'], 16, color=SOFT, name='圖說')


def mix(D, title, tag, picks):
    """混搭示範：照順序看八個畫面，每一個下面寫用的是哪個版本"""
    s = D.new('畫面', title); D.put(s, 13, tag)
    w = (FULL - 3 * .22) / 4
    for k, (key, v) in enumerate(picks):
        i = D.items[key]; x, y = MARGIN + (k % 4) * (w + .22), TOP + .02 + (k // 4) * 2.72
        D.text(s, x, y, w, .3, f'{k + 1}　{NAMES[v].replace("　", " ")}', 14, True, COLOR[v], name='用哪個版本')
        h = D.paste(s, D.art(i, 192), x, y + .33, w, '畫面', '遊戲畫面')
        D.paste(s, D.box(i, v), x, y + .33 + h, w, '對話框', f'{v}：{D.words(i, v)}')
        D.notes[s.slide_id].append(f'{k + 1}. {v}：{D.words(i, v)}')
    return s


# ───────── 小工具 ─────────
def card(s, x, y, w, h, name):
    c = s.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    c.name = name; c.adjustments[0] = .08; c.fill.solid(); c.fill.fore_color.theme_color = T.BACKGROUND_2; c.line.fill.background(); c.shadow.inherit = False
    return c


def disc(s, x, y, d, t, color):
    o = s.shapes.add_shape(MSO_SHAPE.OVAL, Inches(x), Inches(y), Inches(d), Inches(d))
    o.name = '數字'; o.fill.solid(); o.fill.fore_color.theme_color = color; o.line.fill.background(); o.shadow.inherit = False
    tf = o.text_frame; tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0; tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf.paragraphs[0]; p.alignment = 2; r = p.add_run(); r.text = t; r.font.size = Pt(20); r.font.bold = True; r.font.color.theme_color = T.BACKGROUND_1


def lit(D, s, x, y, w, h, t, keep):
    """把線索的字標成金色"""
    b = D.text(s, x, y, w, h, '', 16, name='台詞'); p = b.text_frame.paragraphs[0]
    p._p.remove(p.runs[0]._r) if p.runs else None
    parts = [t]
    for k in sorted(keep, key=len, reverse=True):
        parts = [y for q in parts for y in ([q] if isinstance(q, tuple) or k not in q else sum([[a, (k,)] for a in q.split(k)], [])[:-1])]
    for q in parts:
        if not q: continue
        r = p.add_run(); r.text = q[0] if isinstance(q, tuple) else q; r.font.size = Pt(16)
        if isinstance(q, tuple): r.font.bold = True; r.font.color.theme_color = GOLD


def grid(D, s, y, widths, rows, row_h, size, pics):
    """三個版本的對照表（不放現在那一欄）"""
    shape = s.shapes.add_table(len(rows) + 1, 4, Inches(MARGIN), Inches(y), Inches(sum(widths)), Inches(.4 + row_h * len(rows)))
    shape.name = '對照表'; t = shape.table; pr = t._tbl.tblPr; pr.set('bandRow', '0')
    pr.find(qn('a:tableStyleId')).text = '{2D5ABB26-0587-4C30-8999-92F81FD0307C}'
    for c, wd in enumerate(widths): t.columns[c].width = Inches(wd)
    for r, row in enumerate([['', NAMES['A'], NAMES['B'], NAMES['C']]] + rows):
        t.rows[r].height = Inches(row_h if r else .4)
        for c, v in enumerate(row):
            cell = t.cell(r, c); cell.vertical_anchor = MSO_ANCHOR.MIDDLE
            cell.margin_left = Inches(.78 if c == 0 else .12); cell.margin_right = Inches(.08); cell.margin_top = cell.margin_bottom = Inches(.03)
            cell.fill.solid(); cell.fill.fore_color.theme_color = T.BACKGROUND_2 if r else T.BACKGROUND_1
            cell._tc.get_or_add_tcPr().insert(0, etree.fromstring(f'<a:lnB {NS} w="12700"><a:solidFill><a:schemeClr val="bg1"/></a:solidFill></a:lnB>'))
            run = cell.text_frame.paragraphs[0].add_run(); run.text = v; run.font.size = Pt(16 if not r else size); run.font.bold = not r or c == 0
            if not r and c: run.font.color.theme_color = COLOR['ABC'[c - 1]]
        if r and pics[r - 1]:
            from PIL import Image
            im = Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'art', 'humans', pics[r - 1] + '.png')).convert('RGBA'); im = im.crop(im.getbbox())
            ph = min(row_h - .06, .66 * im.height / im.width)
            p = D.sprite(s, pics[r - 1], MARGIN + .4 - ph * im.width / im.height / 2, y + .4 + row_h * (r - 1) + (row_h - ph) / 2, ph); p._element.nvPicPr.cNvPr.set('descr', row[0])
    return shape
