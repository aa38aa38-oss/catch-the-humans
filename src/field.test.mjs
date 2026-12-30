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
import { STORY_ART, BATTLE_BG, BIG_ROOMS } from './scenes.js';
import { TRIP_IDS, stampCount } from './trip.js';
import { ALBUM, ALBUM_FULL, NEARBY } from './data/maps/trips.js';
import { currentQuest, claimQuest, QUESTS } from './quests.js';
import { RIVAL_AT } from './story.js';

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
  const rival = RIVAL_AT.find((x) => x.map === id);
  if (rival) { // 勁敵站在天王正前面，要先打贏牠
    assert(r.near(rival.x, rival.y) && !r.near(boss.x, boss.y), `${id}：勁敵沒有擋在天王前面`);
    G.flags[`RIVAL:${rival.n}`] = true;
    r = walk(id, door);
  }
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
// ───── 景點大地圖：什麼能力都沒有、誰都沒打贏，就逛得到重點；有能力之後，每一格、每個寶箱都拿得到 ─────
let steps = 0;
for (const id of TRIP_IDS) {
  const m = MAPS[id], s = m.trip.stamp, door = LANDING[id].slice(0, 2), size = [m.rows[0].length, m.rows.length];
  assert(BIG_ROOMS.includes(id) && size.join('x') === (id === 'JIUFEN' ? '30x40' : '40x30'), `${id} 的大小和圖不一樣：${size}`);
  G.flags = {};
  let r = walk(id, door);
  assert(r.near(s.x, s.y), `${id}：走不到紀念章`);
  for (const w of m.warps) assert(r.has(w.x, w.y), `${id}：走不到出口 (${w.x},${w.y})`);
  for (const n of m.npcs) if (!n.cage) assert(r.near(n.x, n.y), `${id}：走不到 ${n.trainer?.name ?? n.prop ?? n.sprite} (${n.x},${n.y})`);
  for (const g of m.signs) if (g.action !== 'reset') assert(r.near(g.x, g.y), `${id}：看板 (${g.x},${g.y}) 走不到旁邊`);
  for (const ch of 'WFEVX') assert(m.rows.some((row, y) => [...row].some((c, x) => c === ch && r.has(x, y))), `${id}：走不到 ${ch}`);
  assert(m.npcs.filter((n) => n.trainer).length === 2 && [...m.signs, ...m.npcs].some((x) => x.heal) && [...m.signs, ...m.npcs].some((x) => x.shop), `${id} 要有兩個對手、休息的地方和賣東西的`);
  skills('PUSH', 'SWIM');
  G.pos.map = id;
  m.objects.filter((o) => o.kind !== 'rock').forEach(removeObject);
  const rocks = m.objects.filter((o) => o.kind === 'rock').map((o) => `${o.x},${o.y}`).join(' ');
  if (id === 'PINGXI') { // 石頭推來推去的組合太多，只試標準答案：上面那顆往上推，右邊那顆往右推
    assert(rocks === '24,3 25,3', `平溪的石頭換位置了：${rocks}`);
    G.pos = { map: id, x: 24, y: 4, dir: 'UP' }; resetRocks();
    assert(r.has(24, 4) && pushRock(objectAt(24, 3), 0, -1), '平溪：第一顆石頭推不動');
    G.pos.y = 3;
    assert(passable(m, 24, 3) && pushRock(objectAt(25, 3), 1, 0) && passable(m, 25, 3) && passable(m, 25, 2) && passable(m, 25, 1), '平溪：第二顆石頭推開也過不去');
    resetRocks();
    m.objects.filter((o) => o.kind === 'rock').forEach((o) => { G.flags[o.flag] = true; });
  } else assert(!rocks, `${id} 的石頭沒有檢查到`);
  const kept = m.objects;
  m.objects = kept.filter((o) => o.kind !== 'rock');
  r = walk(id, door);
  m.objects = kept;
  steps += r.cells.size;
  m.rows.forEach((row, y) => [...row].forEach((_, x) => { if (passable(m, x, y) && !kept.some((o) => o.kind === 'rock' && o.x === x && o.y === y)) assert(r.has(x, y), `${id}：(${x},${y}) 走不到`); }));
  for (const o of kept) if (o.kind === 'loot') assert(r.has(o.x, o.y), `${id}：拿不到寶箱 (${o.x},${o.y})`);
  for (const [shape, a, b, c, d, base] of m.tall) assert((shape === 'o' || shape === 'r') && [a, b, c, d, base].every(Number.isFinite) && a <= size[0] && base <= size[1] + 1, `${id} 的 tall 寫錯了：${[shape, a, b, c, d, base]}`);
}
// 紀念章任務：走進去才提示，蓋了就領獎；十個都蓋滿再領大獎
newGame('DOG');
for (const x of QUESTS) if (!x.side || x.id.startsWith('SAVE_')) G.flags[`Q:${x.id}`] = x.id !== 'DEX';
G.pos.map = 'TPE_PLAZA'; markVisited();
assert(currentQuest().id === 'DEX', '還沒打完天王，不會提醒集章');
TRIP_IDS.forEach((id, i) => {
  G.pos.map = id; markVisited();
  assert(currentQuest().id === `STAMP_${id}` && !claimQuest(), `${id} 沒有提示去蓋章`);
  G.flags[`STAMP:${id}`] = true;
  assert(claimQuest()?.quest.id === `STAMP_${id}` && stampCount() === i + 1, `${id} 蓋了章沒有獎勵`);
  assert((claimQuest()?.quest.id === 'STAMPS') === (i === 9), '集滿十個才有大獎');
});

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
assert(learnSkills().length === 0, '能力要找師傅學，走到哪裡都不會突然學會');
// 舊存檔：在夜市、兩個徽章 → 早就過了那兩個障礙，砍樹、推石直接會；飛天、游泳照新的規矩去學
const done = Object.fromEntries(['CATCH', 'REST', 'CREW', 'RANCH', 'TRAIN', 'BEAR'].map((k) => [`Q:${k}`, true]));
Object.assign(G, { flags: { QUESTS: true, ...done, TRAIN_LEADER: true, BOSS_BEAR: true, 'BADGE:列車徽章': true, 'BADGE:火焰徽章': true }, pos: { map: 'NIGHT_MARKET', x: 9, y: 4, dir: 'UP' } });
markVisited();
assert(['TPE_PLAZA', 'TRAIN_GYM', 'NIGHT_MARKET'].every(isSeen) && !isSeen('HARBOR'), '舊存檔去過的地方');
assert(learnSkills().join() === 'CUT,PUSH' && learnSkills().length === 0 && !hasSkill('FLY') && !hasSkill('SWIM'), '舊存檔該會的能力');
assert(currentQuest().id === 'SAVE_HEN', '夜市的老母雞還等著救');
G.flags['Q:SAVE_HEN'] = true;
assert(currentQuest().id === 'WALL_FLY', '後來才加的任務不會跑出來擋住進度');
G.pos.map = 'HARBOR'; markVisited();
G.flags['Q:SAVE_DUCK'] = true;
assert(learnSkills().join() === 'FLY' && claimQuest().quest.id === 'WALL_FLY' && claimQuest().quest.id === 'LEARN_FLY' && currentQuest().id === 'CARD_HARBOR', '已經在港口的舊存檔，一定飛得過來');
G.flags['BADGE:海潮徽章'] = true;
assert(learnSkills().join() === 'SWIM', '打贏過企鵝的舊存檔，一定游得過去');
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
    for (const [who] of cast ?? []) assert(who[0] === '#' || (who[0] === '@' && who.slice(1) === id) || HUMANS[who] || ANIMALS[who] || art.includes(`'${who}'`), `${id} 的角色 ${who} 不存在`);
  }
}
// 景點：一句話最多一頁（42 個字），劇情一頁兩行
/** 照遊戲的方式斷行（ui.js 的 wrap：標點不放在行首），數出幾行 */
const rows = (s, w = 348) => {
  let n = 1, cur = [];
  const size = (list) => list.reduce((a, c) => a + (c.charCodeAt(0) < 256 ? 8 : 16), 0);
  for (const ch of s.replaceAll('{animal}', '奇異果')) {
    if (size([...cur, ch]) <= w) { cur.push(ch); continue; }
    n++;
    cur = '，。、！？：；」』）'.includes(ch) ? [cur.at(-1), ch] : [ch];
  }
  return n;
};
const page = (s) => !s.includes('\n') && rows(s) <= 2;
for (const id of TRIP_IDS) {
  const m = MAPS[id], { stamp, pages } = m.trip;
  for (const [bg, line] of pages) assert((STORY_ART.includes(bg) || bg === id) && twoLines(line, 21), `${id} 的劇情有問題：${bg} ${line}`);
  assert(page(stamp.line) && rows(stamp.tip, 340) <= 2 && stamp.name.length <= 9 && Object.keys(stamp.gift).every((k) => ITEMS[k]), `${id} 的紀念章有問題`);
  for (const x of [...m.signs, ...m.npcs]) {
    const h = x.heal && [x.heal.ask, x.heal.bye, x.heal.done], t = x.trainer && [...x.trainer.intro, ...x.trainer.win, ...x.trainer.after];
    for (const line of [...(x.lines ?? []), ...(h ?? []), ...(t ?? [])]) assert(page(line), `${id} 的對話太長（${line.length} 個字）：${line}`);
    if (h) assert(x.heal.yes.length <= 5, `${id} 休息的按鈕太長：${x.heal.yes}`);
  }
}
for (const [bg, line] of [...ALBUM, ...ALBUM_FULL]) assert(STORY_ART.includes(bg) && twoLines(line, 21), `紀念章冊的文字太長：${line}`);
for (const [id, line] of Object.entries(NEARBY)) assert(rows(line, 340) <= 2 && MAPS[id].warps.some((w) => MAPS[w.to].trip), `${id} 的附近景點提示不對`);
for (const id of TRIP_IDS) assert(nodeOf(id).side && nodeOf(id).id === id, `${id} 在旅行地圖上要標成景點`);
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
console.log(`地圖機關、特殊能力、關卡劇情與景點大地圖測試通過（主線走過 ${total} 種狀態，景點 ${steps} 格）✔`);

