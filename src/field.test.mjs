// 地圖機關測試：石頭、小樹、寶箱、游泳、飛天落點、每關劇情和旅行地圖
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
import fs from 'node:fs';
import { MAPS } from './data/maps/index.js';
import { TILES } from './data/tiles.js';
import { ITEMS } from './data/items.js';
import { AREAS } from './data/areas.js';
import { HUMANS, ANIMALS } from './data/index.js';
import { NODES, LANDING, STAGES, nextNode, nodeOf } from './data/stages.js';
import { SKILLS } from './data/skills.js';
import { G, newGame, load } from './save.js';
import { createIndividual } from './individual.js';
import { objects, objectAt, passable, ground, pushRock, resetRocks, npcAt, learnSkills, markVisited, worker, removeObject, hasSkill, isSeen } from './field.js';
import { STORY_ART, BATTLE_BG } from './scenes.js';
import { currentQuest } from './quests.js';

const assert = (c, m) => { if (!c) { console.error('✘ ' + m); process.exit(1); } };
const WAYS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const REGIONS = ['NIGHT_MARKET', 'HARBOR', 'GORGE', 'TOWER101'];
newGame('DOG');
const skills = (...ids) => ids.forEach((id) => { G.flags[`SKILL:${id}`] = true; });

// ───── 資料 ─────
for (const [id, m] of Object.entries(MAPS)) {
  for (const o of m.objects) {
    assert(ground(m, o.x, o.y), `${id} 的 ${o.kind} (${o.x},${o.y}) 不在地板上`);
    if (o.kind === 'loot') assert(ITEMS[o.item] && o.n > 0, `${id} 的寶箱 (${o.x},${o.y}) 沒有寫內容（loot）`);
  }
  for (const k of Object.keys(m.loot ?? {})) assert(m.objects.some((o) => o.kind === 'loot' && `${o.x},${o.y}` === k), `${id} 的 loot ${k} 那一格不是寶箱`);
  m.rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '8' && row[x - 1] !== '8') for (const d of [0, 1]) assert(row[x + d] === '8' && m.signs.some((s) => s.x === x + d && s.y === y && s.action === 'ranch'), `${id} 的工廠 (${x + d},${y}) 沒接好`);
    if (ch === '~') assert(m.encounters['~'] && AREAS[m.encounters['~']], `${id} 有深水但沒有游泳時的野生人類`);
  }));
  const [x, y, dir] = LANDING[id] ?? [];
  assert(m.rows[y] && passable(m, x, y) && !m.warps?.some((w) => w.x === x && w.y === y) && ['UP', 'DOWN', 'LEFT', 'RIGHT'].includes(dir), `${id} 的飛天落點不能站`);
  assert(nodeOf(id), `${id} 不在旅行地圖上`);
}

