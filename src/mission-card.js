// 任務卡的畫法：一張紙、幾個格子，集到的那一格蓋上印章（證人的臉）。內容在 data/missions.js，什麼時候跳出來由 main.js 的 seals 決定。
import { MISSIONS } from './data/missions.js';
import { ctx, C, FONT, BIG, ease, text, textWidth } from './ui.js';
import { getSprite } from './sprites.js';
import { sealed } from './missions.js';
import { G } from './save.js';

/** 把角色的圖變成單色的印章：越暗的地方印得越深。#DRINK 是一瓶提神飲料，自己畫 */
const inks = {};
function inkOf(id, col) {
  const key = `${id}|${col}`;
  if (inks[key]) return inks[key];
  const c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = c.height = 112;
  if (id === '#DRINK') drinkOn(g); else g.drawImage(getSprite(id), 0, 0, 112, 112);
  try {
    const d = g.getImageData(0, 0, 112, 112), p = d.data, [r, gg, b] = [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16));
    for (let i = 0; i < p.length; i += 4) {
      const lum = p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11;
      p[i + 3] = p[i + 3] < 90 ? 0 : Math.max(26, Math.min(235, 300 - lum * 1.35));
      p[i] = r; p[i + 1] = gg; p[i + 2] = b;
    }
    g.putImageData(d, 0, 0);
  } catch { /* 用檔案直接開的時候讀不到像素，就蓋原本的圖 */ }
  return (inks[key] = c);
}
function drinkOn(g) {
  g.fillStyle = '#241208'; g.fillRect(46, 6, 20, 12);
  g.fillStyle = '#5a3418'; g.fillRect(49, 18, 14, 18);
  g.beginPath(); g.roundRect(34, 34, 44, 72, 9); g.fill();
  g.fillStyle = '#f0e4c0'; g.fillRect(34, 52, 44, 34);
  g.fillStyle = '#241208'; g.font = '26px sans-serif'; g.textAlign = 'center'; g.fillText('勁', 56, 79);
}

/**
 * 畫一張任務卡，(cx, cy) 是中心。big：蓋章的時候用的大卡，不然是劇情圖卡上的小卡。
 * fresh：正在蓋第幾格；t：從卡片出現到現在幾毫秒（SEAL_AT 的時候章剛好落下）
 */
export const SEAL_AT = 620;
export function drawMission(map, cx, cy, { big = false, fresh = -1, t = 1e9, empty = false } = {}) {
  const m = MISSIONS[map], n = m.steps.length, w = big ? 312 : 196, h = big ? 164 : 116, r = big ? 36 : 25;
  const slide = ease(Math.min(1, t / 260)), hit = t - SEAL_AT, jolt = fresh >= 0 && hit > 0 && hit < 180 ? Math.sin(hit / 11) * 4 * (1 - hit / 180) : 0;
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(cy - (1 - slide) * 150 + jolt));
  ctx.rotate((1 - slide) * -0.12 - 0.012);
  ctx.globalAlpha *= Math.min(1, t / 120);
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath(); ctx.roundRect(-w / 2 + 4, -h / 2 + 6, w, h, 7); ctx.fill();
  ctx.fillStyle = m.paper;
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 7); ctx.fill();
  ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = m.ink; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]);
  ctx.beginPath(); ctx.roundRect(-w / 2 + 7, -h / 2 + 7, w - 14, h - 14, 4); ctx.stroke();
  ctx.setLineDash([]);
  const got = empty ? 0 : sealed(map) - (fresh >= 0 && hit < 0 ? 1 : 0), top = -h / 2;
  if (big) {
    text(m.name, -w / 2 + 18, top + 13, m.ink, BIG);
    text(`${got}/${n}`, w / 2 - 18, top + 13, C.ink, BIG, 'right');
    text(m.sub, 0, h / 2 - 27, C.ink, FONT, 'center');
  } else {
    text(m.name, -w / 2 + 14, top + 13, m.ink);
    text(`${got}/${n}`, w / 2 - 14, top + 13, C.ink, FONT, 'right');
  }
  const gap = (w - 24) / n, y = big ? 6 : 14;
  m.steps.forEach((s, i) => {
    const x = -w / 2 + 12 + gap * (i + 0.5);
    ctx.strokeStyle = 'rgba(44,44,60,0.32)'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    const on = !empty && G.flags[s.id] && (i !== fresh || hit > -140);
    if (!on) { text(String(i + 1), x, y - 10, 'rgba(44,44,60,0.4)', FONT, 'center'); return; }
    const k = i === fresh && hit < 0 ? 1 + (-hit / 140) * 1.7 : 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate([-0.14, 0.09, -0.07][i % 3]);
    ctx.scale(k, k);
    ctx.globalAlpha *= i === fresh && hit < 0 ? 0.55 : 0.92;
    ctx.strokeStyle = m.ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, r - 4, 0, Math.PI * 2); ctx.stroke();
    ctx.save();
    ctx.beginPath(); ctx.arc(0, 0, r - 5, 0, Math.PI * 2); ctx.clip();
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(inkOf(s.who, m.ink), 14, 0, 84, 84, -r + 4, -r + 3, (r - 4) * 2, (r - 4) * 2); // 只取上半身
    ctx.restore();
    const tw = textWidth(s.seal) + 8;
    ctx.fillStyle = m.ink; ctx.fillRect(-tw / 2, r - 17, tw, 19);
    text(s.seal, 0, r - 16, m.paper, FONT, 'center');
    ctx.restore();
    if (i === fresh && hit > 0 && hit < 320) { // 蓋下去的那一圈
      ctx.strokeStyle = m.ink; ctx.globalAlpha *= 1 - hit / 320; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, r + hit / 14, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
    }
  });
  ctx.restore();
}

/** 背包「重要」那一頁的圖：同一張卡縮小一點 */
export function drawMissionIcon(map, x, y) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(0.76, 0.76);
  drawMission(map, 0, 0);
  ctx.restore();
}
