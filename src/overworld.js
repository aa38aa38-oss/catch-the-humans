// 地圖畫面：畫格子、走路、傳送、遇敵區提示、遇敵判定。
// 只負責「走」，遇到事情（遇敵、對話、開選單）就回傳一個事件給 main.js 處理。
import { MAPS } from './data/maps/index.js';
import { TILES } from './data/tiles.js';
import { AREAS } from './data/areas.js';
import { ELEMENT_NAMES, fears } from './elements.js';
import { isHabitat, drawHabitat, drawFeet } from './habitat.js';
import { drawAtlasTile, drawRegionTile, roomArt } from './scenes.js';
import { G, save } from './save.js';
import { W, H, ctx, C, ELEMENT_COL, FONT, text, box, chip, sprite, chain, sfx, waiters, heldDir, clearTap, tween, sleep } from './ui.js';
import { hasArt, SIZE } from './sprites.js';

export const TILE = 32; // 一格 32 像素（GB 的 16 像素放大兩倍）
const STEP_MS = 170;
export const ENCOUNTER_RATE = 0.08; // 在遇敵區每走一步遇到人類的機率
const SPECIAL_RATE = 0.12; // 特殊地點比較小，機率高一點
const DIR = { UP: [0, -1], DOWN: [0, 1], LEFT: [-1, 0], RIGHT: [1, 0] };

/** 畫面狀態：px/py 是走路動畫中的像素位置 */
export const OW = { px: 0, py: 0, walking: false, banner: null, fade: 0 };

export const currentMap = () => MAPS[G.pos.map];
const tileAt = (m, x, y) => m.rows[y]?.[x] ?? '#';
/** 訓練家被打敗後會坐到旁邊（sit），讓出走道 */
export const npcPos = (n) => (n.trainer && n.sit && G.flags[n.trainer.id] ? n.sit : n);
const npcAt = (m, x, y) => m.npcs?.find((n) => npcPos(n).x === x && npcPos(n).y === y);

export function passable(m, x, y) {
  const t = TILES[tileAt(m, x, y)];
  return !!t && !t.solid && !npcAt(m, x, y);
}
export const zoneArea = (m, x, y) => m.encounters?.[tileAt(m, x, y)] ?? null;

/** 鏡頭左上角在地圖上的位置：主角固定在畫面中間；整張圖的房間不會拍到圖外面 */
export function camera() {
  const x = OW.px - (W / 2 - TILE), y = OW.py - (H / 2 - TILE);
  if (!roomArt(G.pos.map)) return { x, y };
  const { rows } = currentMap();
  const keep = (v, size, view) => (size <= view ? (size - view) / 2 : Math.max(0, Math.min(size - view, v)));
  return { x: keep(x, rows[0].length * TILE, W), y: keep(y, rows.length * TILE, H) };
}

function syncPixels() {
  OW.px = G.pos.x * TILE;
  OW.py = G.pos.y * TILE;
}

// ───────── 畫格子 ─────────
// 有正式圖塊的格子
const ART_TILE = {
  '"': 'grass', p: 'brick', w: 'wall', '*': 'tree', e: 'door', '.': 'floor', ':': 'checker', '#': 'iwall',
  B: 'counter', '=': 'ticket', n: 'board', '|': 'pillar', g: 'gate', S: 'stairs', b: 'benchf',
};
// 鋪在地板上、上面的東西仍用程式畫的格子
const ON_FLOOR = {
  _: [['#f0c830', 0, 10, 32, 8], ...[2, 8, 14, 20, 26].map((i) => ['#c8a020', i, 12, 3, 3])],
  ',': [4, 12, 20, 28].flatMap((i) => [4, 12, 20, 28].map((j) => ['#9fb2c8', i, j, 3, 3])),
  G: [['#8a8e98', 0, 0, 5, 32], ['#8a8e98', 27, 0, 5, 32], ['#48b860', 12, 10, 8, 12]],
  s: [['#3c5ca8', 3, 4, 26, 22], ['#2c4a8c', 3, 4, 26, 6], ['#f4f4f0', 6, 6, 8, 3]],
};

