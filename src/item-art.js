// 道具的小圖：art/items/items.png，一排 6 個，一個 64×64，靠下置中（Gemini 原圖 → scripts/process-items.py）。
// 還沒載到圖就畫一個有第一個字的圓章代替。
import { ctx, C, FONT, text } from './ui.js';
import { ITEMS } from './data/items.js';
import { loadImage } from './images.js';

/** 圖上的順序，要跟 process-items.py 一樣 */
export const ITEM_ART = ['BALL', 'GLUE_BALL', 'GOLD_BALL', 'GOD_BALL', 'GOD_CRACK', 'ESSENCE', 'ESSENCE_BIG', 'REVIVE', 'ENERGY', 'WAKE', 'ATK_PILL', 'DEF_PILL',
  'ACC_PILL', 'REPEL', 'REPEL_BIG', 'QUEUE_ROPE', 'WIFI_BOX', 'BOGO', 'PREMIUM', 'FEED',
  'CLUE_VOLCANO', 'CLUE_POSEIDON', 'CLUE_NUWA', 'CLUE_ZHUGE']; // 最後四個是唐先生留下的線索（data/gods.js）
const SIZE = 64, COLS = 6;
let sheet = null;
export const loadItems = async () => { sheet = await loadImage('art/items/items.png'); };

const COL = { ball: '#f0648c', broken: '#7a7488', heal: '#c8873a', revive: '#d8564a', pp: '#3c8ad0', cure: '#48a878', stage: '#8a5cc0', repel: '#5a8a4a', queue: '#b8763a', lure: '#3c70c8', bogo: '#d09a10', level: '#a8743a', boost: '#c0508a' };

/** 畫一個道具，(x, y) 是中心，size 是多大 */
export function drawItem(id, x, y, size = 64) {
  const i = ITEM_ART.indexOf(id), it = ITEMS[id];
  if (sheet && i >= 0) {
    ctx.save();
    ctx.imageSmoothingEnabled = size % SIZE !== 0;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(sheet, (i % COLS) * SIZE, Math.floor(i / COLS) * SIZE, SIZE, SIZE, Math.round(x - size / 2), Math.round(y - size / 2), size, size);
    ctx.restore();
    return;
  }
  ctx.beginPath(); ctx.arc(x, y, size * 0.4, 0, Math.PI * 2);
  ctx.fillStyle = COL[it?.kind] ?? '#8a7a5c'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = C.ink; ctx.stroke();
  text((it?.name ?? id)[0], x, y - 8, '#ffffff', FONT, 'center');
}
