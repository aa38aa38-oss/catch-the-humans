// 合成動畫：材料從水管掉進兩邊的玻璃槽 → 化成屬性色的光點，順著水管流進中間 → 新舊白影交替 → 白光一閃變身。
// 全程自動播放，不用一直按；按 A 或 B 直接跳到結果。背景是 art/bg/SYNTH.png（384×288）。
import { W, H, ctx, C, ELEMENT_COL, GRADE_COL, FONT, BIG, text, textWidth, sprite, chip, sfx, waiters, waitKey, clearText } from './ui.js';
import { HUMANS, gradeOf } from './data/index.js';
import { ELEMENT_NAMES } from './elements.js';
import { SIZE, getSprite } from './sprites.js';
import { battleBg } from './scenes.js';
import { star } from './habitat.js';

const TANK = { x: 192, feet: 222, scale: 3, glass: [148, 124, 87, 101] };
const SIDE = [{ x: 71.5, glass: [51, 156, 41, 77] }, { x: 312.5, glass: [292, 156, 41, 77] }];
const SIDE_FEET = 230, SIDE_SCALE = 1.45;
const PIPE = [[71, 150], [71, 121], [80, 113], [140, 114], [166, 122], [192, 152]]; // 左邊的水管，右邊左右對稱
const pipe = (side) => (side ? PIPE.map(([x, y]) => [W - x, y]) : PIPE);

let S = null;