/** 用圖塊畫；畫不了回傳 false */
function drawArtTile(t, x, y, tx, ty) {
  const m = currentMap();
  if (drawRegionTile(ctx, t, x, y, TILE)) return true;
  let name = ART_TILE[t];
  if (t === 'o') name = tileAt(m, tx, ty - 1) === 'o' ? 'asphalt' : 'road';
  if (t === 'b' && m === MAPS.TPE_PLAZA) name = 'bench';
  if (ON_FLOOR[t]) name = 'floor';
  if (!name || !drawAtlasTile(ctx, name, x, y, TILE)) return false;
  const deco = [...(ON_FLOOR[t] ?? [])];
  if (t === '"') {
    // 草皮和別的地面交界處加石頭路緣，裡面偶爾開幾朵花（位置固定）
    const other = (dx, dy) => tileAt(m, tx + dx, ty + dy) !== '"';
    if (other(0, -1)) deco.push(['#eadfc4', 0, 0, 32, 3], ['#8c7a5c', 0, 3, 32, 1]);
    if (other(0, 1)) deco.push(['#eadfc4', 0, 28, 32, 3], ['#8c7a5c', 0, 31, 32, 1]);
    if (other(-1, 0)) deco.push(['#eadfc4', 0, 0, 3, 32], ['#8c7a5c', 3, 0, 1, 32]);
    if (other(1, 0)) deco.push(['#eadfc4', 29, 0, 3, 32], ['#8c7a5c', 28, 0, 1, 32]);
    const k = (tx * 7 + ty * 13) % 5;
    if (k < 2) for (const [fx, fy] of k ? [[8, 9], [21, 19]] : [[19, 8]]) {
      const petal = k ? '#fff4f0' : '#ffd84c';
      deco.push([petal, fx, fy - 2, 2, 6], [petal, fx - 2, fy, 6, 2], ['#e0662c', fx, fy, 2, 2]);
    }
  }
  for (const [col, dx, dy, w, h] of deco) {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(x) + dx, Math.round(y) + dy, w, h);
  }
  return true;
}

