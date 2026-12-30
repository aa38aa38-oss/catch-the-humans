// 選單的「地圖」：第一頁是台灣地圖，看去過哪些地方；第二頁是那個地方的縮圖，看店面、工廠、天王在哪裡。
// 關卡之間搭火車、餐車、貨船、天燈的動畫也在這裡。
// 只負責看和選；要飛過去、重看劇情時回傳 { fly } 或 { story }，交給 main.js 處理。
import { NODES, STAGES, nextNode, nodeOf } from './data/stages.js';
import { MAPS } from './data/maps/index.js';
import { whyNot } from './radar.js';
import { AREAS } from './data/areas.js';
import { G, teamInds } from './save.js';
import { teamPower, wildRange } from './levels.js';
import { objects, isSeen, hasSkill, worker, npcPos } from './field.js';
import { RESCUES } from './data/rescues.js';
import { cooking } from './rescue.js';
import { LIFT_AT, liftOpen } from './tower.js';
import { TRIP_IDS, hasStamp, stampCount } from './trip.js';
import { battleBg, drawObject, needRoom } from './scenes.js';
import { mapImage, drawFlight, TILE } from './overworld.js';
import { W, H, inScene, talkBox, ctx, C, box, text, textWidth, sprite, menu, waitKey, waiters, sfx, say, sleep, drawText, drawMenu, clearText } from './ui.js';

let V = null; // 現在畫什麼：{ page: 'taiwan', sel } / { page: 'place', id, list, img, marks } / { page: 'ride', by, path, k }

const placeSeen = (node) => node.maps.some(isSeen);
/** 這些地圖上，還有哪些牲畜等著救 */
const waiting = (maps) => RESCUES.filter((r) => maps.includes(r.at[0]) && cooking(r.id));
/** 這張地圖有幾種野生人類、抓到幾種、等級範圍 */
function wild(id) {
  const areas = Object.values(MAPS[id].encounters ?? {}).map((a) => AREAS[a]);
  if (!areas.length) return null;
  const all = new Set(areas.flatMap((a) => a.encounters.map((e) => e.species)));
  const power = teamPower(teamInds().map((x) => x.level)); // 等級跟著隊伍走，這裡算現在會遇到的範圍
  return { band: [wildRange(power)[0], wildRange(power, areas.some((a) => a.special))[1]], all: all.size, got: [...all].filter((s) => G.best[s]).length };
}
const wildLine = (id) => {
  const w = wild(id);
  return w ? `野生人類 Lv.${w.band[0]}～${w.band[1]}　抓到 ${w.got}/${w.all} 種` : '這裡沒有野生人類。';
};

/** 縮圖上要標的東西：[圖示上的字, 顏色, 說明, 格子 x, y]。同一種有好幾個時，只有第一個寫說明 */
function marksOf(id) {
  const m = MAPS[id], marks = [], things = [...(m.signs ?? []), ...(m.npcs ?? [])];
  const middle = (list) => [list.reduce((s, p) => s + p.x, 0) / list.length, list.reduce((s, p) => s + p.y, 0) / list.length];
  const add = (ch, col, label, list) => { if (list.length) marks.push([ch, col, label, ...middle(list)]); };
  /** 隔壁格的算同一個（店門口常常佔兩格），分開的各標一個 */
  const each = (ch, col, label, list) => {
    const groups = [];
    for (const p of list) {
      const g = groups.find((x) => x.some((q) => Math.abs(q.x - p.x) + Math.abs(q.y - p.y) < 2));
      if (g) g.push(p); else groups.push([p]);
    }
    groups.forEach((g, i) => add(ch, col, i ? null : label, g));
  };
  if (m.trip) add(hasStamp(id) ? '✔' : '章', hasStamp(id) ? '#8a8c98' : '#e04848', hasStamp(id) ? '紀念章蓋了' : '紀念章', [m.trip.stamp]);
  each(m.trip ? '休' : '便', '#3f9a58', m.trip ? '休息處' : '便當店', things.filter((s) => s.heal));
  each(m.trip ? '買' : '超', '#3c70c8', m.trip ? '賣東西的' : '超商', things.filter((s) => s.shop));
  add('工', '#d8742c', id === 'RANCH' ? '管理台' : '合成工廠', (m.signs ?? []).filter((s) => s.action === 'ranch'));
  const boss = m.npcs?.find((n) => n.trainer?.leader);
  const beaten = boss && G.flags[boss.trainer.id];
  if (boss) add(beaten ? '✔' : '王', beaten ? '#8a8c98' : '#e04848', boss.trainer.name.replace('天王・', ''), [npcPos(boss)]);
  for (const r of waiting([id])) add('救', '#c02828', `救${r.name}`, [{ x: r.at[1] + 0.5, y: r.at[2] }]);
  if (id === LIFT_AT.map && liftOpen()) add('梯', '#a07818', '101 層電梯', [LIFT_AT]);
  const special = [];
  m.rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'X') special.push({ x, y }); }));
  add('★', '#d09a10', AREAS[m.encounters?.X]?.spot, special);
  return marks;
}

