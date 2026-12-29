// 遇敵區的畫法：把 art/tiles/habitats.png 鋪到地圖上，外圍切圓角、描邊，再加會動的小特效。
// 每張地圖用哪一種樣子，寫在地圖資料的 look（W 水、F 火、E 土、V 風、X 特殊地點、5 特殊地點的地標）。
import { habitatArt, drawRegionTile, drawObject, HABITAT_SIZE } from './scenes.js';

const T = 32;
const GROUND = 'WFEVX~';
const OBJECT = { O: 'fountain', P: 'pipe', Q: 'drum', d: 'stove', N: 'rocks', m: 'cement', C: 'fan', 4: 'pinwheel' };
/** 邊框顏色（沒有圖的時候也拿來當底色） */
const EDGE = { W: '#a8e0f0', '~': '#a8e0f0', F: '#e8783c', E: '#a87c48', V: '#d8f0c0', X: '#f4cc48' };
/** 擺設旁邊沒有同類地面時的邊框 */
const NEAR = { O: 'W', P: 'W', Q: 'F', d: 'F', N: 'E', m: 'E', C: 'V', 4: 'V', 5: 'X' };

export const isHabitat = (t) => GROUND.includes(t) || t in NEAR;
/** 這一格算哪一種遇敵區（擺設算旁邊那一種）；不是遇敵區就是 undefined */
const kindOf = (t) => NEAR[t] ?? (GROUND.includes(t) ? t : undefined);

const cache = new Map();
const R = 11; // 外角的圓角

/** 描邊：只畫外圍，圓角跟著轉彎。l、r、u、d 是哪幾邊靠外面 */
function outline(g, { l, r, u, d }, col, w) {
  g.strokeStyle = col; g.lineWidth = w; g.beginPath();
  if (u) { g.moveTo(l ? R : 0, 0); g.lineTo(r ? T - R : T, 0); }
  if (d) { g.moveTo(l ? R : 0, T); g.lineTo(r ? T - R : T, T); }
  if (l) { g.moveTo(0, u ? R : 0); g.lineTo(0, d ? T - R : T); }
  if (r) { g.moveTo(T, u ? R : 0); g.lineTo(T, d ? T - R : T); }
  if (u && l) { g.moveTo(0, R); g.arc(R, R, R, Math.PI, Math.PI * 1.5); }
  if (u && r) { g.moveTo(T - R, 0); g.arc(T - R, R, R, -Math.PI / 2, 0); }
  if (d && r) { g.moveTo(T, T - R); g.arc(T - R, T - R, R, 0, Math.PI / 2); }
  if (d && l) { g.moveTo(R, T); g.arc(R, T - R, R, Math.PI / 2, Math.PI); }
  g.stroke();
}

/** 一格的底圖（32×32，外角是圓的，透出下面的地板） */
function build(m, t, tx, ty) {
  const at = (dx, dy) => m.rows[ty + dy]?.[tx + dx] ?? '#';
  const out = (dx, dy) => kindOf(at(dx, dy)) !== kindOf(t); // 兩種遇敵區靠在一起時，各自描邊
  const l = out(-1, 0), r = out(1, 0), u = out(0, -1), d = out(0, 1);
  const c = document.createElement('canvas');
  c.width = c.height = T;
  const g = c.getContext('2d');
  const corners = [u && l ? R : 0, u && r ? R : 0, d && r ? R : 0, d && l ? R : 0];
  g.beginPath(); g.roundRect(0, 0, T, T, corners); g.clip();
  const edge = EDGE[NEAR[t] ?? t];
  g.fillStyle = edge; g.fillRect(0, 0, T, T);
  const look = m.look?.[t] ?? OBJECT[t], art = habitatArt(look);
  if (look === 'sea') { // 可以游泳的海：跟外面的海同一張圖，調亮一點
    drawRegionTile(g, 'y', 0, 0, T);
    g.fillStyle = 'rgba(96,206,240,0.36)'; g.fillRect(0, 0, T, T);
  }
  if (art) {
    const [img, sx, sy] = art;
    if (GROUND.includes(t) || t === 'O' || t === '5') {
      // 地面用座標決定是哪一角；2×2 的擺設看左邊、上面是不是自己
      const qx = GROUND.includes(t) ? tx % 2 : at(-1, 0) === t ? 1 : 0;
      const qy = GROUND.includes(t) ? ty % 2 : at(0, -1) === t ? 1 : 0;
      g.imageSmoothingEnabled = false;
      g.drawImage(img, sx + qx * T, sy + qy * T, T, T, 0, 0, T, T);
    } else {
      g.imageSmoothingQuality = 'high';
      g.drawImage(img, sx, sy, HABITAT_SIZE, HABITAT_SIZE, 0, 0, T, T);
    }
  }
  outline(g, { l, r, u, d }, 'rgba(24,20,28,0.55)', 9);
  outline(g, { l, r, u, d }, edge, 5);
  return c;
}