function drawTile(t, x, y, now, tx, ty) {
  const T = TILE;
  const f = (col, dx = 0, dy = 0, w = T, h = T) => { ctx.fillStyle = col; ctx.fillRect(x + dx, y + dy, w, h); };
  switch (t) {
    case '.': f('#e8e2d2'); f('#d8d0bc', 0, T - 2, T, 2); f('#d8d0bc', T - 2, 0, 2, T); break;
    case ':':
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) f((i + j) % 2 ? '#34343e' : '#f2efe6', i * 16, j * 16, 16, 16);
      break;
    case ',':
      f('#dfe6ee');
      for (let i = 4; i < T; i += 8) for (let j = 4; j < T; j += 8) f('#9fb2c8', i, j, 3, 3);
      break;
    case '"':
      f('#8cc060');
      f('#6ea448', 6, 10, 3, 6); f('#6ea448', 9, 8, 3, 8); f('#6ea448', 20, 20, 3, 6); f('#6ea448', 23, 18, 3, 8);
      break;
    case 'p': f('#cf9c84'); f('#b98670', 0, 15, T, 2); f('#b98670', 15, 0, 2, 15); f('#b98670', 7, 17, 2, 15); break;
    case '_': f('#e8e2d2'); f('#f0c830', 0, 10, T, 8); for (let i = 2; i < T; i += 6) f('#c8a020', i, 12, 3, 3); break;
    case 'e': f('#2c3440'); f('#5a7088', 4, 4, 10, 24); f('#5a7088', 18, 4, 10, 24); break;
    case 'G': f('#e8e2d2'); f('#8a8e98', 0, 0, 6, T); f('#8a8e98', T - 6, 0, 6, T); f('#48b860', 12, 10, 8, 12); break;
    case 'S': f('#a8a090'); for (let i = 0; i < T; i += 6) f('#7a7466', 0, i, T, 3); break;
    case '#': f('#4a4e5c'); f('#5c6070', 0, 0, T, 6); break;
    case 'w': f('#c8b896'); f('#9c8a6a', 0, T - 4, T, 4); f('#8aa0b8', 8, 6, 16, 14); break;
    case 'B': f('#c08a50'); f('#8c5c30', 0, T - 8, T, 8); f('#f6f0e0', 6, 6, 20, 10); f('#d84838', 10, 9, 12, 4); break;
    case 'n': f('#202028'); for (let i = 0; i < 3; i++) f(i === 1 ? '#f08a2c' : '#f0c830', 4, 6 + i * 8, 24, 3); break;
    case '=': f('#9aa4b0'); f('#c8e0f0', 4, 4, 24, 16); f('#6a7480', 0, 22, T, 10); break;
    case 'g': f('#e8e2d2'); f('#8a8e98', 2, 2, T - 4, T - 4); f('#d84838', 12, 10, 8, 12); break;
    case '|': f('#e8e2d2'); f('#f8f6f0', 6, 0, 20, T); f('#c8c2b4', 22, 0, 4, T); break;
    case 'b': f('#e8e2d2'); f('#3c70c8', 2, 10, T - 4, 12); f('#24304c', 4, 22, 4, 8); f('#24304c', T - 8, 22, 4, 8); break;
    case '*': f('#cf9c84'); f('#3c7a3c', 2, 0, 28, 24); f('#5aa050', 6, 3, 10, 8); f('#7a5030', 13, 24, 6, 8); break;
    case 'o': f('#5a5c64'); if (ty % 2 === 0) f('#e8e2d2', 4, T - 3, 14, 3); break;
    case 'T': f('#c8ccd4'); f('#e45a32', 0, 18, T, 5); f('#3c4c64', 4, 4, 10, 10); f('#3c4c64', 18, 4, 10, 10); break;
    case 'r': f('#6a6458'); f('#8a8478', 0, 6, T, 3); f('#8a8478', 0, 23, T, 3); for (let i = 2; i < T; i += 10) f('#4a3a2a', i, 4, 5, 24); break;
    case 'f': f('#8cc060'); f('#b08858', 0, 8, T, 4); f('#b08858', 0, 20, T, 4); f('#8c6440', 4, 4, 5, 26); f('#8c6440', 22, 4, 5, 26); break;
    case 'h': f('#9ccc6c'); f('#7cb050', 8, 12, 3, 5); f('#7cb050', 22, 22, 3, 5); break;
    case 'K': f('#9a9a96'); f('#7a5a3a', 0, 6, T, T - 6); f('#5a3e28', 0, T - 6, T, 6); f('#d0d4d8', 8, 9, 14, 7); f('#5a3e28', 22, 11, 7, 3); f('#8a1414', 10, 15, 6, 2); break;
    case 'M': f('#f4f4f0'); f('#46b45c', 0, 0, T, 6); f('#f08a2c', 0, 6, T, 4); f('#c8ccd4', 0, T - 10, T, 10); f('#d84838', 10, 12, 12, 8); break;
    case 'D': f('#c8ccd4'); f('#e45a32', 0, 18, T, 5); f('#3c4c64', 6, 2, 20, 30); f('#9ab0c8', 9, 5, 6, 12); f('#9ab0c8', 17, 5, 6, 12); break;
    case 's': f('#e8e2d2'); f('#3c5ca8', 3, 4, 26, 22); f('#2c4a8c', 3, 4, 26, 6); f('#f4f4f0', 6, 6, 8, 3); break;
    case 'x': case 'q': case 'v': {
      // 水泥地，上面有洗不掉的污漬。用地圖座標算，才不會跟著主角跑
      const hsh = (a) => { const v = Math.sin((tx + a) * 12.9898 + (ty - a) * 78.233) * 43758.5453; return v - Math.floor(v); };
      f(t === 'v' ? '#8a7a6a' : '#9a9a96');
      f(t === 'v' ? '#7a6a5a' : '#8a8a86', 0, T - 2, T, 2);
      if (t === 'v') { f('#c8b070', 4, 20, 10, 3); f('#c8b070', 18, 8, 8, 3); }
      if (hsh(1) < (t === 'v' ? 0.6 : 0.3)) {
        // 一灘乾掉的血，旁邊有拖行的痕跡
        const bx = 2 + hsh(2) * 12, by = 4 + hsh(3) * 14;
        f('#5e1010', bx, by + 2, 16, 8); f('#5e1010', bx + 3, by, 10, 12); f('#8a1818', bx + 4, by + 3, 7, 4);
        if (hsh(7) < 0.5) f('#6a1414', bx + 16, by + 5, 12, 2);
        f('#5e1010', bx + 6, by + 12, 2, 5);
      }
      if (t === 'q') { f('#3a3a40', 4, 10, 24, 12); for (let i = 6; i < 28; i += 5) f('#1e1e24', i, 12, 2, 8); f('#8a1414', 6, 20, 16, 2); }
      break;
    }
    case 'k': f('#9a9a96'); f('#a8804c', 3, 6, 26, 24); f('#7a5a30', 3, 16, 26, 2); break;
    case 'c': f('#9a9a96'); f('#3a3e46', 0, 4, T, 3); f('#3a3e46', 0, 22, T, 3); for (let i = 3; i < T; i += 7) f('#5a606a', i, 0, 3, T); break;
    case 'H':
      f('#9a9a96'); f('#4a4e56', 0, 2, T, 3);
      for (const hx of [6, 20]) { f('#b4bac2', hx, 5, 2, 8); f('#b4bac2', hx - 2, 12, 2, 3); f('#a03a3a', hx - 4, 14, 9, 12); f('#d88a8a', hx - 2, 16, 5, 4); f('#7a1414', hx - 1, 26, 2, 5); }
      break;
    // 四大天王地圖（圖塊沒載到時的暫時版）
    case 'a': f('#56545e'); f('#4a4852', 6, 8, 3, 3); f('#66646e', 20, 22, 3, 3); break;
    case 'A': f('#64545a'); f('#d84838', 6, 8, 6, 4); f('#e8d0a0', 20, 20, 8, 2); break;
    case 'z': f('#a02c2c'); for (let i = 0; i < T; i += 8) f('#f0c830', i, T - 6, 4, 6); break;
    case 'Z': f('#56545e'); f('#c87830', 3, 8, 26, 16); f('#f6f0e0', 6, 4, 20, 6); f('#202028', 6, 24, 6, 6); f('#202028', 20, 24, 6, 6); break;
    case 'j': f('#a8784c'); for (let i = 7; i < T; i += 8) f('#86603c', 0, i, T, 1); break;
    case 'J': f('#a8784c'); for (let i = 2; i < T; i += 7) { f('#3c6868', i, 0, 1, T); f('#3c6868', 0, i, T, 1); } break;
    case 'y': f('#28588c'); f('#5890c0', 4 + (Math.floor(now / 500) % 2) * 4, 10, 10, 2); f('#5890c0', 16, 24, 10, 2); break;
    case 'Y': f('#b84830'); for (let i = 3; i < T; i += 7) f('#8c3424', i, 2, 3, T - 4); break;
    case 'i': f('#d0c0a0'); f('#b8a888', 5, 7, 4, 3); f('#b8a888', 21, 20, 5, 3); break;
    case 'I': f('#d0c0a0'); for (let i = 3; i < T; i += 6) { f('#6e9440', i, 6, 2, 22); f('#8cb050', i + 2, 12, 2, 16); } break;
    case 't': f('#8c8a92'); f('#aaa8b0', 0, 0, T, 5); f('#6c6a74', 8, 8, 3, 20); f('#6c6a74', 22, 4, 3, 14); break;
    case 'R': f('#d0c0a0'); f('#8c8a92', 4, 8, 24, 20); f('#aaa8b0', 8, 5, 14, 8); break;
    case 'u': f('#c8ccd4'); f('#aab0bc', 0, T - 1, T, 1); f('#aab0bc', T - 1, 0, 1, T); break;
    case 'U': f('#c8ccd4'); f('#f6f8fc', 2, 10, 20, 10); f('#f6f8fc', 8, 6, 14, 8); f('#e4e8f0', 14, 20, 16, 8); break;
    case 'l': f('#3c7890'); f('#78b8c8', 3, 3, 11, 26); f('#78b8c8', 18, 3, 11, 26); break;
    case 'L': f('#c8ccd4'); f('#9aa0ac', 3, 5, 26, 22); for (let i = 8; i < 26; i += 4) f('#5a606c', 6, i, 20, 2); break;
    default: f('#000');
  }
}

