// 存檔畫面：一共 5 格，每格顯示主角、等級、徽章、抓了幾種人類、錢、上次玩的時間。規則在 src/save.js。
import { W, H, ctx, C, FONT, box, text, chip, hot, sprite, sfx, waitKey, clearText, show, say, menu } from './ui.js';
import { SLOTS, slotInfo, currentSlot, copySlot, removeSlot, freeSlot } from './save.js';
import { ANIMALS } from './data/index.js';
import { BADGES } from './data/badges.js';

const TITLE = { load: '選一個存檔', new: '新遊戲要存在哪一格？', save: '要存在哪一格？', import: '匯入的進度要放哪一格？' };
const ROW = 46, TOP = 34;
let S = null; // { mode, i, info }

const refresh = () => { S.info = Array.from({ length: SLOTS }, (_, k) => slotInfo(k + 1)); };
const TAPS = Array.from({ length: SLOTS }, (_, k) => `ROW${k}`); // 直接點某一格
const CONFIRM = { x: 208, y: 100, w: 176, h: 88, rowH: 30 };

/**
 * 選存檔格。mode：'load' 讀取（可以複製、刪除）、'new' 新遊戲、'save' 另存一份、'import' 匯入。
 * 回傳選了第幾格；按 B 回傳 0。選到有進度的格子（不是讀取）會先問要不要蓋掉
 */
export async function slotScreen(mode) {
  S = { mode, i: 0, info: [] };
  refresh();
  const free = freeSlot();
  S.i = (mode === 'load' || mode === 'save' ? currentSlot() : free || 1) - 1;
  clearText();
  for (;;) {
    let k = await waitKey(['UP', 'DOWN', 'A', 'B', ...TAPS]);
    if (k === 'B') return 0;
    if (TAPS.includes(k)) { S.i = TAPS.indexOf(k); k = 'A'; }
    if (k !== 'A') { S.i = (S.i + (k === 'UP' ? -1 : 1) + SLOTS) % SLOTS; sfx('move'); continue; }
    const n = S.i + 1, d = S.info[S.i];
    if (mode === 'load') {
      if (!d) { sfx([[200, 0.08]]); continue; }
      sfx('blip');
      show(`第 ${n} 格：${ANIMALS[d.species].name} Lv.${d.level}`);
      const i = await menu(['讀取', '複製一份', '刪除', '返回'], { x: 208, y: 68, w: 176, h: 140, rowH: 30 });
      clearText();
      if (i === 0) return n;
      if (i === 1) {
        const to = freeSlot();
        if (!to) await say('5 格都滿了。先刪掉一格，才能複製。');
        else { copySlot(n, to); refresh(); S.i = to - 1; sfx('ping'); await say(`複製到第 ${to} 格了。`); }
        clearText();
      }
      if (i === 2) {
        show(`真的要刪掉第 ${n} 格嗎？刪掉就救不回來了。`);
        if ((await menu(['先不要', '刪掉'], CONFIRM)) === 1) { removeSlot(n); refresh(); sfx('ping'); }
        clearText();
      }
      continue;
    }
    sfx('blip');
    if (d && !(mode === 'save' && n === currentSlot())) {
      show(`第 ${n} 格已經有進度了，要蓋掉嗎？`);
      const i = await menu(['算了', '蓋掉'], CONFIRM);
      clearText();
      if (i !== 1) continue;
    }
    return n;
  }
}

const two = (v) => String(v).padStart(2, '0');
function when(at) {
  if (!at) return '';
  const d = new Date(at);
  return `${d.getMonth() + 1}/${d.getDate()} ${two(d.getHours())}:${two(d.getMinutes())}`;
}

export function drawSlots() {
  if (!S) return;
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);
  box(0, 0, W, H);
  text(TITLE[S.mode], 18, 14);
  text('A 選擇　B 返回', W - 18, 14, C.soft, FONT, 'right');
  S.info.forEach((d, i) => {
    const y = TOP + i * (ROW + 3), on = i === S.i;
    ctx.fillStyle = on ? '#ffe2ea' : '#efece0';
    ctx.beginPath(); ctx.roundRect(12, y, W - 24, ROW, 6); ctx.fill();
    if (on) { ctx.strokeStyle = C.ball; ctx.lineWidth = 2; ctx.stroke(); }
    hot(12, y, W - 24, ROW, TAPS[i]);
    text(String(i + 1), 28, y + 15, on ? C.ball : C.soft, FONT, 'center');
    if (!d) { text('（空的）', 84, y + 15, C.soft); return; }
    sprite(d.species, 40, y + 3, 40 / 28, { wear: d.wear });
    text(`${ANIMALS[d.species].name} Lv.${d.level}`, 88, y + 6);
    text(when(d.at), W - 22, y + 6, C.soft, FONT, 'right');
    text(d.map, 88, y + 25, C.soft);
    text(`${d.kinds} 種　${d.money} 元`, W - 22, y + 25, C.soft, FONT, 'right');
    BADGES.filter((b) => !b.top || d.badges.includes(b.name)).forEach((b, k) => { // 徽章：有拿到的才上色
      ctx.fillStyle = d.badges.includes(b.name) ? b.color : '#d8d4c4';
      ctx.beginPath(); ctx.arc(197 + k * 13, y + 13, 5, 0, Math.PI * 2); ctx.fill();
    });
    if (S.mode === 'save' && i + 1 === currentSlot()) chip('現在', 40, y + 26, C.hpG);
  });
}