/** 整張畫好的地圖：地面已經在圖裡，遇敵區只染一層淡淡的顏色、外圍描邊，再加會動的小特效 */
const TINT = { W: 'rgba(120,206,246,0.24)', '~': 'rgba(120,206,246,0.1)', F: 'rgba(244,112,48,0.2)', E: 'rgba(146,96,44,0.24)', V: 'rgba(196,240,150,0.24)', X: 'rgba(252,212,72,0.22)' };
export function drawZone(ctx, m, t, x, y, tx, ty, now) {
  if (!GROUND.includes(t)) return;
  const key = `${m.name}|${tx}|${ty}|zone`;
  let c = cache.get(key);
  if (c === undefined) {
    const out = (dx, dy) => (m.rows[ty + dy]?.[tx + dx] ?? '#') !== t;
    const s = { l: out(-1, 0), r: out(1, 0), u: out(0, -1), d: out(0, 1) };
    c = null;
    if (s.l || s.r || s.u || s.d) {
      c = document.createElement('canvas');
      c.width = c.height = T;
      const g = c.getContext('2d');
      g.fillStyle = TINT[t];
      g.beginPath(); g.roundRect(0, 0, T, T, [s.u && s.l ? R : 0, s.u && s.r ? R : 0, s.d && s.r ? R : 0, s.d && s.l ? R : 0]); g.fill();
      outline(g, s, 'rgba(24,20,28,0.4)', 6);
      outline(g, s, EDGE[t], 3);
    }
    cache.set(key, c);
  }
  const X = Math.round(x), Y = Math.round(y);
  if (c) ctx.drawImage(c, X, Y);
  else { ctx.fillStyle = TINT[t]; ctx.fillRect(X, Y, T, T); }
  fx(ctx, t, X, Y, now, noise(tx, ty));
}

/** 牲畜專用道：漆成綠色的一條路，靠外面的邊描白線。lane(x, y)：那一格是不是專用道 */
export function drawLane(ctx, lane, x, y, tx, ty) {
  const X = Math.round(x), Y = Math.round(y);
  ctx.fillStyle = 'rgba(46,142,90,0.56)';
  ctx.fillRect(X, Y, T, T);
  ctx.fillStyle = 'rgba(246,250,240,0.8)';
  if (!lane(tx - 1, ty)) ctx.fillRect(X + 1, Y, 2, T);
  if (!lane(tx + 1, ty)) ctx.fillRect(X + T - 3, Y, 2, T);
  if (!lane(tx, ty - 1)) ctx.fillRect(X, Y + 1, T, 2);
  if (!lane(tx, ty + 1)) ctx.fillRect(X, Y + T - 3, T, 2);
}
/** 專用道地上漆的字，一格一個字；直的路段字拉長一點，跟真的路面標線一樣 */
export function drawLaneMark(ctx, font, { flat }, x, y) {
  ctx.save();
  ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(248,252,242,0.82)';
  [...'牲畜專用'].forEach((ch, i) => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.translate(Math.round(x + (flat ? i * T + T / 2 : T)), Math.round(y + (flat ? T : i * T + T / 2)));
    ctx.scale(1.4, flat ? 1.8 : 1.6);
    ctx.fillText(ch, 0, 0);
  });
  ctx.restore();
}

/** 跟著格子位置固定的亂數，小特效才不會每格都一樣、也不會亂跳 */
const noise = (tx, ty) => (k) => { const v = Math.sin((tx + k) * 12.9898 + (ty - k) * 78.233) * 43758.5453; return v - Math.floor(v); };

/** 畫一格遇敵區（或旁邊的擺設）。底下的地板要先畫好 */
export function drawHabitat(ctx, m, t, x, y, tx, ty, now) {
  const key = `${m.name}|${tx}|${ty}|${habitatArt('pool') ? 1 : 0}`;
  let c = cache.get(key);
  if (!c) cache.set(key, (c = build(m, t, tx, ty)));
  const X = Math.round(x), Y = Math.round(y);
  ctx.drawImage(c, X, Y);
  fx(ctx, t, X, Y, now, noise(tx, ty));
}