export function drawWorld(now) {
  const m = currentMap();
  const { x: camX, y: camY } = camera();
  ctx.fillStyle = '#16161c';
  ctx.fillRect(0, 0, W, H);
  const room = roomArt(G.pos.map);
  if (room) ctx.drawImage(room.back, -Math.round(camX), -Math.round(camY));
  else {
    const x0 = Math.floor(camX / TILE), y0 = Math.floor(camY / TILE);
    for (let ty = y0; ty <= y0 + 10; ty++)
      for (let tx = x0; tx <= x0 + Math.ceil(W / TILE); tx++) {
        const t = m.rows[ty]?.[tx];
        if (!t) continue;
        const sx = tx * TILE - camX, sy = ty * TILE - camY;
        const zone = isHabitat(t);
        const g = zone ? m.base?.[t] ?? m.base?.[''] ?? '.' : t; // 遇敵區的圓角下面會露出地板
        if (!drawArtTile(g, sx, sy, tx, ty)) drawTile(g, sx, sy, now, tx, ty);
        if (zone) drawHabitat(ctx, m, t, sx, sy, tx, ty, now);
      }
  }
  if (m.stalls) drawStalls(m.stalls, -Math.round(camX), -Math.round(camY), now);
  if (room?.front) ctx.drawImage(room.front, -Math.round(camX), -Math.round(camY));
  for (const l of m.labels ?? []) {
    const lx = l.x * TILE - camX + TILE / 2, ly = l.y * TILE - camY;
    ctx.font = FONT;
    const w = ctx.measureText(l.text).width + 12;
    ctx.fillStyle = 'rgba(32,32,40,0.85)';
    ctx.fillRect(lx - w / 2, ly - 2, w, 20);
    text(l.text, lx, ly, '#f6f4ea', FONT, 'center');
  }
  for (const n of m.npcs ?? []) {
    const p = npcPos(n);
    sprite(n.sprite, p.x * TILE - camX + 2, p.y * TILE - camY + 2, 1, { flip: n.trainer && p.x > G.pos.x });
  }
  // 主角
  if (OW.walking) OW.lastWalk = now;
  const moving = now - (OW.lastWalk ?? -999) < 60; // 連續走路時，格子之間不要停頓
  const beat = Math.floor(now / 120) % 4;
  const bob = moving && beat % 2 ? -1 : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(OW.px - camX + 16, OW.py - camY + 29, 11, 3, 0, 0, Math.PI * 2); ctx.fill();
  drawWalker(G.animal.species, OW.px - camX, OW.py - camY + bob, G.pos.dir, moving, beat);
  drawFeet(ctx, m, tileAt(m, Math.round(OW.px / TILE), Math.round(OW.py / TILE)), OW.px - camX, OW.py - camY, now, moving);
  // 走進遇敵區的提示：這裡有哪種屬性、派誰去打最有利
  if (OW.banner && now < OW.banner.until) {
    const { spot, element, special } = AREAS[OW.banner.area];
    box(8, 6, W - 16, 52);
    text(special ? `★ ${spot}` : spot, 22, 14, special ? C.win : C.ink);
    if (special) text('有別的地方抓不到的人類！', 22, 34, C.ink);
    else {
      chip(ELEMENT_NAMES[element], W - 54, 14, ELEMENT_COL[element]);
      text(`會遇到${ELEMENT_NAMES[element]}屬性人類，派${ELEMENT_NAMES[fears(element)]}屬性最有利`, 22, 34, C.soft);
    }
  }
  if (OW.fade > 0) {
    ctx.fillStyle = `rgba(0,0,0,${OW.fade})`;
    ctx.fillRect(0, 0, W, H);
  }
}

