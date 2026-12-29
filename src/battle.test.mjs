// 執行：node src/battle.test.mjs
import assert from 'node:assert/strict';
import { createBattle, runTurn, replace, chooseAiAction, active, aliveSlots, gainExp, expToNext, rollWild } from './battle.js';
import { teamPower, wildRange, wildLevel, trainerPower, trainerLevels, AHEAD } from './levels.js';
import { createCapture, press, update, ring, quickChance, chaosOf, BEAT, HIT_AT } from './capture.js';
import { starsOf } from './stars.js';
import { describeMove, moveStats } from './move-text.js';
import { habitatsOf, isLocal } from './data/areas.js';
import { ANIMALS, HUMANS, MOVES, GRADES, AREAS, DATA_VERSION } from './data/index.js';
import { ANIMAL_ORDER } from './data/animals.js';
import { createIndividual, toWire, fromWire, learnedMoves, knownMoves, gainMove, swapMoves, refillPp, movesLearnedAt, learnableMoves, MOVE_SLOTS } from './individual.js';
import { TEAM_HUMANS } from './save.js';
import { TEAM_MAX } from './pvp.js';
import { MAPS, START, FIRST_RESPAWN } from './data/maps/index.js';
import { TRIP_IDS } from './trip.js';
import { inZone } from './wild.js';
import { synthesize, synthPlan, synthBlock, feedEffect, shipPrice, MAX_BOOST } from './ranch.js';
import { RECIPES } from './data/recipes.js';
import { CAREERS, NEWBIE } from './data/careers.js';
import { ITEMS, SHOP, STARTING_BAG } from './data/items.js';
import { makeFighter } from './battle.js';
import { TILES } from './data/tiles.js';
import { myPresence, checkOpponent, setupBattle, encodeAct, decodeAct, mustChoose, stepActions } from './pvp.js';

