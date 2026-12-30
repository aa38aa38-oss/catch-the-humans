// 衣櫃：左邊是牠本人，右邊四列（整套、帽子、衣服、配件）。▲▼ 選列，◀▶ 馬上換，A 或 B 穿好離開。
// 拿到新衣服的畫面（giftScreen）也在這裡。文字在 data/wear.js，規則在 wear.js，衣服怎麼疊在 wear-art.js。
import { W, H, ctx, C, FONT, box, text, hot, sfx, waitKey, clearText, show, say, menu, sprite, wrap, textWidth, drawText, drawMenu } from './ui.js';
import { jingle } from './music.js';
import { battleBg } from './scenes.js';
import { nameOf } from './individual.js';
import { SLOTS, SLOT_NAMES, PIECES, wearOf } from './data/wear.js';
import { choices, myWear, nextWear, putOn, putSet, setOf } from './wear.js';

const LW = 172, ROWS = ['set', ...SLOTS], NAMES = { set: '整套', ...SLOT_NAMES }, NONE = { set: '都不穿', hat: '不戴', body: '不穿', acc: '不帶' };
const TOP = 38, RH = 37;
let V = null; // { ind, row, hop 剛換好的時間, gift 拿到的新衣服 }

const wornIn = (row) => (row === 'set' ? setOf(V.ind) : V.ind.wear?.[row] ?? null);
const labelOf = (row, id) => (id === null ? NONE[row] : id === 'MIX' ? '自己配' : row === 'set' ? wearOf(id).set : wearOf(id)[row][0]);

/** 下面那一框：這件的說明；整套那一列順便說下一套怎麼拿 */
function info(row, id) {
  if (row !== 'set') return [id === null ? `${NAMES[row]}先收著。` : wearOf(id)[row][1], id && wearOf(id).set && `「${wearOf(id).set}」的${NAMES[row]}`];
  const next = nextWear();
  return [id === null ? '什麼都沒穿。買家以前比較喜歡這樣。' : id === 'MIX' ? '自己配的，全世界只有這一隻。' : `怎麼來的：${wearOf(id).from}`,
    null, next ? `下一套：${next.from}` : '全部的衣服都到齊了！'];
}

export function drawWear(now) {
  if (!V) return;
  if (V.gift) return drawGift(now);
  const { ind } = V, bg = battleBg('RANCH');
  ctx.fillStyle = C.grass; ctx.fillRect(0, 0, W, H);
  if (bg) ctx.drawImage(bg, 100, 0, LW, 192, 0, 0, LW, 192);
  const t = (now - V.hop) / 220, hop = t < 1 ? Math.sin(t * Math.PI) * 7 : 0, x = LW / 2 - 2;
  ctx.fillStyle = `rgba(24,20,32,${0.3 - hop * 0.012})`;
  ctx.beginPath(); ctx.ellipse(x, 181, 46 - hop, 8, 0, 0, Math.PI * 2); ctx.fill();
  sprite(ind.species, x - 56, 72 - hop, 4, { wear: ind.wear ?? null });

  box(LW, 0, W - LW, 192);
  text(`${nameOf(ind)}的衣櫃`, LW + 14, 13);
  text(`${myWear().reduce((n, w) => n + SLOTS.filter((s) => w[s]).length, 0)}/${PIECES}`, W - 14, 13, C.soft, FONT, 'right');
  ROWS.forEach((row, i) => {
    const y = TOP + i * RH, on = i === V.row, id = wornIn(row), l = LW + 10, w = W - LW - 20, mid = l + 38 + (w - 38) / 2;
    ctx.fillStyle = on ? '#ffe2ea' : '#efece0';
    ctx.beginPath(); ctx.roundRect(l, y, w, RH - 4, 6); ctx.fill();
    if (on) { ctx.strokeStyle = C.ball; ctx.lineWidth = 2; ctx.stroke(); }
    text(NAMES[row], l + 7, y + 8, on ? C.ball : C.soft);
    text(labelOf(row, id), mid, y + 8, id === null ? C.soft : C.ink, FONT, 'center');
    text('◀', l + 42, y + 8, on ? C.ball : C.line);
    text('▶', l + w - 22, y + 8, on ? C.ball : C.line);
    hot(l, y, mid - l, RH - 4, `WEAR${i}L`); // 手指點左半邊換上一件，右半邊換下一件
    hot(mid, y, l + w - mid, RH - 4, `WEAR${i}R`);
  });

  const row = ROWS[V.row], id = wornIn(row), [line, from, tip] = info(row, id);
  box(0, 192, W, 96);
  text(labelOf(row, id), 18, 206);
  if (from) text(from, 26 + textWidth(labelOf(row, id)), 206, C.soft);
  text('A 穿好了', W - 18, 206, C.soft, FONT, 'right');
  wrap(line, W - 36).slice(0, 2).forEach((s, i) => text(s, 18, 232 + i * 24));
  if (tip) text(tip, 18, 256, C.soft);
}

