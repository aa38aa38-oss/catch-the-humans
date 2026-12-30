// 人類雷達：選一種人類，地上的腳印就帶路到牠出沒的地方，到了那裡也比較容易遇到牠。
// 這裡只有規則，不碰畫面（方便測試）。腳印畫在 overworld.js，箭頭和上面那行字在 main.js，選單在 radar-screen.js。
// 正在找誰記在 G.radar（人類代號，沒開就是 null）。
import { MAPS } from './data/maps/index.js';
import { AREAS, habitatsOf } from './data/areas.js';
import { NODES, nodeOf } from './data/stages.js';

import { G, SAVE_LOCK } from './save.js';
import { ground, objects, npcPos, npcsOf, isSeen, hasSkill } from './field.js';
import { zoneArea, inZone } from './wild.js';

/** 在牠的地盤，每走一步遇到人類的機率（平常是 8%）。遇到時有一半的機會就是牠：battle.js 的 rollWild */
export const RADAR_RATE = 0.15;

const WAYS = [[0, -1], [0, 1], [-1, 0], [1, 0]];
const at = (x, y) => y * 100 + x;


/** 路上的麻煩要花多少力氣（走一步是 1）。有別的路就會繞開，沒有才砍樹、推石頭、打訓練家；會遇敵的地方也盡量繞開，先走牲畜專用道，路上才不會一直被打斷 */
const EFFORT = { tree: 6, rock: 12, trainer: 40, zone: 4, wild: 2 };

/**
 * 從 (x, y) 往外走，回傳走得到的格子 [{ x, y, d 多費力, from 從哪一格來 }]，由輕鬆到費力。
 * fight：擋路的訓練家也算過得去（走過去打贏就好）。strict：石頭要真的推得動才算，不然只要會推石頭就當作過得去
 */
function walk(id, x, y, { fight = true, strict = false } = {}) {
  const m = MAPS[id], things = new Map(), exits = new Set((m.warps ?? []).map((w) => at(w.x, w.y)));
  for (const o of objects(id)) things.set(at(o.x, o.y), hasSkill({ tree: 'CUT', rock: 'PUSH' }[o.kind]) ? o.kind : 'wall');
  for (const n of npcsOf(m)) {
    const p = npcPos(n);
    things.set(at(p.x, p.y), fight && n.trainer && !G.flags[n.trainer.id] ? 'trainer' : 'wall');
  }
  const free = (cx, cy) => ground(m, cx, cy, false) && !things.has(at(cx, cy)) && !exits.has(at(cx, cy)); // 放得下石頭
  const found = [], done = new Set(), todo = [[{ x, y, d: 0, from: null, push: -1 }]]; // 第 d 格放「費力程度是 d」的格子
  for (let d = 0; d < todo.length; d++) for (const s of todo[d] ?? []) {
    const key = at(s.x, s.y) * 5 + s.push; // push：正推著石頭往哪個方向走
    if (done.has(key)) continue;
    done.add(key);
    found.push(s);
    if (d && exits.has(at(s.x, s.y))) continue; // 踩到出口就離開這張地圖了
    WAYS.forEach(([dx, dy], w) => {
      const nx = s.x + dx, ny = s.y + dy, thing = s.push === w ? 'rock' : things.get(at(nx, ny));
      if (thing === 'wall' || !ground(m, nx, ny)) return;
      if (thing === 'rock' && strict && !free(nx + dx, ny + dy)) return;
      const cost = d + (EFFORT[thing] ?? (inZone(m, nx, ny) ? EFFORT.zone : zoneArea(m, nx, ny) ? EFFORT.wild : 1));
      (todo[cost] ??= []).push({ x: nx, y: ny, d: cost, from: s, push: thing === 'rock' && strict ? w : -1 });
    });
  }
  return found;
}

let kept = { flags: null, n: 0, cells: new Map() };
/** 從 (x, y) 進到這張地圖走得到哪些格子。站著的這張每次重算；別張地圖沒變化（旗標一樣多）就用上次算好的，每走一步才不會頓一下 */
function reach(id, x, y, fight) {
  const cells = () => new Set(walk(id, x, y, { fight }).map((s) => at(s.x, s.y)));
  if (id === G.pos.map) return cells();
  const n = Object.keys(G.flags).length, k = `${id}|${x}|${y}|${fight}`;
  if (kept.flags !== G.flags || kept.n !== n) kept = { flags: G.flags, n, cells: new Map() };
  if (!kept.cells.has(k)) kept.cells.set(k, cells());
  return kept.cells.get(k);
}

