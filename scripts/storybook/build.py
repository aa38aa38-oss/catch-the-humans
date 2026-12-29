#!/usr/bin/env python3
"""把 capture.mjs 拍好的畫面排成 PowerPoint。內容（標題、每一頁放哪幾張）在 slides.py。
用法：python scripts/storybook/build.py <截圖資料夾> <輸出.pptx>        需要：pip install python-pptx pillow
排版規則：一頁最多三、四欄，一欄從上往下讀；第一張放完整畫面，後面同一個場景只放對話框。大小自動算到剛好放得下。
對話框裡空白的那幾列會抽掉（tight），圖才放得大；字還是遊戲裡原本的字。"""
import glob, hashlib, io, json, os, re, sys
from lxml import etree
from PIL import Image, ImageChops
from pptx import Presentation
from pptx.enum.dml import MSO_THEME_COLOR
from pptx.enum.text import MSO_ANCHOR
from pptx.oxml.ns import qn
from pptx.opc.constants import RELATIONSHIP_TYPE as RT
from pptx.util import Emu, Inches, Pt

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
W, H, MARGIN = 13.333, 7.5, 0.5            # 英吋
TOP, BOTTOM, GAP, COL_GAP = 1.46, 7.0, 0.07, 0.22
FONT = 'Microsoft JhengHei'
COLORS = dict(dk1='1B2231', lt1='FFFFFF', dk2='2A3448', lt2='DCE3EE', accent1='FF7A9C', accent2='FFD166',
              accent3='7CC98B', accent4='7DB4F0', accent5='FF9D5C', accent6='C9A27A', hlink='FFD166', folHlink='FFD166')
NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"'
GOLD, PINK, SOFT = MSO_THEME_COLOR.ACCENT_2, MSO_THEME_COLOR.ACCENT_1, MSO_THEME_COLOR.TEXT_2
emu = lambda inch: int(round(inch * 914400))


# ───────── 截圖 ─────────
class Shots:
    """用「段落:台詞的一小段」找畫面，所以重新截圖之後張數變了也不怕。"""
    def __init__(self, folder):
        self.dir, self.by, self.used, self.seen, self.missing, self.ratio = folder, {}, set(), {}, [], {}
        for f in sorted(glob.glob(os.path.join(folder, '*.json'))):
            for s in json.load(open(f, encoding='utf8')):
                self.by.setdefault(s['id'], []).append(s)

    def find(self, ref, last=None):
        """'段落:台詞' 找那一句、'段落#menu' 照種類找；段落空白就是跟上一張同一段。
        前面加 '.' 只放對話框、加 '!' 一定放完整畫面；不加就自動判斷（跟上一張同一個場景，只放對話框）"""
        force = {'.': 'box', '!': 'full'}.get(ref[0])
        m = re.fullmatch(r'([A-Z0-9_]*)([:#])(.+)', ref.lstrip('.!'), re.S)
        if not m: raise ValueError(f'看不懂 {ref!r}')
        name, how, what = m[1] or last, m[2], m[3]
        for s in self.by.get(name, []):
            if (s['kind'] == what) if how == '#' else (what in s['text'].replace('\n', '')):
                self.used.add(s['file'])
                return name, s, force
        self.missing.append(f'{name} {ref}')  # 全部排完再一次列出來
        return name, None, force

    def top(self, s):
        if s['file'] not in self.seen: self.seen[s['file']] = Image.open(os.path.join(self.dir, s['file'])).convert('RGB').crop((0, 0, 384, 192))
        return self.seen[s['file']]

    def same(self, a, b):
        d = ImageChops.difference(self.top(a), self.top(b)).convert('L').point(lambda v: 255 if v > 24 else 0)
        return d.histogram()[255] < 0.03 * 384 * 192

    def png(self, s, part):
        """part：full 整個畫面、box 對話框、art 只有上面的圖。放大三倍，一格一格的像素才不會糊"""
        return pixel(self.cut(s, part), 3)

    def cut(self, s, part):
        im = Image.open(os.path.join(self.dir, s['file'])).convert('RGB')
        return im.crop((0, 0, 384, 192)) if part == 'art' else tight(im, 0 if part == 'full' else 192)

    def tall(self, s, part):
        """這張圖的高是寬的幾倍"""
        key = s['file'], part
        if key not in self.ratio: im = self.cut(s, part); self.ratio[key] = im.height / im.width
        return self.ratio[key]