const TAPS = ROWS.flatMap((_, i) => [`WEAR${i}L`, `WEAR${i}R`]);
/** 幫 ind 換衣服，按 A 或 B 才會結束。scene 由呼叫的人切換 */
export async function wearScreen(ind) {
  clearText();
  V = { ind, row: 0, hop: -999 };
  for (;;) {
    let k = await waitKey(['UP', 'DOWN', 'LEFT', 'RIGHT', 'A', 'B', ...TAPS]);
    if (k === 'A' || k === 'B') break;
    if (k.startsWith('WEAR')) { V.row = Number(k[4]); k = k[5] === 'L' ? 'LEFT' : 'RIGHT'; }
    if (k === 'UP' || k === 'DOWN') { V.row = (V.row + (k === 'UP' ? ROWS.length - 1 : 1)) % ROWS.length; sfx('move'); continue; }
    const row = ROWS[V.row], list = choices(row), n = list.length, step = k === 'LEFT' ? -1 : 1, at = list.indexOf(wornIn(row));
    const to = list[at < 0 ? (step > 0 ? 1 % n : n - 1) : (at + step + n) % n]; // 混搭的時候：從第一套或最後一套開始
    if (row === 'set') putSet(ind, to); else putOn(ind, row, to);
    V.hop = performance.now();
    sfx(to === null ? 'move' : 'swish');
  }
  sfx('blip');
  V = null;
}

/** 新衣服：後面一圈光，牠穿著站在中間；一次拿到好幾套就輪流穿給你看 */
function drawGift(now) {
  const t = Math.max(0, now - V.t0) / 1000, k = Math.min(1, t / 0.45), n = V.gift.length, look = V.gift[Math.floor(t / 1.1) % n].id;
  const bg = battleBg(V.map);
  ctx.fillStyle = C.night; ctx.fillRect(0, 0, W, H);
  if (bg) ctx.drawImage(bg, 0, 0, W, 192);
  ctx.fillStyle = `rgba(16,12,28,${0.66 * k})`; ctx.fillRect(0, 0, W, 192);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, W, 192); ctx.clip();
  ctx.translate(V.x, 118);
  ctx.fillStyle = `rgba(255,226,120,${0.26 * k})`;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + t * 0.35;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 320, Math.sin(a) * 320); ctx.lineTo(Math.cos(a + 0.24) * 320, Math.sin(a + 0.24) * 320); ctx.fill();
  }
  const hop = Math.max(0, Math.sin(Math.min(1, (t % 1.1) / 0.24) * Math.PI)) * (n > 1 || t < 0.3 ? 8 : 0);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(0, 60, 48, 8, 0, 0, Math.PI * 2); ctx.fill();
  sprite(V.ind.species, -56, -50 - hop, 4, { wear: Object.fromEntries(SLOTS.map((s) => [s, look])), white: Math.max(0, 1 - t / 0.5) });
  ctx.restore();
  box(0, 192, W, 96);
  drawText();
  drawMenu();
}

/** 拿到新衣服 got（data/wear.js 的資料）。回傳 true：想馬上去衣櫃看看 */
export async function giftScreen(ind, got, map) {
  clearText();
  const one = got.length === 1 && got[0];
  V = { ind, gift: got, map, t0: performance.now(), hop: -999, x: W / 2 };
  jingle('badge');
  if (one) await say(one.gift);
  else await say(`★ 打贏過的對手，把衣服都送來了！\n一次拿到 ${got.length} 套，全部收進衣櫃。`);
  show(one ? `★ 新衣服「${one.set}」！\n${SLOTS.map((s) => one[s][0]).join('、')}。` : '全部都可以混著穿。\n要現在去換嗎？');
  V.x = 120; // 讓開選單
  const i = await menu(one ? ['現在穿上', '先收起來'] : ['去換衣服', '等一下再說'], { x: 232, y: 100, w: 144, h: 86, rowH: 32 }, { guard: 250 });
  if (i === 0 && one) { putSet(ind, one.id); sfx('swish'); }
  clearText();
  V = null;
  return i === 0 && !one;
}
