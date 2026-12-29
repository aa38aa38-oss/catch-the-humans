#!/usr/bin/env python3
"""台詞三版本的提案簡報：同一個遊戲畫面，四欄並排（現在、A、B、C）。台詞的內容在 voices/*.txt。
用法：python scripts/storybook/voices_deck.py <voices.mjs 整理好的.json> <voices-draw.mjs 畫好的資料夾> <capture.mjs 的截圖資料夾> <輸出.pptx>
順序：voices.mjs（檢查）→ voices-draw.mjs（用遊戲的字型畫對話框）→ 這支（排版）。版型和工具都用 build.py 的。"""
import io, json, math, os, re, sys
from PIL import Image
from pptx.enum.dml import MSO_THEME_COLOR as T
from pptx.enum.text import MSO_ANCHOR
from pptx.oxml.ns import qn
from pptx.util import Inches, Pt
from lxml import etree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build
from build import BOTTOM, GAP, H, MARGIN, NS, ROOT, SOFT, TOP, W, tight, pixel

NAMES = {'現在': '現在', 'A': 'A　八點檔', 'B': 'B　動物頻道', 'C': 'C　口頭禪'}
COLOR = {'現在': SOFT, 'A': T.ACCENT_1, 'B': T.ACCENT_3, 'C': T.ACCENT_4}
FULL = W - 2 * MARGIN
COLS, COL = 4, (FULL - 3 * build.COL_GAP) / 4
HEAD = 0.36