KEEP = [(0, 13), (17, 38), (48, 67), (9, 11), (86, 96)]  # 對話框留下來的列：上框、第一行、第二行、一點空白、下框（「B 跳過」那一列不留）

def tight(im, top):
    """把對話框裡空白的那幾列抽掉。下面不是一般的對話框（戰鬥選單、地圖），或那幾列有字，就照原樣"""
    box = im.crop((0, 192, 384, 288))
    frame = all(box.getpixel(p) == (44, 44, 60) for p in ((1, 48), (382, 48), (192, 1), (192, 94)))
    gray = box.crop((8, 0, 376, 96)).convert('L')
    if not frame or any(gray.crop((0, a, 368, b)).getextrema()[0] < 110 for a, b in ((13, 17), (38, 48), (79, 83))): return im.crop((0, top, 384, 288))
    strips = [im.crop((0, top, 384, 192))] if top < 192 else []
    strips += [box.crop((0, a, 384, b)) for a, b in KEEP]
    out, y = Image.new('RGB', (384, sum(p.height for p in strips))), 0
    for p in strips: out.paste(p, (0, y)); y += p.height
    return out


def pixel(im, k, colors=255):
    if im.mode == 'RGB': im = im.quantize(colors, dither=Image.Dither.NONE)
    out = io.BytesIO()
    im.resize((im.width * k, im.height * k), Image.NEAREST).save(out, 'PNG', optimize=True)
    out.seek(0)
    return out


# ───────── 版型 ─────────
def body_props(anchor='t'):
    return f'<a:bodyPr wrap="square" lIns="0" tIns="0" rIns="0" bIns="0" anchor="{anchor}"><a:normAutofit/></a:bodyPr>'

def level(size, color='tx1', bold=False, algn='l', space=0, line=100):
    return (f'<a:lstStyle><a:lvl1pPr marL="0" indent="0" algn="{algn}"><a:lnSpc><a:spcPct val="{line * 1000}"/></a:lnSpc><a:spcBef><a:spcPts val="{space * 100}"/></a:spcBef><a:buNone/>'
            f'<a:defRPr sz="{size * 100}" b="{int(bold)}"><a:solidFill><a:schemeClr val="{color}"/></a:solidFill></a:defRPr></a:lvl1pPr></a:lstStyle>')

def holder(n, name, ph, x, y, w, h, style, prompt, anchor='t'):
    return (f'<p:sp><p:nvSpPr><p:cNvPr id="{n}" name="{name}"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph {ph}/></p:nvPr></p:nvSpPr>'
            f'<p:spPr><a:xfrm><a:off x="{emu(x)}" y="{emu(y)}"/><a:ext cx="{emu(w)}" cy="{emu(h)}"/></a:xfrm></p:spPr>'
            f'<p:txBody>{body_props(anchor)}{style}<a:p><a:r><a:rPr lang="zh-TW"/><a:t>{prompt}</a:t></a:r></a:p></p:txBody></p:sp>')

PAGE_NO = (f'<p:sp><p:nvSpPr><p:cNvPr id="90" name="頁碼"/><p:cNvSpPr txBox="1"/><p:nvPr userDrawn="1"/></p:nvSpPr><p:spPr><a:xfrm><a:off x="{emu(W - MARGIN - 1)}" y="{emu(7.1)}"/><a:ext cx="{emu(1)}" cy="{emu(0.25)}"/></a:xfrm>'
           f'<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr><p:txBody>{body_props("ctr")}<a:lstStyle/><a:p><a:pPr algn="r"/><a:fld id="{{C1FF6DA9-008F-8B48-92A6-B652298478BF}}" type="slidenum">'
           f'<a:rPr lang="zh-TW" sz="1100"><a:solidFill><a:schemeClr val="tx2"><a:lumMod val="75000"/></a:schemeClr></a:solidFill></a:rPr><a:t>‹#›</a:t></a:fld><a:endParaRPr lang="zh-TW" sz="1100"/></a:p></p:txBody></p:sp>')
