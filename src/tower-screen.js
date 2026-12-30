// 101 層挑戰的電梯畫面：螢幕跳樓層、門真的會開、左邊牌子是這一區的對手、右邊是大樓爬到哪裡、隊伍站在電梯裡。
// 只負責畫和選；什麼時候打、打完怎麼辦在 main.js 的 climb。規則在 tower.js，文字在 data/tower.js。
import { W, H, TALK, SCENE, ctx, C, ELEMENT_COL, text, chip, sprite, tween, ease, sfx, show, menu, talkBox, drawMenu } from './ui.js';
import { SIZE } from './sprites.js';
import { battleBg } from './scenes.js';
import { ELEMENT_NAMES, fears } from './elements.js';
import { makeFighter } from './battle.js';
import { ZONES } from './data/tower.js';
import { TOP, ZONE, zoneOf, zoneIndex } from './tower.js';
import { G, teamInds } from './save.js';

const VIEW = 192, DOWN = TALK.y - VIEW; // 電梯的圖有多高；往下移多少才貼到文字框。圖上有字，所以不跟著場景放大
/** 門在 FLOOR_LIFT.png 上的位置、樓層螢幕的位置 */
const DOOR = { x: 147, y: 46, w: 94, h: 112 }, LED = { x: 168, y: 18, w: 52, h: 22 };
const MID = DOOR.x + DOOR.w / 2;
const GOLD = '#d8b45c', AMBER = '#ffb43c';
/** 隊伍站的位置：先上場的離門最近，左右輪流 */
const SPOTS = [118, 270, 74, 314, 30, 358];
const BUTTONS = { x: 152, y: TALK.y, w: 168, h: TALK.h, rowH: 24, cols: 2, colW: 74, padY: 12 };

let V = null; // { floor 螢幕上的樓層, to 要去的樓層, moving, open 門開了多少, out 走出去多少, guard 門外站著誰, team }

/** 目前這一層的戰鬥背景 */
export const floorBg = (floor) => (floor >= TOP ? 'FLOOR_TOP' : `FLOOR_${zoneOf(floor).bg}`);

/** 隊伍的體力有變動時重新算 */
export const refreshLift = () => {
  V.team = teamInds().map((ind) => {
    const max = makeFighter({ ...ind, hp: null }, 0, 0).stats.hp;
    return { id: ind.species, hp: ind.hp == null ? max : Math.min(ind.hp, max), max };
  });
};
/** 走進電梯。floor：電梯現在停在哪一層 */
export function enterLift(floor) {
  V = { floor, to: floor, moving: false, open: 0, out: 0, guard: null, team: [] };
  refreshLift();
}
/** 打完一場回到電梯：門還開著，接著關上 */
export async function backToLift(floor) {
  enterLift(floor);
  V.open = 1;
  await moveDoors(0);
}

export async function rideTo(floor) {
  const from = V.floor, n = Math.abs(floor - from);
  if (!n) return;
  Object.assign(V, { to: floor, moving: true });
  let last = from;
  await tween(450 + Math.min(12, n) * 130, (k) => {
    V.floor = Math.round(from + (floor - from) * (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k)));
    if (V.floor !== last && n < 20) sfx('move');
    last = V.floor;
  });
  V.moving = false;
  sfx('ping');
}

const moveDoors = (to) => { const from = V.open; sfx('swish'); return tween(420, (k) => (V.open = from + (to - from) * ease(k))); };
/** 開門，看到外面的樓層和守衛 */
export async function openLift(guard) {
  V.guard = guard;
  await moveDoors(1);
}
/** 走出電梯：外面越來越近，最後跟戰鬥畫面的背景完全重疊 */
export const walkOut = () => tween(460, (k) => (V.out = ease(k)));

/** 電梯裡的選單，回傳選了第幾個 */
export function liftMenu(msg, items) {
  show(msg, 140);
  return menu(items, BUTTONS, { cancel: false });
}

// ───────── 畫面 ─────────
function board(x, y, w, h) { // 牆上的牌子
  ctx.fillStyle = 'rgba(22,14,18,0.84)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 4); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke();
}

