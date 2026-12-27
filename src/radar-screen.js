// 「接下來抓誰」的兩個畫面，還有能力畫面的「進化」那一頁：
//   雷達（radarScreen）：全部人類的清單。抓到就能合成的、還沒抓過的、離得近的排前面，選一隻就開始找。
//     進化後的人類雷達找不到，標「合」，選了會翻到牠的配方。
//   配方筆記（recipeScreen）：一頁一個配方。缺的那隻畫剪影，寫出屬性和地點，按 A 就用雷達去找（缺的也要合成的話，翻到牠的配方）。
//   進化（drawEvolve）：這隻人類吃掉誰會進化、那一隻在哪裡。
// 這裡只負責看和選，回傳選了什麼。打開雷達、飛過去、合成都是 main.js 的事。
import { W, H, ctx, C, FONT, BIG, UI, ELEMENT_COL, GRADE_COL, box, text, textWidth, chip, cursor, sprite, shadow, wrap, menu, waitKey, sfx, clearText, drawMenu } from './ui.js';
import { SIZE } from './sprites.js';
import { ELEMENT_NAMES } from './elements.js';
import { HUMANS, gradeOf } from './data/index.js';
import { RECIPES, recipeTo } from './data/recipes.js';
import { G, save } from './save.js';
import { nameOf } from './individual.js';
import { hasSkill, isSeen } from './field.js';
import { locate } from './radar.js';
import { habitatsOf } from './data/areas.js';
import { NEWBIE } from './data/careers.js';
import { careerPaths } from './careers.js';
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

/** 排序：正在找的 → 抓到就能合成的、材料齊了的 → 還沒抓過的 → 要用合成的 → 抓過的 → 還去不了的；同一組裡近的在前面，特殊地點的在後面 */
function radarList() {
  const memo = {};
  return Object.keys(HUMANS).filter((id) => habitatsOf(id).length).map((id) => { // 野外遇不到的（神級人類），雷達收不到
    const spot = locate(id, memo), make = recipeTo(id);
    const star = make ? recipeState(make).ready && !G.best[id] : completedBy(id).length > 0;
    return { id, spot, make, star, off: !make && !!spot.locked, rank: id === G.radar ? 0 : !make && spot.locked ? 5 : star ? 1 : G.best[id] ? 4 : make ? 3 : 2 };
  }).sort((a, b) => a.rank - b.rank || a.spot.hops - b.spot.hops || a.spot.special - b.spot.special || HUMANS[a.id].no - HUMANS[b.id].no);
}

