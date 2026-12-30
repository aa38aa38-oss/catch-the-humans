// 換招式畫面：左邊是帶上場的 4 招和存起來的招式，右邊是說明。
// 用在兩個地方：隊伍選單的「招式・位置」（movesScreen，也用來調整戰鬥選單裡的位置）、滿 4 招時學新招（learnScreen）。
// 學過的招都會留著，所以這裡不管怎麼選都不會弄丟招式。
import { W, H, ctx, C, FONT, UI, ELEMENT_COL, GRADE_COL, box, text, chip, cursor, sprite, wrap, menu, sfx, say, clearText, hot } from './ui.js';
import { ELEMENT_NAMES } from './elements.js';
import { MOVES, HUMANS, gradeOf } from './data/index.js';
import { MOVE_SLOTS, nameOf, swapMoves, gainMove } from './individual.js';
import { drawMoveInfo } from './help.js';

const LW = 162, X = LW + 12, CW = W - X - 12; // 左欄寬、右欄文字的左邊和寬度
const ROWS = 5; // 存起來的一次看得到幾招
const STORE = 'STORE'; // 學新招時多的一列：先存起來

// rows：0～3 是帶上場的（空位是 null），後面是存起來的；學新招時第 5 列是 STORE
// from～to：現在可以選的範圍。first：已經選好的那一列。fresh：剛學會的招。glow：剛換好的列，亮一下
let V = null;

const ta = (ind) => (ind.kind === 'human' ? '他' : '牠'); // 人類用「他」，牲畜用「牠」
const rowsOf = (ind) => [...Array.from({ length: MOVE_SLOTS }, (_, i) => ind.moves[i] ?? null), ...ind.stock];
const rowY = (i) => (i < MOVE_SLOTS ? 36 + i * 23 : V.fresh ? 184 : 160 + (i - MOVE_SLOTS - V.top) * 23);
const ppOf = (i) => (i < MOVE_SLOTS ? V.ind.pp?.[i] : V.ind.stockPp?.[V.rows[i]]) ?? MOVES[V.rows[i]].pp;

/** 四格小圖：這一招在戰鬥選單的哪個位置（左上、右上、左下、右下） */
function spot(i, x, y) {
  for (let k = 0; k < 4; k++) {
    ctx.fillStyle = k === i ? '#c23a62' : '#cfcbbb';
    ctx.fillRect(x + (k % 2) * 7, y + Math.floor(k / 2) * 6, 6, 5);
  }
}

function drawList(now) {
  const { ind, rows, fresh, from, to, first, index } = V, stored = rows.length - MOVE_SLOTS;
  box(0, 0, LW, H);
  text('帶上場', 14, 13);
  text(`${ind.moves.length}/${MOVE_SLOTS}`, LW - 14, 13, C.soft, FONT, 'right');
  ctx.fillStyle = C.line;
  ctx.fillRect(12, 130, LW - 24, 2);
  if (fresh) {
    text('新招', 14, 137, C.soft);
    text(MOVES[fresh].name, 26, 160, '#3c7a3c');
    sprite(ind.species, LW / 2 - 32, 212, 2);
  } else {
    text('存起來', 14, 137);
    text(`${stored} 招`, LW - 14, 137, C.soft, FONT, 'right');
    if (!stored) wrap('升級、合成學到的新招，放不下就會存在這裡。', LW - 30).forEach((l, i) => text(l, 16, 162 + i * 20, C.soft));
  }
  rows.forEach((m, i) => {
    if (!fresh && i >= MOVE_SLOTS && (i - MOVE_SLOTS < V.top || i - MOVE_SLOTS >= V.top + ROWS)) return;
    const y = rowY(i), lit = V.glow?.rows.includes(i) && now < V.glow.until;
    if (i === first || lit) {
      ctx.fillStyle = lit ? '#f8e48a' : C.grass;
      ctx.fillRect(9, y - 3, LW - 18, 22);
    }
    ctx.globalAlpha = i >= from && i < to ? 1 : 0.35; // 現在不能選的變淡
    if (i < MOVE_SLOTS && m) spot(i, 23, y + 3);
    text(m === STORE ? '先存起來' : m ? MOVES[m].name : '（空位）', i < MOVE_SLOTS ? 41 : 26, y, m ? C.ink : C.soft);
    ctx.globalAlpha = 1;
    if (i === index) cursor(12, y);
    if (UI.menu?.hidden && i >= from && i < to) hot(8, y - 4, LW - 16, 23, `PICK${i - from}`);
  });
  if (!fresh && stored > ROWS) {
    const h = ROWS * 23 - 5;
    ctx.fillStyle = C.line; ctx.fillRect(LW - 13, 160, 4, h);
    ctx.fillStyle = C.ink; ctx.fillRect(LW - 13, 160 + (h * V.top) / stored, 4, (h * ROWS) / stored);
  }
}