/** 現在去得了哪些地圖：地圖代號 → { hops 換幾次地圖, next 先往哪張走, x, y 從哪一格進去 }。去過的、或現在就走得進去的才算 */
function trips() {
  const out = new Map([[G.pos.map, { hops: 0, next: null, x: G.pos.x, y: G.pos.y }]]);
  for (const [id, t] of out) {
    const free = reach(id, t.x, t.y, false);
    for (const w of MAPS[id].warps ?? []) {
      if (w.need && !hasSkill(w.need)) continue; // 還出不去的路（國道塞死了）
      if (!out.has(w.to) && (isSeen(w.to) || free.has(at(w.x, w.y)))) out.set(w.to, { hops: t.hops + 1, next: t.next ?? w.to, x: w.tx, y: w.ty });
    }
  }
  return out;
}

/** 還去不了的原因（最多 18 個字）。擋住路的是還沒學會的能力時，先說要學什麼 */
export function whyNot(map, tile = null) {
  if (tile === '~' && isSeen(map) && !hasSkill('SWIM')) return '他在水裡，要先學會游泳。';
  if (map === 'TPE_PLATFORM' && !isSeen(map) && !hasSkill('CUT')) return '剪票口被樹擋住，先學會砍樹。';
  if (map === 'HARBOR' && !isSeen(map) && G.flags.BOSS_BEAR && !hasSkill('FLY')) return '國道塞死了，先學會飛天。';
  return nodeOf(map).hint ?? '再往前走，就會到那裡。';
}

/**
 * 這種人類現在該去哪裡找：出沒地點的資料，再加上 hops 要換幾次地圖（還去不了的從 90 開始，越早能去的越小）、
 * next 先往哪張地圖走、locked 還去不了的原因（去得了就是 null）。一次查很多種時，把同一個 memo 傳進來會快很多
 */
export function locate(species, memo = {}) {
  memo.trips ??= trips();

  return habitatsOf(species).map((a) => {
    const trip = memo.trips.get(a.map);
    const tiles = trip && (memo[a.map] ??= new Set([...reach(a.map, trip.x, trip.y, true)].map((c) => MAPS[a.map].rows[Math.floor(c / 100)][c % 100]))); // 那張地圖走得到哪些格子
    const locked = tiles?.has(a.tile) ? null : whyNot(a.map, a.tile);
    const share = (a.encounters.find((e) => e.species === species)?.weight ?? 0) / a.encounters.reduce((s, e) => s + e.weight, 0);
    return { ...a, hops: trip?.hops ?? 90 + NODES.indexOf(nodeOf(a.map)), next: trip?.next, locked, share };
  }).sort((a, b) => !!a.locked - !!b.locked || a.hops - b.hops || (a.tile === '~') - (b.tile === '~') || b.share - a.share)[0];
}

/** 主角走到最輕鬆的目標格要經過哪些格子：[[x, y], …] */
function route(goal) {
  const { map, x, y } = G.pos;
  for (const strict of [true, false]) { // 石頭卡死了也先指個方向（離開地圖石頭就會歸位）
    let s = walk(map, x, y, { strict }).find((p) => p.d && goal(p.x, p.y));
    if (!s) continue;
    const path = [];
    for (; s.from; s = s.from) path.unshift([s.x, s.y]);
    return path;
  }
  return null;
}

const lives = (area, species) => !!AREAS[area]?.encounters.some((e) => e.species === species);
/** 正在找的人類會不會出現在這一區 */
export const nearby = (area) => !!G.radar && !SAVE_LOCK.on && lives(area, G.radar);

function plan() {
  const spot = locate(G.radar), m = MAPS[G.pos.map];
  if (spot.locked) return null;
  if (nearby(m.encounters?.[m.rows[G.pos.y]?.[G.pos.x]])) return { ...spot, here: true, path: [] };
  const goal = spot.hops ? (x, y) => m.warps.some((w) => w.x === x && w.y === y && w.to === spot.next) : (x, y) => m.rows[y][x] === spot.tile;
  const path = route(goal);
  return path && { ...spot, here: false, path };
}

let last = { key: null, plan: null };
/** 雷達現在的狀況：locate 的資料，再加上 here 已經到了、path 接下來要走的每一格。沒開雷達就是 null。走一步才重算一次 */
export function radarNow() {
  if (!G.radar || SAVE_LOCK.on) return null;
  const { map, x, y } = G.pos, key = [G.radar, map, x, y, Object.keys(G.flags).length, G.rocks?.at].join('|');
  if (last.key !== key) last = { key, plan: plan() };
  return last.plan;
}
