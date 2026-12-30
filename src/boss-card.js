// 開打前的登場圖卡：警告條、大張人像、名字、弱點和花招。直的、橫的都鋪滿整支手機。
// 人像是 art/boss/代號.webp（scripts/process-boss.py 從原圖切的），沒有的就用地圖上的小圖放大。
// 誰要出圖卡、上面寫什麼由 main.js 的 faceOff 決定。
import { ctx, C, FONT, BIG, VIEW, CLEAR, ELEMENT_COL, ease, sleep, sfx, chip, hot, text, textWidth, waiters, wrap } from './ui.js';
import { ELEMENT_NAMES, fears } from './elements.js';
import { getSprite } from './sprites.js';
import { loadImage } from './images.js';

const faces = {};
/** 先把人像載好（走進那一關就開始載，開打時才不用等） */
export const needFace = async (id) => { if (!(id in faces)) { faces[id] = null; faces[id] = await loadImage(`art/boss/${id}.webp`); } };

/** 底色 [最暗, 主色, 亮色]，跟著屬性走 */
const TONE = {
  FIRE: ['#2a0806', '#c23a1c', '#ffb347'], WATER: ['#061430', '#2a63b8', '#9fe0ff'], EARTH: ['#1e1208', '#8a5628', '#f0c070'],
  WIND: ['#08201a', '#2f8a5c', '#d0ffd8'], none: ['#14141e', '#4a4a66', '#ffe07a'],
};
const REVEAL = 640; // 這之前只看得到黑影
let CARD = null;
const blacks = {};
function black(img, id) {
  if (blacks[id]) return blacks[id];
  const c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = img.width; c.height = img.height;
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'source-in'; g.fillStyle = '#0a060c'; g.fillRect(0, 0, c.width, c.height);
  return (blacks[id] = c);
}
const rnd = (i, k = 1) => { const v = Math.sin(i * 127.1 * k + 311.7) * 43758.5453; return v - Math.floor(v); };

/**
 * 演一次登場圖卡，按 A 或 B 開打；一直不按，過一陣子自己開始。
 * info：{ id 人像代號, seat 頭銜, name, el 屬性或 null, trick?: { name, line }, prize?: 徽章名字 }
 */
export async function bossCard(info) {
  await Promise.race([needFace(info.id), sleep(1500)]);
  CARD = { ...info, t0: performance.now() };
  let go = false;
  const f = (k) => { if ((k === 'A' || k === 'B') && performance.now() - CARD.t0 > 500) go = true; };
  waiters.add(f);
  sfx('rumble');
  try {
    let boom = false;
    while (!go && performance.now() - CARD.t0 < 9000) {
      if (!boom && performance.now() - CARD.t0 > REVEAL) { boom = true; sfx('boom'); sfx('clank'); }
      await sleep(30);
    }
  } finally { waiters.delete(f); }
  sfx('power');
}
export const endBossCard = () => { CARD = null; };

/** 黃黑相間的警告條，字一直往旁邊跑 */
function tape(y, dir, now) {
  const { l, r } = VIEW, word = '警告　BOSS 戰　WARNING　　', w = textWidth(word), run = (now * 0.05) % w;
  ctx.fillStyle = '#f2c230'; ctx.fillRect(l, y, r - l, 26);
  ctx.save();
  ctx.beginPath(); ctx.rect(l, y, r - l, 4); ctx.rect(l, y + 22, r - l, 4); ctx.clip();
  ctx.fillStyle = '#1a1420';
  for (let x = l - 30 + ((dir * now * 0.05) % 20 + 20) % 20; x < r + 30; x += 20) { ctx.beginPath(); ctx.moveTo(x, y + 26); ctx.lineTo(x + 10, y + 26); ctx.lineTo(x + 24, y); ctx.lineTo(x + 14, y); ctx.fill(); }
  ctx.restore();
  for (let x = l - w + (dir > 0 ? run : w - run); x < r; x += w) text(word, x, y + 4, '#1a1420');
}