/** 上下對照的一張卡 */
function card(y, bg, col, label, id, pp) {
  ctx.fillStyle = bg;
  ctx.fillRect(X - 5, y, CW + 10, 88);
  text(label + MOVES[id].name, X, y + 4, col);
  drawMoveInfo(id, X, y + 24, CW, { pp });
}

export function drawMoves(now) {
  if (!V) return;
  if (UI.menu?.hidden) V.index = V.from + UI.menu.index;
  const { ind, rows, index, first, fresh } = V, k = index - MOVE_SLOTS, cur = rows[index];
  if (k >= 0) V.top = Math.max(Math.min(V.top, k), k - ROWS + 1);
  V.top = Math.max(0, Math.min(V.top, rows.length - MOVE_SLOTS - ROWS));
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);
  drawList(now);
  box(LW, 0, W - LW, 196);
  if (first != null || fresh) {
    // 上面是要換上場的，下面是被換下來的
    const [on, off] = fresh ? [null, index < MOVE_SLOTS ? index : null] : first < MOVE_SLOTS ? [index, first] : [first, index];
    const same = !fresh && (index === first || (first < MOVE_SLOTS && index < MOVE_SLOTS)); // 沒選別招，或只是調整順序
    const up = fresh ?? rows[on];
    if (up) card(8, '#e8f0d4', '#3c7a3c', fresh ? '新招：' : same ? '' : '換上：', up, fresh ? undefined : ppOf(on));
    if (off != null && rows[off] && !(same && index === first)) card(100, same ? '#ece8dc' : '#f4e0dc', same ? C.ink : C.hpR, same ? '' : '換下：', rows[off], ppOf(off));
    else {
      ctx.fillStyle = '#ece8dc';
      ctx.fillRect(X - 5, 100, CW + 10, 88);
      const tip = fresh ? `四招都不動，新招先收好。\n想用的時候，到「隊伍」選${ta(ind)}，再選「招式・位置」。` : rows[off] === null ? '這格是空的，直接帶上場。' : '再選一招，兩招就會互換。';
      wrap(tip, CW).forEach((l, i) => text(l, X, 106 + i * 21, C.soft));
    }
  } else {
    const h = ind.kind === 'human' ? HUMANS[ind.species] : null, g = h && gradeOf(ind.gradeId);
    text(nameOf(ind), X, 13);
    text(`Lv.${ind.level}`, W - 14, 13, C.ink, FONT, 'right');
    sprite(ind.species, X, 33, 2);
    if (h) chip(`${ELEMENT_NAMES[h.element]}屬性`, X + 78, 44, ELEMENT_COL[h.element]);
    text(g ? g.name : '家畜', X + 78, 72, g ? GRADE_COL[g.id] : C.soft);
    ctx.fillStyle = C.line;
    ctx.fillRect(X, 101, CW, 2);
    if (cur) {
      text(MOVES[cur].name, X, 107);
      text(index < MOVE_SLOTS ? '帶上場' : '存起來', W - 14, 107, C.soft, FONT, 'right');
      drawMoveInfo(cur, X, 128, CW, { pp: ppOf(index) });
    } else text('這格還沒有招式。', X, 110, C.soft);
  }
  box(LW, 196, W - LW, 92);
  V.tip.split('\n').forEach((l, i) => text(l, X, 209 + i * 23, i ? C.soft : C.ink));
}

