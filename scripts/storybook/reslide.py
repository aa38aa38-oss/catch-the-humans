#!/usr/bin/env python3
"""台詞改了、重拍之後：把 slides.py 裡「段落:台詞的一小段」自動換成新台詞裡的字。
用法：python scripts/storybook/reslide.py <新截圖資料夾> [--pages] [--write]
  什麼都不加：只報告要換幾個；--pages：一頁一頁列出「舊台詞 → 新台詞」；--write：真的改 slides.py 和 lines.json
lines.json 記著上一次拍的時候每一段的每一句，新舊是照順序對的（打架時隨機冒出來的句子不算）。
標題、說明、索引表不會自動改，看 --pages 的結果自己改。"""
import ast, collections, io, json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
import build, slides

NOISE = re.compile(r'^對手的|的(命中|攻擊|防禦)(下降|提高|上升)了！$|^一勺太白粉水|奇異果黏得|被燒傷|滋滋作響|睡著了！$|醒過來了|中毒|麻痺|動不了')
flat = lambda s: s['text'].replace('\n', '')
def quiet(by):
    """拿掉打架時隨機出現的句子（燒傷、補血、賞金），新舊兩邊才對得起來"""
    for k, v in by.items():
        fight = any(s['kind'] == 'battle' for s in v)
        by[k] = [s for s in v if not (s['kind'] == 'say' and (len(flat(s)) < 40 and NOISE.search(flat(s)) and '，' not in flat(s)[8:] or fight and re.search(r'^得到了 ?\d+ ?元|^效果|^一勺太白粉水', flat(s))))]
    return by

LINES = os.path.join(HERE, 'lines.json'); shots = sys.argv[1]
new = quiet(build.Shots(shots).by)
S = build.Shots(os.devnull); S.by = quiet({k: [dict(id=k, kind=a, text=t, file=f'{k}{i}', menu=None) for i, (a, t) in enumerate(v)] for k, v in json.load(open(LINES, encoding='utf8')).items()})
old = S.by

# ───── 照 slides.py 排一次（不真的貼圖），記下每一句用在哪一行、哪一頁 ─────
log, pages, find = [], [], build.Shots.find
def spy(self, ref, last=None):
    r = find(self, ref, last); f, at = sys._getframe(1), []
    while f:
        if f.f_code.co_filename.endswith('slides.py'): at.append(f.f_lineno)
        f = f.f_back
    log.append((ref, r[0], r[1], at)); pages[-1][1].append((ref, r[0], r[1])); return r
build.Shots.find = spy
class Dry(build.Deck):
    def new(self, layout, title, mark=None): pages.append((title, [])); return super().new(layout, title, mark)
    def picture(self, *a): pass
    def plain(self, art, k): return build.pixel(build.Image.new('RGB', (8, 8)), 1)
    def column(self, *a): pass
    def backdrop(self, *a, **k): pass
S.tall = lambda s, part: .5
S.same = lambda a, b: True
slides.build(Dry(S), ROOT)

def now(seg, shot):
    """這一句現在變成什麼：沒改就是原句，改了就拿同一個順序的那一句"""
    v = new.get(seg, []); i = old[seg].index(shot)
    return next((s for s in v if flat(s) == flat(shot)), v[i] if i < len(v) else None)
if '--pages' in sys.argv:
    for n, (title, refs) in enumerate(pages, 1):
        rows = [(flat(s), now(k, s)) for _, k, s in refs if s]
        if any(b is None or flat(b) != a for a, b in rows):
            print(f'═ {n} {title}'); [print('  ', a if b and flat(b) == a else f'{a}\n     → {flat(b) if b else "（沒有拍到）"}') for a, b in rows]

# ───── 找到每一句寫在 slides.py 的哪裡 ─────
path = os.path.join(HERE, 'slides.py'); src = io.open(path, encoding='utf8', newline='').read(); tree = ast.parse(src)
stmts = [n for n in ast.walk(tree) if isinstance(n, ast.stmt) and not isinstance(n, (ast.FunctionDef, ast.For, ast.If))]
def scopes(at):
    for l in at:
        c = [n for n in stmts if n.lineno <= l <= n.end_lineno]
        if c: yield min(c, key=lambda n: n.end_lineno - n.lineno)
    yield next(n for n in tree.body if isinstance(n, ast.FunctionDef) and n.lineno <= at[0] <= n.end_lineno)
strings = lambda node: sorted((n for n in ast.walk(node) if isinstance(n, ast.Constant) and isinstance(n.value, str)), key=lambda n: (n.lineno, n.col_offset))
use, count, todo = collections.OrderedDict(), collections.Counter(), []
for ref, seg, shot, at in log:
    if ':' not in ref: continue
    what, hit = ref.split(':', 1)[1], None
    for scope in scopes(at):
        for want in (ref, ref.lstrip('.!'), what):
            c = [n for n in strings(scope) if n.value == want]
            if c: k = (scope.lineno, want); hit = c[count[k] % len(c)]; count[k] += 1; break
        if hit: break
    if hit and shot: use.setdefault((hit.lineno, hit.col_offset), (hit, what, []))[2].append((seg, shot))
    else: todo.append(('找不到', ref, at))

def pieces(t):
    """一句話切成幾小段，讀起來完整的排前面"""
    for p in re.split(r'[，。！？：；「」『』（）、…—\s]+', t):
        if len(p) >= 3: yield p if len(p) <= 11 else p[:9]
    body = re.sub(r'^[^：「]{1,8}：「', '', t)
    for n in (6, 8, 10, 13): yield from (body[a:a + n] for a in range(max(1, len(body) - n + 1)))
hits = lambda p, seg, s: next((x for x in new.get(seg, []) if p in flat(x)), None) is s
edits = []
for node, what, places in use.values():
    goal = [(seg, now(seg, s)) for seg, s in places]
    if any(s is None for _, s in goal): todo.append(('沒有拍到', node.lineno, node.value)); continue
    if all(hits(what, seg, s) or flat(s) == flat(o) for (seg, s), (_, o) in zip(goal, places)): continue
    p = next((p for p in pieces(flat(goal[0][1])) if "'" not in p and all(hits(p, seg, s) for seg, s in goal)), None)
    if p: edits.append((node, node.value.replace(what, p)))
    else: todo.append(('找不到共用的字', node.lineno, node.value))
print(f'{len(pages)} 頁、{len(use)} 個地方：要換 {len(edits)} 個，要自己處理 {len(todo)} 個', *todo, sep='\n  ')
if '--write' in sys.argv:
    lines = src.encode('utf8').split(b'\n')
    for n, v in sorted(edits, key=lambda e: (-e[0].lineno, -e[0].col_offset)):
        l = lines[n.lineno - 1]; lines[n.lineno - 1] = l[:n.col_offset] + f"'{v}'".encode('utf8') + l[n.end_col_offset:]
    open(path, 'wb').write(b'\n'.join(lines))
    json.dump({k: [[s['kind'], s['text']] for s in v] for k, v in sorted(build.Shots(shots).by.items())}, open(LINES, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=0)
    print('✔ 寫好了')
