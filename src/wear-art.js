// 把衣服疊到牲畜身上。圖在 art/wear/（正面、戰鬥背面、走路三張），每一塊放哪裡在 data/wear-atlas.js。
// 每次要畫的時候才疊，不存起來：手機記憶體不夠時，存在畫布上的圖會被清空，牲畜就不見了。
import { getSprite } from './sprites.js';
import { loadImage } from './images.js';
import { ATLAS } from './data/wear-atlas.js';

/** 疊好的畫布比原圖（112×112）大一圈：左右和上面各多 40 點，放帽子和旗子 */
export const PAD = 40, DW = 112 + PAD * 2, DH = 112 + PAD;
const sheets = {};
/** 在背景載入；還沒載到之前先不穿 */
export function loadWear() {
  for (const n of ['front', 'back', 'walk']) loadImage(`art/wear/${n}.webp`).then((im) => { if (im) sheets[n] = im; });
}
export const wearReady = () => Object.keys(sheets).length === 3;

const make = () => { const c = document.createElement('canvas'); c.width = DW; c.height = DH; return c; };
let cv = null, tint = null;

/** 穿好衣服的樣子（一張 DW×DH 的畫布，馬上要用掉，下一次會重畫）。col：整個塗成同一色（出場的白影）。不能穿就回傳 null */
export function dressed(id, look, col = null) {
  const base = id.replace(/@[LR]$/, ''), at = ATLAS[base];
  const sheet = sheets[base.endsWith('_BACK') ? 'back' : base.includes('_') ? 'walk' : 'front'];
  if (!at || !sheet) return null;
  const g = (cv ??= make()).getContext('2d');
  const put = (k, part) => { const r = at[k]?.[part]; if (r) g.drawImage(sheet, r[0], r[1], r[2], r[3], r[4], r[5], r[2], r[3]); };
  g.globalCompositeOperation = 'source-over';
  g.clearRect(0, 0, DW, DH);
  g.drawImage(getSprite(id), PAD, PAD, 112, 112);
  g.globalCompositeOperation = 'destination-out'; // 被衣服、帽子蓋住的地方先消掉
  put(look.body, 'bodyx'); put(look.hat, 'hatx');
  g.globalCompositeOperation = 'source-over';
  put(look.body, 'body'); put(look.acc, 'acc'); put(look.hat, 'hat');
  g.globalCompositeOperation = 'destination-over'; // 插在背後的旗子
  put(look.acc, 'back');
  g.globalCompositeOperation = 'source-over';
  if (!col) return cv;
  const t = (tint ??= make()).getContext('2d');
  t.globalCompositeOperation = 'source-over';
  t.clearRect(0, 0, DW, DH);
  t.drawImage(cv, 0, 0);
  t.globalCompositeOperation = 'source-in';
  t.fillStyle = col;
  t.fillRect(0, 0, DW, DH);
  return tint;
}

/** 帽子比頭頂高出多少（原圖的點數），戰鬥時要讓開資訊框 */
export function hatOver(id, look) {
  const r = look?.hat && wearReady() ? ATLAS[id]?.[look.hat]?.hat : null;
  return r ? Math.max(0, PAD - r[5]) : 0;
}