/** 從第 from 列開始的 n 列選一列。guard：打開後先不理按鍵幾毫秒，連按 A 才不會誤選 */
async function pick(from, n, { start = from, tip, guard = 0 }) {
  Object.assign(V, { from, to: from + n, tip, index: start });
  const names = V.rows.slice(from, from + n).map((m) => (m === STORE ? '先存起來' : m ? MOVES[m].name : '（空位）'));
  const i = await menu(names, { hidden: true }, { start: start - from, guard });
  return i < 0 ? -1 : from + i;
}

/** 換好了：兩列亮一下 */
function glow(...rows) {
  sfx('ping');
  V.glow = { rows, until: performance.now() + 700 };
}

/** 隊伍選單的「招式・位置」：選一招，再選另一招，兩招互換。scene 由呼叫的人切換 */
export async function movesScreen(ind) {
  clearText();
  V = { ind, rows: rowsOf(ind), index: 0, from: 0, to: 0, top: 0, first: null, fresh: null, glow: null, tip: '' };
  let at = 0;
  for (;;) {
    V.rows = rowsOf(ind);
    V.first = null;
    const n = V.rows.length;
    at = await pick(0, n, { start: at, tip: '選兩招，就會互換位置。\n小格子是戰鬥時的位置。\nA 選擇　B 返回' });
    if (at < 0) break;
    const stored = at >= MOVE_SLOTS, id = V.rows[at];
    if (!id && n === MOVE_SLOTS) continue; // 空位，也沒有存起來的招可以放
    V.first = at;
    const to = await pick(0, stored ? MOVE_SLOTS : n, {
      start: stored ? 0 : n > MOVE_SLOTS ? MOVE_SLOTS : at,
      tip: `${stored ? '要換下哪一招？\n換下的會存起來。' : id ? `要跟哪一招互換？\n${n > MOVE_SLOTS ? '換下的會存起來。' : '戰鬥時的位置會跟著換。'}` : '要帶哪一招上場？\n'}\nA 決定　B 取消`,
    });
    if (to < 0 || to === at) continue;
    const other = V.rows[to];
    if (id && other) {
      const real = (i) => (i < MOVE_SLOTS ? i : i - MOVE_SLOTS + ind.moves.length); // 有空位時，存起來的在 knownMoves 裡會往前移
      swapMoves(ind, real(at), real(to));
      V.rows = rowsOf(ind);
      glow(at, to);
      at = Math.min(at, to);
    } else if (stored || to >= MOVE_SLOTS) { // 有空位：直接帶上場
      const move = id ?? other;
      ind.stock = ind.stock.filter((m) => m !== move);
      gainMove(ind, move);
      V.rows = rowsOf(ind);
      at = ind.moves.length - 1;
      glow(at);
    }
  }
  V = null;
}

/**
 * 滿 4 招時學會新招（新招已經在 stock 裡）：問要換下哪一招。游標先停在「先存起來」，連按 A 也不會換掉東西。
 * 回傳被換下來的招式代號；選擇先存起來就回傳 null
 */
export async function learnScreen(ind, fresh) {
  clearText();
  V = { ind, rows: [...ind.moves, STORE], index: MOVE_SLOTS, from: 0, to: 0, top: 0, first: null, fresh, glow: null, tip: '' };
  const i = await pick(0, MOVE_SLOTS + 1, { start: MOVE_SLOTS, guard: 500, tip: '要換下哪一招？\n帶上場的滿 4 招了，\n換下的會存起來。' });
  let off = null;
  if (i >= 0 && i < MOVE_SLOTS) {
    off = ind.moves[i];
    swapMoves(ind, i, ind.moves.length + ind.stock.indexOf(fresh));
  }
  V = null;
  return off;
}

/** 學會新招的整個流程：有空位就直接學會，滿了就開畫面問。enter／leave 用來切換畫面 */
export async function learnMove(ind, id, { enter, leave }) {
  const name = nameOf(ind), mv = MOVES[id].name, got = gainMove(ind, id);
  if (!got) return;
  sfx('ping');
  await say(`${name}學會了「${mv}」！`);
  if (got === 'on') return;
  enter();
  const off = await learnScreen(ind, id);
  leave();
  if (off) sfx('ping');
  await say(off ? `「${mv}」換上場了！\n「${MOVES[off].name}」存起來，之後可以換回來。` : `「${mv}」先存起來了。\n想用的時候：隊伍 → 選${ta(ind)} → 招式・位置。`);
}
