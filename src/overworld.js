// 地圖畫面：畫格子、走路、游泳、推石頭、傳送、遇敵區提示、遇敵判定，還有砍樹和飛天的動畫。
// 只負責「走」，遇到事情（換地圖、遇敵、對話、開選單）就回傳一個事件給 main.js 處理。
import { MAPS } from './data/maps/index.js';

import { AREAS } from './data/areas.js';
import { ELEMENT_NAMES, fears } from './elements.js';
import { isHabitat, drawHabitat, drawZone, drawLane, drawLaneMark, drawFeet, drawAir } from './habitat.js';
import { zoneArea, inZone, onLane, laneMarks, RATE } from './wild.js';
import { drawAtlasTile, drawRegionTile, drawObject, roomArt, needRoom } from './scenes.js';
import { G, save } from './save.js';
import { radarNow, nearby, RADAR_RATE } from './radar.js';
import { HUMANS } from './data/humans.js';
import { objects, objectAt, removeObject, npcPos, npcsOf, npcAt, passable, pushRock, resetRocks, hasSkill, worker, wallAt, metWall, storyWall } from './field.js';
import { sideStep } from './sides.js';
import { SKILLS } from './data/skills.js';
import { W, H, VIEW, CLEAR, ctx, C, ELEMENT_COL, FONT, text, textWidth, box, chip, sprite, chain, aura, sfx, waiters, heldDir, clearTap, stroke, UI, tween, sleep } from './ui.js';
import { isFine, canTap } from './stick.js';
import { pathTo } from './walk-to.js';
import { hasArt, SIZE } from './sprites.js';
import { cover } from './backdrop.js';

export const TILE = 32; // 一格 32 像素（GB 的 16 像素放大兩倍）
const STEP_MS = 170;
const DIR = { UP: [0, -1], DOWN: [0, 1], LEFT: [-1, 0], RIGHT: [1, 0] };

/**
 * 畫面狀態：px/py 是走路動畫中的像素位置；banner 遇敵區提示；title 剛進地圖的地名；
 * push 正在推的石頭；chop 正在砍的樹；helper 出來做事的人類；lift 飛天的高度；bubble 頭上的對話；loading 正在等哪張大地圖的圖
 */
export const OW = { px: 0, py: 0, walking: false, banner: null, title: null, fade: 0, push: null, chop: null, helper: null, lift: 0, bubble: null, loading: null };

export const currentMap = () => MAPS[G.pos.map];
const tileAt = (m, x, y) => m.rows[y]?.[x] ?? '#';
export { zoneArea };

/** 鏡頭：舞台左上角在地圖上的位置。主角放在沒被按鍵蓋住的範圍正中間；走到地圖邊邊時鏡頭停住，不要一直拍外面 */
export function camera() {
  const { rows } = currentMap();
  const along = (p, size, from, to) => { // from～to：畫面上看得到的範圍
    const view = to - from, at = Math.round(p) + TILE / 2 - Math.floor((from + to) / 2);
    return Math.round(size <= view ? (size - view) / 2 - from : Math.max(-from, Math.min(size - to, at)));
  };
  return { x: along(OW.px, rows[0].length * TILE, CLEAR.l, CLEAR.r), y: along(OW.py, rows.length * TILE, CLEAR.t, CLEAR.b) };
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

/** 用圖塊畫；畫不了回傳 false。g 是要畫在哪裡（畫面，或地圖縮圖的畫布） */
function drawArtTile(g, m, t, x, y, tx, ty) {
  if (drawRegionTile(g, t, x, y, TILE)) return true;
  let name = ART_TILE[t];
  if (t === 'o') name = tileAt(m, tx, ty - 1) === 'o' ? 'asphalt' : 'road';
  if (t === 'b' && m === MAPS.TPE_PLAZA) name = 'bench';
  if (ON_FLOOR[t]) name = 'floor';
  if (!name || !drawAtlasTile(g, name, x, y, TILE)) return false;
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
    g.fillStyle = col;
    g.fillRect(Math.round(x) + dx, Math.round(y) + dy, w, h);
  }
  return true;
}

function drawTile(g, t, x, y, now, tx, ty) {
  const T = TILE;
  const f = (col, dx = 0, dy = 0, w = T, h = T) => { g.fillStyle = col; g.fillRect(x + dx, y + dy, w, h); };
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

/** 畫一格：地板，再加上遇敵區。遇敵區的圓角和工廠下面會露出地板 */
function drawCell(g, m, tx, ty, x, y, now) {
  const t = m.rows[ty]?.[tx];
  if (!t) return;
  const zone = isHabitat(t);
  const floor = zone || t === '8' ? m.base?.[t] ?? m.base?.[''] ?? '.' : t;
  if (!drawArtTile(g, m, floor, x, y, tx, ty)) drawTile(g, floor, x, y, now, tx, ty);
  if (zone) drawHabitat(g, m, t, x, y, tx, ty, now);
}

/** 合成工廠（左右連兩格，圖的上半部蓋住後面那一排）和水邊的浮球 */
function drawFixtures(g, m, ox, oy, now) {
  m.rows.forEach((row, ty) => [...row].forEach((t, tx) => {
    const x = tx * TILE - ox, y = ty * TILE - oy;
    if (t === '8' && row[tx - 1] !== '8') drawObject(g, 'factory', x + TILE, y + TILE);
    if (t === '~' && (tx + ty) % 4 === 1 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => 'jiu'.includes(tileAt(m, tx + dx, ty + dy))))
      drawObject(g, 'buoy', x + 16, y + 27 + Math.sin(now / 420 + tx) * 1.5);
  }));
}

