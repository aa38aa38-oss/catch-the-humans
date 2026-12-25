// 「接下來抓誰」的兩個畫面，還有能力畫面的「進化」那一頁：
//   雷達（radarScreen）：全部人類的清單。抓到就能合成的、還沒抓過的、離得近的排前面，選一隻就開始找。
//   配方筆記（recipeScreen）：一頁一個配方。缺的那隻畫剪影，寫出屬性和地點，按 A 就用雷達去找。
//   進化（drawEvolve）：這隻人類吃掉誰會進化、那一隻在哪裡。
// 這裡只負責看和選，回傳選了什麼。打開雷達、飛過去、合成都是 main.js 的事。
import { W, H, ctx, C, FONT, BIG, UI, ELEMENT_COL, GRADE_COL, box, text, textWidth, chip, cursor, sprite, shadow, wrap, menu, waitKey, sfx, clearText, drawMenu } from './ui.js';
import { SIZE } from './sprites.js';
import { ELEMENT_NAMES } from './elements.js';
import { HUMANS, gradeOf } from './data/index.js';
import { RECIPES } from './data/recipes.js';
import { G, save } from './save.js';
import { hasSkill, isSeen } from './field.js';
import { locate } from './radar.js';
import { owned, recipeState, recipesOf, completedBy } from './ranch.js';

let V = null; // 現在畫什麼。雷達：{ list, index, top }；配方筆記：{ list, i, factory }

const met = (id) => G.seen.includes(id);
const nameIf = (id) => (met(id) ? HUMANS[id].name : '？？？');
/** 說到這種人類時怎麼稱呼：遇過才知道名字，不然只知道屬性 */
export const callName = (id) => (met(id) ? HUMANS[id].name : `${ELEMENT_NAMES[HUMANS[id].element]}屬性的人類`);
const elementChip = (id, x, y) => chip(ELEMENT_NAMES[HUMANS[id].element], x, y, ELEMENT_COL[HUMANS[id].element]);

/** 人物圖：known 畫本人，不然畫剪影。lit：底色亮一點（已經有這一隻） */
function portrait(id, x, y, scale, { known = met(id), lit = known } = {}) {
  const s = SIZE * scale;
  ctx.fillStyle = lit ? C.grass : C.line;
  ctx.beginPath(); ctx.roundRect(x - 4, y - 4, s + 8, s + 8, 6); ctx.fill();
  if (known) sprite(id, x, y, scale); else shadow(id, x, y, s);
}

// ───────── 雷達 ─────────
const LW = 196, TOP_H = 204, ROW = 24, ROWS = 10; // 左欄寬、右上框的高、清單行高、一次看得到幾列

/** 排序：正在找的 → 抓到就能合成的 → 還沒抓過的 → 抓過的 → 還去不了的；同一組裡近的在前面，特殊地點的在後面 */
function radarList() {
  const memo = {};
  return Object.keys(HUMANS).map((id) => {
    const spot = locate(id, memo), star = completedBy(id).length > 0;
    return { id, spot, star, rank: id === G.radar ? 0 : spot.locked ? 4 : star ? 1 : G.best[id] ? 3 : 2 };
  }).sort((a, b) => a.rank - b.rank || a.spot.hops - b.spot.hops || a.spot.special - b.spot.special || HUMANS[a.id].no - HUMANS[b.id].no);
}

/** 選一隻要找的人類，回傳代號；按 B 回傳 null */
export async function radarScreen() {
  clearText();
  try {
    for (let i = 0; ; ) {
      const list = radarList();
      V = { list, index: i, top: V?.top ?? 0 };
      i = await menu(list.map((x) => nameIf(x.id)), { hidden: true }, { start: i });
      if (i < 0) return null;
      const { id, spot } = list[i];
      if (id === G.radar) { G.radar = null; save(); i = 0; } // 正在找的再按一次：關掉
      else if (spot.locked) sfx('rock');
      else return id;
    }
  } finally {
    V = null;
  }
}