// ───── 走得到、繞不過、不會卡死（真的一格一格走，包含推石頭） ─────
/** 從 starts 這幾格出發能到的所有狀態（位置＋石頭），還有每個狀態是從哪裡來的 */
function walk(id, ...starts) {
  const m = MAPS[id], ids = new Map(); // 每一種石頭擺法給一個編號，比較字串快
  const layout = (rocks) => { const k = rocks ? rocks.at.join(';') : ''; if (!ids.has(k)) ids.set(k, ids.size); return ids.get(k); };
  const key = (s) => s.at * 10000 + s.y * 100 + s.x;
  const queue = starts.map(([x, y]) => ({ x, y, rocks: null, at: layout(null) })), states = new Map(queue.map((s) => [key(s), s])), back = new Map();
  G.pos = { map: id, x: starts[0][0], y: starts[0][1], dir: 'UP' };
  for (const s of queue) {
    G.rocks = s.rocks;
    for (const [dx, dy] of WAYS) {
      const nx = s.x + dx, ny = s.y + dy;
      let next = null;
      if (passable(m, nx, ny)) next = { x: nx, y: ny, rocks: s.rocks, at: s.at };
      else { const o = objectAt(nx, ny); if (o?.kind === 'rock' && pushRock(o, dx, dy)) next = { x: s.x, y: s.y, rocks: G.rocks, at: layout(G.rocks) }; }
      G.rocks = s.rocks;
      if (!next) continue;
      const k = key(next);
      if (!states.has(k)) { states.set(k, next); queue.push(next); }
      (back.get(k) ?? back.set(k, []).get(k)).push(key(s));
    }
  }
  resetRocks();
  const cells = new Set([...states.values()].map((s) => `${s.x},${s.y}`));
  return { states, back, has: (cx, cy) => cells.has(`${cx},${cy}`), near: (cx, cy) => WAYS.some(([dx, dy]) => cells.has(`${cx + dx},${cy + dy}`)), cells };
}
let total = 0;
for (const id of REGIONS) {
  const m = MAPS[id], dy = m.rows.length - 20;
  const [first, second, boss] = m.npcs.filter((n) => n.trainer);
  G.flags = {};
  skills('PUSH', 'SWIM');
  m.objects.filter((o) => o.kind !== 'rock').forEach((o) => { G.pos.map = id; removeObject(o); }); // 樹砍掉、寶箱打開之後
  const door = LANDING[id].slice(0, 2);
  let r = walk(id, door);
  assert([...r.cells].every((c) => Number(c.split(',')[1]) > first.y), `${id}：沒打贏第一個訓練家就能繞過去`);
  const factory = m.signs.filter((s) => s.action === 'ranch');
  assert(factory.some((s) => r.near(s.x, s.y)), `${id}：一進來走不到合成工廠`);
  G.flags[first.trainer.id] = true;
  r = walk(id, door);
  assert([...r.cells].every((c) => Number(c.split(',')[1]) > second.y), `${id}：沒打贏第二個訓練家就能繞過去`);
  assert(m.signs.filter((s) => s.heal || s.shop).every((s) => r.near(s.x, s.y)), `${id}：走不到便當店或超商`);
  G.flags[second.trainer.id] = true;
  r = walk(id, door);
  assert(r.near(boss.x, boss.y), `${id}：走不到天王面前`);
  assert(!m.warps.some((w) => w.y === 1 && r.has(w.x, w.y)), `${id}：沒打贏天王就能到下一關`);
  G.flags[boss.trainer.id] = true;
  r = walk(id, door, ...(m.warps.some((w) => w.y === 1) ? [[9, 2]] : [])); // 從下面進來，或從下一關走回來
  for (const w of m.warps) assert(r.has(w.x, w.y), `${id}：走不到出口 (${w.x},${w.y})`);
  for (const o of m.objects) if (o.kind === 'loot') assert(r.has(o.x, o.y), `${id}：拿不到寶箱 (${o.x},${o.y})`);
  m.rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'X') assert(r.has(x, y), `${id}：走不到特殊地點 (${x},${y})`); }));
  for (const s of m.signs) assert(r.near(s.x, s.y), `${id}：看板 (${s.x},${s.y}) 走不到旁邊`);
  // 不管石頭推成什麼樣子，每個出口都還走得到（離開地圖石頭就歸位）
  for (const row of new Set(m.warps.map((w) => w.y))) {
    const queue = [...r.states].filter(([, s]) => m.warps.some((w) => w.y === row && w.x === s.x && w.y === s.y)).map(([k]) => k), safe = new Set(queue);
    for (const k of queue) for (const p of r.back.get(k) ?? []) if (!safe.has(p)) { safe.add(p); queue.push(p); }
    const stuck = [...r.states.values()].find((s) => !safe.has(s.at * 10000 + s.y * 100 + s.x));
    assert(!stuck, `${id}：石頭推到這樣就到不了 y=${row} 的出口：${JSON.stringify(stuck)}`);
  }
  total += r.states.size;
  // 不會游泳就下不了水；不會推就推不動
  delete G.flags['SKILL:SWIM']; delete G.flags['SKILL:PUSH'];
  const dry = walk(id, door);
  assert(![...dry.cells].some((c) => { const [x, y] = c.split(','); return m.rows[y][x] === '~'; }), `${id}：不會游泳卻走進水裡`);
}
// 樹和寶箱會擋路，砍掉、打開之後才過得去
G.flags = {}; G.pos = { map: 'TPE_PLAZA', x: 18, y: 5, dir: 'UP' };
assert(!passable(MAPS.TPE_PLAZA, 18, 4) && !walk('TPE_PLAZA', [18, 5]).has(18, 3), '小樹沒有擋住路');
removeObject(objectAt(18, 4));
assert(passable(MAPS.TPE_PLAZA, 18, 4) && walk('TPE_PLAZA', [18, 5]).has(18, 3), '砍掉之後要過得去');
assert(objects('NIGHT_MARKET').length === MAPS.NIGHT_MARKET.objects.length, '看別張地圖時不受影響');
// 告示牌讓石頭歸位
skills('PUSH');
G.pos = { map: 'GORGE', x: 20, y: 16, dir: 'RIGHT' };
assert(pushRock(objectAt(21, 16), 1, 0) && objectAt(22, 16) && !objectAt(21, 16), '石頭往右一格');
assert(!pushRock(objectAt(9, 16), 0, 1), '訓練家還站在走道上，石頭推不過去');
resetRocks();
assert(objectAt(21, 16) && !objectAt(22, 16), '石頭歸位');