/** 整張地圖畫成一張圖（選單的「地圖」用，會再縮小） */
export function mapImage(id) {
  const m = MAPS[id], c = document.createElement('canvas'), room = roomArt(id);
  c.width = m.rows[0].length * TILE; c.height = m.rows.length * TILE;
  const g = c.getContext('2d');
  if (room) for (const img of [room.back, room.front]) img && g.drawImage(img, 0, 0);
  else m.rows.forEach((row, ty) => [...row].forEach((_, tx) => drawCell(g, m, tx, ty, tx * TILE, ty * TILE, 0)));
  drawFixtures(g, m, 0, 0, 0);
  for (const o of objects(id)) drawObject(g, o.art ?? o.kind, o.x * TILE + 16, o.y * TILE + 31);
  return c;
}

/** 小樹、石頭、寶箱。被砍的樹會抖，推動中的石頭畫在兩格中間 */
function drawThing(o, camX, camY, now) {
  let x = o.x * TILE - camX + 16;
  let y = o.y * TILE - camY + 31;
  if (OW.push?.i === o.i && o.kind === 'rock') { x -= OW.push.dx * TILE * (1 - OW.push.k); y -= OW.push.dy * TILE * (1 - OW.push.k); }
  if (OW.chop?.o === o) x += Math.sin(now / 18) * 3 * OW.chop.shake;
  if (o.kind !== 'loot') {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath(); ctx.ellipse(x, y - 2, 13, 4, 0, 0, Math.PI * 2); ctx.fill();
  }
  drawObject(ctx, o.art ?? o.kind, x, y);
}

/** 對話泡泡。x 是中間、y 是尖角的位置；below：畫在腳下（朝上做事時才不會蓋住樹和石頭） */
function drawBubble(s, x, y, below = false) {
  const w = textWidth(s) + 14, l = Math.max(CLEAR.l + 4, Math.min(CLEAR.r - w - 4, x - w / 2)), d = below ? 1 : -1, top = below ? y + 6 : y - 29;
  ctx.fillStyle = C.box; ctx.strokeStyle = C.ink; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(l, top, w, 23, 6); ctx.fill(); ctx.stroke();
  ctx.fillStyle = C.ink;
  ctx.beginPath(); ctx.moveTo(x - 5, y + d * 6); ctx.lineTo(x + 5, y + d * 6); ctx.lineTo(x, y); ctx.fill();
  text(s, l + 7, top + 3);
}