export function drawRadar() {
  if (!V) return;
  const { list } = V;
  if (UI.menu?.hidden) V.index = UI.menu.index;
  V.top = Math.max(Math.min(V.top, V.index), V.index - ROWS + 1);
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);

  box(0, 0, LW, H);
  text('要找誰？', 14, 13);
  text(`${Object.keys(G.best).length}/${list.length}`, LW - 16, 13, C.soft, FONT, 'right');
  list.slice(V.top, V.top + ROWS).forEach((x, k) => {
    const y = 40 + k * ROW;
    if (V.top + k === V.index) cursor(12, y);
    ctx.globalAlpha = x.spot.locked ? 0.4 : 1;
    elementChip(x.id, 26, y);
    text(nameIf(x.id), 58, y);
    const [mark, col] = x.id === G.radar ? ['◎', C.radar] : x.star ? ['★', C.win] : G.best[x.id] ? ['✔', C.good] : [];
    if (mark) text(mark, LW - 36, y, col);
    ctx.globalAlpha = 1;
  });
  const bar = ROWS * ROW - 6;
  ctx.fillStyle = C.line; ctx.fillRect(LW - 15, 40, 4, bar);
  ctx.fillStyle = C.ink; ctx.fillRect(LW - 15, 40 + (bar * V.top) / list.length, 4, (bar * ROWS) / list.length);

  const { id, spot, star } = list[V.index], X = LW + 14, best = G.best[id] && gradeOf(G.best[id]);
  box(LW, 0, W - LW, TOP_H);
  portrait(id, LW + (W - LW) / 2 - 56, 15, 4);
  text(nameIf(id), X, 135);
  text(best ? best.name : '還沒抓', W - 14, 135, best ? GRADE_COL[best.id] : C.soft, FONT, 'right');
  text(spot.place, X, 155, C.soft);
  text((spot.special ? '★ ' : '') + spot.spot, X, 175, spot.special ? C.win : C.ink);

  box(LW, TOP_H, W - LW, H - TOP_H);
  const far = spot.hops === 0 ? '就在這張地圖。' : hasSkill('FLY') && isSeen(spot.map) ? '可以直接飛過去。' : `要換 ${spot.hops} 張地圖。`;
  const tip = id === G.radar ? ['正在找牠。', 'A 關掉雷達'] : spot.locked ? wrap(spot.locked, W - LW - 30) : [...(star ? ['★ 抓到就能合成！'] : []), far, 'A 開始找'];
  tip.forEach((l, i) => text(l, X, TOP_H + 12 + i * 21, l[0] === '★' ? C.win : l[0] === 'A' ? C.radar : C.ink));
}

// ───────── 配方筆記 ─────────
const COLS = [70, 192, 314]; // 三格的中心：材料、材料、結果

/** 排序：材料齊了的 → 只差一隻的 → 兩隻都缺的 → 還去不了的 → 合成過的 */
function recipeList() {
  const memo = {};
  return RECIPES.map((r) => {
    const s = recipeState(r), spots = Object.fromEntries(s.missing.map((id) => [id, locate(id, memo)]));
    const goals = s.missing.filter((id) => !spots[id].locked); // 缺的裡面，現在找得到的
    return { ...s, spots, goals, rank: s.found ? 9 : s.ready ? 0 : s.missing.length + (goals.length ? 0 : 2) };
  }).sort((a, b) => a.rank - b.rank);
}

/** 翻配方。回傳 { find: 要用雷達找的人類 }、{ synth: 要合成的配方 }（只有在工廠裡），按 B 回傳 null */
export async function recipeScreen({ factory = false } = {}) {
  clearText();
  const list = recipeList();
  V = { list, i: 0, factory };
  try {
    for (;;) {
      const k = await waitKey(['LEFT', 'RIGHT', 'UP', 'DOWN', 'A', 'B']);
      if (k === 'B') return null;
      if (k !== 'A') {
        V.i = (V.i + (k === 'LEFT' || k === 'UP' ? -1 : 1) + list.length) % list.length;
        sfx('move');
        continue;
      }
      const { recipe, ready, goals } = list[V.i];
      if (ready && factory) { sfx('blip'); return { synth: recipe }; }
      if (ready || !goals.length) { sfx('rock'); continue; }
      sfx('blip');
      if (goals.length === 1) return { find: goals[0] };
      const j = await menu(goals.map((id) => `找${callName(id)}`), { x: 204, y: 152, w: 180, h: 84, rowH: 30 });
      if (j >= 0) return { find: goals[j] };
    }
  } finally {
    V = null;
  }
}

