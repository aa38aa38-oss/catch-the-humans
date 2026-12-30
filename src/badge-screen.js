// 徽章盒：看拿到的徽章（＝捕人執照），按 A 翻到背面。拿到新徽章的時候也用這裡的大圖。資料在 src/data/badges.js。
import { W, H, VIEW, CLEAR, TALK, ctx, C, BIG, FONT, box, text, chip, hot, sfx, waitKey, clearText, show, textWidth } from './ui.js';
import { G } from './save.js';
import { BADGES } from './data/badges.js';

const SIZE = 144; // 圖檔大小；盒子裡畫一半
const imgs = {};
export function loadBadges() {
  for (const b of BADGES) {
    const im = new Image();
    im.onload = () => { imgs[b.id] = im; };
    im.src = `art/badges/${b.id}.png`;
  }
}

export const hasBadge = (b) => !!G.flags[`BADGE:${b.name}`];
/** 打贏強化過的天王，徽章會升級：0 普通、1 銀框、2 金框 */
export const rankOf = (b) => (G.flags[`GOLD:${b.id}`] ? 2 : G.flags[`SILVER:${b.id}`] ? 1 : 0);
const RANKS = [null, { name: '銀', col: '#dfe6f2', edge: '#8c98b4' }, { name: '金', col: '#ffdf70', edge: '#c08a18' }];
const shown = () => BADGES.filter((b) => !b.top || hasBadge(b));

/** 畫一個徽章，中心在 x, y。k：放大倍率；turn：翻面用，1 正面、0 側面 */
export function drawBadge(b, x, y, k = 0.5, { turn = 1, glow = 0 } = {}) {
  const r = SIZE * k * 0.46, rank = RANKS[rankOf(b)];
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(Math.max(0.04, Math.abs(turn)), 1);
  if (rank) {
    ctx.beginPath(); ctx.arc(0, 0, r + 6 * k + 3, 0, Math.PI * 2);
    ctx.fillStyle = rank.edge; ctx.fill();
    ctx.beginPath(); ctx.arc(0, 0, r + 3 * k + 2, 0, Math.PI * 2);
    ctx.fillStyle = rank.col; ctx.fill();
  }
  if (imgs[b.id]) ctx.drawImage(imgs[b.id], -SIZE * k / 2, -SIZE * k / 2, SIZE * k, SIZE * k);
  else {
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = b.color; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 4 * k + 1; ctx.stroke();
  }
  if (glow > 0) { // 一道光從左掃到右
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.clip();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = '#ffffff';
    const gx = -r * 1.6 + glow * r * 3.2;
    ctx.beginPath(); ctx.moveTo(gx, -r); ctx.lineTo(gx + r * 0.35, -r); ctx.lineTo(gx - r * 0.25, r); ctx.lineTo(gx - r * 0.6, r); ctx.fill();
  }
  ctx.restore();
}

/** 還沒拿到的徽章：凹下去的影子 */
function hollow(x, y, r) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#3a1822'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,200,0.16)'; ctx.lineWidth = 2; ctx.stroke();
  text('？', x, y - 8, '#7c4a58', FONT, 'center');
}

let S = null; // { i, flip 0 正面～1 背面, back }
const at = (i, n) => { // 五個排成上三下二；多了頂樓徽章就上三下三
  const row = i < 3 ? 0 : 1, count = row ? n - 3 : 3, c = row ? i - 3 : i;
  return [W / 2 + (c - (count - 1) / 2) * 112, row ? 140 : 62];
};

export function drawBadges(now) {
  ctx.fillStyle = '#6b4226'; ctx.fillRect(0, 0, W, H);      // 木盒
  ctx.fillStyle = '#8a5a34'; ctx.fillRect(4, 4, W - 8, 188);
  ctx.fillStyle = '#5c1f30'; ctx.fillRect(12, 12, W - 24, 172); // 絨布
  ctx.fillStyle = 'rgba(255,255,255,0.045)';
  for (let y = 12; y < 184; y += 6) for (let x = 12 + (y % 12); x < W - 12; x += 12) ctx.fillRect(x, y, 6, 2);
  if (!S) return;
  const list = shown();
  list.forEach((b, i) => {
    const [x, y] = at(i, list.length), has = hasBadge(b);
    if (i === S.i) {
      ctx.strokeStyle = '#ffe14a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, 41, 0, Math.PI * 2); ctx.stroke();
    }
    if (has) drawBadge(b, x, y, 0.5, { glow: i === S.i && !S.back ? ((now / 1400) % 2) / 1 : 0 }); else hollow(x, y, 33);
    hot(x - 44, y - 40, 88, 80, `BADGE${i}`);
  });
  const b = list[S.i], has = hasBadge(b), rank = RANKS[rankOf(b)];
  box(0, 192, W, 96);
  text(has ? b.name : '？？？', 18, 206);
  if (has && rank) chip(rank.name, 26 + textWidth(b.name), 205, rank.edge);
  text(`捕人執照 ${BADGES.filter((x) => !x.top && hasBadge(x)).length}/5`, W - 18, 206, C.soft, FONT, 'right');
  text(has ? `發照單位：${b.from}` : `打贏${b.from}就拿得到。`, 18, 232, C.soft);
  text(`${has ? 'A 翻面　' : ''}◀▶ 換一個　B 返回`, 18, 258, C.soft);
  if (!S.back && S.flip === 0) return;
  // 背面：一塊刻了字的金屬牌
  const k = Math.max(0.03, S.flip), cw = 268, ch = 132;
  ctx.fillStyle = `rgba(20,8,14,${0.55 * S.flip})`; ctx.fillRect(0, 0, W, 192);
  ctx.save();
  ctx.translate(W / 2, 98); ctx.scale(k, 1);
  ctx.fillStyle = C.ink; ctx.beginPath(); ctx.roundRect(-cw / 2 - 4, -ch / 2 - 4, cw + 8, ch + 8, 16); ctx.fill();
  ctx.fillStyle = rank?.col ?? '#c9ced8'; ctx.beginPath(); ctx.roundRect(-cw / 2, -ch / 2, cw, ch, 13); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(-cw / 2 + 12, -ch / 2 + 6, cw - 24, 3);
  ctx.strokeStyle = b.color; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(-cw / 2 + 8, -ch / 2 + 8, cw - 16, ch - 16, 9); ctx.stroke();
  const lines = b.back.filter((l) => l !== '' || b.back.length > 2);
  lines.forEach((l, i) => {
    const y = -(lines.length * 28) / 2 + i * 28 + 4;
    text(l, 1, y + 1, 'rgba(255,255,255,0.7)', FONT, 'center');
    text(l, 0, y, '#3a4050', FONT, 'center');
  });
  ctx.restore();
}