// ── 資料完整性（人類增加到 51 隻時，這裡會幫忙抓錯）──
const nos = new Set();
for (const [id, h] of Object.entries(HUMANS)) {
  assert.match(id, /^[A-Z][A-Z0-9_]*$/, `人類 id 格式：${id}`);
  for (const m of h.moves) assert.ok(MOVES[m], `${h.name} 的技能 ${m} 不存在`);
  assert.ok(['FIRE', 'EARTH', 'WIND', 'WATER'].includes(h.element), `${h.name} 的屬性`);
  assert.ok(!nos.has(h.no), `圖鑑編號重複：${h.no}`);
  nos.add(h.no);
  for (const k of ['appear', 'caught', 'breakout']) assert.ok(h.lines[k]?.length, `${h.name} 缺少 ${k} 台詞`);
}
for (const [id, m] of Object.entries(MOVES)) assert.ok(Number.isInteger(m.pp) && (m.pp > 0 || id === 'STRUGGLE'), `技能 ${id} 要有 PP`);
for (const sp of [...Object.values(ANIMALS), ...Object.values(HUMANS)]) {
  assert.ok(sp.moves.length >= 1 && sp.moves.length <= 4, `${sp.name} 初始招式 1～4 個`);
  for (const e of sp.learnset ?? []) {
    assert.ok(MOVES[e.move], `${sp.name} 學招表的 ${e.move} 不存在`);
    assert.ok(Number.isInteger(e.level) && e.level >= 2 && e.level <= 50, `${sp.name} 學招等級要在 2～50`);
  }
  for (const m of [...(sp.evolveMoves ?? []), ...(sp.tms ?? [])]) assert.ok(MOVES[m], `${sp.name} 的 ${m} 不存在`);
}
for (const a of Object.values(ANIMALS)) for (const m of a.moves) assert.ok(MOVES[m], `${a.name} 的技能 ${m} 不存在`);
for (const [id, area] of Object.entries(AREAS)) for (const e of area.encounters) assert.ok(HUMANS[e.species], `地區 ${id} 的 ${e.species} 不存在`);
// ── 地形遇敵：水邊只有水屬性…；每張有遇敵區的地圖都有特殊地點和限定人類 ──
for (const [id, a] of Object.entries(AREAS)) for (const e of a.encounters) assert.ok(!a.element || HUMANS[e.species].element === a.element, `${id} 的 ${e.species} 屬性不對`);
for (const id of Object.keys(HUMANS)) assert.ok(habitatsOf(id).length || HUMANS[id].star === 4 || CAREERS[id], `${id} 哪裡都抓不到`); // 神級人類的位置在 data/gods.js（gods.test.mjs 會檢查），社會新鮮人的出路見 sides.test.mjs
// ── 進化後的人類：普通地形沒有。主線地圖的特殊地點剛好藏三種，每一種只住一個地方；景點大地圖的特殊地點各藏一種，十個都不一樣 ──
{
  const hidden = (trip) => Object.values(AREAS).filter((a) => !!MAPS[a.map].trip === trip).flatMap((a) => a.rare), evolved = RECIPES.map((r) => r.to);
  assert.deepEqual(hidden(false).sort(), [...evolved].sort(), '藏在特殊地點的，要剛好是全部合成得出來的人類，不能重複');
  assert.ok(hidden(true).every((id) => evolved.includes(id)) && new Set(hidden(true)).size === TRIP_IDS.length, '景點藏的進化人類不能重複');
  for (const [id, a] of Object.entries(AREAS)) {
    assert.ok(!a.special ? !a.rare.length : MAPS[a.map].trip ? a.rare.length === 1 : a.rare.length === 2 || a.rare.length === 3, `${id} 藏的進化人類數量不對`);
    for (const e of a.encounters) assert.ok(!evolved.includes(e.species), `${HUMANS[e.species].name}要用合成的，不能在 ${id} 常常出現`);
  }
}
for (const [id, m] of Object.entries(MAPS)) {
  if (!m.encounters) continue;
  // 地區限定的人類只住主線地圖，不逛景點也抓得齊
  assert.equal(AREAS[m.encounters.X].encounters.some((e) => isLocal(e.species)), !m.trip, `地圖 ${id} 的地區限定人類不對`);
  for (const t of m.trip ? 'WFEVX' : 'WFEVX5') assert.ok(m.rows.some((r) => r.includes(t)) && m.look[t], `地圖 ${id} 缺少地形 ${t}`);
  // 每一種遇敵區都要有一塊夠大的，才能在裡面繞圈圈等人類出來（扣掉被專用道蓋住的格子）
  const big = {}, seen = new Set(), same = (t, x, y) => m.rows[y]?.[x] === t && inZone(m, x, y) && !seen.has(`${x},${y}`) && seen.add(`${x},${y}`);
  m.rows.forEach((r, y) => [...r].forEach((t, x) => {
    if (!'WFEVX'.includes(t) || !same(t, x, y)) return;
    const q = [[x, y]];
    for (const [a, b] of q) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (same(t, a + dx, b + dy)) q.push([a + dx, b + dy]);
    big[t] = Math.max(big[t] ?? 0, q.length);
  }));
  for (const [t, n] of Object.entries(big)) assert.ok(n >= (m.trip ? 15 : 18), `地圖 ${id} 的遇敵區 ${t} 太小（最大一塊 ${n} 格）`);
}
// ── 招式說明：每一招都講得出來，而且兩行放得下 ──
for (const id of Object.keys(MOVES)) {
  const d = describeMove(id);
  assert.ok(d.length > 3 && d.length <= 24 && !/undefined|NaN/.test(d + moveStats(id)), `招式 ${id} 的說明有問題：${d}`);
  assert.ok([...d].reduce((n, c) => n + (c.charCodeAt(0) < 256 ? 8 : 16), 0) <= 348, `招式 ${id} 的說明在「招式說明」頁一行放不下：${d}`);
}
// ── 地圖完整性 ──
// 訓練家打贏就會讓開，所以不算擋路；一般 NPC 會擋路
const walkable = (m, x, y) => TILES[m.rows[y]?.[x]] && !TILES[m.rows[y][x]].solid && !m.npcs?.some((n) => !n.trainer && n.x === x && n.y === y);
for (const [id, m] of Object.entries(MAPS)) {
  const w = m.rows[0].length;
  m.rows.forEach((r, y) => {
    assert.equal(r.length, w, `地圖 ${id} 第 ${y} 列寬度不一致`);
    for (const ch of r) assert.ok(TILES[ch], `地圖 ${id} 有未定義的格子「${ch}」`);
  });
  for (const area of Object.values(m.encounters ?? {})) assert.ok(AREAS[area], `地圖 ${id} 的地區 ${area} 不存在`);
  for (const wp of m.warps ?? []) {
    assert.ok(MAPS[wp.to], `地圖 ${id} 傳送到不存在的地圖 ${wp.to}`);
    assert.ok(walkable(m, wp.x, wp.y), `地圖 ${id} 的傳送點 (${wp.x},${wp.y}) 走不到`);
    assert.ok(walkable(MAPS[wp.to], wp.tx, wp.ty), `地圖 ${id} 傳送到 ${wp.to} (${wp.tx},${wp.ty}) 是牆`);
    assert.ok(!MAPS[wp.to].warps?.some((v) => v.x === wp.tx && v.y === wp.ty), `傳送落點不能又是傳送點（會無限傳送）`);
  }
  for (const n of m.npcs ?? []) {
    assert.equal(!!TILES[m.rows[n.y][n.x]].solid, !!n.cage, `地圖 ${id} 的 NPC (${n.x},${n.y}) 站在牆裡`); // 關在籠子裡的反過來，一定要在牆裡
    assert.ok(!n.cage || HUMANS[n.sprite], `籠子裡的 ${n.sprite} 不存在`);
    if (n.trainer) {
      for (const t of n.trainer.team) assert.ok(HUMANS[t.species] && GRADES.some((g) => g.id === t.gradeId), `訓練家 ${n.trainer.name} 的隊伍有問題`);
      if (n.sit) assert.ok(!TILES[m.rows[n.sit.y][n.sit.x]].solid, `訓練家 ${n.trainer.name} 坐的位置是牆`);
    }
  }
}
for (const p of [START, FIRST_RESPAWN]) assert.ok(walkable(MAPS[p.map], p.x, p.y), `起點 / 回復點 ${p.map} (${p.x},${p.y}) 走不到`);
// 每張地圖的每一格可以走的地方，都要能從起點走到（不會有被困住的區域）
{
  const seen = new Set();
  const q = [[START.map, START.x, START.y]];
  while (q.length) {
    const [mid, x, y] = q.pop();
    const key = `${mid},${x},${y}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const m = MAPS[mid];
    const wp = m.warps?.find((v) => v.x === x && v.y === y);
    if (wp) { q.push([wp.to, wp.tx, wp.ty]); continue; }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (walkable(m, x + dx, y + dy)) q.push([mid, x + dx, y + dy]);
  }
  for (const [id, m] of Object.entries(MAPS))
    m.rows.forEach((r, y) => [...r].forEach((_, x) => {
      if (walkable(m, x, y)) assert.ok(seen.has(`${id},${x},${y}`), `地圖 ${id} 的 (${x},${y}) 從起點走不到`);
    }));
}
for (const id of [...SHOP, ...Object.keys(STARTING_BAG)]) assert.ok(ITEMS[id], `道具 ${id} 不存在`);
assert.equal(GRADES.reduce((s, g) => s + g.rate, 0).toFixed(5), '1.00000', '肉質機率總和要是 100%');

const human = (sp, lv = 5, g = 'CHOICE') => createIndividual('human', sp, lv, g);
const animal = (sp, lv = 5) => createIndividual('animal', sp, lv);

// ── 野生戰鬥：隨機打 2000 場，不能當掉、一定分勝負 ──
let turnsTotal = 0;
for (let i = 0; i < 2000; i++) {
  const w = rollWild(Object.values(AREAS)[i % Object.keys(AREAS).length], Math.random, GRADES);
  const st = createBattle({
    mode: 'wild', seed: i,
    teams: [[animal(ANIMAL_ORDER[i % ANIMAL_ORDER.length]), human('FIREFIGHTER', 4)], [human(w.species, w.level, w.gradeId)]],
  });
  let turns = 0;
  while (st.winner === null && turns < 100) {
    const ev = runTurn(st, [{ type: 'move', index: turns % 4 === 3 ? 1 : 0 }, chooseAiAction(st, 1)]);
    assert.ok(ev.every((e) => e.t !== 'text' || !/\{\w+\}/.test(e.text)), '文字裡不能有沒填的 {變數}');
    if (st.need.length) replace(st, [aliveSlots(st, 0)[0], null]);
    turns++;
  }
  assert.ok(st.winner !== null, '戰鬥 100 回合內要結束');
  turnsTotal += turns;
}
console.log(`野生戰鬥平均 ${(turnsTotal / 2000).toFixed(1)} 回合`);

// ── 丟球失敗：這回合自己不出招，對方照常出手 ──
{
  const st = createBattle({ mode: 'wild', seed: 5, teams: [[animal('COW')], [human('ACE')]] });
  const hp0 = active(st, 0).hp;
  const ev = runTurn(st, [{ type: 'pass' }, { type: 'move', index: 0 }]);
  assert.ok(!ev.some((e) => e.t === 'lunge' && e.side === 0), '丟球失敗的回合自己不出手');
  assert.ok(active(st, 0).hp < hp0 || ev.some((e) => e.text === '但是沒有打中！'), '對方照常出手');
  assert.equal(decodeAct(encodeAct({ type: 'pass' })), null, '連線傳不出「不出招」');
}

// ── 換人 ──
{
  const st = createBattle({ mode: 'wild', seed: 1, teams: [[animal('COW'), human('ACE')], [human('THING')]] });
  const ev = runTurn(st, [{ type: 'switch', slot: 1 }, { type: 'move', index: 0 }]);
  assert.equal(ev[0].t, 'switch');
  assert.equal(active(st, 0).species, 'ACE');
  // 不合法的換人（換成自己）會被改成出招
  const ev2 = runTurn(st, [{ type: 'switch', slot: 1 }, { type: 'move', index: 0 }]);
  assert.ok(!ev2.some((e) => e.t === 'switch'));
}

// ── 可重現：同種子、同選擇 → 完全相同 ──
const playOut = (seed) => {
  const st = createBattle({ mode: 'pvp', seed, level: 50, teams: [[animal('PIG'), human('ACE'), human('IRON_FAN')], [animal('SHEEP'), human('THING')]] });
  const log = [];
  for (let t = 0; t < 200 && st.winner === null; t++) {
    log.push(...runTurn(st, [{ type: 'move', index: t % 2 }, { type: 'move', index: 0 }]));
    if (st.need.length) log.push(...replace(st, [aliveSlots(st, 0)[0], aliveSlots(st, 1)[0]]));
  }
  return JSON.stringify({ log, rng: st.rng, hp: st.sides.map((s) => s.team.map((f) => f.hp)) }); // 個體編號每次不同，不比
};
assert.equal(playOut(42), playOut(42), '同一顆種子要算出一樣的結果');
assert.notEqual(playOut(42), playOut(43), '不同種子要有不同結果');

// ── 連線 PK：模擬兩支手機各自計算 ──
{
  assert.equal(TEAM_MAX, TEAM_HUMANS + 1, '連線的隊伍上限要跟遊戲裡一樣');
  const teamA = [animal('CHICKEN', 9), human('ACE', 3, 'A5'), human('FIREFIGHTER', 12), human('MOUNTAIN_MONKEY', 9), human('BULL_KING', 20), human('ELSA', 20)];
  const teamB = [animal('COW', 50), human('THING', 7, 'PRIME'), human('IRON_FAN', 5), human('CHEF', 8), human('SANTA', 8), human('MINER', 8)];
  assert.ok(teamA.length === TEAM_MAX && teamB[0].moves.length === MOVE_SLOTS, '用滿隊、滿招測');
  const pa = myPresence({ nonce: 'aaa111', team: teamA });
  const pb = myPresence({ nonce: 'zzz999', team: teamB });
  assert.equal(pa.v, DATA_VERSION);
  assert.ok(checkOpponent(pb).ok && checkOpponent(pa).ok);
  assert.equal(checkOpponent({ ...pb, v: 'old' }).reason, 'version');
  assert.equal(checkOpponent({ ...pb, team: [toWire(teamB[1])] }).reason, 'team', '隊伍第一隻一定要是家畜');
  assert.equal(checkOpponent({ ...pb, team: [{ k: 'h', s: 'NOPE' }] }).reason, 'team');
  assert.equal(checkOpponent({ ...pb, team: [...pb.team, toWire(human('ACE'))] }).reason, 'team', '隊伍不能超過上限');
  assert.ok(JSON.stringify(myPresence({ nonce: 'x'.repeat(10), team: teamB, acts: Array(400).fill('m1') })).length < 4096, '狀態要小於 4KB');

  // 公平賽：肉質、強化都不算；無差別賽照算
  const fairA = setupBattle({ ...pa, mode: 'fair' }, { ...pb, mode: 'fair' });
  assert.ok(fairA.state.sides.every((s) => s.team.every((f) => f.gradeId === 'CHOICE' && f.boost === 0)), '公平賽不算肉質');
  const openA = setupBattle({ ...pa, mode: 'open' }, { ...pb, mode: 'open' });
  assert.ok(openA.state.sides.some((s) => s.team.some((f) => f.gradeId === 'A5')), '無差別賽照算肉質');
  assert.equal(checkOpponent({ ...pb, mode: 'weird' }).reason, 'mode');
  const A = setupBattle(pa, pb);
  const B = setupBattle(pb, pa);
  assert.equal(A.mySide, 0);
  assert.equal(B.mySide, 1);
  assert.ok(A.state.sides.every((s) => s.team.every((f) => f.level === 50)), 'PK 統一 Lv.50');

  // 每一步：需要選的一方隨機選，另一方傳 n；雙方各自套用
  const acts = [[], []];
  const logs = [[], []];
  for (let k = 0; k < 900 && A.state.winner === null; k++) {
    for (const s of [0, 1]) {
      let a = null;
      if (mustChoose(A.state, s)) {
        if (A.state.need.length) a = { type: 'switch', slot: aliveSlots(A.state, s).at(-1) };
        else a = Math.random() < 0.15 ? { type: 'switch', slot: Math.floor(Math.random() * TEAM_MAX) } : { type: 'move', index: Math.floor(Math.random() * 2) };
      }
      acts[s].push(encodeAct(a));
    }
    for (const [i, side] of [A, B].entries()) {
      const raw = [acts[0][k], acts[1][k]];
      const step = stepActions(side.state, raw);
      logs[i].push(...(side.state.need.length ? replace(side.state, step) : runTurn(side.state, step)));
    }
  }
  assert.ok(A.state.winner !== null, 'PK 要能打完');
  assert.equal(JSON.stringify(A.state), JSON.stringify(B.state), '兩支手機的戰況要完全一致');
  assert.equal(JSON.stringify(logs[0]), JSON.stringify(logs[1]));
  assert.deepEqual(decodeAct(encodeAct({ type: 'switch', slot: 3 })), { type: 'switch', slot: 3 });
  console.log(`PK 模擬：${acts[0].length} 步打完，雙方戰況一致`);
}

// ── PP：用一次少一次，用完會改用別招，全用完就垂死掙扎 ──
{
  const pigInd = { ...animal('PIG', 50), moves: ['BODY_SLAM', 'MUD_BATH'] };
  const thingInd = { ...human('THING', 50), moves: ['ROCK_PUNCH', 'STONE_BODY'] };
  const st = createBattle({ mode: 'wild', seed: 7, teams: [[pigInd], [thingInd]] });
  const pig = active(st, 0);
  runTurn(st, [{ type: 'move', index: 1 }, { type: 'move', index: 1 }]);
  assert.equal(pig.pp[1], 9, '滾泥巴 PP 10 → 9');
  pig.pp = [0, 3];
  const ev = runTurn(st, [{ type: 'move', index: 0 }, { type: 'move', index: 1 }]);
  assert.equal(pig.pp[1], 2, 'PP 用完的招式會改用還有 PP 的招式');
  assert.ok(ev.some((e) => e.t === 'text' && e.text.includes('滾泥巴')));
  pig.pp = [0, 0];
  const hp0 = pig.hp;
  const ev2 = runTurn(st, [{ type: 'move', index: 0 }, { type: 'move', index: 1 }]);
  assert.ok(ev2.some((e) => e.t === 'text' && e.text.includes('垂死掙扎')), '全用完要垂死掙扎');
  assert.ok(pig.hp < hp0, '垂死掙扎有反作用力');
  assert.deepEqual(decodeAct(encodeAct({ type: 'move', index: -1 })), { type: 'move', index: -1 });
}

// ── 新招式效果 ──
{
  const mk = (sp, moves, lv = 30, kind = 'animal') => ({ ...createIndividual(kind, sp, lv), moves });
  // 先制：慢的一方用「先有雞」也會先出手
  let st = createBattle({ mode: 'wild', seed: 3, teams: [[mk('CHICKEN', ['CHICKEN_FIRST'])], [mk('ACE', ['FIRE_FIST'], 90, 'human')]] });
  let ev = runTurn(st, [{ type: 'move', index: 0 }, { type: 'move', index: 0 }]);
  assert.ok(ev.find((e) => e.t === 'text').text.includes('先有雞'), '先制招先出手');
  // 吸血
  st = createBattle({ mode: 'wild', seed: 3, teams: [[mk('COW', ['REVERSE_MILKING'])], [mk('THING', ['STONE_BODY'], 30, 'human')]] });
  active(st, 0).hp = 10;
  ev = runTurn(st, [{ type: 'move', index: 0 }, { type: 'move', index: 0 }]);
  assert.ok(active(st, 0).hp > 10 && ev.some((e) => e.t === 'text' && e.text.includes('吸收')), '反向擠奶會回血');
  // 吃飽就睡：回滿、睡兩回合
  st = createBattle({ mode: 'wild', seed: 3, teams: [[mk('PIG', ['EAT_AND_SLEEP'])], [mk('THING', ['STONE_BODY'], 30, 'human')]] });
  active(st, 0).hp = 5;
  ev = runTurn(st, [{ type: 'move', index: 0 }, { type: 'move', index: 0 }]);
  assert.equal(active(st, 0).hp, active(st, 0).stats.hp);
  assert.equal(active(st, 0).status, 'sleep');
  assert.ok(ev.some((e) => e.t === 'status' && e.side === 0 && e.status === 'sleep'), '事件要寫出變成什麼狀態，畫面才知道什麼時候標「睡」');
  // 必中：命中降到最低也打得到
  st = createBattle({ mode: 'wild', seed: 3, teams: [[mk('SHEEP', ['SCAPEGOAT'])], [mk('THING', ['STONE_BODY'], 30, 'human')]] });
  active(st, 0).stages.acc = -6;
  for (let i = 0; i < 5; i++) assert.ok(!runTurn(st, [{ type: 'move', index: 0 }, { type: 'move', index: 0 }]).some((e) => e.text === '但是沒有打中！'));
  // 飛沙走石最多降 2 次
  st = createBattle({ mode: 'wild', seed: 3, teams: [[mk('PIG', ['MUD_BATH'], 50)], [mk('IRON_FAN', ['SANDSTORM'], 50, 'human')]] });
  for (let i = 0; i < 12; i++) runTurn(st, [{ type: 'move', index: 0 }, { type: 'move', index: 0 }]);
  assert.equal(active(st, 0).stages.acc, -2, '飛沙走石最多降 2 次');
}

// ── 養殖場：合成、出貨 ──
{
  const main = human('FIREFIGHTER', 10, 'CHOICE');
  const before = makeFighter(main, 0, 0).stats.atk;
  assert.ok(synthBlock(main, []), '沒有材料');
  assert.equal(synthBlock(main, [human('ACE'), human('THING')]), null, '不同種也可以合成');
  // 同種兩隻材料：種類不變、強化 +4、肉質升一級、拿到經驗值
  const plan = synthPlan(main, [human('FIREFIGHTER', 5), human('FIREFIGHTER', 5)]);
  assert.deepEqual([plan.species, plan.boost, plan.gradeId, plan.exp], ['FIREFIGHTER', 4, 'PRIME', 40]);
  synthesize(main, [human('FIREFIGHTER', 5), human('FIREFIGHTER', 5)]);
  assert.equal(makeFighter(main, 0, 0).name, '消防隊員+4');
  assert.ok(makeFighter(main, 0, 0).stats.atk > before, '能力變強');
  assert.ok(main.level > 10 || main.exp > 0, '材料給經驗值');
  // 同屬性 +1，不同屬性 +0
  assert.equal(synthPlan(human('ACE'), [human('CHEF')]).boost, 1);
  assert.equal(synthPlan(human('ACE'), [human('THING')]).boost, 0);
  // 選材料時的說明要跟真的合成結果一樣
  for (const [mats, m, kind, boost] of [[[], 'ACE', 'same', 2], [[], 'CHEF', 'element', 1], [[], 'THING', 'other', 0], [[], 'ASH', 'recipe', 1], [['CHEF'], 'ACE', 'same', 2]]) {
    const e = feedEffect(human('ACE'), mats.map((x) => human(x)), human(m, 9));
    assert.deepEqual([e.kind, e.boost, e.exp, e.block], [kind, boost, 36, null], `材料說明 ${m}`);
  }
  // 配方：誰當主體都可以。進化會多學到新物種的招，自己的舊招（帶上場的、存起來的）都不會不見
  for (const [a, b] of [['CHEF', 'ANGLER'], ['ANGLER', 'CHEF']]) {
    const m = human(a, 12), old = [...HUMANS[a].moves];
    m.stock = ['ROCK_PUNCH'];
    const mat = human(b), res = synthesize(m, [mat]);
    assert.equal(res.species, 'RAMSAY');
    assert.deepEqual([m.moves, m.stock], [old, ['ROCK_PUNCH']], '進化不會自己換掉招式');
    assert.deepEqual(res.learn, HUMANS.RAMSAY.moves, '學到新物種的招');
    assert.deepEqual(res.inherit, HUMANS[b].moves, '材料的招可以傳承');
    for (const id of res.learn) assert.equal(gainMove(m, id), 'on');
    assert.ok(m.moves.length === 4 && fromWire(toWire(m), 50), '新招舊招混著帶也可以連線');
    assert.equal(gainMove(m, res.inherit[0]), 'stock', '滿 4 招就先存起來');
  }
  const strong = (id) => Object.values(HUMANS[id].base).reduce((s, x) => s + x, 0);
  for (const r of RECIPES) {
    assert.ok(HUMANS[r.a] && HUMANS[r.b] && HUMANS[r.to] && r.hint, `配方 ${r.id} 有問題`);
    assert.ok(strong(r.to) >= Math.max(strong(r.a), strong(r.b)) + 20, `配方 ${r.id}：合成出來的要比材料強`);
  }
  for (const id of Object.keys(HUMANS)) assert.ok(HUMANS[id].star === 4 || CAREERS[id] || id === NEWBIE || RECIPES.some((r) => [r.a, r.b, r.to].includes(id)), `${HUMANS[id].name}沒有用在任何配方裡`);
  // 傳承來的招式可以拿去連線
  const heir = human('ACE', 8);
  assert.ok(synthPlan(heir, [human('THING')]).inherit.includes('ROCK_PUNCH'));
  heir.moves = [heir.moves[0], 'ROCK_PUNCH'];
  assert.ok(fromWire(toWire(heir), 50), '傳承招式可以傳');
  main.boost = MAX_BOOST;
  assert.ok(synthBlock(main, [human('FIREFIGHTER')]), '強化有上限');
  assert.ok(shipPrice(human('ACE', 10, 'A5')) > shipPrice(human('ACE', 10, 'CHOICE')), 'A5 比較貴');
  // 連線時強化次數也會傳過去
  const w = toWire(main);
  assert.equal(fromWire(w, 50).boost, MAX_BOOST);
  assert.equal(fromWire({ ...w, b: 99 }, 50).boost, 0, '不合理的強化次數當作 0');
}

// ── 等級跟著隊伍走 ──
{
  assert.equal(teamPower([5]), 5);
  assert.equal(teamPower([20, 20, 20]), 20);
  for (let i = 0; i < 500; i++) {
    const lv = Array.from({ length: 1 + (i % 5) }, () => 3 + Math.floor(Math.random() * 48)), top = Math.max(...lv), p = teamPower(lv);
    assert.ok(p <= top && p >= top - 5, '以最高等級為準，最多往下調 5 級');
    for (const special of [false, true]) {
      const [lo, hi] = wildRange(p, special), w = wildLevel(p, special);
      assert.ok(w >= lo && w <= hi && w >= 3 && w <= 50 && Math.abs(w - top) <= 8, '野生人類不會差太多');
    }
  }
  assert.equal(trainerPower(20), 20, '第一次挑戰：跟隊伍一樣強');
  assert.equal(trainerPower(12, 10), 10, '練過再來：對手不會跟著變強');
  assert.equal(trainerPower(20, 10), 20 - AHEAD, '但也不會落後太多');
  assert.equal(trainerPower(8, 10), 8, '換了比較弱的隊伍，對手也跟著降');
  for (const m of Object.values(MAPS)) for (const n of m.npcs ?? []) if (n.trainer) {
    assert.ok(n.trainer.team.every((t) => Number.isInteger(t.plus) && Math.abs(t.plus) <= 3), `${n.trainer.name}的隊伍要寫比玩家高幾級`);
    for (const p of [5, 25, 50]) assert.ok(trainerLevels(n.trainer.team, p).every((l) => l >= 3 && l <= 50));
  }
}

// ── 升級、等級上限 ──
{
  const cow = animal('COW');
  assert.deepEqual(gainExp(cow, expToNext(5) - 1), []);
  assert.deepEqual(gainExp(cow, 1), [6]);
  const old = animal('COW', 49);
  assert.deepEqual(gainExp(old, 100000), [50], '最高 Lv.50');
  assert.deepEqual(gainExp(old, 100000), []);
  assert.equal(old.exp, 0);
}

// ── 學招（用測試用的學招表）──
{
  const ace = HUMANS.ACE;
  const saved = ace.learnset;
  ace.learnset = [{ level: 8, move: 'WATER_JET' }, { level: 10, move: 'PALM_FAN' }, { level: 12, move: 'ROCK_PUNCH' }];
  assert.deepEqual(movesLearnedAt('human', 'ACE', 10), ['PALM_FAN']);
  assert.deepEqual(learnedMoves('human', 'ACE', 5), ['FIRE_FIST', 'FLAME_RING']);
  const big = createIndividual('human', 'ACE', 12);
  assert.deepEqual([big.moves, big.stock], [['FLAME_RING', 'WATER_JET', 'PALM_FAN', 'ROCK_PUNCH'], ['FIRE_FIST']], '超過 4 招時帶最後學的 4 招，其他存起來');
  // 換招：兩招互換，剩下的次數跟著招式走；換來換去不會把次數補滿，也不會弄丟招式
  big.pp = [3, 5, 5, 0];
  const all = [...knownMoves(big)].sort().join(), usable = (id) => (big.moves.includes(id) ? big.pp?.[big.moves.indexOf(id)] : big.stockPp?.[id]) ?? MOVES[id].pp;
  swapMoves(big, 3, 4);
  assert.deepEqual([big.moves[3], big.stock, usable('ROCK_PUNCH'), usable('FIRE_FIST')], ['FIRE_FIST', ['ROCK_PUNCH'], 0, MOVES.FIRE_FIST.pp]);
  swapMoves(big, 0, 3);
  assert.deepEqual([big.moves[0], big.moves[3], usable('FLAME_RING')], ['FIRE_FIST', 'FLAME_RING', 3], '帶上場的也可以互換順序');
  swapMoves(big, 1, 4);
  assert.equal(usable('ROCK_PUNCH'), 0, '用光的招換下去再換上來，還是用光的');
  assert.equal([...knownMoves(big)].sort().join(), all, '招式一個都沒少');
  refillPp(big);
  assert.ok(knownMoves(big).every((id) => usable(id) === MOVES[id].pp), '休息後全部回滿');
  assert.equal(gainMove(big, 'ROCK_PUNCH'), null, '已經會的招不會重複學');
  assert.ok(learnableMoves('human', 'ACE').has('ROCK_PUNCH'));
  const w = toWire(createIndividual('human', 'ACE', 12));
  assert.ok(fromWire(w, 50), '合法招式可以傳');
  assert.equal(fromWire({ ...w, m: ['LULLABY'] }, 50), null, '學不會的招式不能傳（防作弊）');
  assert.equal(fromWire({ ...w, m: ['FIRE_FIST', 'FIRE_FIST', 'FIRE_FIST', 'FIRE_FIST', 'FIRE_FIST'] }, 50), null, '最多 4 招');
  ace.learnset = saved;
}

// ── 收服：看準圈圈按 A（時間差 0.1 秒左右），看不同血量的成功率和要按幾下 ──
const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
let taps = 0, wins = 0;
const rateAt = (hpRatio, asleep = false) => {
  let ok = 0;
  for (let i = 0; i < 500; i++) {
    const c = createCapture({ hpRatio, asleep, strength: 1, gradeStruggle: 1 });
    let beat = 0, n = 0, aim = HIT_AT + gauss() * 0.1;
    while (!c.result) {
      update(c, 1 / 60);
      if (c.t >= aim) { if (press(c)) n++; beat++; aim = beat * BEAT + HIT_AT + gauss() * 0.1; }
    }
    if (c.result === 'caught') { ok++; taps += n; wins++; }
  }
  return ok / 500;
};
const table = [1, 0.6, 0.4, 0.25, 0.1].map((r) => [r, rateAt(r), rateAt(r, true)]);
for (const [r, a, s] of table) console.log(`血量 ${r * 100}%：收服率 ${(a * 100).toFixed(0)}%（睡著 ${(s * 100).toFixed(0)}%）`);
assert.ok(table[0][1] < 0.05, '滿血幾乎抓不到');
assert.ok(table[4][1] > 0.9, '剩 10% 血幾乎一定抓到');
assert.ok(taps / wins < 5, `抓一隻平均要按 ${(taps / wins).toFixed(1)} 下，太多了`);
console.log(`抓一隻平均按 ${(taps / wins).toFixed(1)} 下`);
{ // 一拍只算第一下：亂按不會比較快
  const c = createCapture({ hpRatio: 0.1 });
  assert.ok(press(c)); assert.equal(press(c), null, '同一拍按兩次只能算一次');
}
// 快速收服的機率要跟自己按差不多
for (const [r, a] of table) assert.ok(Math.abs(quickChance({ hpRatio: r }) - a) < 0.2, `快速收服在血量 ${r * 100}% 的機率跟自己按差太多`);
assert.equal(quickChance({ hpRatio: 1 }), 0, '快速收服：滿血抓不到');
assert.equal(quickChance({ hpRatio: 0.1 }), 1, '快速收服：剩 10% 一定抓到');
assert.ok(quickChance({ hpRatio: 0.3, ball: 0.7 }) > quickChance({ hpRatio: 0.3 }), '黏膠球比較好抓');
// 星級：球的星星比人類少，節奏就會亂；比較難，但是看準圈圈還是抓得到
assert.deepEqual([[1, 1], [2, 1], [1, 2], [1, 3], [1, 4], [3, 4]].map(([b, s]) => chaosOf(b, s)), [0, 0, 1, 2, 2, 1]);
for (const id in HUMANS) assert.ok(starsOf(id) >= 1 && starsOf(id) <= 4, `${id} 沒有星級`);
for (const it of Object.values(ITEMS)) if (it.kind === 'ball') assert.ok(it.star >= 1 && it.star <= 4, `${it.name} 沒有星級`);
const chaosRate = (hpRatio, chaos) => {
  let ok = 0;
  for (let i = 0; i < 500; i++) {
    const c = createCapture({ hpRatio, chaos }), miss = () => gauss() * (0.1 + chaos * 0.025); // 節奏越亂，按得越不準
    let beat = -1, aim = 0;
    while (!c.result) {
      if (c.beat !== beat) { beat = c.beat; aim = c.now.start + c.now.hit + miss(); }
      update(c, 1 / 60);
      const { gap } = ring(c);
      assert.ok(gap <= 1.0001 && Number.isFinite(gap), '圈圈的大小算錯了');
      if (c.t >= aim) { press(c); aim = Infinity; }
    }
    if (c.result === 'caught') ok++;
  }
  return ok / 500;
};
for (const chaos of [1, 2]) {
  const rates = [0.6, 0.4, 0.25, 0.1].map((r) => [chaosRate(r, chaos), quickChance({ hpRatio: r, chaos })]);
  console.log(`節奏${chaos === 1 ? '有點亂' : '很亂'}（血量 60、40、25、10%）：${rates.map(([a, q]) => `${(a * 100).toFixed(0)}%（快速 ${(q * 100).toFixed(0)}%）`).join('、')}`);
  assert.ok(rates[3][0] > 0.75, '節奏亂的時候，剩 10% 血也要抓得到');
}
console.log('戰鬥、連線與收服測試全部通過 ✔');