export function drawRecipes(now) {
  if (!V) return;
  const { list, i, factory } = V, { recipe, missing, spots, goals, ready, found } = list[i];
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);
  box(0, 0, W, H);
  text('配方筆記', 18, 13);
  text(`發現 ${G.recipes.length}/${list.length}`, W - 18, 13, C.soft, FONT, 'right');
  list.forEach((x, k) => { // 一個配方一個點：金色材料齊了、綠色合成過
    const big = k === i ? 2 : 0;
    ctx.fillStyle = x.ready && !x.found ? C.win : x.found ? C.good : k === i ? C.ink : C.line;
    ctx.fillRect(114 + k * 12 - big / 2, 18 - big / 2, 6 + big, 6 + big);
  });

  const middle = (s, x, y, col) => text(s, x, y, col, FONT, 'center');
  const status = (id, x, s, col) => {
    const left = x - (30 + textWidth(s)) / 2;
    elementChip(id, left, 160);
    text(s, left + 30, 161, col);
  };
  [recipe.a, recipe.b].forEach((id, k) => {
    const x = COLS[k], have = !missing.includes(id), spot = spots[id];
    portrait(id, x - 42, 44, 3, { lit: have });
    middle(nameIf(id), x, 138);
    status(id, x, have ? `有 ${owned(id)} 隻` : '還缺', have ? C.good : C.hpR);
    if (!spot) return;
    middle(spot.place, x, 183, C.soft);
    middle(spot.spot, x, 202, C.soft);
  });
  portrait(recipe.to, COLS[2] - 42, 44, 3, { known: found });
  middle(found ? HUMANS[recipe.to].name : '？？？', COLS[2], 138);
  status(recipe.to, COLS[2], found ? '合成過' : '沒看過', found ? C.good : C.soft);
  text('＋', 131, 70, C.ink, BIG, 'center');
  text('＝', 253, 70, C.ink, BIG, 'center');
  if (Math.floor(now / 450) % 3) for (const [x, d] of [[12, -1], [W - 12, 1]]) { // 可以左右翻
    ctx.fillStyle = C.ink;
    ctx.beginPath(); ctx.moveTo(x + d * 3, 86); ctx.lineTo(x - d * 4, 79); ctx.lineTo(x - d * 4, 93); ctx.fill();
  }

  ctx.fillStyle = C.line;
  ctx.fillRect(16, 226, W - 32, 2);
  text(recipe.hint, 18, 233, C.soft);
  const first = spots[missing[0]];
  const [s, col] = ready ? [`★ 材料齊了！${factory ? 'A 開始合成' : '去合成工廠就能合成'}`, C.win]
    : goals.length ? [goals.length > 1 ? 'A 用雷達找其中一隻' : 'A 用雷達找牠', C.radar] : [`${first.place}：${first.locked}`, C.ink];
  text(s, 18, 256, col);
  text('B 返回', W - 18, 256, C.soft, FONT, 'right');
  drawMenu();
}

// ───────── 能力畫面的「進化」頁 ─────────
let evolve = null; // 地點只查一次：{ ind, list }

export function drawEvolve(ind) {
  if (evolve?.ind !== ind) evolve = { ind, list: recipesOf(ind.species).map((x) => ({ ...x, spot: locate(x.partner) })) };
  const { list } = evolve;
  text(list.length > 1 ? '合成時餵牠其中一隻，就會進化：' : list.length ? '合成時餵牠這一隻，就會進化：' : '牠沒有進化的配方。', 18, 13);
  if (!list.length) text('拿去當材料，可以讓別的人類變強。', 18, 38, C.soft);
  list.forEach(({ recipe, partner, spot }, k) => {
    const y = 44 + k * 108, X = 250, n = owned(partner), found = G.recipes.includes(recipe.id);
    text('＋', 26, y + 34, C.ink, FONT, 'center');
    portrait(partner, 42, y, 3, { lit: n > 0 });
    text('＝', 142, y + 34, C.ink, FONT, 'center');
    portrait(recipe.to, 156, y, 3, { known: found });
    text(nameIf(partner), X, y);
    elementChip(partner, X, y + 21);
    text(n ? `有 ${n} 隻` : '還缺', X + 30, y + 22, n ? C.good : C.hpR);
    text(n ? '★ 材料齊了！' : spot.place, X, y + 44, n ? C.win : C.soft);
    text(n ? '去合成吧' : spot.spot, X, y + 64, C.soft);
  });
}
/** 打開能力畫面時重查一次 */
export const resetEvolve = () => { evolve = null; };