// ───────── 操作 ─────────
/** 打開地圖。回傳 null（看完了）、{ fly: 地圖 }、{ story: 地圖 } */
export async function mapScreen() {
  clearText();
  V = { page: 'taiwan', sel: NODES.indexOf(nodeOf(G.pos.map)) };
  try {
    for (;;) {
      const k = await waitKey(['LEFT', 'RIGHT', 'UP', 'DOWN', 'A', 'B']);
      if (k === 'B') return null;
      if (k !== 'A') {
        const to = nextNode(V.sel, k);
        if (to !== V.sel) { V.sel = to; sfx('move'); }
        continue;
      }
      if (!placeSeen(NODES[V.sel])) { sfx('rock'); continue; }
      sfx('blip');
      const r = await placeScreen(NODES[V.sel]);
      if (r) return r;
      V = { page: 'taiwan', sel: V.sel };
    }
  } finally {
    V = null;
  }
}

async function placeScreen(node) {
  const list = node.maps.filter(isSeen), sel = V.sel;
  let i = Math.max(0, list.indexOf(G.pos.map));
  const open = () => {
    const id = list[i], mine = V = { page: 'place', sel, id, list, i, img: mapImage(id), marks: marksOf(id) };
    needRoom(id).then(() => { if (V === mine) V.img = mapImage(id); }); // 景點的圖還沒載的話，載好再換上去
  };
  open();
  for (;;) {
    const k = await waitKey(['LEFT', 'RIGHT', 'A', 'B']);
    if (k === 'B') return null;
    if (k !== 'A') {
      if (list.length < 2) continue;
      i = (i + (k === 'LEFT' ? -1 : 1) + list.length) % list.length;
      sfx('move');
      open();
      continue;
    }
    sfx('blip');
    const id = list[i];
    const items = [hasSkill('FLY') && '飛過去', (STAGES[id] || MAPS[id].trip || id === 'TPE_PLAZA') && '看劇情', '返回'].filter(Boolean);
    const pick = items[await menu(items, { x: 252, y: 176 - items.length * 26, w: 128, h: items.length * 26 + 22, rowH: 26 })];
    if (pick === '飛過去') return { fly: id };
    if (pick === '看劇情') return { story: id };
  }
}

/** 搭交通工具在台灣地圖上移動。按 A 或 B 加速 */
export async function ride({ by, path, line }) {
  let fast = 1;
  const f = (k) => { if (k === 'A' || k === 'B') fast = 7; };
  V = { page: 'ride', by, path, k: 0 };
  waiters.add(f);
  try {
    const typed = say(line, { wait: false });
    let last = performance.now(), beat = 0;
    while (V.k < 1) {
      await new Promise((r) => requestAnimationFrame(r));
      const now = performance.now();
      V.k = Math.min(1, V.k + ((now - last) / 3000) * fast);
      last = now;
      if (now - beat > 420 && by !== 'lantern') { beat = now; sfx('motor'); }
    }
    await typed;
    await sleep(fast > 1 ? 80 : 500);
  } finally {
    waiters.delete(f);
    clearText();
    V = null;
  }
}