// ───────── 點地圖走路（walk-to.js）─────────
{
  const { pathTo } = await import('./walk-to.js'), { default: check } = await import('node:assert/strict');
  const rows = ['.....', '.###.', '.#...', '.#.#.', '...#.'], w = 5, h = 5, open = (x, y) => rows[y][x] === '.';
  const walk = (from, path) => path.reduce(({ x, y }, d) => { const [dx, dy] = { UP: [0, -1], DOWN: [0, 1], LEFT: [-1, 0], RIGHT: [1, 0] }[d]; check.ok(open(x + dx, y + dy), '路不能穿牆'); return { x: x + dx, y: y + dy }; }, from);
  let r = pathTo({ x: 0, y: 0 }, { x: 2, y: 2 }, { w, h, open });
  check.deepEqual([walk({ x: 0, y: 0 }, r.path), r.far, r.path.length], [{ x: 2, y: 2 }, 0, 8]);
  r = pathTo({ x: 0, y: 0 }, { x: 2, y: 1 }, { w, h, open }); // 點到牆：走到旁邊那一格
  check.deepEqual([walk({ x: 0, y: 0 }, r.path), r.far], [{ x: 2, y: 0 }, 1]);
  check.deepEqual(pathTo({ x: 0, y: 0 }, { x: 0, y: 0 }, { w, h, open }), { path: [], far: 0 });
  r = pathTo({ x: 0, y: 0 }, { x: 4, y: 0 }, { w, h, open, cost: (x, y) => (y === 0 && x > 0 && x < 4 ? 9 : 1) }); // 遇敵區比較貴：繞得過去就繞
  check.ok(r.path[0] === 'DOWN' && r.path.length === 12, '要繞開比較貴的格子');
  r = pathTo({ x: 0, y: 0 }, { x: 4, y: 0 }, { w, h, open, stop: (x, y) => x === 2 && y === 0 }); // 出口不能穿過去
  check.equal(r.path[0], 'DOWN');
  console.log('點地圖走路測試通過 ✔');
}