/** 左邊的牌子：這一區叫什麼、對手是什麼屬性、帶什麼屬性去打 */
function drawZone() {
  board(9, 45, 126, 90);
  const top = V.to >= TOP, z = zoneOf(V.to), from = zoneIndex(V.to) * ZONE;
  text(top ? '最上面' : `${from + 1}～${from + ZONE} 層`, 18, 51, GOLD);
  text(top ? '第 101 層' : z.name, 18, 71, '#ffffff');
  if (top) return text('？？？', 18, 101, '#b8b0c0');
  if (!z.element) return text('對手什麼都有', 18, 101, '#d8d0dc');
  text('對手', 18, 91, '#d8d0dc');
  chip(ELEMENT_NAMES[z.element], 56, 91, ELEMENT_COL[z.element]);
  text('要帶', 18, 113, '#d8d0dc');
  chip(ELEMENT_NAMES[fears(z.element)], 56, 113, ELEMENT_COL[fears(z.element)]);
}

/** 右邊的牌子：大樓。打贏過的樓層亮燈，紅色箭頭是現在的位置 */
function drawTower(now) {
  board(249, 45, 126, 90);
  const cx = 279, base = 129, h = 7;
  for (let i = 0; i < ZONES.length; i++) {
    const y = base - (i + 1) * h, lit = G.tower >= (i + 1) * ZONE, here = i === zoneIndex(V.floor) && V.floor < TOP;
    ctx.fillStyle = lit ? '#4fb39a' : '#46505e';
    ctx.beginPath(); ctx.moveTo(cx - 14, y); ctx.lineTo(cx + 14, y); ctx.lineTo(cx + 10, y + h - 1); ctx.lineTo(cx - 10, y + h - 1); ctx.fill();
    ctx.fillStyle = lit ? '#ffe68a' : here && Math.floor(now / 350) % 2 ? AMBER : '#2c3440';
    for (let k = -2; k <= 2; k++) ctx.fillRect(cx + k * 4 - 1, y + 2, 2, 2);
  }
  ctx.fillStyle = G.tower >= TOP ? '#ffe07a' : '#46505e'; // 塔尖
  ctx.fillRect(cx - 4, base - ZONES.length * h - 4, 8, 4);
  ctx.fillRect(cx - 1, base - ZONES.length * h - 11, 2, 8);
  const y = base - 3 - ((Math.min(V.floor, TOP) - 1) / (TOP - 1)) * (ZONES.length * h);
  ctx.fillStyle = '#ff5a5a';
  ctx.beginPath(); ctx.moveTo(cx - 17, y); ctx.lineTo(cx - 25, y - 5); ctx.lineTo(cx - 25, y + 5); ctx.fill();
  text('現在', 304, 51, '#d8d0dc');
  text(`${V.floor} 層`, 304, 70, '#ffffff');
  text('最高', 304, 93, '#d8d0dc');
  text(`${G.tower} 層`, 304, 112, '#ffe07a');
}