TITLE = holder(2, '標題', 'type="title"', MARGIN, 0.66, W - 2 * MARGIN, 0.66, '', '這一頁發生了什麼事', 'ctr')
TAG = holder(3, '在哪裡、什麼時候', 'type="body" sz="quarter" idx="13"', MARGIN, 0.36, W - 2 * MARGIN, 0.28, level(14, 'accent2', True), '哪一段、在哪裡、什麼時候會遇到', 'ctr')
SIDE = holder(4, '說明', 'type="body" sz="quarter" idx="14"', MARGIN, TOP, 3, BOTTOM - TOP, level(18, 'tx1', space=9, line=112), '說明')
LAYOUTS = {
    '封面': holder(2, '標題', 'type="ctrTitle"', 0.75, 2.35, 7.2, 1.1, level(60, bold=True), '標題', 'b') + holder(3, '副標題', 'type="subTitle" idx="1"', 0.75, 3.65, 6.6, 2.2, level(22, 'tx1', space=8, line=115), '副標題'),
    '章節': holder(2, '標題', 'type="title"', 0.75, 0.55, 9.5, 0.95, level(48, bold=True), '章節名稱', 'ctr') + holder(3, '內容', 'type="body" idx="1"', 0.75, 1.55, 9.6, 0.9, level(18, 'tx1', space=4, line=110), '這一章有什麼') + PAGE_NO,
    '畫面': TAG + TITLE + PAGE_NO,
    '畫面加說明': TAG + TITLE + SIDE + PAGE_NO,
}

def template():
    prs = Presentation()
    prs.slide_width, prs.slide_height = Emu(emu(W)), Emu(emu(H))
    master = prs.slide_master
    # 佈景主題：顏色和字型都改成這份簡報的，之後在 PowerPoint 換佈景主題就能整份一起換
    theme = master.part.part_related_by(RT.THEME)
    t = theme.blob.decode('utf8')
    scheme = ''.join(f'<a:{k}><a:srgbClr val="{v}"/></a:{k}>' for k, v in COLORS.items())
    t = re.sub(r'<a:clrScheme.*?</a:clrScheme>', f'<a:clrScheme name="人類捕捉計畫">{scheme}</a:clrScheme>', t, flags=re.S)
    fonts = lambda tag: f'<a:{tag}><a:latin typeface="{FONT}"/><a:ea typeface="{FONT}"/><a:cs typeface=""/></a:{tag}>'
    t = re.sub(r'<a:fontScheme.*?</a:fontScheme>', f'<a:fontScheme name="人類捕捉計畫">{fonts("majorFont")}{fonts("minorFont")}</a:fontScheme>', t, flags=re.S)
    theme._blob = re.sub(r'<a:theme ([^>]*)name="[^"]*"', r'<a:theme \1name="人類捕捉計畫"', t).encode('utf8')
    m = master._element
    bg = m.find('.//' + qn('p:bg'))
    bg.getparent().replace(bg, etree.fromstring(f'<p:bg {NS}><p:bgPr><a:solidFill><a:schemeClr val="bg1"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>'))
    cm = m.find(qn('p:clrMap'))
    cm.set('bg1', 'dk1'); cm.set('tx1', 'lt1'); cm.set('bg2', 'dk2'); cm.set('tx2', 'lt2')
    fill(m, holder(2, '標題', 'type="title"', MARGIN, 0.66, W - 2 * MARGIN, 0.66, '', '標題', 'ctr') + holder(3, '內容', 'type="body" idx="1"', MARGIN, TOP, W - 2 * MARGIN, BOTTOM - TOP, '', '內容'))
    lvl = m.find('.//' + qn('p:titleStyle') + '/' + qn('a:lvl1pPr')); lvl.set('algn', 'l')
    d = lvl.find(qn('a:defRPr')); d.set('sz', '3600'); d.set('b', '1')
    lvl = m.find('.//' + qn('p:bodyStyle') + '/' + qn('a:lvl1pPr')); lvl.set('marL', '0'); lvl.set('indent', '0')
    for k in ('a:buFont', 'a:buChar'): lvl.remove(lvl.find(qn(k)))
    lvl.insert(list(lvl).index(lvl.find(qn('a:defRPr'))), etree.fromstring(f'<a:buNone {NS}/>'))
    lvl.find(qn('a:defRPr')).set('sz', '1800')
    keep = [prs.slide_layouts[i] for i in (0, 2, 5, 1)]
    for l in list(prs.slide_layouts):
        if l not in keep: prs.slide_layouts.remove(l)
    for l, (name, sps) in zip(keep, LAYOUTS.items()):
        l._element.find(qn('p:cSld')).set('name', name)
        if name == '畫面加說明': l._element.attrib.pop('type', None); l._element.set('userDrawn', '1')
        fill(l._element, sps)
    return prs, dict(zip(LAYOUTS, keep))