// ───── 能力：什麼時候學會、派誰去 ─────
newGame('DOG');
markVisited();
assert(learnSkills().length === 0, '一開始什麼都不會');
G.flags.RANCHED = true;
assert(learnSkills().join() === 'CUT' && learnSkills().length === 0, '參觀過養殖場就會砍樹，只通知一次');
// 舊存檔：在夜市、兩個徽章 → 砍樹、推石、飛天一次學會；到港口再學游泳
const done = Object.fromEntries(['CATCH', 'REST', 'CREW', 'RANCH', 'TRAIN', 'BEAR'].map((k) => [`Q:${k}`, true]));
Object.assign(G, { flags: { QUESTS: true, ...done, TRAIN_LEADER: true, BOSS_BEAR: true, 'BADGE:列車徽章': true, 'BADGE:火焰徽章': true }, pos: { map: 'NIGHT_MARKET', x: 9, y: 4, dir: 'UP' } });
markVisited();
assert(['TPE_PLAZA', 'TRAIN_GYM', 'NIGHT_MARKET'].every(isSeen) && !isSeen('HARBOR'), '舊存檔去過的地方');
assert(learnSkills().join() === 'CUT,PUSH,FLY' && !hasSkill('SWIM'), '舊存檔該會的能力');
assert(currentQuest().id === 'SAVE_HEN', '夜市的老母雞還等著救');
G.flags['Q:SAVE_HEN'] = true;
assert(currentQuest().id === 'PENGUIN', '後來才加的任務不會跑出來擋住進度');
G.pos.map = 'HARBOR'; markVisited();
assert(learnSkills().join() === 'SWIM', '到港口學會游泳');
G.humans = [createIndividual('human', 'ACE', 5, 'CHOICE'), createIndividual('human', 'ANGLER', 5, 'CHOICE')];
G.team = [];
assert(worker('SWIM') === null, '沒有人類就是自己來');
G.team = G.humans.map((h) => h.uid);
assert(worker('SWIM').species === 'ANGLER' && worker('CUT').species === 'ACE' && worker('PUSH').species === 'ACE', '派屬性對的人去');

// ───── 劇情和旅行地圖 ─────
const twoLines = (s, w) => { const ls = s.replaceAll('{animal}', '奇異果').split('\n'); return ls.length <= 2 && ls.every((l) => l.length <= w); };
const art = fs.readFileSync(new URL('./sprites.js', import.meta.url), 'utf8').match(/export const ART = (\[[^\]]*\])/)[1];
for (const [id, s] of Object.entries(STAGES)) {
  assert(MAPS[id].npcs.some((n) => n.trainer?.id === s.boss && n.trainer.leader), `${id} 的 boss 代號不對`);
  if (s.ride) assert(twoLines(s.ride.line, 21) && s.ride.path.length > 1, `${id} 的搭車文字太長`);
  for (const [bg, line, cast] of s.pages) {
    assert(STORY_ART.includes(bg) || BATTLE_BG.includes(bg), `${id} 的劇情圖 ${bg} 不存在`);
    assert(twoLines(line, 21), `${id} 的劇情文字太長：${line}`);
    for (const [who] of cast ?? []) assert(who[0] === '#' || HUMANS[who] || ANIMALS[who] || art.includes(`'${who}'`), `${id} 的角色 ${who} 不存在`);
  }
}
for (const [id, s] of Object.entries(SKILLS)) {
  assert(twoLines(s.story, 21) && twoLines(s.how, 21), `${id} 的說明太長`);
  assert(s.cry.every((c) => c.length <= 9), `${id} 的抱怨太長`);
}
// 方向鍵可以從任何一個地點走到其他每一個地點
for (let i = 0; i < NODES.length; i++) {
  const got = new Set([i]);
  for (const a of got) for (const k of ['LEFT', 'RIGHT', 'UP', 'DOWN']) got.add(nextNode(a, k));
  assert(got.size === NODES.length, `旅行地圖上，從 ${NODES[i].name} 用方向鍵到不了每個地方`);
}
console.log(`地圖機關、特殊能力與關卡劇情測試通過（走過 ${total} 種狀態）✔`);
