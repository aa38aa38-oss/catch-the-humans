// 舞台外面的背景：把現在的場景糊成一片鋪滿整支手機，舞台就像浮在上面，不會有一大塊空白。
import { W, H, VIEW, TALK, SCENE, ctx, C } from './ui.js';

const small = new WeakMap();
/** 把圖縮到很小，放大之後就是一片模糊的顏色（iPhone 的畫布不能用 filter: blur） */
function blurred(img) {
  let c = small.get(img);
  if (!c) {
    const shrink = (from, w) => {
      const to = document.createElement('canvas');
      to.width = w; to.height = Math.max(2, Math.round((w * from.height) / from.width));
      const g = to.getContext('2d');
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      g.drawImage(from, 0, 0, to.width, to.height);
      return to;
    };
    c = shrink(shrink(img, 96), 26);
    small.set(img, c);
  }
  return c;
}

/** 一張模糊的圖鋪滿整個畫面，比例不變，多的裁掉 */
export function cover(img) {
  const c = blurred(img), w = VIEW.r - VIEW.l, h = VIEW.b - VIEW.t, k = Math.max(w / c.width, h / c.height);
  ctx.save();
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(c, VIEW.l + (w - c.width * k) / 2, VIEW.t + (h - c.height * k) / 2, c.width * k, c.height * k);
  ctx.restore();
}

let last = null; // 離開地圖時的最後一個畫面
/** 從地圖切到別的畫面時叫一次：把地圖的樣子留下來當背景 */
export function keepWorld() {
  last ??= document.createElement('canvas');
  last.width = ctx.canvas.width; last.height = ctx.canvas.height;
  last.getContext('2d').drawImage(ctx.canvas, 0, 0);
}

/** 橫著拿時的戰鬥背景：從最上面鋪到文字框，左右兩邊（還有上面）鏡射接出去、越外面越暗，按鍵就疊在場地上 */
export function drawWings(bg) {
  const l = VIEW.l, r = VIEW.r, w = (W * TALK.y) / 192, x = (W - w) / 2;
  ctx.fillStyle = '#14141c';
  ctx.fillRect(l, VIEW.t, r - l, VIEW.b - VIEW.t);
  ctx.save();
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  for (const up of VIEW.t < 0 ? [1, -1] : [1]) {
    ctx.save();
    ctx.scale(1, up);
    ctx.drawImage(bg, x, 0, w, TALK.y);
    for (const at of [2 * x, 2 * (x + w)]) { ctx.save(); ctx.translate(at, 0); ctx.scale(-1, 1); ctx.drawImage(bg, x, 0, w, TALK.y); ctx.restore(); }
    ctx.restore();
  }
  ctx.restore();
  if (VIEW.t < 0) {
    const g = ctx.createLinearGradient(0, 0, 0, Math.min(VIEW.t, -40));
    g.addColorStop(0, 'rgba(14,14,20,0)'); g.addColorStop(1, 'rgba(14,14,20,0.6)');
    ctx.fillStyle = g;
    ctx.fillRect(l, VIEW.t, r - l, -VIEW.t);
  }
  for (const [from, to] of [[0, l], [W, r]]) {
    if (from === to) continue;
    const g = ctx.createLinearGradient(from, 0, to, 0);
    g.addColorStop(0, 'rgba(14,14,20,0)'); g.addColorStop(0.4, 'rgba(14,14,20,0.36)'); g.addColorStop(1, 'rgba(14,14,20,0.72)');
    ctx.fillStyle = g;
    ctx.fillRect(Math.min(from, to), VIEW.t, Math.abs(to - from), TALK.y - VIEW.t);
  }
}

/** 畫舞台外面。img：拿這張圖糊成背景；沒給就用剛剛的地圖。plain：整片塗這個顏色就好 */
export function drawBackdrop(img, plain = null) {
  const w = VIEW.r - VIEW.l, h = VIEW.b - VIEW.t;
  if (w <= W && h <= H) return;
  if (plain) { ctx.fillStyle = plain; ctx.fillRect(VIEW.l, VIEW.t, w, h); return; }
  ctx.fillStyle = C.night;
  ctx.fillRect(VIEW.l, VIEW.t, w, h);
  if (img) cover(img);
  else if (last) ctx.drawImage(last, VIEW.l, VIEW.t, w, h);
  ctx.fillStyle = `rgba(12,12,20,${img ? 0.5 : 0.66})`;
  ctx.fillRect(VIEW.l, VIEW.t, w, h);
  // 舞台的框：外面一圈影子
  const l = VIEW.tall ? VIEW.l : -5, r = VIEW.tall ? VIEW.r : W + 5, t = (SCENE.on ? SCENE.y : 0) - 5;
  SCENE.on = false;
  ctx.fillStyle = 'rgba(8,8,14,0.5)';
  ctx.fillRect(l, t, r - l, H + 5 - t);
}