// ───────── 畫面 ─────────
/** 沿著折線走到第 k（0～1）的位置 */
function along(path, k) {
  const seg = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1]));
  let left = k * seg.reduce((a, b) => a + b, 0);
  for (let i = 0; i < seg.length; i++) {
    if (left <= seg[i] || i === seg.length - 1) {
      const t = seg[i] ? Math.min(1, left / seg[i]) : 1, [a, b] = [path[i], path[i + 1]];
      return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, left: b[0] < a[0], i };
    }
    left -= seg[i];
  }
}

function route(path, col, now) {
  ctx.setLineDash([5, 5]);
  ctx.lineDashOffset = now ? -now / 40 : 0;
  ctx.lineJoin = 'round';
  for (const [c, w] of [['rgba(40,30,30,0.6)', 5], [col, 2.5]]) {
    ctx.strokeStyle = c; ctx.lineWidth = w;
    ctx.beginPath(); path.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.stroke();
  }
  ctx.setLineDash([]);
}

/** 圓形圖示，中間一個字 */
function badge(ch, x, y, col, r = 10) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#ffffff'; ctx.stroke();
  text(ch, x, y - 8, '#ffffff', undefined, 'center');
}

function drawTaiwan(now) {
  const img = battleBg('TAIWAN');
  if (V.page === 'ride') {
   inScene(() => {
    if (img) ctx.drawImage(img, 0, 0, W, 192);
    route(V.path, '#ffffff', now);
    const at = along(V.path, V.k), bob = Math.sin(now / 90) * 1;
    if (V.by === 'lantern') drawFlight(ctx, G.animal.species, worker('FLY')?.species, at.x, at.y + 26 + bob, now, 0.75);
    else {
      drawObject(ctx, V.by, at.x, at.y + 12 + bob, 0.8, at.left);
      sprite(G.animal.species, at.x - 10, at.y - 28 + bob, 0.72, { flip: at.left });
    }
   });
    return talkBox();
  }
  ctx.fillStyle = C.night;
  ctx.fillRect(0, 0, W, H);
  if (img) ctx.drawImage(img, 0, 0, W, 192);
  box(0, 192, W, 96);
  // 走過的路線
  for (const [id, s] of Object.entries(STAGES)) if (s.ride && isSeen(id)) route(s.ride.path, '#ffe07a');
  const here = nodeOf(G.pos.map), sel = NODES[V.sel];
  for (const n of NODES) {
    if (n === sel) {
      const p = (now / 900) % 1;
      ctx.strokeStyle = `rgba(255,255,255,${1 - p})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(n.x, n.y, 9 + p * 12, 0, Math.PI * 2); ctx.stroke();
    }
    if (placeSeen(n) && waiting(n.maps).length) badge('救', n.x, n.y, '#c02828', n === sel ? 11 : 10);
    else if (n.side) badge('', n.x, n.y, !placeSeen(n) ? '#7a7c88' : hasStamp(n.id) ? C.win : '#3c70c8', n === sel ? 7 : 5); // 景點：小一點，蓋過章的是金色
    else if (placeSeen(n)) badge('', n.x, n.y, n === sel ? C.hpR : C.ball, n === sel ? 9 : 7);
    else badge('？', n.x, n.y, n === sel ? '#5a5c68' : '#7a7c88', n === sel ? 11 : 9);
  }
  if (here) sprite(G.animal.species, here.x - 12, here.y - 32 + Math.sin(now / 200) * 2, 0.86);
  const known = placeSeen(sel);
  text(known ? sel.name : '？？？', 20, 206);
  if (sel === here) text('目前在這裡', W - 20, 206, C.hpR, undefined, 'right');
  else if (known && sel.side) text(hasStamp(sel.id) ? '★ 蓋過章了' : '還沒蓋章', W - 20, 206, hasStamp(sel.id) ? C.win : C.soft, undefined, 'right');
  text(known ? wildLine(sel.maps.find((id) => isSeen(id) && MAPS[id].encounters) ?? sel.maps[0]) : `還沒去過。${sel.hint ? whyNot(sel.maps[0]) : ''}`, 20, 231, C.soft);
  text(known ? 'A 看地圖　B 返回' : 'B 返回', W - 20, 256, C.soft, undefined, 'right');
  text(`去過 ${NODES.filter(placeSeen).length}/${NODES.length}　章 ${stampCount()}/${TRIP_IDS.length}`, 20, 256, C.soft);
}

const PANEL = { x: 5, y: 34, w: 240, h: 214 }; // 縮圖放在這個框裡面
function drawPlace(now) {
  const { id, img, marks, list } = V;
  ctx.fillStyle = C.night;
  ctx.fillRect(0, 0, W, H);
  const k = Math.min(PANEL.w / img.width, PANEL.h / img.height);
  const w = Math.round(img.width * k), h = Math.round(img.height * k), x0 = PANEL.x + Math.round((PANEL.w - w) / 2), y0 = PANEL.y + Math.round((PANEL.h - h) / 2);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, x0, y0, w, h);
  ctx.restore();
  ctx.strokeStyle = '#f6f4ea'; ctx.lineWidth = 2;
  ctx.strokeRect(x0 - 1, y0 - 1, w + 2, h + 2);
  const at = (x, y) => [x0 + (x + 0.5) * TILE * k, y0 + (y + 0.5) * TILE * k];
  for (const [ch, col, , x, y] of marks) { const [px, py] = at(x, y); badge(ch, Math.max(x0 + 10, Math.min(x0 + w - 10, px)), Math.max(y0 + 10, Math.min(y0 + h - 10, py)), col, 9); }
  if (id === G.pos.map) {
    const [px, py] = at(G.pos.x, G.pos.y), p = (now / 900) % 1;
    ctx.strokeStyle = `rgba(255,90,120,${1 - p})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(px, py, 5 + p * 12, 0, Math.PI * 2); ctx.stroke();
    sprite(G.animal.species, px - 12, py - 20, 0.86);
  }
  // 上面：地名，下面：野生人類
  text(MAPS[id].name, 12, 9, '#f6f4ea');
  if (list.length > 1) text(`◀ ${V.i + 1}/${list.length} ▶`, W - 12, 9, '#ffe07a', undefined, 'right');
  // 右邊：圖例
  let y = 48;
  for (const [ch, col, label] of marks) {
    if (!label) continue;
    badge(ch, 258, y, col, 9);
    text(label, 271, y - 8, ch === '✔' ? '#a0a2ae' : '#f6f4ea');
    y += 27;
  }
  const chests = objects(id).filter((o) => o.kind === 'loot').length;
  if (chests) { drawObject(ctx, 'loot', 258, y + 11, 0.75); text(`寶箱剩 ${chests} 個`, 271, y - 8, '#f6f4ea'); }
  text(wildLine(id).replace('野生人類 ', ''), 12, 259, '#cfd0d8'); // 前一頁有寫，這裡短一點才放得下
  text('A 動作　B 返回', W - 12, 259, '#cfd0d8', undefined, 'right');
  drawMenu();
}

export function drawWorldMap(now) {
  if (!V) { ctx.fillStyle = C.night; ctx.fillRect(0, 0, W, H); return; }
  if (V.page === 'place') drawPlace(now);
  else drawTaiwan(now);
}