const clamp = (v) => Math.max(0, Math.min(1, v));
const bounce = (k) => { // 掉下來彈兩下
  if (k < 0.5) return 4 * k * k;
  if (k < 0.8) return 1 - 0.16 * (1 - ((k - 0.65) / 0.15) ** 2);
  return 1 - 0.04 * (1 - ((k - 0.9) / 0.1) ** 2);
};
const pop = (k) => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2; // 衝過頭一點再彈回來
const mix = (a, b, k) => {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const A = p(a), B = p(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join()})`;
};

/** 整隻塗白的剪影 */
const whites = new Map();
function whiteOf(id) {
  if (!whites.has(id)) {
    const img = getSprite(id), c = document.createElement('canvas');
    c.width = img.width; c.height = img.height;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = 'source-in'; g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height);
    whites.set(id, c);
  }
  return whites.get(id);
}

/** 站在 (cx, feet) 的人。white：變白的程度；cut：從頭開始消失到哪裡 */
function figure(id, cx, feet, scale, { white = 0, cut = 0 } = {}) {
  if (cut >= 1) return;
  const s = SIZE * scale, x = cx - s / 2, y = feet - s;
  ctx.save();
  if (cut > 0) { ctx.beginPath(); ctx.rect(x - 6, y + s * cut, s + 12, s * (1 - cut) + 2); ctx.clip(); }
  if (white < 1) sprite(id, x, y, scale);
  if (white > 0) { ctx.globalAlpha = white; ctx.imageSmoothingEnabled = true; ctx.drawImage(whiteOf(id), x, y, s, s); }
  ctx.restore();
}

// ───────── 流程 ─────────
/** 播一段動畫，fn(k) 的 k 從 0 到 1；按了 A／B 就立刻結束 */
const stage = (ms, fn) => new Promise((res) => {
  const t0 = performance.now();
  const step = () => {
    const k = S.skip ? 1 : clamp((performance.now() - t0) / ms);
    fn(k);
    if (k < 1) requestAnimationFrame(step); else res();
  };
  step();
});

/**
 * @param o from / to：合成前後的人類代號；mats：材料代號（1～2 個）；name：合成後的名字；gradeId、boost；
 *          evolved：有沒有進化；fresh：是不是第一次發現的配方；onReveal：變身那一刻要做的事（放短曲）
 */
export async function playSynth(o) {
  S = { ...o, skip: false, in: 0, drop: [0, 0], power: 0, melt: 0, fill: 0, glow: 0, alt: 0, flash: 0, reveal: 0, spin: 0, parts: [], steam: [], stars: [], caption: '', last: performance.now() };
  clearText();
  const onKey = (k) => { if (k === 'A' || k === 'B') S.skip = true; };
  waiters.add(onKey);
  const names = `${o.mats.map((m) => HUMANS[m].name).join('、')}掉進了玻璃槽。`;
  S.caption = textWidth(names) < W - 20 ? names : '材料掉進了玻璃槽。';
  await stage(450, (k) => (S.in = k));
  for (let i = 0; i < o.mats.length; i++) {
    let landed = false;
    await stage(620, (k) => {
      S.drop[i] = k;
      if (k > 0.5 && !landed) { landed = true; if (!S.skip) sfx('drop'); }
    });
  }
  S.caption = '機器轟隆隆地轉了起來……';
  let beat = -1;
  const motor = (k, every) => { const b = Math.floor(k * every); if (b !== beat && !S.skip) { beat = b; sfx('motor'); } };
  await stage(1100, (k) => { S.power = k; motor(k, 5); });
  S.caption = '材料變成了 100% 天然營養補給品。';
  beat = -1;
  await stage(2300, (k) => { S.melt = k; S.fill = clamp((k - 0.35) / 0.6); motor(k, 9); if (k > 0.3 && Math.random() < 0.06 && !S.skip) sfx('bubble'); });
  S.caption = `${HUMANS[o.from].name}一口氣全部喝光……`;
  await stage(2300, (k) => {
    S.glow = k;
    const n = Math.floor(16 * k * k); // 越換越快
    if (n !== S.swaps) { S.swaps = n; S.alt = n % 2; if (!S.skip) sfx([[320 + n * 70, 0.06]]); }
  });
  await stage(200, (k) => (S.flash = k));
  S.reveal = performance.now();
  S.flash = 1;
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 170;
    S.stars.push({ x: W / 2, y: 112, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 4 + Math.random() * 7, life: 0, max: 0.7 + Math.random() * 0.8 });
  }
  sfx('caught');
  o.onReveal?.();
  waiters.delete(onKey);
  S.skip = false;
  await stage(550, (k) => (S.flash = 1 - k));
  S.ready = true;
  await waitKey(['A', 'B']);
  sfx('blip');
  S = null;
}

// ───────── 畫面 ─────────
let gearImg = null;
/** 從背景剪下齒輪來轉。第二顆下半被儀表擋住，用上半轉 180 度補成完整的 */
function gears(bg) {
  if (gearImg) return gearImg;
  const cut = (x, y, r, half) => {
    const c = document.createElement('canvas');
    c.width = c.height = r * 2;
    const g = c.getContext('2d');
    g.beginPath(); g.arc(r, r, r, 0, Math.PI * 2); g.clip();
    g.drawImage(bg, x - r, y - r, r * 2, half ? r : r * 2, 0, 0, r * 2, half ? r : r * 2);
    if (half) { g.translate(r * 2, r * 2); g.rotate(Math.PI); g.drawImage(bg, x - r, y - r, r * 2, r, 0, 0, r * 2, r); }
    return c;
  };
  return (gearImg = [cut(163, 86, 15, false), cut(191, 78, 17, true), cut(219, 91, 9, false)]);
}
function spin(img, x, y, a, bottom = H) {
  const r = img.width / 2;
  ctx.save();
  ctx.beginPath(); ctx.rect(x - r, y - r, r * 2, Math.min(r * 2, bottom - y + r)); ctx.clip();
  ctx.translate(x, y); ctx.rotate(a);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(img, -r, -r);
  ctx.restore();
}

function glowAt(x, y, r, col, a) {
  if (a <= 0) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

/** 折線上第 d 個像素的位置（超過終點回傳 null） */
function along(path, d) {
  for (let i = 1; i < path.length; i++) {
    const [x0, y0] = path[i - 1], [x1, y1] = path[i];
    const len = Math.hypot(x1 - x0, y1 - y0);
    if (d <= len) return [x0 + ((x1 - x0) * d) / len, y0 + ((y1 - y0) * d) / len];
    d -= len;
  }
  return null;
}

function glass([x, y, w, h]) {
  ctx.fillStyle = 'rgba(190,240,225,0.10)'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(x + w * 0.09, y + 6, Math.max(2, w * 0.05), h - 14);
  ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x + w * 0.2, y + 6, Math.max(1, w * 0.025), h - 14);
}

export function drawSynth(now) {
  if (!S) return;
  const dt = Math.min(0.05, (now - S.last) / 1000);
  S.last = now;
  if (S.reveal) return drawReveal(now, dt);
  const bg = battleBg('SYNTH');
  const main = ELEMENT_COL[HUMANS[S.from].element];
  const cols = S.mats.map((m) => ELEMENT_COL[HUMANS[m].element]);
  ctx.fillStyle = '#2a2024';
  ctx.fillRect(0, 0, W, H);
  if (bg) ctx.drawImage(bg, 0, 0); // 先鋪一張不動的，震動時邊緣才不會露出黑邊
  ctx.save();
  const shake = S.power * (0.5 + S.melt * 0.7 + S.glow * 1.2);
  ctx.translate(Math.sin(now / 17) * shake, Math.cos(now / 23) * shake * 0.6);
  if (bg) {
    ctx.drawImage(bg, 0, 0);
    S.spin += dt * S.power * (4 + S.glow * 8);
    const [a, b, c] = gears(bg);
    spin(b, 191, 78, -S.spin * (15 / 17), 83);
    spin(a, 163, 86, S.spin);
    spin(c, 219, 91, -S.spin * 0.5);
  }
  glowAt(217, 56, 46, '#ff4428', S.power * (0.45 + 0.4 * Math.sin(now / 110)));

  // 兩邊的材料：掉下來、發抖、變白、從頭開始化成光點
  S.mats.forEach((id, i) => {
    const t = SIDE[i], drop = S.drop[i];
    if (drop <= 0) return;
    ctx.save();
    ctx.beginPath(); ctx.rect(...t.glass); ctx.clip();
    const cut = clamp((S.melt - 0.3) / 0.6);
    const scare = S.power * (1 - cut) * Math.sin(now / 28 + i) * 1.4;
    figure(id, t.x + scare, SIDE_FEET - (1 - bounce(drop)) * 90, SIDE_SCALE, { white: clamp(S.melt / 0.28), cut });
    ctx.restore();
    if (cut > 0 && cut < 1) {
      const y = SIDE_FEET - SIZE * SIDE_SCALE * (1 - cut);
      for (let n = 0; n < 3; n++) {
        const x = t.x + (Math.random() - 0.5) * 30;
        S.parts.push({ path: [[x, y], ...pipe(i)], d: 0, v: 190 + Math.random() * 120, off: (Math.random() - 0.5) * 6, r: 1.5 + Math.random() * 2, col: Math.random() < 0.3 ? '#ffffff' : cols[i] });
      }
      glowAt(t.x, y, 26, cols[i], 0.8);
    }
  });
  // 水管亮起來
  const flow = clamp((S.melt - 0.32) / 0.15) * (1 - clamp(S.glow / 0.15));
  if (flow > 0) S.mats.forEach((_, i) => {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = flow * (0.35 + 0.15 * Math.sin(now / 70));
    ctx.strokeStyle = cols[i]; ctx.lineWidth = 9; ctx.lineCap = ctx.lineJoin = 'round';
    ctx.beginPath(); pipe(i).slice(1, 5).forEach(([x, y]) => ctx.lineTo(x, y)); ctx.stroke();
    ctx.restore();
  });

  // 中間：液體淹上來，主體在裡面
  const [gx, gy, gw, gh] = TANK.glass;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(gx, gy, gw, gh, 10); ctx.clip();
  const body = S.glow > 0 ? (S.alt ? S.to : S.from) : S.from;
  const pulse = 1 + 0.05 * Math.sin(now / 90) * S.glow;
  figure(body, TANK.x, TANK.feet, TANK.scale * pulse, { white: clamp(S.glow / 0.14) });
  if (S.fill > 0) {
    const top = gy + gh * (1 - S.fill * 0.92);
    const g = ctx.createLinearGradient(0, top, 0, gy + gh);
    g.addColorStop(0, cols[0]); g.addColorStop(1, cols[1] ?? main);
    ctx.globalAlpha = 0.42 * (1 - S.glow * 0.4); ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(gx, gy + gh);
    for (let x = gx; x <= gx + gw; x += 6) ctx.lineTo(x, top + Math.sin(x / 9 + now / 160) * 2);
    ctx.lineTo(gx + gw, gy + gh); ctx.fill();
    ctx.globalAlpha = 0.7; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2;
    for (let i = 0; i < 9; i++) {
      const p = (now / (900 + i * 130) + i * 0.37) % 1, y = gy + gh - p * gh * S.fill * 0.92;
      ctx.beginPath(); ctx.arc(gx + 10 + ((i * 29) % (gw - 20)) + Math.sin(p * 9 + i) * 3, y, 1.5 + (i % 3), 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  glass(TANK.glass);
  ctx.restore();
  SIDE.forEach((t) => glass(t.glass));

  // 光點
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  S.parts = S.parts.filter((p) => {
    p.d += p.v * dt;
    const at = along(p.path, p.d);
    if (!at) return false;
    ctx.fillStyle = p.col;
    ctx.beginPath(); ctx.arc(at[0] + p.off * 0.5, at[1] + p.off, p.r, 0, Math.PI * 2); ctx.fill();
    return true;
  });
  ctx.restore();

  // 蒸氣
  if (S.power > 0 && Math.random() < 0.3 + S.glow * 0.4) {
    const [x, y, vx, vy] = [[126, 202, -26, -14], [258, 202, 26, -14], [168, 16, 6, -8], [155, 12, -6, -8]][Math.floor(Math.random() * 4)];
    S.steam.push({ x, y, vx, vy: vy - Math.random() * 14, r: 3, life: 0 });
  }
  S.steam = S.steam.filter((p) => {
    p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += 11 * dt;
    if (p.life > 1.1) return false;
    ctx.fillStyle = `rgba(236,240,244,${0.4 * (1 - p.life / 1.1)})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    return true;
  });

  // 變身前：四周變暗，光圈往中間縮，中間越來越亮
  if (S.glow > 0) {
    const cy = TANK.feet - 42;
    const g = ctx.createRadialGradient(TANK.x, cy, 40, TANK.x, cy, 230);
    g.addColorStop(0, 'rgba(10,8,20,0)'); g.addColorStop(1, `rgba(10,8,20,${0.8 * S.glow})`);
    ctx.fillStyle = g; ctx.fillRect(-4, -4, W + 8, H + 8);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter'; ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const p = (now / 700 + i / 3) % 1;
      ctx.globalAlpha = S.glow * p * 0.8; ctx.strokeStyle = i % 2 ? '#ffffff' : main;
      ctx.beginPath(); ctx.arc(TANK.x, cy, 130 * (1 - p) + 24, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
    glowAt(TANK.x, cy, 60 + 90 * S.glow, '#ffffff', S.glow * S.glow * 0.75);
  }
  ctx.restore();

  if (S.caption) {
    ctx.fillStyle = 'rgba(16,12,20,0.78)'; ctx.fillRect(0, H - 30, W, 30);
    text(S.caption, W / 2, H - 23, '#f6f4ea', FONT, 'center');
  }
  if (S.in < 1) { ctx.fillStyle = `rgba(0,0,0,${1 - S.in})`; ctx.fillRect(0, 0, W, H); }
  if (S.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${S.flash})`; ctx.fillRect(0, 0, W, H); }
}

/** 描邊的字，在花花的背景上才看得清楚 */
function outlined(s, x, y, col, font, w = 6) {
  ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  ctx.lineJoin = 'round'; ctx.lineWidth = w; ctx.strokeStyle = C.ink;
  ctx.strokeText(s, x, y);
  ctx.textAlign = 'left';
  text(s, x, y, col, font, 'center');
}

/** 結果：旋轉光芒、彈出來的新人類、名字和肉質 */
function drawReveal(now, dt) {
  const el = HUMANS[S.to].element, col = ELEMENT_COL[el], cx = W / 2, cy = 112;
  const age = (performance.now() - S.reveal) / 1000;
  const gold = S.gradeId === 'A5';
  ctx.fillStyle = mix(col, '#140e20', 0.55); ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = gold ? '#e8b830' : mix(col, '#ffffff', 0.12);
  for (let i = 0; i < 12; i++) {
    const a = now / 4200 + (i * Math.PI) / 6;
    ctx.beginPath(); ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * 340, cy + Math.sin(a) * 340);
    ctx.lineTo(cx + Math.cos(a + 0.26) * 340, cy + Math.sin(a + 0.26) * 340); ctx.fill();
  }
  glowAt(cx, cy, 130, mix(col, '#ffffff', 0.6), 0.85);
  const k = clamp(age / 0.5), scale = 5 * Math.max(0.2, pop(k));
  ctx.fillStyle = 'rgba(10,8,16,0.35)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 70, 52 * k, 8 * k, 0, 0, Math.PI * 2); ctx.fill();
  figure(S.to, cx, cy + 70, scale, { white: 1 - clamp((age - 0.15) / 0.5) });
  // 噴出來的星星，之後偶爾閃一下
  S.stars = S.stars.filter((s) => {
    s.life += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 1 - dt * 1.4; s.vy *= 1 - dt * 1.4;
    if (s.life > s.max) return false;
    star(ctx, s.x, s.y, s.r * (1 - s.life / s.max), '#fff2a8');
    return true;
  });
  if (Math.random() < 0.12) S.stars.push({ x: cx + (Math.random() - 0.5) * 230, y: 40 + Math.random() * 130, vx: 0, vy: -8, r: 4 + Math.random() * 4, life: 0, max: 0.8 });

  // 上面的緞帶
  const label = S.fresh ? '★ 發現新配方！★' : S.evolved ? '進化成功！' : '強化成功！';
  const w = textWidth(label) + 40, slide = 1 - (1 - clamp(age / 0.35)) ** 3, y = -34 + 44 * slide;
  const tone = S.fresh ? '#c8860c' : col;
  ctx.fillStyle = mix(tone, '#000000', 0.45);
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(cx + s * (w / 2 - 6), y + 6); ctx.lineTo(cx + s * (w / 2 + 24), y + 6);
    ctx.lineTo(cx + s * (w / 2 + 14), y + 20); ctx.lineTo(cx + s * (w / 2 + 24), y + 34); ctx.lineTo(cx + s * (w / 2 - 6), y + 34); ctx.fill();
  }
  ctx.fillStyle = tone; ctx.fillRect(cx - w / 2, y, w, 28);
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(cx - w / 2, y + 2, w, 2);
  text(label, cx, y + 7, '#ffffff', FONT, 'center');

  // 名字、屬性、肉質、強化
  if (age > 0.35) {
    const rise = (1 - clamp((age - 0.35) / 0.25)) * 14;
    outlined(S.name, cx, 196 + rise, '#ffffff', textWidth(S.name) * 2 < W - 20 ? BIG : FONT, 8);
    const grade = gradeOf(S.gradeId).name, extra = S.boost ? `強化 +${S.boost}` : '';
    ctx.fillStyle = 'rgba(253,252,246,0.94)';
    const wide = 24 + 8 + textWidth(grade) + (extra ? 14 + textWidth(extra) : 0);
    let x = cx - wide / 2;
    ctx.beginPath(); ctx.roundRect(x - 12, 236 + rise, wide + 24, 28, 8); ctx.fill();
    x += chip(ELEMENT_NAMES[el], x, 240 + rise, col) + 8;
    text(grade, x, 242 + rise, GRADE_COL[S.gradeId]);
    if (extra) text(extra, x + textWidth(grade) + 14, 242 + rise, C.ink);
  }
  if (S.ready && Math.floor(now / 450) % 2) outlined('A', W - 18, H - 24, '#ffffff', FONT, 5);
  if (S.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${S.flash})`; ctx.fillRect(0, 0, W, H); }
}
