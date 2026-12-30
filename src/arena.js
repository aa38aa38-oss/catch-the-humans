// 戰鬥的場地：文字框以上、兩隻站著打的地方。橫著拿是 192 高的場地放大到貼齊文字框；直著拿時上面多出一大塊，
// 場地就往上長高、人物放得更大，背景換成直式的圖（art/bg/tall/）。
// 場地裡的東西（人物、球、招式特效）座標都從場地左上角算起，一點放大 k 倍；血條、選單不跟著放大。
import { W, VIEW, CLEAR, TALK, ctx } from './ui.js';
import { loadImage } from './images.js';

export const ARENA = { tall: false, k: 1, w: W, h: 192, x: 0, y: 0 };
/** 自己這方在下面，對方在上面。x、y 是 112×112 那張圖的左上角，clip 是腳底的高度 */
export const POS = { top: { x: 260, y: 2, clip: 112 }, bottom: { x: 16, y: 80, clip: 192 } };

/** 每一格畫之前先算一次：手機可能剛剛轉了方向 */
export function layArena() {
  const wide = VIEW.r - VIEW.l, high = TALK.y - CLEAR.t;
  // 兩隻各佔半邊、上下錯開，還要留位置給頭上的帽子
  const k = VIEW.tall ? Math.floor(Math.min(2, wide / 222, high / 246) * 4) / 4 : 1;
  if (k <= 1) { // 左右還有空的話，兩隻各往外站一點，才不會躲在資訊框後面
    const k1 = TALK.y / 192, room = Math.max(0, Math.min(24, -VIEW.l, VIEW.r - W)), w1 = (W + 2 * room) / k1;
    Object.assign(ARENA, { tall: false, k: k1, w: w1, h: 192, x: -room, y: 0 });
    Object.assign(POS.top, { x: Math.round(w1 - 120), y: 2, clip: 112 });
    Object.assign(POS.bottom, { x: 14, y: 80, clip: 192 });
    return;
  }
  const w = wide / k, h = high / k, feet = Math.round(h * 0.57);
  Object.assign(ARENA, { tall: true, k, w, h, x: VIEW.l, y: CLEAR.t });
  Object.assign(POS.top, { x: Math.round(w - 114), y: feet - 110, clip: feet });
  Object.assign(POS.bottom, { x: 4, y: Math.round(h) - 112, clip: h });
}

const pics = {}, coming = {};
/** 直式的戰鬥背景；還沒載到就先回傳 null（用平常那張放大） */
export function tallBg(id) {
  if (!pics[id]) coming[id] ??= loadImage(`art/bg/tall/${id}.webp`).then((img) => { pics[id] = img; if (!img) setTimeout(() => delete coming[id], 5000); });
  return pics[id] ?? null;
}
/** 手機直著拿時，打起來之前先把背景載好 */
export const needTall = (id) => { if (VIEW.tall) tallBg(id); };

/** 直式的背景：從螢幕最上面鋪到文字框，腳下對齊地面 */
export function drawTallBg(id, normal) {
  const img = tallBg(id) ?? normal, w = VIEW.r - VIEW.l, h = TALK.y + 8 - VIEW.t;
  if (!img) return;
  const k = Math.max(w / img.width, h / img.height), sw = w / k, sh = h / k;
  ctx.save();
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, (img.width - sw) / 2, img.height - sh, sw, sh, VIEW.l, VIEW.t, w, h);
  ctx.restore();
}