/** 主角：上＝背面、下＝正面、左右＝側面，走路時換腳 */
function drawWalker(id, x, y, dir, moving, beat) {
  const side = dir === 'LEFT' || dir === 'RIGHT';
  const base = side ? `${id}_SIDE2` : dir === 'UP' ? `${id}_UP` : id;
  if (!hasArt(base)) return sprite(id, x + 2, y + 2, 1, { flip: dir === 'LEFT' }); // 圖沒載到時用原本的
  if (side) {
    const k = id === 'CHICKEN' ? 1.02 : 1.2, w = 28 * k; // 側面比較長，放大一點看起來才一樣大；腳底對齊
    return sprite(moving && beat % 2 === 0 ? `${id}_SIDE1` : base, x + 16 - w / 2, y + 30 - w, k, { flip: dir === 'LEFT' });
  }
  const step = moving && beat % 2 === 0; // 抬腳時身體跟著左右搖一下
  sprite(step ? `${base}@${beat ? 'R' : 'L'}` : base, x + 2 + (step ? (beat ? -1 : 1) : 0), y + 2, 1);
}

// 每間豬欄關人的位置：後面中間、前面左、前面右（dx 離豬欄中心多遠，feet 腳底的高度），鐵鏈釘在後牆的鐵環上
const PEN = { spots: [{ dx: 0, feet: 86 }, { dx: -18, feet: 105 }, { dx: 18, feet: 105 }], ringDx: 17, ringY: 50, scale: 1.2 };