/** 會動的小特效：水波、火星、塵土、風、星光 */
function fx(ctx, t, x, y, now, h) {
  const beat = (ms) => (now / ms + h(1)) % 1;
  if (t === 'W' || t === '~') {
    const p = beat(2200);
    if (p > 0.6) return;
    const rx = 3 + p * 15;
    ctx.strokeStyle = `rgba(240,252,255,${0.75 - p * 1.2})`; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(x + 11 + h(2) * 10, y + 11 + h(3) * 10, rx, rx * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
  } else if (t === 'F' || t === 'Q' || t === 'd') {
    for (let i = 0; i < 2; i++) {
      const p = (now / 1500 + h(4 + i)) % 1;
      ctx.fillStyle = p < 0.5 ? '#ffe07a' : '#ff8a3c';
      ctx.globalAlpha = 1 - p;
      ctx.fillRect(Math.round(x + 5 + h(6 + i) * 20 + Math.sin(p * 7 + i) * 3), Math.round(y + 26 - p * 26), 2, 2);
    }
    ctx.globalAlpha = 1;
  } else if (t === 'E') {
    const p = beat(3400);
    if (p > 0.3) return;
    ctx.fillStyle = `rgba(240,226,196,${0.5 - p * 1.6})`;
    ctx.beginPath(); ctx.arc(x + 6 + h(2) * 20, y + 22 - p * 20, 2 + p * 14, 0, Math.PI * 2); ctx.fill();
  } else if (t === 'V' || t === 'C') {
    const p = beat(1500);
    const a = Math.sin(p * Math.PI) * 0.75, wx = x - 8 + p * 34, wy = y + 5 + h(2) * 22;
    ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(wx, wy); ctx.quadraticCurveTo(wx + 7, wy - 3, wx + 14, wy); ctx.stroke();
  } else if (t === 'X' || t === '5') {
    const p = beat(1900);
    if (p > 0.5) return;
    star(ctx, x + 6 + h(2) * 20, y + 6 + h(3) * 20, Math.sin(p * Math.PI * 2) * 6, '#fff4b0');
  }
}

/** 四角星 */
export function star(ctx, x, y, r, col) {
  if (r <= 0.3) return;
  ctx.fillStyle = col;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4, k = i % 2 ? r * 0.28 : r;
    ctx.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
  }
  ctx.fill();
}

/** 主角踩在遇敵區裡：腳邊的草、水花 */
export function drawFeet(ctx, m, t, x, y, now, moving) {
  const name = m.look?.[t];
  if (name === 'meadow' || name === 'silvergrass') {
    const col = name === 'meadow' ? ['#3f7a34', '#79b04c'] : ['#a8864c', '#e0c486'];
    for (let i = 0; i < 9; i++) {
      const lean = Math.sin(now / 260 + i) * 1.5;
      ctx.strokeStyle = col[i % 2]; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x + 2 + i * 3.5, y + 32); ctx.lineTo(x + 2 + i * 3.5 + lean, y + 21 + ((i * 5) % 4)); ctx.stroke();
    }
  } else if (t === 'W') {
    const k = moving ? (now / 340) % 1 : (now / 1400) % 1;
    ctx.lineWidth = 2;
    ctx.strokeStyle = `rgba(240,252,255,${0.95 - k * 0.8})`;
    ctx.beginPath(); ctx.ellipse(x + 16, y + 28, 9 + k * 9, 3 + k * 3, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

/** 整張地圖上空飄的東西：lantern 天燈、mist 山上的霧。跟著鏡頭慢一點移動，看起來才有遠近 */
export function drawAir(ctx, kind, camX, camY, w, h, now) {
  const wrap = (v, n) => ((v % n) + n) % n;
  for (let i = 0; i < (kind === 'mist' ? 4 : 6); i++) {
    const r = noise(i * 3 + 1, i + 2), k = 0.5 + r(1) * 0.4;
    if (kind === 'lantern') {
      const x = wrap(r(2) * (w + 80) - camX * k + Math.sin(now / 1700 + i) * 10, w + 80) - 40;
      const y = wrap(r(3) * (h + 90) - camY * k - now * 0.012 * k, h + 90);
      ctx.globalAlpha = 0.9;
      drawObject(ctx, 'lantern', x, y, 0.3 + k * 0.25);
    } else {
      const x = wrap(r(2) * (w + 360) - camX * k + now * 0.009 * k, w + 360) - 180, y = wrap(r(3) * (h + 160) - camY * k, h + 160) - 80;
      const g = ctx.createRadialGradient(x, y, 0, x, y, 150);
      g.addColorStop(0, 'rgba(255,255,255,0.28)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.save(); ctx.translate(0, y * 0.6); ctx.scale(1, 0.4); ctx.fillRect(x - 150, y - 150, 300, 300); ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
}

/** 戰鬥時腳下的地面：把這一區的地面壓扁鋪成一塊橢圓 */
export function drawFloor(ctx, name, cx, cy, rx, ry) {
  const art = habitatArt(name === 'sea' ? 'pool' : name);
  if (!art) return;
  ctx.save();
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.clip();
  const w = 48, h = 24;
  for (let y = -ry; y < ry; y += h) for (let x = -Math.ceil(rx / w) * w; x < rx; x += w)
    ctx.drawImage(art[0], art[1], art[2], HABITAT_SIZE, HABITAT_SIZE, Math.round(cx + x), Math.round(cy + y), w, h);
  const g = ctx.createLinearGradient(0, cy - ry, 0, cy + ry);
  g.addColorStop(0, 'rgba(255,255,255,0.18)'); g.addColorStop(1, 'rgba(0,0,0,0.3)');
  ctx.fillStyle = g; ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
  ctx.restore();
  ctx.strokeStyle = 'rgba(20,18,26,0.6)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
}