class Voices(build.Deck):
    def __init__(self, shots, data, boxes):
        super().__init__(shots)
        self.boxes, self.items, n = boxes, {}, 0
        for sec in data:
            for p in sec['pages']:
                for i in p['items']: i['n'] = n; self.items[i['key']] = i; n += 1
        self.data, self.big_png = data, {}

    # ───── 圖 ─────
    def shot(self, i):
        """現在那一句，上次拍劇情簡報的時候拍過的畫面"""
        if 'shot' not in i:
            best = (0, None)
            for a in ('奇異果', '牛', '豬', '羊', '雞'):
                for r in ('羊', '奇異果'):
                    t = i['now'].replace('{animal}', a).replace('{rival}', r).replace('\n', '')
                    for L in self.S.by.values():
                        for s in L:
                            x = s['text'].replace('\n', '')
                            if x and (score := 3 if x == t else 2 if len(x) > 6 and x in t else 1 if t in x else 0) > best[0]: best = (score, s)
            i['shot'] = best[1]
        return i['shot']

    def words(self, i, v):
        dog = i['key'].startswith('RIVALS.DOG') or '「牛！' in (i.get('shot') or {}).get('text', '')
        t = i['now' if v == '現在' else v]
        return t.replace('{animal}', '牛' if dog else '奇異果').replace('{rival}', '奇異果' if dog else '羊').replace('\n', '')

    def box(self, i, v):
        im = Image.new('RGB', (384, 288))
        if v == '現在': im.paste(Image.open(os.path.join(self.S.dir, self.shot(i)['file'])).convert('RGB').crop((0, 192, 384, 288)), (0, 192))
        else: im.paste(Image.open(os.path.join(self.boxes, f'{i["n"]}{v}.png')).convert('RGB'), (0, 192))
        return tight(im, 192)

    def art(self, i, rows, y0=None):
        """畫面上半部（圖）。rows 比 192 小就裁掉上下，留人物那一段"""
        im = self.S.top(self.shot(i)); key = i['key']
        if y0 is None:
            if key.startswith('STAGES') and '.pages.3.' in key: y0 = 56
            elif key == 'RIVALS.DOG.block': y0 = 28  # 奇異果站在右下角
            else: y0 = 0 if key.startswith(('STAGES', 'FINALE', 'CARDS', 'TOP_STORY')) or key.endswith('.block') else (192 - rows) // 2
        y = min(y0, 192 - rows)
        return im.crop((0, y, 384, y + rows))

    def paste(self, s, im, x, y, w, name, alt):
        key = im.size, im.tobytes()  # 同一張圖一頁要用四次，放大一次就好
        if key not in self.big_png: self.big_png[key] = pixel(im, 3).getvalue()
        p = s.shapes.add_picture(io.BytesIO(self.big_png[key]), Inches(x), Inches(y), width=Inches(w))
        p.name = name; p._element.nvPicPr.cNvPr.set('descr', alt)
        return w * im.height / im.width

    # ───── 版面 ─────
    def heads(self, s, xs, w, y, size=16):
        for v, x in zip(NAMES, xs): self.text(s, x, y, w, 0.3, NAMES[v], size, True, COLOR[v], name='欄標題', anchor='ctr')

    def mine(self, s, items, head=None):
        out = self.notes[s.slide_id]
        for i in items:
            if head or i.get('name'): out.append(f'〔{i.get("name") or head}〕')
            for v in NAMES: out.append(f'{v}：{self.words(i, v)}')
            out.append('')

    def compare(self, title, tag, items, mark=None, focus={}, new=None):
        """四欄：現在、A、B、C。同一個場景只有第一句放圖，後面只放對話框。圖太多就裁掉圖的上下"""
        items = [self.items[i] if isinstance(i, str) else i for i in items]
        if len(items) <= 2 and all(self.S.same(self.shot(items[0]), self.shot(i)) for i in items): return self.trio(title, tag, items, mark)
        s = self.new('畫面', title, mark); self.put(s, 13, tag)
        fresh = [k == 0 or (k in new if new is not None else not self.S.same(self.shot(items[k - 1]), self.shot(i))) for k, i in enumerate(items)]
        top, pics, n = TOP + HEAD, sum(fresh), len(items)
        room = BOTTOM - top
        tall = 65 / 384
        rows = min(192, int(384 * ((room - (n - 1) * GAP) / COL - n * tall) / pics)) if pics else 0
        w = COL if rows >= 120 else (room - (n - 1) * GAP) / (pics * .5 + n * tall)
        if rows < 120: rows = 192
        used = w * (pics * rows / 384 + n * tall)
        air = max(GAP, min(0.2, (room - used) / max(1, n - 1)))
        gap = (FULL - COLS * w) / (COLS - 1)
        xs = [MARGIN + k * (w + gap) for k in range(COLS)]
        self.heads(s, xs, w, TOP - 0.02)
        for v, x in zip(NAMES, xs):
            y = top
            for k, i in enumerate(items):
                if fresh[k]: y += self.paste(s, self.art(i, rows, focus.get(k)), x, y, w, '畫面', '遊戲畫面')
                y += self.paste(s, self.box(i, v), x, y, w, '對話框', f'{v}：{self.words(i, v)}') + air
        self.mine(s, items)
        return s

    def trio(self, title, tag, items, mark=None):
        """只有一張圖、一兩句話的那一頁：三個版本放大並排，現在的台詞寫在下面"""
        s = self.new('畫面', title, mark); self.put(s, 13, tag)
        items = [self.items[i] if isinstance(i, str) else i for i in items]
        gap = .3; w = (FULL - 2 * gap) / 3
        for k, v in enumerate('ABC'):
            x, y = MARGIN + k * (w + gap), TOP + .42
            self.text(s, x, TOP - .02, w, .32, NAMES[v], 20, True, COLOR[v], name='欄標題', anchor='ctr')
            y += self.paste(s, self.art(items[0], 192), x, y, w, '畫面', '遊戲畫面')
            for i in items: y += self.paste(s, self.box(i, v), x, y, w, '對話框', f'{v}：{self.words(i, v)}') + GAP
        self.text(s, MARGIN, y + .2, FULL, .3, '現在的台詞', 16, True, name='現在的台詞')
        self.text(s, MARGIN, y + .56, FULL, .34 * len(items), [self.words(i, '現在') for i in items], 16, color=SOFT, name='現在的台詞')
        self.mine(s, items)
        return s

    def cast(self, title, tag, items, mark=None):
        """表格頁：角色圖、名字、四個版本的那一句"""
        s = self.new('畫面', title, mark); self.put(s, 13, tag)
        hero = {'LIFE.COW': '牛', 'LIFE.PIG': '豬', 'LIFE.SHEEP': '羊', 'LIFE.CHICKEN': '雞'}
        def words(i, v):
            t = i['now' if v == '現在' else v].replace('{animal}', hero.get(i['key'], '奇異果')).replace('\n', '')
            t = re.sub(r'^野生的[^！]{2,9}出現了！(?=.)', '', t) if i['key'].startswith('HUMANS') and v == '現在' else t
            who = re.match(r'^([^：「」！？，。]{1,9})：(?=「)', t)
            return t[who.end():] if who and (who[1] in (i['name'] or '') or v == '現在' or i['key'].startswith('PETS')) else t
        W0, wn = 1.78, 2.4
        wv = (FULL - W0 - wn) / 3
        widths = [W0, wn, wv, wv, wv]
        rows = [[short(i['name'])] + [words(i, v) for v in NAMES] for i in items]
        room = BOTTOM - TOP + 0.05 - 0.36
        for size in (14, 13.5, 13, 12.5, 12, 11.5, 11, 10.5):
            hs = [max(max(lines(t, (wd - .2) * 72 / size) for t, wd in zip(r[1:], widths[1:])) * size * 1.2 / 72 + .1, .5) for r in rows]
            if sum(hs) <= room: break
        else: print('✘ 表格放不下：', title, sum(hs), room)
        k = min(1.3, room / sum(hs)); hs = [h * k for h in hs]
        shape = s.shapes.add_table(len(rows) + 1, 5, Inches(MARGIN), Inches(TOP), Inches(FULL), Inches(sum(hs) + .36))
        shape.name = '台詞對照表'; t = shape.table; pr = t._tbl.tblPr; pr.set('bandRow', '0')
        pr.find(qn('a:tableStyleId')).text = '{2D5ABB26-0587-4C30-8999-92F81FD0307C}'
        for c, wd in enumerate(widths): t.columns[c].width = Inches(wd)
        y = TOP
        for r, row in enumerate([['', *NAMES.values()]] + rows):
            hh = hs[r - 1] if r else .36
            t.rows[r].height = Inches(hh)
            for c, v in enumerate(row):
                cell = t.cell(r, c); cell.vertical_anchor = MSO_ANCHOR.MIDDLE
                pic = r and c == 0 and items[r - 1].get('sprite')
                cell.margin_left = Inches(.72 if c == 0 else .1); cell.margin_right = Inches(.1 if c else .02); cell.margin_top = cell.margin_bottom = Inches(.03)
                cell.fill.solid(); cell.fill.fore_color.theme_color = T.BACKGROUND_2 if r else T.BACKGROUND_1
                cell._tc.get_or_add_tcPr().insert(0, etree.fromstring(f'<a:lnB {NS} w="12700"><a:solidFill><a:schemeClr val="bg1"/></a:solidFill></a:lnB>'))
                run = cell.text_frame.paragraphs[0].add_run(); run.text = v.split('\v')[0]
                if '\v' in v: cell.text_frame.paragraphs[0].add_line_break(); more = cell.text_frame.paragraphs[0].add_run(); more.text = v.split('\v')[1]; more.font.size = Pt(min(size, 12)); more.font.bold = True
                run.font.size = Pt(14 if not r else min(size, 12) if c == 0 else size); run.font.bold = not r or c == 0
                key = list(NAMES)[c - 1] if c else None
                if not r and c: run.font.color.theme_color = COLOR[key]
                elif r and c == 1: run.font.color.theme_color = SOFT
                if pic:
                    im = Image.open(os.path.join(ROOT, 'art', 'humans', pic + '.png')).convert('RGBA'); im = im.crop(im.getbbox())
                    ph = min(hh - .06, .62 * im.height / im.width)
                    p = self.sprite(s, pic, MARGIN + .36 - ph * im.width / im.height / 2, y + (hh - ph) / 2, ph); p._element.nvPicPr.cNvPr.set('descr', items[r - 1]['name'])
            y += hh
        self.mine(s, items)
        return s