/** 養殖場的豬欄：收服的人類拴著鐵鏈，在原地不安地動來動去。先一間關一隻，再輪流補滿 */
function drawStalls(stalls, ox, oy, now) {
  const size = SIZE * PEN.scale;
  G.humans.slice(0, stalls.length * PEN.spots.length).forEach((ind, i) => {
    const pen = ox + stalls[i % stalls.length];
    const spot = PEN.spots[Math.floor(i / stalls.length)];
    const cx = pen + spot.dx + Math.sin(now / 240 + i * 1.7) * 2, feet = oy + spot.feet;
    // 鐵鏈：從後牆的鐵環垂到人類的脖子
    chain(pen + (spot.dx > 0 ? PEN.ringDx : -PEN.ringDx), oy + PEN.ringY, cx, feet - size * 0.6);
    ctx.fillStyle = 'rgba(50,28,0,0.35)';
    ctx.beginPath(); ctx.ellipse(cx, feet - 1, 11, 3, 0, 0, Math.PI * 2); ctx.fill();
    sprite(ind.species, cx - size / 2, feet - size, PEN.scale);
  });
}

function showZoneBanner(area) {
  OW.banner = { area, until: performance.now() + 2600 };
  sfx('ping');
}

/** 地圖改版後，舊存檔可能站在現在是牆壁的地方：移到最近能站的格子 */
function unstuck() {
  const m = currentMap(), { x, y } = G.pos;
  if (passable(m, x, y)) return;
  let best = null;
  m.rows.forEach((row, ty) => [...row].forEach((_, tx) => {
    const d = Math.abs(tx - x) + Math.abs(ty - y);
    if (passable(m, tx, ty) && (!best || d < best.d)) best = { d, x: tx, y: ty };
  }));
  if (best) { G.pos.x = best.x; G.pos.y = best.y; }
}

