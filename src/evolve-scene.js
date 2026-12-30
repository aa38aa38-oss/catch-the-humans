// 社會新鮮人變身的動畫：新舊兩個白影交替，越換越快 → 白光一閃。按 A 或 B 直接跳到結果。
import { W, SCENE, inScene, ctx, ELEMENT_COL, sprite, chip, starTag, sfx, waiters, talkBox, drawMenu } from './ui.js';
import { HUMANS } from './data/index.js';
import { ELEMENT_NAMES } from './elements.js';
import { SIZE, solid } from './sprites.js';
import { battleBg } from './scenes.js';
import { starsOf } from './stars.js';

const K = 5.4, FEET = 184;
let S = null;

/** 先擺好舞台，等玩家決定要不要讓他去 */
export function stageEvolve(from, to, art) { S = { from, to, art, white: 0, alt: 0, flash: 0, done: 0, rays: 0, skip: false }; }
export const closeEvolve = () => { S = null; };

const part = (ms, fn) => new Promise((res) => {
  const t0 = performance.now();
  const step = () => {
    const k = S.skip ? 1 : Math.min(1, (performance.now() - t0) / ms);
    fn(k);
    if (k < 1) requestAnimationFrame(step); else res();
  };
  step();
});

export async function playEvolve(onReveal) {
  const skip = (k) => { if (k === 'A' || k === 'B') S.skip = true; };
  waiters.add(skip);
  await part(700, (k) => { S.white = S.rays = k; });
  let n = 0;
  await part(2600, (k) => {
    const swaps = Math.floor(18 * k * k);
    if (swaps !== n) { n = swaps; S.alt = n % 2; if (!S.skip) sfx([[320 + n * 60, 0.06]]); }
  });
  await part(180, (k) => (S.flash = k));
  waiters.delete(skip);
  Object.assign(S, { done: 1, white: 0, flash: 1, skip: false });
  onReveal?.();
  await part(600, (k) => { S.flash = 1 - k; S.rays = 1 - k * 0.5; });
}

export function drawEvolveScene(now) {
  if (!S) return;
  const bg = battleBg(S.art), id = S.done ? S.to : S.alt ? S.to : S.from, x = W / 2 - (SIZE * K) / 2, y = FEET - SIZE * K;
 inScene(() => {
  ctx.fillStyle = '#16161c';
  ctx.fillRect(0, 0, W, 192);
  if (bg) { ctx.globalAlpha = 0.45 - 0.25 * S.rays; ctx.drawImage(bg, 0, 0, W, 192); ctx.globalAlpha = 1; }
  // 背後的光芒
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, W, 192); ctx.clip();
  ctx.translate(W / 2, 108);
  ctx.rotate(now / 2600);
  ctx.globalAlpha = 0.34 * S.rays;
  ctx.fillStyle = ELEMENT_COL[HUMANS[S.done ? S.to : S.from].element];
  for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-26, -260); ctx.lineTo(26, -260); ctx.fill(); }
  ctx.restore();
  if (S.white < 1) sprite(id, x, y, K, { smooth: true });
  if (S.white > 0) { ctx.save(); ctx.globalAlpha = S.white; ctx.imageSmoothingEnabled = true; ctx.drawImage(solid(id, '#ffffff'), x, y, SIZE * K, SIZE * K); ctx.restore(); }
  if (S.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${S.flash})`; ctx.fillRect(0, 0, W, 192); }
 });
  if (S.done) { starTag(starsOf(S.to), 12, SCENE.y + 12); chip(ELEMENT_NAMES[HUMANS[S.to].element], 12, SCENE.y + 38, ELEMENT_COL[HUMANS[S.to].element]); }
  talkBox();
  drawMenu();
}
