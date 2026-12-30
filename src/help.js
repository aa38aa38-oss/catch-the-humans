// 說明畫面：招式說明小卡、屬性相剋圖、各種屬性去哪裡找。
import { W, H, ctx, C, ELEMENT_COL, FONT, box, text, chip, wrap, waitKey, sfx, clearText } from './ui.js';
import { ELEMENT_NAMES, beats, fears } from './elements.js';
import { MOVES } from './data/moves.js';
import { describeMove, moveStats, moveMult } from './move-text.js';
import { habitatArt, HABITAT_SIZE } from './scenes.js';
import { G } from './save.js';

/**
 * 一招的說明（三～四行，不含外框）：屬性、威力、命中、PP，下面是白話說明。
 * pp：目前剩幾次（不給就顯示上限）；foe：對方的屬性，給了就多一行「打這個對手有沒有效」；note：[文字, 顏色]，直接指定那一行寫什麼；tight：行距排緊一點（戰鬥畫面用）
 */
export function drawMoveInfo(id, x, y, w, { pp, foe, note, left, tight } = {}) {
  const m = MOVES[id];
  const sx = m.element ? x + chip(ELEMENT_NAMES[m.element], x, y, ELEMENT_COL[m.element]) + 6 : x;
  text(moveStats(id), sx, y + 1);
  text(pp === undefined ? `PP${m.pp}` : `${pp}/${m.pp}`, x + w, y + 1, pp === 0 ? C.hpR : C.soft, FONT, 'right');
  if (left !== undefined) return text(describeMove(id), left, y + 22); // 說明從最左邊寫起，一行放得下 21 個字（battle.test.mjs 會檢查）
  const [d, last] = tight ? [20, 57] : [24, 64];
  wrap(describeMove(id), w).slice(0, 2).forEach((l, i) => text(l, x, y + d + i * 19));
  if (note) text(note[0], x, y + last, note[1]);
  if (note || foe === undefined) return;
  const k = moveMult(id, foe);
  if (k > 1) text('▲ 剋制對方！傷害 ×2', x, y + last, C.hpG);
  else if (k < 1) text('▼ 被對方剋制，傷害 ×0.5', x, y + last, C.hpR);
  else text('水剋火 火剋土 土剋風 風剋水', x, y + last, C.soft);
}

/** 招式名稱旁邊的記號：▲ 剋制對方、▼ 被剋 */
export function drawMark(id, foe, x, y) {
  const k = moveMult(id, foe);
  if (k !== 1) text(k > 1 ? '▲' : '▼', x, y, k > 1 ? C.hpG : C.hpR);
}

// ───────── 屬性相剋（主選單打開）─────────
const ICON = { FIRE: 'drum', EARTH: 'rocks', WIND: 'fan', WATER: 'fountain' };
const PLACES = { WATER: '水池、水灘、溪流', FIRE: '炭火、火桶、熱炒區', EARTH: '工地、碎石、菜園', WIND: '草原、風口、風扇旁' };
let page = 0;

function icon(name, x, y, size, round) {
  const art = habitatArt(name);
  ctx.save();
  ctx.beginPath();
  if (round) ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
  else ctx.roundRect(x, y, size, size, 5);
  ctx.clip();
  ctx.imageSmoothingEnabled = true;
  if (art) ctx.drawImage(art[0], art[1], art[2], HABITAT_SIZE, HABITAT_SIZE, x, y, size, size);
  ctx.restore();
}

function drawWheel(now) {
  text('屬性相剋', 18, 16);
  const cx = 116, cy = 160, R = 74, r = 27;
  const lit = Math.floor(now / 900) % 4; // 輪流亮一個箭頭，看得出方向
  let el = 'FIRE';
  for (let i = 0; i < 4; i++, el = beats(el)) {
    const a = -Math.PI / 2 + (i * Math.PI) / 2; // 上、右、下、左
    const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
    // 指向下一個（被剋的）屬性的箭頭
    const from = a + 0.47, to = a + 1.0;
    ctx.strokeStyle = ctx.fillStyle = ELEMENT_COL[el];
    ctx.globalAlpha = i === lit ? 1 : 0.55;
    ctx.lineWidth = i === lit ? 8 : 6;
    ctx.beginPath(); ctx.arc(cx, cy, R, from, to); ctx.stroke();
    ctx.save();
    ctx.translate(cx + Math.cos(to) * R, cy + Math.sin(to) * R);
    ctx.rotate(to + Math.PI / 2);
    ctx.beginPath(); ctx.moveTo(-1, -11); ctx.lineTo(12, 0); ctx.lineTo(-1, 11); ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;
    icon(ICON[el], x - r, y - r, r * 2, true);
    ctx.strokeStyle = ELEMENT_COL[el]; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    chip(ELEMENT_NAMES[el], x - 12, y + r - 12, ELEMENT_COL[el]);
  }
  text('箭頭指向誰', cx, cy - 18, C.soft, FONT, 'center');
  text('就剋誰', cx, cy + 2, C.soft, FONT, 'center');
  const X = 240;
  text('順著箭頭打', X, 60); text('傷害 ×2', X, 80, C.hpG);
  text('逆著箭頭打', X, 110); text('傷害 ×0.5', X, 130, C.hpR);
  text('其他都是 ×1', X, 160, C.soft);
  text('家畜沒有屬性，', X, 190, C.soft);
  if (G.flags.AWAKE) text('打覺醒的人 ×2', X, 210, C.hpG); else text('不剋人也不怕人', X, 210, C.soft);
}

function drawPlaces() {
  text('去哪裡找？', 18, 16);
  Object.entries(PLACES).forEach(([el, where], i) => {
    const y = 42 + i * 43;
    icon(ICON[el], 18, y, 38, false);
    const w = chip(ELEMENT_NAMES[el], 66, y + 1, ELEMENT_COL[el]);
    text(where, 72 + w, y + 2);
    text(`帶「${ELEMENT_NAMES[fears(el)]}」屬性去打最有利`, 66, y + 21, C.soft);
  });
  icon('capsule', 18, 214, 38, false);
  text('★ 會發光的特殊地點', 66, 216, C.win);
  text('有些人類只在那裡出現', 66, 235, C.soft);
}

/** 兩頁說明，A 下一頁、B 關閉 */
export async function elementHelp() {
  clearText();
  for (page = 0; page < 2; page++) {
    if ((await waitKey(['A', 'B'])) === 'B') return;
    sfx('blip');
  }
}

export function drawHelp(now) {
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);
  box(0, 0, W, H);
  if (page === 0) drawWheel(now); else drawPlaces();
  text(page === 0 ? 'A 去哪裡找　B 關閉' : 'A / B 關閉', W - 18, 260, C.soft, FONT, 'right');
}