def short(name):
    """六個字以上的名字，在「的」後面或括號前面換行"""
    if len(name) <= 6: return name
    if '（' in name: return name.replace('（', '\v（')
    return name.replace('的', '的\v', 1) if '的' in name else name[:4] + '\v' + name[4:]


def lines(t, n):
    """一格一行放 n 個字，這段話要幾行（，。」不能在行首，「（不能在行尾，所以和旁邊的字算同一塊）"""
    blocks, glue = [], False
    for c in t:
        cw = .55 if ord(c) < 0x7f else 1
        if blocks and (glue or c in '，。、！？：；」』）…—'): blocks[-1] += cw
        else: blocks.append(cw)
        glue = c in '「『（'
    out, w = 1, 0
    for k in blocks:
        if w + k > n: out += 1; w = 0
        w += k
    return out


if __name__ == '__main__':
    import voices_pages
    data, boxes, shots, out = sys.argv[1:5]
    S = build.Shots(shots)
    deck = Voices(S, json.load(open(data, encoding='utf8')), boxes)
    voices_pages.build(deck, ROOT)
    deck.finish()
    for s in deck.prs.slides:  # 句尾的標點不要凸出格子外面
        for p in s._element.iter(qn('a:p')):
            pr = p.find(qn('a:pPr'))
            if pr is None: pr = etree.Element(qn('a:pPr')); p.insert(0, pr)
            pr.set('hangingPunct', '0')
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    deck.save(out)
    print(f'{len(deck.prs.slides)} 頁，{os.path.getsize(out) / 1e6:.1f} MB')