const flip = async (to) => {
  const from = S.flip, t0 = performance.now();
  await new Promise((done) => {
    const step = (now) => {
      const k = Math.min(1, (now - t0) / 180);
      S.flip = from + (to - from) * k;
      if (k < 1) requestAnimationFrame(step); else done();
    };
    requestAnimationFrame(step);
  });
};

/** 打開徽章盒，按 B 才會結束 */
export async function badgeScreen() {
  const list = shown(), n = list.length;
  S = { i: Math.max(0, list.findLastIndex(hasBadge)), flip: 0, back: false };
  clearText();
  const taps = list.map((_, i) => `BADGE${i}`);
  for (;;) {
    let k = await waitKey(['LEFT', 'RIGHT', 'UP', 'DOWN', 'A', 'B', ...taps]);
    if (S.back) { // 看背面的時候，按什麼都翻回來
      sfx('blip');
      S.back = false;
      await flip(0);
      continue;
    }
    if (k === 'B') break;
    if (taps.includes(k)) { const i = taps.indexOf(k); if (i === S.i) k = 'A'; else { S.i = i; sfx('move'); continue; } }
    if (k === 'A') {
      if (!hasBadge(list[S.i])) { sfx([[200, 0.08]]); continue; }
      sfx('blip');
      S.back = true;
      await flip(1);
      continue;
    }
    if (k === 'LEFT' || k === 'RIGHT') S.i = (S.i + (k === 'LEFT' ? n - 1 : 1)) % n;
    else S.i = S.i < 3 ? Math.min(n - 1, S.i + 3) : S.i - 3;
    sfx('move');
  }
  S = null;
}

// ───────── 拿到新徽章：蓋在畫面上的大圖 ─────────
let WON = null; // { b, t0 }
/** 秀出大徽章；play 做完就收起來 */
export async function showBadge(b, play) {
  WON = { b, t0: performance.now() };
  try { await play(); } finally { WON = null; }
}
export function drawWonBadge(now) {
  if (!WON) return;
  const t = (now - WON.t0) / 1000, k = Math.min(1, t / 0.45), pop = k < 1 ? 1.25 * Math.sin((k * Math.PI) / 1.6) : 1;
  const cy = Math.round((CLEAR.t + TALK.y) / 2), far = Math.hypot(VIEW.r - VIEW.l, TALK.y - VIEW.t) / 2 + 40; // 文字框上面整塊的正中間
  ctx.save();
  ctx.beginPath(); ctx.rect(VIEW.l, VIEW.t, VIEW.r - VIEW.l, TALK.y - VIEW.t); ctx.clip();
  ctx.fillStyle = `rgba(16,12,28,${0.72 * k})`; ctx.fillRect(VIEW.l, VIEW.t, VIEW.r - VIEW.l, TALK.y - VIEW.t);
  ctx.translate(W / 2, cy);
  ctx.fillStyle = `rgba(255,226,120,${0.3 * k})`;
  for (let i = 0; i < 12; i++) { // 後面慢慢轉的光
    const a = (i / 12) * Math.PI * 2 + t * 0.35;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * far, Math.sin(a) * far); ctx.lineTo(Math.cos(a + 0.24) * far, Math.sin(a + 0.24) * far); ctx.fill();
  }
  ctx.restore();
  drawBadge(WON.b, W / 2, cy, pop, { turn: t < 1.1 ? Math.cos((1.1 - t) * 7) : 1, glow: t > 1.1 ? ((t - 1.1) / 1.2) % 2 : 0 });
}