def fill(el, sps):
    tree = el.find(qn('p:cSld')).find(qn('p:spTree'))
    for sp in tree.findall(qn('p:sp')): tree.remove(sp)
    for sp in etree.fromstring(f'<x {NS}>{sps}</x>'): tree.append(sp)


# ───────── 一頁一頁排 ─────────
class Deck:
    def __init__(self, shots):
        self.prs, self.layouts = template()
        self.S, self.sections, self.notes, self.marks, self.links, self.jumps = shots, [], {}, {}, [], []

    def section(self, name): self.sections.append((name, []))

    def new(self, layout, title, mark=None):
        s = self.prs.slides.add_slide(self.layouts[layout])
        s.shapes.title.text_frame.text = title
        if not self.sections: self.section('開頭')
        self.sections[-1][1].append(s)
        self.notes[s.slide_id] = []
        if mark: self.marks[mark] = s
        return s

    def put(self, s, idx, paras):
        """說明文字：一個字串一段；用 [小標] 開頭的，小標自己一行、金色。文字裡的 {@名字} 會換成那一頁的頁碼"""
        tf = next(p for p in s.placeholders if p.placeholder_format.idx == idx).text_frame
        for i, t in enumerate([paras] if isinstance(paras, str) else paras):
            p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
            m = re.match(r'\[(.+?)\]\s*', t)
            if m:
                r = p.add_run(); r.text = m[1]; r.font.bold = True; r.font.color.theme_color = GOLD
                p.add_line_break()
                t = t[m.end():]
            p.add_run().text = t

    def text(self, s, x, y, w, h, t, size=16, bold=False, color=None, align=None, name=None, anchor='t'):
        b = s.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
        b.name = name or '文字'
        tf = b.text_frame; tf.word_wrap = True
        tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
        tf._txBody.find(qn('a:bodyPr')).set('anchor', anchor)
        for i, line in enumerate(t if isinstance(t, list) else [t]):
            p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
            if align: p.alignment = align
            r = p.add_run(); r.text = line; r.font.size = Pt(size); r.font.bold = bold
            if color: r.font.color.theme_color = color
        return b

    def picture(self, s, shot, part, x, y, w):
        p = s.shapes.add_picture(self.S.png(shot, part), Inches(x), Inches(y), width=Inches(w))
        words = shot['text'].replace('\n', '')
        p._element.nvPicPr.cNvPr.set('descr', ('遊戲畫面：' if part != 'box' else '對話框：') + (words or '地圖'))
        p.name = {'full': '畫面', 'box': '對話框', 'art': '圖'}[part]
        return p

    def note(self, s, shots, head=None):
        out = self.notes[s.slide_id]
        if head: out.append(f'〔{head}〕')
        for x in shots:
            line = x['text'].replace('\n', '')
            if x['menu'] and x['kind'] == 'menu': line += '　→　' + '／'.join(x['menu'])
            if line and line not in out: out.append(line)

    def read(self, s, cols):
        """把每一欄要放的畫面找出來。回傳 [(欄標題, [(畫面, 文字, full|box|words)…])…]"""
        out, last = [], None
        for head, refs in [(c if isinstance(c, tuple) else (None, c)) for c in cols]:
            items, before = [], None
            for ref in refs:
                if ref.startswith('='): items.append((None, ref[1:], 'words')); continue
                last, shot, part = self.S.find(ref, last)
                if not shot: continue
                items.append((shot, None, part or ('box' if before and self.S.same(before, shot) else 'full')))
                before = shot
            out.append((head, items))
            self.note(s, [i[0] for i in items if i[0]], head)
        return out

    def size(self, items):
        """一欄有多高：寬度的幾倍、固定的幾英吋、有幾個間隔"""
        return sum(self.S.tall(s, k) for s, _, k in items if s), sum(0.95 for s, *_ in items if not s), len(items) - 1

    def fit(self, room, columns, most):
        """算欄寬：不超過 most，最高的那一欄剛好放得下。高度有剩，就把上下間隔拉開一點"""
        sizes = [self.size(i) for i in columns]
        w = min([most] + [(room - g * GAP - f) / u for u, f, g in sizes if u])
        return w, max(GAP, min([0.15] + [(room - f - u * w) / g for u, f, g in sizes if g]))

    def column(self, s, head, items, x, y, w, air):
        if head: self.text(s, x, y - 0.38, w, 0.3, head, 14, True, PINK, name='欄標題')
        for shot, words, kind in items:
            if shot: self.picture(s, shot, kind, x, y, w)
            else: self.text(s, x, y + 0.12, w, 0.95, words, 16, name='補充說明')
            y += (w * self.S.tall(shot, kind) if shot else 0.95) + air

    def scene(self, title, tag, cols, side=None, side_w=2.7, mark=None, cap=6.1, foot=None):
        """並排的幾欄。cols：[(欄標題或 None, [畫面…])]，畫面寫法見 Shots.find，'=文字' 是直接寫字。side：左邊的說明。
        foot：(標題, [對話框…]) 放在最下面一排，靠右排；給「選哪邊都會走到」的結尾用"""
        s = self.new('畫面加說明' if side else '畫面', title, mark)
        self.put(s, 13, tag)
        grid = self.read(s, cols + ([foot] if foot else []))
        end = grid.pop() if foot else (None, [])
        n, top = len(grid), TOP + (0.36 if any(h for h, _ in grid) else 0)
        room = W - 2 * MARGIN - (side_w + 0.4 if side else 0)
        w, air = self.fit(BOTTOM - top - (0.36 if foot else 0), [i + end[1][:1] for _, i in grid], min((room - COL_GAP * (n - 1)) / n, cap))
        gap = COL_GAP if side or n == 1 else (room - n * w) / (n - 1)
        x0 = W - MARGIN - n * w - gap * (n - 1) if side else MARGIN
        if side:
            self.put(s, 14, side)
            p = next(p for p in s.placeholders if p.placeholder_format.idx == 14)
            p.left, p.top, p.width, p.height = Inches(MARGIN), Inches(TOP), Inches(x0 - MARGIN - 0.4), Inches(BOTTOM - TOP)
        for i, (head, items) in enumerate(grid): self.column(s, head, items, x0 + i * (w + gap), top, w, air)
        if foot:
            y = top + max(u * w + f + (g + 1) * air for u, f, g in (self.size(i) for _, i in grid)) + 0.36
            for k, item in enumerate(end[1]): self.column(s, None if k else end[0], [item], x0 + (n - len(end[1]) + k) * (w + gap), y, w, air)
        return s

    def grid(self, title, tag, refs, per, **kw):
        """每一格都是完整畫面，排成 per 欄的方格，左到右、上到下讀"""
        rows = [[r if r[0] in '=.!' else '!' + r for r in refs[i:i + per]] for i in range(0, len(refs), per)]
        return self.scene(title, tag, [[r[c] for r in rows if c < len(r)] for c in range(per)], **kw)

    def hero(self, title, tag, big, rest, right=False, mark=None):
        """一張大的、旁邊一欄小的。right：大的放右邊（最後才看）"""
        s = self.new('畫面', title, mark)
        self.put(s, 13, tag)
        cols = self.read(s, [rest, [big]] if right else [[big], rest])
        (_, small), (_, large) = cols if right else cols[::-1]
        wb, _ = self.fit(BOTTOM - TOP, [large], 7.9)
        ws, air = self.fit(BOTTOM - TOP, [small], W - 2 * MARGIN - wb - 0.25)
        self.column(s, None, large, W - MARGIN - wb if right else MARGIN, TOP, wb, GAP)
        self.column(s, None, small, MARGIN if right else W - MARGIN - ws, TOP, ws, air)
        return s

    def table(self, s, x, y, widths, rows, size=14, row_h=0.4):
        """格子裡放文字，或 (文字, 那一頁的名字)：點下去會跳過去；文字寫 None 就顯示頁碼。'<' 是跟左邊那格合併"""
        shape = s.shapes.add_table(len(rows), len(widths), Inches(x), Inches(y), Inches(sum(widths)), Inches(row_h * len(rows)))
        shape.name = '索引表'
        t = shape.table; pr = t._tbl.tblPr; pr.set('bandRow', '0')
        pr.find(qn('a:tableStyleId')).text = '{2D5ABB26-0587-4C30-8999-92F81FD0307C}'  # 沒有樣式、沒有格線
        for i, w in enumerate(widths): t.columns[i].width = Inches(w)
        for r, row in enumerate(rows):
            t.rows[r].height = Inches(row_h)
            for c, v in enumerate(row):
                if v == '<': continue
                cell = t.cell(r, c); cell.vertical_anchor = MSO_ANCHOR.MIDDLE
                cell.margin_left = cell.margin_right = Inches(.12); cell.margin_top = cell.margin_bottom = Inches(.03)
                cell.fill.solid(); cell.fill.fore_color.theme_color = MSO_THEME_COLOR.BACKGROUND_2 if r else MSO_THEME_COLOR.BACKGROUND_1
                cell._tc.get_or_add_tcPr().insert(0, etree.fromstring(f'<a:lnB {NS} w="12700"><a:solidFill><a:schemeClr val="bg1"/></a:solidFill></a:lnB>'))
                run = cell.text_frame.paragraphs[0].add_run()
                run.font.size = Pt(size); run.font.bold = not r or c == 0
                if not r: run.font.color.theme_color = GOLD
                if isinstance(v, tuple): run.text = v[0] or f'第 {{@{v[1]}}} 頁'; self.links.append((s, run, v[1]))
                else: run.text = v
                more = next((i for i, x in enumerate(row[c + 1:]) if x != '<'), len(row) - c - 1)
                if more: cell.merge(t.cell(r, c + more))
        return shape

    def backdrop(self, s, art, strong=1.0):
        """滿版的背景圖：左邊壓暗，字才看得清楚"""
        im = (Image.open(art) if isinstance(art, str) else art).convert('RGB')
        w = round(im.height * 16 / 9); x = max(0, (im.width - w) // 2)
        im = im.crop((x, 0, x + w, im.height)).quantize(255, dither=Image.Dither.NONE).convert('RGB')
        im = im.resize((im.width * 5, im.height * 5), Image.NEAREST)
        dark = Image.new('RGB', im.size, tuple(int(COLORS['dk1'][i:i + 2], 16) for i in (0, 2, 4)))
        mask = Image.new('L', (im.width, 1))
        mask.putdata([int(255 * strong * max(0.0, min(0.94, 1.16 - 1.35 * i / im.width))) for i in range(im.width)])
        im = Image.composite(dark, im, mask.resize(im.size))
        out = io.BytesIO(); im.save(out, 'JPEG', quality=88); out.seek(0)
        p = s.shapes.add_picture(out, 0, 0, self.prs.slide_width, self.prs.slide_height)
        p.name = '背景圖'; p._element.nvPicPr.cNvPr.set('descr', '')
        s.shapes._spTree.remove(p._element); s.shapes._spTree.insert(2, p._element)

    def chapter(self, name, title, lines, art, widths, rows, row_h=0.4, mark=None):
        """一段的開頭：標題、一兩句說明、可以點的索引表"""
        self.section(name)
        s = self.new('章節', title, mark or name)
        self.put(s, 1, lines)
        self.table(s, 0.75, 2.62, widths[:-1] + [1.1], rows, row_h=row_h)  # 最後一欄固定是頁碼
        self.backdrop(s, art)
        return s

    def plain(self, art, k): return pixel(Image.open(art).convert('RGB'), k)

    def jump(self, shape, mark): self.jumps.append((shape, mark))

    def sprite(self, s, name, x, y, h):
        """角色圖，左邊對齊 x。放大四倍再貼，邊緣才不會糊"""
        im = Image.open(os.path.join(ROOT, 'art', 'humans', name + '.png')).convert('RGBA')
        im = im.crop(im.getbbox())
        p = s.shapes.add_picture(pixel(im, 4), Inches(x), Inches(y), height=Inches(h))
        p.name = '角色'
        return p

    def link(self, slide, run, target):
        rid = slide.part.relate_to(target.part, RT.SLIDE)
        rp = run._r.get_or_add_rPr()
        rp.append(etree.fromstring(f'<a:hlinkClick {NS} r:id="{rid}" action="ppaction://hlinksldjump"/>'))

    def number(self, mark): return self.prs.slides.index(self.marks[mark]) + 1

    def save(self, path):
        for s in self.prs.slides:
            lines = self.notes[s.slide_id]
            if lines: s.notes_slide.notes_text_frame.text = '\n'.join(lines)
        part = ''.join(f'<p14:section name="{n}" id="{{{hashlib.md5(n.encode()).hexdigest()[:8].upper()}-0000-4000-8000-{i:012X}}}"><p14:sldIdLst>' + ''.join(f'<p14:sldId id="{s.slide_id}"/>' for s in sl) + '</p14:sldIdLst></p14:section>' for i, (n, sl) in enumerate(self.sections) if sl)
        ext = etree.fromstring(f'<p:extLst {NS}><p:ext uri="{{521415D9-36F7-43E2-AB2F-B90AF26B5E84}}"><p14:sectionLst xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main">{part}</p14:sectionLst></p:ext></p:extLst>')
        root = self.prs.part._element
        old = root.find(qn('p:extLst'))
        if old is not None: root.remove(old)
        root.append(ext)
        self.prs.save(path)

    def finish(self):
        """頁碼和連結要等全部排完才知道"""
        for s, run, mark in self.links: self.link(s, run, self.marks[mark])
        for shape, mark in self.jumps: shape.click_action.target_slide = self.marks[mark]
        for s in self.prs.slides:
            for t in s._element.iter(qn('a:t')):
                if t.text and '{@' in t.text: t.text = re.sub(r' ?\{@(\w+)\} ?', lambda m: f'\u00a0{self.number(m[1])}\u00a0', t.text)
            # 標成繁體中文，PowerPoint 才會套用中文標點規則（句號不跑到行首）
            for r in s._element.iter(qn('a:r')):
                rp = r.find(qn('a:rPr'))
                if rp is None: rp = etree.Element(qn('a:rPr')); r.insert(0, rp)
                rp.set('lang', 'zh-TW'); rp.set('altLang', 'en-US')


if __name__ == '__main__':
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import slides
    shots = Shots(sys.argv[1])
    deck = Deck(shots)
    slides.build(deck, ROOT)
    deck.finish()
    if shots.missing: print('找不到這些畫面：', *shots.missing, sep='\n  ')
    os.makedirs(os.path.dirname(os.path.abspath(sys.argv[2])), exist_ok=True)
    deck.save(sys.argv[2])
    left = {k: [s['text'].replace('\n', '')[:22] for s in v if s['file'] not in shots.used and s['kind'] == 'say'] for k, v in shots.by.items()}
    print(f'{len(deck.prs.slides)} 頁，{os.path.getsize(sys.argv[2]) / 1e6:.1f} MB')
    if '--left' in sys.argv: print('沒放進畫面的台詞：', json.dumps({k: v for k, v in left.items() if v}, ensure_ascii=False, indent=0))