/** 屬性的碎片：火星往上、氣泡往上、落石往下、風往旁邊、車票亂飛 */
function bits(el, tone, now) {
  const { l, t, r, b } = VIEW, w = r - l, h = b - t;
  for (let i = 0; i < 34; i++) {
    const p = (rnd(i) + (now / 1000) * (0.12 + rnd(i, 2) * 0.22)) % 1, side = rnd(i, 3), size = 2 + rnd(i, 4) * 4;
    ctx.globalAlpha = 0.75 * Math.sin(p * Math.PI);
    ctx.fillStyle = tone[2];
    if (el === 'WIND') { ctx.fillRect(l + p * (w + 120) - 60, t + side * h, 26 + size * 9, 2); continue; }
    const x = l + side * w + Math.sin(now / 500 + i) * 9, y = el === 'EARTH' ? t + p * h : b - p * h;
    if (el === 'WATER') { ctx.strokeStyle = tone[2]; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, size * 1.3, 0, Math.PI * 2); ctx.stroke(); continue; }
    ctx.save(); ctx.translate(x, y); ctx.rotate(now / 400 + i);
    if (el === 'EARTH') { ctx.fillStyle = i % 2 ? tone[1] : tone[2]; ctx.fillRect(-size, -size, size * 2.2, size * 1.8); }
    else if (el === 'FIRE') ctx.fillRect(-size / 2, -size / 2, size, size);
    else ctx.fillRect(-7, -4, 14, 8);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

export function drawBossCard(now) {
  if (!CARD) return;
  const { id, seat, name, el, trick, prize } = CARD, t = now - CARD.t0, tone = TONE[el] ?? TONE.none;
  const { l, t: top, r, b } = VIEW, S = CLEAR, sw = S.r - S.l, sh = S.b - S.t, tall = sh > sw * 1.1;
  const img = faces[id] ?? getSprite(id), shown = t > REVEAL, jolt = shown && t < REVEAL + 260 ? Math.sin(t / 9) * 7 * (1 - (t - REVEAL) / 260) : 0;
  // 人像放哪裡：直的放中間，橫的放右邊
  const room = tall ? sh - 26 * 2 - 176 : sh - 48, wide = tall ? sw * 0.96 : sw * 0.5;
  const k = Math.min(room / img.height, wide / img.width) * (1.02 + Math.min(0.05, Math.max(0, t - REVEAL) / 90000)), iw = img.width * k, ih = img.height * k;
  const cx = tall ? (S.l + S.r) / 2 : S.r - wide / 2 - 4, feet = tall ? S.b - 26 - 150 : S.b - 22;

  ctx.fillStyle = tone[0]; ctx.fillRect(l, top, r - l, b - top);
  const cy = feet - ih * 0.55, g = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(r - l, b - top) * 0.75);
  g.addColorStop(0, tone[1]); g.addColorStop(0.45, tone[1] + '99'); g.addColorStop(1, tone[0] + '00');
  ctx.fillStyle = g; ctx.fillRect(l, top, r - l, b - top);
  ctx.save(); // 背後慢慢轉的光
  ctx.beginPath(); ctx.rect(l, top, r - l, b - top); ctx.clip();
  ctx.translate(cx, cy);
  ctx.globalAlpha = shown ? 0.2 : 0.07; ctx.fillStyle = tone[2];
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2 + now / 5200; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 900, Math.sin(a) * 900); ctx.lineTo(Math.cos(a + 0.2) * 900, Math.sin(a + 0.2) * 900); ctx.fill(); }
  ctx.restore();
  bits(el, tone, now);

  const slide = ease(Math.min(1, t / 300)), x = cx + (1 - slide) * 260 + jolt;
  ctx.save();
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  if (!shown) { ctx.shadowColor = tone[2]; ctx.shadowBlur = 16; }
  ctx.drawImage(shown ? img : black(img, id), x - iw / 2, feet - ih, iw, ih);
  ctx.restore();
  if (shown && t < REVEAL + 220) { ctx.fillStyle = `rgba(255,255,255,${0.9 * (1 - (t - REVEAL) / 220)})`; ctx.fillRect(l, top, r - l, b - top); }

  // 名字：一條斜斜的黑底，從左邊甩進來
  const come = ease(Math.min(1, Math.max(0, (t - REVEAL) / 220))), px = S.l - (1 - come) * 420, py = tall ? feet - 26 : S.t + 34, pw = tall ? r - S.l + 40 : textWidth(name) * 2 + 54;
  if (come > 0) {
    ctx.fillStyle = 'rgba(10,8,14,0.88)';
    ctx.beginPath(); ctx.moveTo(px - 60, py); ctx.lineTo(px + pw, py); ctx.lineTo(px + pw - 22, py + 66); ctx.lineTo(px - 60, py + 66); ctx.fill();
    ctx.fillStyle = tone[2]; ctx.fillRect(px - 60, py + 64, pw + 40, 3);
    text(seat, px + 16, py + 7, tone[2]);
    text(name, px + 16, py + 27, '#ffffff', BIG);
  }
  // 弱點、花招、獎勵
  const show = Math.min(1, Math.max(0, (t - REVEAL - 260) / 240)), iy = py + 76, tw = tall ? sw - 32 : sw * 0.5 + 6;
  if (show > 0) {
    ctx.globalAlpha = show;
    const lines = trick ? wrap(trick.line, tw - 8).slice(0, 2) : [], ih2 = 12 + (el || prize ? 24 : 0) + (trick ? 20 + lines.length * 19 : 0);
    ctx.fillStyle = 'rgba(10,8,14,0.72)'; ctx.beginPath(); ctx.roundRect(S.l + 6, iy, tw + 12, ih2 + 4, 6); ctx.fill();
    let y = iy + 8, xx = S.l + 16;
    if (el) { text('弱點', xx, y, C.line); xx += 38 + chip(ELEMENT_NAMES[fears(el)], xx + 38, y + 1, ELEMENT_COL[fears(el)]) + 14; }
    if (prize) text(`獎勵 ${prize}`, xx, y, '#ffe07a');
    if (el || prize) y += 24;
    if (trick) { text(`花招「${trick.name}」`, S.l + 16, y, tone[2]); lines.forEach((s, i) => text(s, S.l + 16, y + 20 + i * 19, '#f6f4ea')); }
    ctx.globalAlpha = 1;
  }
  tape(S.t, 1, now);
  if (S.t > top) { ctx.fillStyle = '#1a1420'; ctx.fillRect(l, top, r - l, S.t - top); }
  tape(S.b - 26, -1, now);
  if (t > 1500 && Math.floor(now / 450) % 2) { const s = '按 A 開戰'; ctx.fillStyle = '#1a1420'; ctx.fillRect(S.r - textWidth(s) - 26, S.b - 26, textWidth(s) + 26, 26); text(s, S.r - 12, S.b - 22, '#ffe07a', FONT, 'right'); }
  hot(l, top, r - l, b - top, 'A');
}