/** 選一隻要找的人類，回傳代號（進化後的人類也會回傳，由 main.js 打開牠的配方）；按 B 回傳 null */
export async function radarScreen() {
  clearText();
  try {
    for (let i = 0; ; ) {
      const list = radarList();
      V = { list, index: i, top: V?.top ?? 0 };
      i = await menu(list.map((x) => nameIf(x.id)), { hidden: true }, { start: i });
      if (i < 0) return null;
      const { id, off } = list[i];
      if (id === G.radar) { G.radar = null; save(); i = 0; } // 正在找的再按一次：關掉
      else if (off) sfx('rock');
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
  text(`${list.filter((x) => G.best[x.id]).length}/${list.length}`, LW - 16, 13, C.soft, FONT, 'right');
  list.slice(V.top, V.top + ROWS).forEach((x, k) => {
    const y = 40 + k * ROW;
    if (V.top + k === V.index) cursor(12, y);
    ctx.globalAlpha = x.off ? 0.4 : 1;
    elementChip(x.id, 26, y);
    text(nameIf(x.id), 58, y);
    const [mark, col] = x.id === G.radar ? ['◎', C.radar] : x.star ? ['★', C.win] : G.best[x.id] ? ['✔', C.good] : x.make ? ['合', C.soft] : [];
    if (mark) text(mark, LW - 36, y, col);
    ctx.globalAlpha = 1;
  });
  const bar = ROWS * ROW - 6;
  ctx.fillStyle = C.line; ctx.fillRect(LW - 15, 40, 4, bar);
  ctx.fillStyle = C.ink; ctx.fillRect(LW - 15, 40 + (bar * V.top) / list.length, 4, (bar * ROWS) / list.length);

  const { id, spot, make, star, off } = list[V.index], X = LW + 14, best = G.best[id] && gradeOf(G.best[id]);
  box(LW, 0, W - LW, TOP_H);
  portrait(id, LW + (W - LW) / 2 - 56, 15, 4);
  text(nameIf(id), X, 135);
  text(best ? best.name : '還沒抓', W - 14, 135, best ? GRADE_COL[best.id] : C.soft, FONT, 'right');
  text(make ? '野外很少見' : spot.place, X, 155, C.soft);
  text((spot.special ? '★ ' : '') + spot.spot, X, 175, spot.special ? C.win : C.ink);

  box(LW, TOP_H, W - LW, H - TOP_H);
  const far = spot.hops === 0 ? '就在這張地圖。' : hasSkill('FLY') && isSeen(spot.map) ? '可以直接飛過去。' : `要換 ${spot.hops} 張地圖。`;
  const tip = make ? [star ? '★ 材料齊了！' : '要用合成的。', 'A 看配方'] : id === G.radar ? ['正在找牠。', 'A 關掉雷達'] : off ? wrap(spot.locked, W - LW - 30) : [...(star ? ['★ 抓到就能合成！'] : []), far, 'A 開始找'];
  tip.forEach((l, i) => text(l, X, TOP_H + 12 + i * 21, l[0] === '★' ? C.win : l[0] === 'A' ? C.radar : C.ink));
}

// ───────── 配方筆記 ─────────
const COLS = [70, 192, 314]; // 三格的中心：材料、材料、結果

/** 缺的這一隻怎麼弄到手：spot 去哪裡抓；make 有東西的話，牠自己也要用合成的。stuck：現在還辦不到的原因 */
function wayTo(id, memo) {
  const spot = locate(id, memo), make = recipeTo(id);
  if (!make) return { spot, stuck: spot.locked && `${spot.place}：${spot.locked}` };
  const rest = recipeState(make).missing.map((x) => wayTo(x, memo).stuck);
  return { spot, make, stuck: rest.length && rest.every(Boolean) ? rest[0] : null };
}

/** 排序：材料齊了的 → 只差一隻的 → 兩隻都缺的 → 還去不了的 → 合成過的。缺的還要另外合成，就再往後一點 */
function recipeList() {
  const memo = {};
  return RECIPES.map((r) => {
    const s = recipeState(r), ways = Object.fromEntries(s.missing.map((id) => [id, wayTo(id, memo)]));
    const goals = s.missing.filter((id) => !ways[id].stuck); // 缺的裡面，現在就能去弄到手的
    const more = s.missing.filter((id) => ways[id].make).length / 2;
    return { ...s, ways, goals, rank: s.found ? 9 : s.ready ? 0 : s.missing.length + more + (goals.length ? 0 : 3) };
  }).sort((a, b) => a.rank - b.rank);
}

/** 翻配方。to：直接翻到合成這種人類的那一頁。回傳 { find: 要用雷達找的人類 }、{ synth: 要合成的配方 }（只有在工廠裡），按 B 回傳 null */
export async function recipeScreen({ factory = false, to = null } = {}) {
  clearText();
  const list = recipeList(), page = (id) => list.findIndex((x) => x.recipe.to === id);
  V = { list, i: Math.max(0, page(to)), factory };
  try {
    for (;;) {
      const k = await waitKey(['LEFT', 'RIGHT', 'UP', 'DOWN', 'A', 'B']);
      if (k === 'B') return null;
      if (k !== 'A') {
        V.i = (V.i + (k === 'LEFT' || k === 'UP' ? -1 : 1) + list.length) % list.length;
        sfx('move');
        continue;
      }
      const { recipe, ready, goals, ways } = list[V.i];
      if (ready && factory) { sfx('blip'); return { synth: recipe }; }
      if (ready || !goals.length) { sfx('rock'); continue; }
      sfx('blip');
      const j = goals.length === 1 ? 0 : await menu(goals.map((id) => `${ways[id].make ? '合成' : '找'}${callName(id)}`), { x: 204, y: 152, w: 180, h: 84, rowH: 30 });
      if (j < 0) continue;
      if (!ways[goals[j]].make) return { find: goals[j] };
      V.i = page(goals[j]); // 缺的這隻也要合成：翻到牠的配方
    }
  } finally {
    V = null;
  }
}

export function drawRecipes(now) {
  if (!V) return;
  const { list, i, factory } = V, { recipe, missing, ways, goals, ready, found } = list[i];
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);
  box(0, 0, W, H);
  text('配方筆記', 18, 13);
  text(`發現 ${G.recipes.length}/${list.length}`, W - 18, 13, C.soft, FONT, 'right');
  list.forEach((x, k) => { // 一個配方一個點：金色材料齊了、綠色合成過
    const big = k === i ? 3 : 0;
    ctx.fillStyle = x.ready && !x.found ? C.win : x.found ? C.good : k === i ? C.ink : C.line;
    ctx.fillRect(104 + k * 8 - big / 2, 19 - big / 2, 5 + big, 5 + big);
  });

  const middle = (s, x, y, col) => text(s, x, y, col, FONT, 'center');
  const status = (id, x, s, col) => {
    const left = x - (30 + textWidth(s)) / 2;
    elementChip(id, left, 160);
    text(s, left + 30, 161, col);
  };
  [recipe.a, recipe.b].forEach((id, k) => {
    const x = COLS[k], have = !missing.includes(id), way = ways[id];
    portrait(id, x - 42, 44, 3, { lit: have });
    middle(nameIf(id), x, 138);
    status(id, x, have ? `有 ${owned(id)} 隻` : '還缺', have ? C.good : C.hpR);
    if (!way) return;
    middle(way.make ? '野外很少見' : way.spot.place, x, 183, C.soft);
    middle(way.make ? '先把牠合成出來' : way.spot.spot, x, 202, C.soft);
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
  const [s, col] = ready ? [`★ 材料齊了！${factory ? 'A 開始合成' : '去合成工廠就能合成'}`, C.win]
    : goals.length > 1 ? [goals.some((id) => ways[id].make) ? 'A 選一隻先弄到手' : 'A 用雷達找其中一隻', C.radar]
      : goals.length ? [ways[goals[0]].make ? 'A 看牠的配方' : 'A 用雷達找牠', C.radar] : [ways[missing[0]].stuck, C.ink];
  text(s, 18, 256, col);
  text('B 返回', W - 18, 256, C.soft, FONT, 'right');
  drawMenu();
}

// ───────── 能力畫面的「進化」頁 ─────────
let evolve = null; // 地點只查一次：{ ind, list }

export function drawEvolve(ind) {
  if (evolve?.ind !== ind) evolve = { ind, list: recipesOf(ind.species).map((x) => ({ ...x, spot: locate(x.partner) })) };
  const { list } = evolve;
  text(nameOf(ind), 18, 13);
  text(`Lv.${ind.level}`, W - 18, 13, C.ink, FONT, 'right');
  if (ind.species === NEWBIE) return drawCareers(ind);
  text(list.length > 1 ? '合成時餵牠其中一隻，就會進化：' : list.length ? '合成時餵牠這一隻，就會進化：' : '牠已經進化到最後了。', 18, 34, C.soft);
  if (!list.length) text('再餵同一種或同屬性的人類，還能強化。', 18, 56, C.soft);
  list.forEach(({ recipe, partner, spot }, k) => {
    const y = 62 + k * 100, X = 250, n = owned(partner), found = G.recipes.includes(recipe.id), make = recipeTo(partner);
    text('＋', 26, y + 34, C.ink, FONT, 'center');
    portrait(partner, 42, y, 3, { lit: n > 0 });
    text('＝', 142, y + 34, C.ink, FONT, 'center');
    portrait(recipe.to, 156, y, 3, { known: found });
    text(nameIf(partner), X, y);
    elementChip(partner, X, y + 21);
    text(n ? `有 ${n} 隻` : '還缺', X + 30, y + 22, n ? C.good : C.hpR);
    text(n ? '★ 材料齊了！' : make ? '要先合成牠' : spot.place, X, y + 44, n ? C.win : C.soft);
    text(n ? '去合成吧' : make ? '看配方筆記' : spot.spot, X, y + 64, C.soft);
  });
}
/** 社會新鮮人：四種出路 */
function drawCareers(ind) {
  text('不用合成。帶他過什麼日子，就會變成什麼人：', 18, 34, C.soft);
  careerPaths(ind).forEach(({ id, hint, note }, k) => {
    const y = 60 + k * 47;
    portrait(id, 22, y, 1.36);
    const w = elementChip(id, 76, y - 1);
    text(nameIf(id), 82 + w, y);
    text(note, W - 18, y, C.win, FONT, 'right');
    text(hint, 76, y + 20, C.soft);
  });
}
/** 打開能力畫面時重查一次 */
export const resetEvolve = () => { evolve = null; };