async function warpTo(w) {
  await tween(180, (k) => (OW.fade = k));
  G.pos = { map: w.to, x: w.tx, y: w.ty, dir: w.dir ?? G.pos.dir };
  syncPixels();
  OW.banner = null;
  save();
  await tween(180, (k) => (OW.fade = 1 - k));
  OW.fade = 0;
}

/** 走到地圖指定位置（例如全滅回到回復點） */
export function placeAt(pos) {
  G.pos = { ...pos };
  syncPixels();
  OW.banner = null;
}

/** 面前那一格有什麼可以互動的 */
function facing(m) {
  const [dx, dy] = DIR[G.pos.dir];
  const x = G.pos.x + dx, y = G.pos.y + dy;
  const npc = npcAt(m, x, y);
  if (npc) return { kind: 'npc', ...npc };
  const sign = m.signs?.find((s) => s.x === x && s.y === y);
  if (sign) return { kind: 'sign', ...sign };
  return null;
}

/**
 * 在地圖上走，直到發生事情。回傳：
 *   { type: 'encounter', area }   遇到野生人類
 *   { type: 'talk', thing }       跟人或看板互動
 *   { type: 'menu' }              按 B 打開選單
 *   { type: 'notice', text }      提示訊息（例如驅人噴霧用完）
 */
export async function explore() {
  unstuck();
  syncPixels();
  clearTap(); // 選單裡按的方向鍵不要變成走路
  const keys = [];
  const f = (k) => { if (k === 'A' || k === 'B') keys.push(k); };
  waiters.add(f);
  try {
    for (;;) {
      await new Promise((r) => requestAnimationFrame(r));
      const m = currentMap();
      const k = keys.shift();
      if (k === 'B') return { type: 'menu' };
      if (k === 'A') {
        const thing = facing(m);
        if (thing) return { type: 'talk', thing };
      }
      const dir = heldDir();
      if (!dir) continue;
      G.pos.dir = dir;
      const [dx, dy] = DIR[dir];
      const nx = G.pos.x + dx, ny = G.pos.y + dy;
      if (!passable(m, nx, ny)) {
        await sleep(90);
        continue;
      }
      const wasZone = zoneArea(m, G.pos.x, G.pos.y);
      const sx = OW.px, sy = OW.py;
      OW.walking = true;
      await tween(STEP_MS, (t) => {
        OW.px = sx + dx * TILE * t;
        OW.py = sy + dy * TILE * t;
      });
      OW.walking = false;
      G.pos.x = nx;
      G.pos.y = ny;
      syncPixels();
      const warp = m.warps?.find((w) => w.x === nx && w.y === ny);
      if (warp) {
        await warpTo(warp);
        continue;
      }
      // 驅人噴霧：每走一步少一步，用完時提醒
      if (G.repel > 0) {
        G.repel--;
        if (G.repel === 0) return { type: 'notice', text: '驅人噴霧的效果消失了。人類的味道又回來了。' };
      }
      const area = zoneArea(m, nx, ny);
      if (area && area !== wasZone) showZoneBanner(area);
      if (area && G.repel === 0 && !globalThis.__cthNoEncounter && Math.random() < (AREAS[area].special ? SPECIAL_RATE : ENCOUNTER_RATE)) { // __cthNoEncounter：自動測試用
        OW.banner = null;
        return { type: 'encounter', area };
      }
    }
  } finally {
    waiters.delete(f);
  }
}