/** 站在電梯裡的隊伍，腳下是體力。倒下的躺平 */
function drawTeam(now) {
  const k = 1.5, s = SIZE * k, feet = 183;
  V.team.forEach((f, i) => {
    const x = SPOTS[i];
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(x, feet - 1, 15, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    if (f.hp > 0) sprite(f.id, x - s / 2, feet - s + (V.moving ? Math.round(Math.sin(now / 60 + i) * 0.7) : 0), k, { smooth: true });
    else {
      ctx.globalAlpha *= 0.7;
      ctx.translate(x - s / 2 + 2, feet - 8); ctx.rotate(Math.PI / 2);
      sprite(f.id, -s / 2, -s, k, { smooth: true });
    }
    ctx.restore();
    const r = f.hp / f.max;
    ctx.fillStyle = '#1c1420'; ctx.fillRect(x - 17, 185, 34, 5);
    ctx.fillStyle = r > 0.5 ? C.hpG : r > 0.2 ? C.hpY : C.hpR; ctx.fillRect(x - 16, 186, Math.round(32 * r), 3);
  });
}

/** 門外面的樓層和守衛 */
function drawOutside() {
  const bg = battleBg(floorBg(V.to)), k = V.out, s = (DOOR.h / VIEW) * (1 - k) + SCENE.k * k;
  const cx = MID + (W / 2 - MID) * k, cy = DOOR.y + DOOR.h / 2 + (SCENE.y - DOWN + (VIEW / 2) * SCENE.k - DOOR.y - DOOR.h / 2) * k;
  ctx.save();
  if (!k) { ctx.beginPath(); ctx.rect(DOOR.x, DOOR.y, DOOR.w, DOOR.h); ctx.clip(); }
  ctx.imageSmoothingEnabled = true;
  if (bg) ctx.drawImage(bg, cx - (W / 2) * s, cy - (VIEW / 2) * s, W * s, VIEW * s);
  else { ctx.fillStyle = C.grassDk; ctx.fillRect(0, 0, W, VIEW); }
  if (V.guard) {
    const g = 2.1 * (s / (DOOR.h / VIEW));
    ctx.globalAlpha = 1 - k;
    sprite(V.guard, cx - (SIZE * g) / 2, cy + (DOOR.h / 2 - 5) * (s / (DOOR.h / VIEW)) - SIZE * g, g, { smooth: true });
  }
  ctx.restore();
}

function drawDoors(lift, now) {
  if (V.open >= 1) return;
  const half = DOOR.w / 2, move = half * V.open;
  ctx.save();
  ctx.beginPath(); ctx.rect(DOOR.x, DOOR.y, DOOR.w, DOOR.h); ctx.clip();
  ctx.drawImage(lift, DOOR.x, DOOR.y, half, DOOR.h, DOOR.x - move, DOOR.y, half, DOOR.h);
  ctx.drawImage(lift, MID, DOOR.y, half, DOOR.h, MID + move, DOOR.y, half, DOOR.h);
  if (V.moving) for (let i = 0; i < 3; i++) { // 一層一層的燈光從門上滑過去
    ctx.fillStyle = 'rgba(255,244,214,0.16)';
    ctx.fillRect(DOOR.x, DOOR.y - 24 + ((now / 3.2 + i * 46) % (DOOR.h + 26)), DOOR.w, 15);
  }
  ctx.restore();
}

export function drawLift(now) {
  ctx.fillStyle = C.night;
  ctx.fillRect(0, 0, W, H);
  const lift = battleBg('FLOOR_LIFT');
  if (V && lift) {
    const k = V.out, zoom = 1 + k * 0.72;
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, TALK.y); ctx.clip();
    ctx.translate(0, DOWN);
    if (V.open) drawOutside();
    if (k < 1) {
      ctx.globalAlpha = 1 - k * k;
      if (V.moving) ctx.translate(0, Math.round(Math.sin(now / 45)));
      ctx.translate(MID, DOOR.y + DOOR.h / 2); ctx.scale(zoom, zoom); ctx.translate(-MID, -DOOR.y - DOOR.h / 2);
      ctx.save(); // 牆：門洞留空
      ctx.beginPath(); ctx.rect(0, -DOWN - 2, W, VIEW + DOWN + 4); ctx.rect(DOOR.x, DOOR.y, DOOR.w, DOOR.h); ctx.clip('evenodd');
      ctx.drawImage(lift, 0, 0, W, 3, 0, -DOWN - 2, W, DOWN + 3); // 天花板往上接
      ctx.drawImage(lift, 0, 0);
      ctx.restore();
      drawDoors(lift, now);
      ctx.fillStyle = '#120a0c'; ctx.fillRect(LED.x, LED.y, LED.w, LED.h);
      ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.strokeRect(LED.x, LED.y, LED.w, LED.h);
      text(`${V.floor}F`, LED.x + LED.w / 2, LED.y + 3, V.moving && Math.floor(now / 120) % 2 ? '#ffe0a0' : AMBER, undefined, 'center');
      drawZone();
      drawTower(now);
      drawTeam(now);
    }
    ctx.restore();
  }
  talkBox();
  drawMenu();
}