/** 主角。在水裡是騎在人類背上，飛天時人類掛在天燈下面 */
function drawHero(m, x, y, now) {
  if (OW.walking) OW.lastWalk = now;
  const moving = now - (OW.lastWalk ?? -999) < 60; // 連續走路時，格子之間不要停頓
  const beat = Math.floor(now / 120) % 4;
  const bob = moving && beat % 2 ? -1 : 0;
  const tile = tileAt(m, Math.round(OW.px / TILE), Math.round(OW.py / TILE));
  const id = G.animal.species;
  if (OW.lift > 0) {
    const k = Math.max(0.25, 1 - OW.lift / 200), up = y - OW.lift + Math.sin(now / 260) * 2, who = worker('FLY');
    ctx.fillStyle = `rgba(0,0,0,${0.25 * k})`;
    ctx.beginPath(); ctx.ellipse(x + 16, y + 29, 11 * k, 3 * k, 0, 0, Math.PI * 2); ctx.fill();
    drawFlight(ctx, id, who?.species, x + 16, up + 30, now);
    return;
  }
  if (tile === '~') {
    const wave = Math.sin(now / 300) * 1.5, who = worker('SWIM');
    if (who) { // 人類面朝下趴在水裡，頭朝著前進的方向
      ctx.save();
      ctx.translate(x + 16, y + 22 + wave);
      ctx.rotate({ UP: 0, RIGHT: Math.PI / 2, DOWN: Math.PI, LEFT: -Math.PI / 2 }[G.pos.dir]);
      ctx.globalAlpha = 0.85;
      sprite(who.species, -22, -22, 44 / SIZE);
      ctx.restore();
    }
    const k = moving ? (now / 340) % 1 : (now / 1400) % 1;
    ctx.lineWidth = 2;
    ctx.strokeStyle = `rgba(240,252,255,${0.95 - k * 0.8})`;
    ctx.beginPath(); ctx.ellipse(x + 16, y + 25, 13 + k * 11, 6 + k * 5, 0, 0, Math.PI * 2); ctx.stroke();
    return drawWalker(id, x, y - 7 + wave, G.pos.dir, false, 0);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(x + 16, y + 29, 11, 3, 0, 0, Math.PI * 2); ctx.fill();
  drawWalker(id, x, y + bob, G.pos.dir, moving, beat);
  drawFeet(ctx, m, tile, x, y, now, moving);
}

/** 人力天燈：天燈在上面，下面綁著人類，家畜坐在他肩膀上。x 是中間、y 是人類的腳底 */
export function drawFlight(g, animal, human, x, y, now, scale = 1) {
  const sway = Math.sin(now / 330) * 2 * scale, s = 28 * scale;
  g.strokeStyle = '#5a4632'; g.lineWidth = 1.5;
  for (const d of [-9, 9]) { g.beginPath(); g.moveTo(x + d * scale, y - 46 * scale); g.lineTo(x + sway + d * 0.6 * scale, y - 24 * scale); g.stroke(); }
  drawObject(g, 'lantern', x, y - 40 * scale, scale);
  if (human) sprite(human, x + sway - s / 2, y - s, scale);
  sprite(animal, x + sway - s * 0.42, y - s * (human ? 1.62 : 1), scale * 0.85);
}

/** 神級人類身上的光：一圈一圈往外擴，顏色跟屬性走 */
function halo(x, y, element, now) {
  const col = ELEMENT_COL[element];
  ctx.save();
  const g = ctx.createRadialGradient(x, y - 16, 4, x, y - 16, 40);
  g.addColorStop(0, '#fff8d8'); g.addColorStop(0.35, col); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.globalAlpha = 0.5 + 0.15 * Math.sin(now / 300);
  ctx.fillStyle = g;
  ctx.fillRect(x - 40, y - 56, 80, 80);
  ctx.strokeStyle = col; ctx.lineWidth = 2;
  for (const d of [0, 0.5]) {
    const k = (now / 1800 + d) % 1;
    ctx.globalAlpha = 0.8 * (1 - k);
    ctx.beginPath(); ctx.ellipse(x, y, 10 + 24 * k, 4 + 9 * k, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

const rims = new Map();
/** 地圖外面那一格 (tx, ty) 要照著哪一格畫：最靠近的邊邊；那裡是店面、門這種只該有一個的，就改用這張地圖邊緣最常見的那種 */
function outside(m, tx, ty) {
  const { rows } = m, w = rows[0].length, h = rows.length, x = Math.max(0, Math.min(w - 1, tx)), y = Math.max(0, Math.min(h - 1, ty));
  if ('#w*~y"opajiuth.IRfl'.includes(rows[y][x])) return [x, y];
  if (!rims.has(m)) {
    const all = rows.flatMap((row, ry) => [...row].map((t, rx) => [t, rx, ry])).filter(([t, rx, ry]) => (rx === 0 || ry === 0 || rx === w - 1 || ry === h - 1) && '#w*~y"opajiuth.IRfl'.includes(t));
    const count = (t) => all.filter((c) => c[0] === t).length;
    const top = all.sort((a, b) => count(b[0]) - count(a[0]))[0];
    rims.set(m, top ? [top[1], top[2]] : null);
  }
  return rims.get(m) ?? [x, y];
}

export function drawWorld(now) {
  const m = currentMap();
  const { x: camX, y: camY } = camera();
  const vw = VIEW.r - VIEW.l, vh = VIEW.b - VIEW.t;
  ctx.fillStyle = '#16161c';
  ctx.fillRect(VIEW.l, VIEW.t, vw, vh);
  const room = roomArt(G.pos.map);
  const x0 = Math.floor((camX + VIEW.l) / TILE), y0 = Math.floor((camY + VIEW.t) / TILE), x1 = Math.ceil((camX + VIEW.r) / TILE), y1 = Math.ceil((camY + VIEW.b) / TILE);
  const each = (f) => { for (let ty = y0; ty < y1; ty++) for (let tx = x0; tx < x1; tx++) f(tx, ty, tx * TILE - camX, ty * TILE - camY); };
  if (room) {
    if (x0 < 0 || y0 < 0 || x1 > m.rows[0].length || y1 > m.rows.length) { cover(room.back); ctx.fillStyle = 'rgba(14,14,20,0.55)'; ctx.fillRect(VIEW.l, VIEW.t, vw, vh); }
    ctx.drawImage(room.back, -camX, -camY);
    if (m.trip) each((tx, ty, x, y) => { if (m.rows[ty]?.[tx]) drawZone(ctx, m, m.rows[ty][tx], x, y, tx, ty, now); });
  } else {
    each((tx, ty, x, y) => {
      const out = Math.max(-tx, tx - m.rows[0].length + 1, -ty, ty - m.rows.length + 1); // 離地圖多遠；0 以下是在地圖裡
      if (out <= 0) return drawCell(ctx, m, tx, ty, x, y, now);
      const [ex, ey] = outside(m, tx, ty);
      drawCell(ctx, m, ex, ey, x, y, now);
      ctx.fillStyle = `rgba(14,14,20,${Math.min(0.78, 0.3 + out * 0.12)})`; // 外面越遠越暗，一看就知道不能走
      ctx.fillRect(Math.round(x), Math.round(y), TILE, TILE);
    });
  }
  if (m.encounters) {
    const lane = (x, y) => onLane(m, x, y);
    each((tx, ty, x, y) => { if (lane(tx, ty)) drawLane(ctx, lane, x, y, tx, ty); });
    for (const p of laneMarks(m)) drawLaneMark(ctx, FONT, p, p.x * TILE - camX, p.y * TILE - camY);
  }
  drawFixtures(ctx, m, camX, camY, now);
  for (const [name, fx, fy] of m.floats ?? []) drawObject(ctx, name, fx * TILE - camX + 16, fy * TILE - camY + 31 + Math.sin(now / 700 + fy) * 3); // 飄在旁邊的東西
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
  drawTrail(camX, camY, now);
  if (aim) { // 點地圖：要走去的那一格
    const r = 11 + Math.sin(now / 130) * 2.5;
    for (const [col, wide] of [['rgba(20,18,30,0.7)', 5], ['#fff6d8', 2.5]]) { ctx.strokeStyle = col; ctx.lineWidth = wide; ctx.beginPath(); ctx.ellipse(aim.x * TILE - camX + 16, aim.y * TILE - camY + 18, r, r * 0.7, 0, 0, Math.PI * 2); ctx.stroke(); }
  }
  // 人和東西照前後順序畫：越下面的越後畫，樹才會擋住站在後面的人
  const layers = objects().map((o) => [o.y * TILE, () => drawThing(o, camX, camY, now)]);
  for (const n of npcsOf(m)) {
    const p = npcPos(n), step = n.pace ? Math.sin(now / 1300 + p.y) : 0, x = p.x * TILE - camX + step * (n.pace ?? 0), y = p.y * TILE - camY; // 籠子裡的人類會來回走
    layers.push([p.y * TILE, () => {
      if (n.awake) aura(x + 16, y + 14, 26, now);
      if (n.prop) drawProp(n.prop, n.sprite, n.prop === 'table' && !n.sprite ? x + 32 : x + 16, y + 31, now); // 沒有坐著誰的圓桌佔兩格
      else if (n.big) { // 神級人類、一群人：畫大一點，一樣站在那一格上
        if (n.god) halo(x + 16, y + 26, HUMANS[n.sprite].element, now);
        sprite(n.sprite, x + 16 - 14 * n.big, y + 30 - 28 * n.big, n.big);
      } else if (n.sprite) sprite(n.sprite, x + 2, y + 2, 1, { flip: n.pace ? Math.cos(now / 1300 + p.y) < 0 : n.trainer && p.x > G.pos.x });
    }]);
  }
  if (room) for (const t of m.tall ?? []) layers.push([(t.at(-1) - 1) * TILE, () => drawTall(room.back, t, camX, camY)]);
  layers.push([OW.py + 0.5, () => drawHero(m, Math.round(OW.px) - camX, Math.round(OW.py) - camY, now)]);
  if (OW.helper) layers.push([OW.helper.y + 0.6, () => sprite(OW.helper.id, OW.helper.x - camX + 2, OW.helper.y - camY + 2, 1, { flip: OW.helper.flip })]);
  if (OW.visitor) layers.push([OW.visitor.y + 0.4, () => { const v = OW.visitor; sprite(v.id, v.x - camX + 16 - 14 * v.big, v.y - camY + 30 - 28 * v.big - v.hop, v.big, { flip: v.flip }); }]);
  if (OW.chop?.stump) layers.push([OW.chop.o.y * TILE, () => {
    ctx.globalAlpha = OW.chop.stump;
    drawObject(ctx, 'stump', OW.chop.o.x * TILE - camX + 16, OW.chop.o.y * TILE - camY + 30);
    ctx.globalAlpha = 1;
  }]);
  layers.sort((p, q) => p[0] - q[0]).forEach(([, draw]) => draw());
  if (OW.chop) drawLeaves(OW.chop, camX, camY, now);
  if (m.air) {
    ctx.save();
    ctx.translate(VIEW.l, VIEW.t);
    drawAir(ctx, m.air, camX + VIEW.l, camY + VIEW.t, vw, vh, now);
    ctx.restore();
  }
  if (OW.bubble && now < OW.bubble.until) {
    const under = G.pos.dir === 'UP' && !OW.lift, at = (!under && OW.helper) || { x: OW.px, y: OW.py };
    drawBubble(OW.bubble.text, at.x - camX + 16, at.y - camY + (under ? 38 : -6), under);
  }
  // 剛進這張地圖：上面秀地名
  if (OW.title && now < OW.title.until && !(OW.banner && now < OW.banner.until)) {
    const w = textWidth(m.name) + 40, x = (W - w) / 2;
    const y = CLEAR.t + 8 - Math.max(0, 1 - (now - OW.title.t0) / 200) * 50 - Math.max(0, 1 - (OW.title.until - now) / 200) * 50;
    box(x, y, w, 38);
    text(m.name, W / 2, y + 10, C.ink, FONT, 'center');
  }
  // 走進遇敵區的提示：這裡有哪種屬性、派誰去打最有利
  if (OW.banner && now < OW.banner.until) {
    const { spot, element, special, rare } = AREAS[OW.banner.area];
    ctx.save();
    ctx.translate(0, CLEAR.t);
    box(8, 6, W - 16, 52);
    text(special ? `★ ${spot}` : spot, 22, 14, special ? C.win : C.ink);
    if (!special) chip(ELEMENT_NAMES[element], W - 54, 14, ELEMENT_COL[element]);
    if (nearby(OW.banner.area)) text(`${G.seen.includes(G.radar) ? HUMANS[G.radar].name : '你要找的人類'}就在這附近，多走幾步！`, 22, 34, C.radar);
    else if (special) text(m.trip ? `運氣好，會遇到稀有的「${HUMANS[rare[0].species ?? rare[0]].name}」！` : '這裡才有的人類，運氣好還會遇到稀有的！', 22, 34, C.ink);
    else {
      text(`會遇到${ELEMENT_NAMES[element]}屬性人類，派${ELEMENT_NAMES[fears(element)]}屬性最有利`, 22, 34, C.soft);
    }
    ctx.restore();
  }
  if (OW.fade > 0) {
    ctx.fillStyle = `rgba(0,0,0,${OW.fade})`;
    ctx.fillRect(VIEW.l, VIEW.t, vw, vh);
  }
  if (OW.loading && now - OW.loading.t0 > 300) text(`前往${OW.loading.name}${'．'.repeat(1 + (Math.floor(now / 400) % 3))}`, W / 2 - textWidth(`前往${OW.loading.name}`) / 2, H / 2 - 8, '#f6f4ea');
}

/** 整張畫好的地圖：樹冠、門樓這些要擋在人前面的地方，從原圖剪下來再貼一次（寫法見 data/maps/trips.js 的 tall） */
function drawTall(img, [shape, a, b, c, d], camX, camY) {
  const [x, y, w, h] = (shape === 'o' ? [a - c, b - d, c * 2, d * 2] : [a, b, c, d]).map((v) => v * TILE);
  const X = Math.round(x) - Math.round(camX), Y = Math.round(y) - Math.round(camY);
  if (X > VIEW.r || Y > VIEW.b || X + w < VIEW.l || Y + h < VIEW.t) return;
  ctx.save();
  ctx.beginPath();
  if (shape === 'o') ctx.ellipse(X + w / 2, Y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2); else ctx.rect(X, Y, w, h);
  ctx.clip();
  ctx.drawImage(img, Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h), X, Y, Math.ceil(w), Math.ceil(h));
  ctx.restore();
}

/** 救援劇情的道具。who 坐在鍋子裡，或是桌子後面，只露出上半身。(x, y) 是底部中間，k 放大幾倍，over 翻倒了多少（0～1） */
export function drawProp(name, who, x, y, now, k = 1, over = 0) {
  const pot = name === 'pot', size = SIZE * k;
  const seat = y - (pot ? 33 : 21) * k; // 湯的表面、桌面的高度：以下的身體看不到
  const pet = () => {
    if (!who) return;
    ctx.save();
    if (!over) { ctx.beginPath(); ctx.rect(x - size, 0, size * 2, seat); ctx.clip(); }
    const bob = over ? 0 : Math.sin(now / 420) * k;
    sprite(who, x - size / 2 - over * 14 * k, (over ? y - size : seat - size * 0.66 + bob), k);
    ctx.restore();
  };
  if (!pot || over) pet();
  ctx.save();
  ctx.translate(x + over * 12 * k, y);
  ctx.rotate(over * 1.45);
  drawObject(ctx, name, 0, 0, who && !pot ? k * 0.66 : k);
  ctx.restore();
  if (pot && !over) pet();
  if (!pot || over) return;
  for (let i = 0; i < 4; i++) { // 熱氣
    const p = (now / 1500 + i / 4) % 1;
    ctx.fillStyle = `rgba(255,255,255,${0.5 * (1 - p)})`;
    ctx.beginPath(); ctx.arc(x + (Math.sin(i * 2.3) * 13 + Math.sin(now / 500 + i) * 3) * k, seat - p * 24 * k, (2 + p * 4) * k, 0, Math.PI * 2); ctx.fill();
  }
}

/** 一個赤腳印，朝上。先畫好四個方向存起來，每一格直接貼 */
const PRINTS = {};
function footprint(dx, dy) {
  return (PRINTS[`${dx},${dy}`] ??= (() => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 48; // 畫大一點再縮小貼上去，才不會有鋸齒
    const g = cv.getContext('2d');
    g.translate(24, 24); g.scale(3, 3); g.rotate(Math.atan2(dy, dx) + Math.PI / 2);
    for (const [col, fat] of [['#ffffff', 1], [C.radar, 0]]) { // 白邊讓它在什麼地板上都看得清楚
      g.fillStyle = col;
      for (const [x, y, rx, ry] of [[0, 0, 2.6, 3.2], [0.3, 4.2, 1.9, 2.2], [-2.1, -4.6, 1.1, 1.2], [0, -5.3, 1, 1.1], [1.9, -4.8, 0.9, 1]]) {
        g.beginPath(); g.ellipse(x, y, rx + fat, ry + fat, 0, 0, Math.PI * 2); g.fill();
      }
    }
    return cv;
  })());
}

/** 雷達的腳印：從主角腳邊一路印到要找的人類那裡，一步一步往前亮 */
function drawTrail(camX, camY, now) {
  const path = radarNow()?.path ?? [];
  let [px, py] = [G.pos.x, G.pos.y];
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  path.slice(0, 14).forEach(([x, y], i) => {
    const dx = x - px, dy = y - py, cx = x * TILE - camX + 16, cy = y * TILE - camY + 18, img = footprint(dx, dy);
    [px, py] = [x, y];
    [[-5, -8], [5, 8]].forEach(([side, ahead], k) => { // 左腳、右腳
      const wave = Math.max(0, 1 - Math.abs(((now / 110) % 34) - (i * 2 + k)) / 3);
      ctx.globalAlpha = 0.5 + 0.5 * wave;
      ctx.drawImage(img, cx + dx * ahead - dy * side - 10, cy + dy * ahead + dx * side - 10, 20, 20);
    });
  });
  ctx.restore();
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

/** 砍樹時飛出來的葉子和刀光 */
function drawLeaves({ o, t0, dir, slash }, camX, camY, now) {
  const x = o.x * TILE - camX + 16, y = o.y * TILE - camY + 8, age = (now - t0) / 1000;
  for (let i = 0; i < 10; i++) {
    const p = (age * 1.3 + i * 0.13) % 1;
    ctx.globalAlpha = 1 - p;
    ctx.fillStyle = i % 2 ? '#6fae3c' : '#3f7a34';
    ctx.fillRect(Math.round(x + Math.sin(i * 2.4) * (8 + p * 22)), Math.round(y - 12 + Math.cos(i * 1.7) * 9 + p * p * 34), 3, 3);
  }
  ctx.globalAlpha = 1;
  if (slash > 0) {
    ctx.strokeStyle = `rgba(255,255,255,${slash})`; ctx.lineWidth = 3;
    const a = Math.atan2(dir[1], dir[0]);
    ctx.beginPath(); ctx.arc(x - dir[0] * 10, y + 8 - dir[1] * 10, 17, a - 1.1, a + 1.1); ctx.stroke();
  }
}

const cry = (skill) => { const list = SKILLS[skill].cry; return list[Math.floor(Math.random() * list.length)]; };
const speak = (s, ms = 1500) => { OW.bubble = { text: s, until: performance.now() + ms }; };

/** 派人類到主角和目標之間。沒有人類時不會有人出來（家畜自己來） */
function sendHelper(skill, dx, dy, near) {
  const who = worker(skill);
  if (who) OW.helper = { id: who.species, x: OW.px + dx * near, y: OW.py + dy * near, flip: dx < 0 };
  return who;
}

/** 砍掉面前的小樹 */
export async function cutTree(o) {
  const dir = DIR[G.pos.dir], [dx, dy] = dir;
  sendHelper('CUT', dx, dy, 13);
  speak(cry('CUT'), 1700);
  OW.chop = { o, dir, t0: performance.now(), shake: 0, slash: 0, stump: 0 };
  const x0 = OW.helper?.x, y0 = OW.helper?.y;
  for (let i = 0; i < 3; i++) {
    await sleep(150);
    sfx('hit');
    await tween(190, (k) => {
      const s = Math.sin(k * Math.PI);
      Object.assign(OW.chop, { shake: 1 - k, slash: s });
      if (OW.helper) Object.assign(OW.helper, { x: x0 + dx * s * 6, y: y0 + dy * s * 6 });
    });
  }
  removeObject(o);
  save();
  sfx('drop');
  OW.chop.stump = 1;
  await sleep(320);
  await tween(260, (k) => { OW.chop.stump = 1 - k; });
  OW.chop = OW.helper = OW.bubble = null;
}

/** 主角旁邊哪個方向比較空，路人可以從那裡跑過來；太擠就回傳 null */
function roomFor() {
  const m = currentMap(), free = (dx, dy) => { let n = 0; while (n < 6 && passable(m, G.pos.x + dx * (n + 1), G.pos.y + dy * (n + 1)) && tileAt(m, G.pos.x + dx * (n + 1), G.pos.y + dy * (n + 1)) !== '~') n++; return n; };
  const best = Object.entries(DIR).map(([dir, [dx, dy]]) => ({ dir, dx, dy, n: free(dx, dy) + (dy ? 0 : 0.5) })).sort((a, b) => b.n - a.n)[0];
  return best.n >= 2 ? best : null;
}
/** 路人跑過來、講完再跑掉。come：跑過來（主角轉頭看他） */
export async function visit(id, big = 1, come = true) {
  if (come) {
    const { dir, dx, dy, n } = roomFor() ?? { dir: 'DOWN', dx: 0, dy: 1, n: 1 };
    G.pos.dir = dir;
    OW.visitor = { id, big, dx, dy, far: Math.floor(n), flip: dx > 0, x: 0, y: 0, hop: 0 };
    speak('！', 900);
    sfx('ping');
  }
  const v = OW.visitor, near = v.big > 1 ? Math.min(v.far, 1.35) : 1; // 一群人比較寬，站遠一點
  if (!come) v.flip = !v.flip;
  await tween(Math.max(260, (v.far - 1) * 170), (k) => {
    const d = come ? v.far + (near - v.far) * k : near + (v.far - near) * k;
    Object.assign(v, { x: OW.px + v.dx * d * TILE, y: OW.py + v.dy * d * TILE, hop: Math.abs(Math.sin(k * v.far * 4)) * 4 });
  });
  v.hop = 0;
  if (!come) OW.visitor = null;
}

/** 把石頭往前推一格；推不動就只有悶響一聲 */
async function push(rock, dx, dy) {
  if (!pushRock(rock, dx, dy)) {
    sfx('rock');
    return sleep(220);
  }
  sendHelper('PUSH', dx, dy, 8);
  if (!(performance.now() < (OW.quiet ?? 0))) speak(cry('PUSH'), 1300);
  OW.quiet = performance.now() + 6000; // 連續推的時候不要一直抱怨
  sfx([[90, 0.12], [70, 0.12], [90, 0.1]]);
  const x0 = OW.helper?.x, y0 = OW.helper?.y;
  await tween(330, (k) => {
    OW.push = { i: rock.i, dx, dy, k };
    if (OW.helper) Object.assign(OW.helper, { x: x0 + dx * TILE * k * 0.8, y: y0 + dy * TILE * k * 0.8 + (Math.floor(k * 6) % 2 ? -1 : 0) });
  });
  OW.push = null;
  await sleep(90);
  OW.helper = null;
}

/** 飛天：升空（up = true）或降落 */
export async function fly(up) {
  if (up) { speak(cry('FLY'), 1300); sfx([[300, 0.1], [420, 0.1], [560, 0.14]]); await sleep(120); }
  await tween(900, (k) => {
    const e = up ? k * k : (1 - k) * (1 - k);
    OW.lift = Math.max(0.01, e * 260);
    OW.fade = up ? Math.max(0, k * 3 - 2) : Math.max(0, 1 - k * 3);
  });
  OW.lift = 0;
  if (!up) { OW.fade = 0; sfx('drop'); }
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

/** 景點大地圖的圖要載一下：畫面全黑時等它載好；網路太慢就不等了，先用格子畫，圖到了會自己換上去 */
async function roomReady(id) {
  OW.loading = { name: MAPS[id].name, t0: performance.now() };
  await Promise.race([needRoom(id), sleep(9000)]);
  OW.loading = null;
}

/** 直接出現在某個地方（讀檔、飛天、倒下之後回去休息）：去景點大地圖要先等圖載好，等的時候畫面是黑的 */
export async function appear(pos) {
  if (MAPS[pos.map].trip) {
    const lit = OW.fade;
    OW.fade = 1;
    await roomReady(pos.map);
    OW.fade = lit;
  }
  placeAt(pos);
}

async function warpTo(w) {
  await tween(180, (k) => (OW.fade = k));
  await roomReady(w.to);
  placeAt({ map: w.to, x: w.tx, y: w.ty, dir: w.dir ?? G.pos.dir });
  save();
  showTitle();
  await tween(180, (k) => (OW.fade = 1 - k));
  OW.fade = 0;
}
/** 秀一下地名 */
export function showTitle() {
  const t0 = performance.now();
  OW.title = { t0, until: t0 + 2000 };
}

/** 走到地圖指定位置（例如全滅回到回復點）。換地圖時石頭會歸位 */
export function placeAt(pos) {
  G.pos = { ...pos };
  if (G.rocks?.map !== pos.map) resetRocks();
  syncPixels();
  Object.assign(OW, { banner: null, title: null, bubble: null });
}

/** 面前那一格有什麼可以互動的 */
function facing(m) {
  const [dx, dy] = DIR[G.pos.dir];
  const x = G.pos.x + dx, y = G.pos.y + dy;
  const npc = npcAt(m, x, y);
  if (npc) return { kind: 'npc', ...npc };
  const sign = m.signs?.find((s) => s.x === x && s.y === y);
  if (sign) return { kind: 'sign', ...sign };
  const skill = wallAt(m, x, y); // 還沒學會的能力才過得去的地方：水、塞住的路、小樹、石頭
  if (skill) return { kind: 'wall', skill };
  const object = objectAt(x, y);
  if (object) return { kind: object.kind, object };
  return null;
}

// ───────── 細步搖桿、點地圖（stick.js 的按鍵模式）─────────
const TURN_MS = 120; // 站著往旁邊輕點，放開得比這個快就只轉頭
const HOLD_MS = 260; // 按得比這個短，剛好走一格
const HALF = 0.45;   // 一直走的時候，走不到這麼多就放開或轉彎，會退回原來那一格
const BACK = { UP: 'DOWN', DOWN: 'UP', LEFT: 'RIGHT', RIGHT: 'LEFT' };
const frame = () => new Promise((r) => requestAnimationFrame(r));
let flow = null; // 剛走完的那一步 { dir, t }：馬上又要走，就是連續走
let aim = null;  // 點地圖要去的地方 { x, y, sx, sy 手指在畫面上的位置, down 手指還按著, t0 }
const flowing = () => flow && performance.now() - flow.t < 90;

/** 搖桿現在要往哪走：{ dir, sure }。sure：這一步一定走完（點一下就是一格）；沒有要走就是 null */
async function steer() {
  const s = stroke;
  clearTap();
  if (s.up && s.used) return null;
  aim = null; // 動了搖桿，就不去剛剛點的地方了
  if (!s.used) {
    s.used = true;
    if (s.dir === G.pos.dir || flowing()) return { dir: s.dir, sure: true };
    do { G.pos.dir = s.dir; await frame(); } while (!s.up && performance.now() - s.t0 < TURN_MS);
    return s.up ? null : { dir: s.dir };
  }
  while (!s.up && s.dir === flow?.dir && performance.now() - s.t0 < HOLD_MS) await frame();
  return s.up ? null : { dir: s.dir };
}

/** 想轉過去，但這裡是牆：再往前一格、或退回剛剛那一格就轉得過去的話，先走那一格 */
function corner(m, dir) {
  const [fx, fy] = DIR[flow.dir], [dx, dy] = DIR[dir], { x, y } = G.pos;
  if ((fx && dx) || (fy && dy) || objectAt(x + dx, y + dy) || npcAt(m, x + dx, y + dy)) return null;
  const ok = (k) => passable(m, x + fx * k, y + fy * k) && passable(m, x + fx * k + dx, y + fy * k + dy);
  return ok(1) ? flow.dir : ok(-1) ? BACK[flow.dir] : null;
}

/** 走一格，跟上一格中間不停頓。回傳走到了沒 */
async function stride(dx, dy, sure) {
  const sx = OW.px, sy = OW.py, want = stroke.dir;
  let t = flowing() ? (OW.spare ?? 0) / STEP_MS : 0, last = performance.now(), back = false;
  OW.walking = true;
  for (;;) {
    OW.px = sx + dx * TILE * t;
    OW.py = sy + dy * TILE * t;
    await frame();
    const now = performance.now(), dt = Math.min(120, now - last) / STEP_MS;
    last = now;
    if (!sure && !back && t < HALF && (stroke.up || stroke.dir !== want)) back = true;
    t += back ? -1.3 * dt : dt;
    if (back && t <= 0) { syncPixels(); return false; }
    if (t >= 1) { OW.spare = Math.min(30, (t - 1) * STEP_MS); return true; }
  }
}

const cellAt = (sx, sy) => { const c = camera(); return { x: Math.floor((sx + c.x) / TILE), y: Math.floor((sy + c.y) / TILE) }; };
/** 手指點在地圖上：點一下就走過去；按著不放就一直往手指那邊走，放開就停 */
function touchMap(phase, sx, sy) {
  if (phase === 'down') { aim = { ...cellAt(sx, sy), sx, sy, down: true, t0: performance.now() }; return; }
  if (!aim) return;
  Object.assign(aim, { sx, sy });
  if (phase === 'up') { if (performance.now() - aim.t0 > 450) aim = null; else aim.down = false; }
}
/** 往點的地方走下一步：{ dir }；到了、而且點的是人或招牌，就是 { thing } */
function follow(m) {
  if (aim.down && performance.now() - aim.t0 > 300) Object.assign(aim, cellAt(aim.sx, aim.sy));
  const exit = (x, y) => m.warps?.some((w) => w.x === x && w.y === y);
  const { path, far } = pathTo(G.pos, aim, { w: m.rows[0].length, h: m.rows.length, open: (x, y) => passable(m, x, y), stop: exit, cost: (x, y) => (inZone(m, x, y) ? 4 : 1) });
  if (path.length) return { dir: path[0] };
  const dx = aim.x - G.pos.x, dy = aim.y - G.pos.y;
  if (far === 1) {
    G.pos.dir = Object.keys(DIR).find((d) => DIR[d][0] === dx && DIR[d][1] === dy);
    aim = null;
    return { thing: facing(m) };
  }
  if (!aim.down) aim = null;
  return {};
}

/**
 * 在地圖上走，直到發生事情。回傳：
 *   { type: 'warp' }              走到另一張地圖了
 *   { type: 'encounter', area }   遇到野生人類
 *   { type: 'talk', thing }       跟人、看板、小樹、石頭、寶箱互動；thing.kind 是 wall 就是過不去的地方，要先學會 thing.skill
 *   { type: 'menu' }              按 B 打開選單
 *   { type: 'notice', text }      提示訊息（例如驅人噴霧用完）
 */
export async function explore() {
  unstuck();
  syncPixels();
  clearTap(); // 選單裡按的方向鍵不要變成走路
  stroke.used = true;
  aim = flow = null;
  UI.walking = true;
  let onward = false; // 剛走完一格：馬上接下一格，不要多等一格畫面
  const keys = [];
  const f = (k) => { if (k === 'A' || k === 'B') keys.push(k); };
  waiters.add(f);
  try {
    for (;;) {
      if (!onward) await frame();
      onward = false;
      const fine = isFine();
      UI.touch = canTap() ? touchMap : null;
      if (OW.jump) { const run = OW.jump; OW.jump = null; return { type: 'jump', run }; } // 自動測試用：從地圖上直接跳去演某一段
      const m = currentMap();
      const k = keys.shift();
      if (k === 'B') return { type: 'menu' };
      if (k === 'A') {
        const thing = facing(m);
        if (thing) return { type: 'talk', thing };
      }
      let go = null; // 這一步：{ dir, sure }，或走到了點的那個人旁邊 { thing }
      if (fine) go = await steer();
      else {
        const dir = heldDir();
        stroke.used = true; // 換成細步搖桿時，才不會把之前按的又走一次
        if (dir) { aim = null; go = { dir, sure: true }; } // 按了十字鍵，就不去剛剛點的地方了
      }
      const smooth = fine || (!go && aim); // 去點的地方也是一格接一格，中間不停頓
      go ??= aim && { ...follow(m), sure: true };
      if (go?.thing) return { type: 'talk', thing: go.thing };
      let dir = go?.dir;
      const sure = go?.sure;
      if (!dir) { OW.walking = false; continue; }
      const to = (d) => { G.pos.dir = dir = d; const [a, b] = DIR[d]; return [a, b, G.pos.x + a, G.pos.y + b]; };
      let [dx, dy, nx, ny] = to(dir);
      if (fine && flowing() && !passable(m, nx, ny)) {
        const turn = corner(m, dir);
        if (turn) [dx, dy, nx, ny] = to(turn);
      }
      const stop = wallAt(m, nx, ny);
      if (stop) { // 過不去：第一次撞到劇情裡的那個障礙，馬上演一段；之後頭上冒一句話就好
        OW.walking = false;
        aim = flow = null;
        if (storyWall(stop) && !metWall(stop)) return { type: 'talk', thing: { kind: 'wall', skill: stop } };
        speak(SKILLS[stop].wall.bump, 900);
        await sleep(90);
        continue;
      }
      if (!passable(m, nx, ny)) {
        OW.walking = false;
        const o = objectAt(nx, ny);
        if (o?.kind === 'loot') return { type: 'talk', thing: { kind: 'loot', object: o } };
        if (o?.kind === 'tree' && hasSkill('CUT')) speak('按 A 砍樹', 900);
        if (o?.kind === 'rock' && hasSkill('PUSH')) {
          // 走過來撞到的時候先頓一下，方向鍵還按著才推，免得不小心多推一格
          if (performance.now() - (OW.lastStep ?? 0) < 150) {
            await sleep(240);
            if (heldDir() !== dir) continue;
          }
          await push(o, dx, dy);
          continue;
        }
        await sleep(90);
        continue;
      }
      const wasZone = inZone(m, G.pos.x, G.pos.y) ? zoneArea(m, G.pos.x, G.pos.y) : null, wasWet = tileAt(m, G.pos.x, G.pos.y) === '~', wet = tileAt(m, nx, ny) === '~';
      if (wet && !wasWet) { sfx('bubble'); speak(cry('SWIM'), 1500); }
      const sx = OW.px, sy = OW.py;
      if (smooth) {
        const there = await stride(dx, dy, sure);
        onward = true;
        if (!there) { flow = stroke.up ? null : { dir, t: performance.now() }; continue; } // 退回來了：是要轉彎的話，馬上接著轉
      } else {
        OW.walking = true;
        await tween(STEP_MS, (t) => {
          OW.px = sx + dx * TILE * t;
          OW.py = sy + dy * TILE * t;
        });
        OW.walking = false;
      }
      flow = { dir, t: performance.now() };
      OW.lastStep = performance.now();
      G.pos.x = nx;
      G.pos.y = ny;
      syncPixels();
      const warp = m.warps?.find((w) => w.x === nx && w.y === ny);
      if (warp) {
        await warpTo(warp);
        return { type: 'warp' };
      }
      // 驅人噴霧：每走一步少一步，用完時提醒
      if (G.repel > 0) {
        G.repel--;
        if (G.repel === 0) return { type: 'notice', text: '驅人噴霧的效果消失了。人類的味道又回來了。' };
      }
      if (G.count.lure > 0 && --G.count.lure === 0) return { type: 'notice', text: '免費 Wi-Fi 機沒電了。\n附近的人類嘆了一口氣，慢慢散開。' };
      const side = wet || globalThis.__cthCalm ? null : sideStep(); // 有人跑過來找主角（__cthCalm：自動測試走路時用）
      if (side && roomFor()) return { type: 'side', side };
      const area = zoneArea(m, nx, ny), marked = inZone(m, nx, ny);
      if (area && marked && area !== wasZone) showZoneBanner(area);
      const rate = !area ? 0 : !marked ? RATE.floor : nearby(area) ? RADAR_RATE : AREAS[area].special ? RATE.special : RATE.zone;
      if (rate && G.repel === 0 && !globalThis.__cthNoEncounter && Math.random() < rate) { // __cthNoEncounter：自動測試用
        OW.banner = null;
        return { type: 'encounter', area };
      }
    }
  } finally {
    waiters.delete(f);
    UI.walking = OW.walking = false;
    UI.touch = aim = null;
  }
}
