// 101 層挑戰測試：圖和文字、上樓的規則、對手強度、倒影、獎勵、存檔、電梯的位置、任務順序。執行：node src/tower.test.mjs
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
const store = {};
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } };
const { ZONES, GUARDS, TOP_STORY, LOCKED, RULES } = await import('./data/tower.js');
const { TOP, ZONE, LIFT_AT, liftOpen, isBoss, zoneOf, nextFloor, starts, boostAt, guardOf, guardTeam, mirrorTeam, rewardOf, recordWin } = await import('./tower.js');
const { MAPS } = await import('./data/maps/index.js');
const { HUMANS } = await import('./data/index.js');
const { ITEMS, SHOP } = await import('./data/items.js');
const { recipeTo } = await import('./data/recipes.js');
const { LANDING } = await import('./data/stages.js');
const { G, newGame, load, itemCount } = await import('./save.js');
const { guests } = await import('./rescue.js');
const { passable, npcAt } = await import('./field.js');
const { QUESTS, currentQuest } = await import('./quests.js');
const { createIndividual } = await import('./individual.js');
const { createBattle, runTurn, replace, chooseAiAction, aliveSlots, LEVEL_CAP } = await import('./battle.js');
const { ART } = await import('./sprites.js');
const { STORY_ART, BATTLE_BG } = await import('./scenes.js');

// ───── 圖都有、文字放得下（一行 21 個字，最多兩行）─────
const len = (s) => [...s].reduce((n, c) => n + (c.charCodeAt(0) < 256 ? 0.6 : 1), 0);
const fits = (s, where) => {
  const lines = s.replaceAll('{animal}', '奇異果').split('\n');
  assert(lines.length <= 2 && lines.every((l) => len(l) <= 21), `${where} 太長：${s}`);
};
const pic = (id) => assert(existsSync(`art/bg/${id}.png`) && [...STORY_ART, ...BATTLE_BG].includes(id), `缺圖 ${id}`);
assert.equal(ZONES.length * ZONE + 1, TOP, '10 區，加上第 101 層');
for (const z of ZONES) {
  pic(`FLOOR_${z.bg}`);
  fits(z.hello, z.name);
  assert(z.name.length <= 7, `${z.name} 名字太長，牌子放不下`);
}
assert.equal(new Set(ZONES.map((z) => z.bg)).size, ZONES.length, '每一區的圖都不一樣');
pic('FLOOR_LIFT'); pic('FLOOR_TOP');
for (const [art, name, line] of GUARDS) { assert(ART.includes(art), `缺圖 ${art}`); assert(len(`${name}：「${line}」`) <= 42, `${name} 的話太長`); }
for (const [art, t] of [...TOP_STORY.before, ...TOP_STORY.after]) { pic(art); fits(t, '頂樓'); }
[...LOCKED, ...RULES, ...TOP_STORY.win].forEach((t) => assert(len(t.replace('\n', '')) <= 42, `太長：${t}`));

// ───── 上樓：不會跳過天王，一直沒人倒下剛好每區打 4 場 ─────
const path = (clean) => { const out = []; for (let f = 1; f <= TOP; f = nextFloor(f, clean)) { out.push(f); if (f === TOP) break; } return out; };
assert.deepEqual(path(true).slice(0, 6), [1, 4, 7, 10, 11, 14]);
assert.equal(path(true).length, 41);
assert.equal(path(false).length, 101);
for (const p of [path(true), path(false)]) assert.equal(p.filter(isBoss).length, 10, '十位天王都要打到');
assert.equal(nextFloor(9, true), 10); assert.equal(nextFloor(8, true), 10); assert.equal(nextFloor(100, true), TOP);
assert.deepEqual(starts(0), [1]); assert.deepEqual(starts(9), [1]); assert.deepEqual(starts(10), [11, 1]);
assert.deepEqual(starts(37), [31, 21, 11, 1]); assert.equal(starts(100)[0], TOP); assert.equal(starts(TOP).length, 11);

// ───── 對手：屬性符合這一區、等級跟著隊伍、強化越高層越多 ─────
for (let floor = 1; floor < TOP; floor++) for (let k = 0; k < 12; k++) {
  const g = guardOf(floor), foes = guardTeam(g, 47), z = zoneOf(floor);
  assert(foes.length >= 1 && foes.length <= 6 && ART.includes(g.sprite) && g.line, `${floor} 層的守衛`);
  assert(len(`${g.name}：「${g.line}」`) <= 42, `${floor} 層：${g.name} 的話太長`);
  assert(foes.every((f) => f.level === 47 && f.boost === boostAt(floor) && f.boost >= 0 && f.boost <= 10), `${floor} 層的等級和強化`);
  assert.equal(!!g.boss, isBoss(floor));
  if (g.boss) { assert(foes.length >= 3, `${floor} 層的天王只帶 ${foes.length} 隻`); continue; }
  if (z.element) assert(foes.every((f) => HUMANS[f.species].element === z.element), `${floor} 層的屬性`);
  if (floor <= 30) assert(foes.every((f) => !recipeTo(f.species)), `${floor} 層太早出現要合成的人類`);
}
assert(guardTeam(guardOf(100), LEVEL_CAP + 9).every((f) => f.level === LEVEL_CAP), '等級不超過上限');
for (let f = 2; f < TOP; f++) assert(isBoss(f - 1) || boostAt(f) >= boostAt(f - 1), `${f} 層反而變弱`);
assert.equal(boostAt(1), 0); assert.equal(boostAt(100), 10);

// ───── 頂樓：跟自己一模一樣，不會動到原本的隊伍 ─────
newGame('DOG');
const mine = [createIndividual('human', 'ACE', 50, 'A5', { boost: 7, hp: 3, pp: [0, 1, 1, 1] }), Object.assign(G.animal, { level: 50, hp: 10 })];
const twins = mirrorTeam(mine);
twins.forEach((t, i) => {
  assert(t.uid !== mine[i].uid && t.species === mine[i].species && t.level === 50 && t.boost === mine[i].boost && t.hp === null && t.pp === null);
  assert.deepEqual(t.moves, mine[i].moves);
});
const moves = mine[0].moves.length;
twins[0].moves.pop();
assert(mine[0].hp === 3 && mine[0].pp[0] === 0 && mine[0].moves.length === moves, '改到原本的隊伍了');

// 真的打打看：每一種樓層都打得完
for (let floor = 1; floor <= TOP; floor += floor % 10 === 1 ? 3 : 6) {
  const team = ['HULK', 'ELSA', 'THOR', 'AKAINU', 'BATMAN'].map((s) => createIndividual('human', s, 50, 'PRIME', { boost: 5 }));
  const st = createBattle({ mode: 'trainer', seed: floor * 97, teams: [[...team, createIndividual('animal', 'PIG', 50)], floor === TOP ? mirrorTeam([...team, G.animal]) : guardTeam(guardOf(floor), 50)] });
  for (let i = 0; st.winner === null; i++) {
    assert(i < 400, `${floor} 層打不完`);
    runTurn(st, [chooseAiAction(st, 0), chooseAiAction(st, 1)]);
    if (st.need.length) replace(st, [0, 1].map((s) => (st.need.includes(s) ? aliveSlots(st, s)[0] : null)));
  }
}

// ───── 獎勵：第一次多很多，之後每次都有特級飼料；一般樓層沒有 ─────
newGame('PIG');
assert.equal(recordWin(4), null); assert.equal(G.tower, 4);
const money = G.money, p = recordWin(10);
assert(p.first && G.tower === 10 && itemCount('PREMIUM') === 2 && G.money === money + 1000);
assert(!recordWin(10).first && itemCount('PREMIUM') === 3 && G.tower === 10);
recordWin(7); assert.equal(G.tower, 10, '打低樓層不會讓紀錄變低');
for (let f = 10; f <= TOP; f = f === 100 ? TOP : f + 10) for (const first of [true, false]) {
  const r = rewardOf(f, first), line = `得到${[...r.items.map(([id, n]) => `${ITEMS[id].name} ×${n}`), `${r.money} 元`].join('、')}`;
  assert(r.items.some(([id]) => id === 'PREMIUM') && len(line) <= 21, `${f} 層的獎勵太長：${line}`);
}
assert.deepEqual(Object.keys(ITEMS).filter((id) => !SHOP.includes(id)), ['GOD_CRACK', 'PREMIUM'], '特級飼料和裂開的球是非賣品');

// ───── 存檔：樓層會記住；舊存檔從 0 開始；亂七八糟的值不會壞掉 ─────
G.tower = 57;
const { save } = await import('./save.js');
save(); G.tower = 0; assert(load() && G.tower === 57, '樓層沒有存到');
for (const [bad, want] of [[undefined, 0], ['abc', 0], [-4, 0], [999, TOP]]) {
  const d = JSON.parse(store['cth-save']); d.tower = bad; store['cth-save'] = JSON.stringify(d);
  assert(load() && G.tower === want, `存檔 ${bad} → ${G.tower}`);
}

// ───── 電梯：在牆上，從入口走得到；打贏老鷹才能搭 ─────
newGame('COW');
const m = MAPS[LIFT_AT.map], [sx, sy] = LANDING[LIFT_AT.map], seen = new Set([`${sx},${sy}`]), queue = [[sx, sy]];
for (const [x, y] of queue) for (const [nx, ny] of [[x, y - 1], [x, y + 1], [x - 1, y], [x + 1, y]]) if (!seen.has(`${nx},${ny}`) && passable(m, nx, ny)) { seen.add(`${nx},${ny}`); queue.push([nx, ny]); }
assert(seen.has(`${LIFT_AT.x},${LIFT_AT.y + 1}`), '走不到電梯前面');
assert.equal(m.rows[LIFT_AT.y][LIFT_AT.x], 'l', '電梯要放在牆上，才不會擋路');
assert.equal(npcAt(m, LIFT_AT.x, LIFT_AT.y)?.action, 'tower');
assert(guests(m).some((g) => g.prop === 'elevator') && !liftOpen());
G.flags.CHAMPION = true; assert(liftOpen());

// ───── 任務：在台北101 先提示電梯；過了 10 層之後，在別的地方回到圖鑑任務 ─────
for (const q of QUESTS) if (!q.side && q.id !== 'DEX') G.flags[`Q:${q.id}`] = true;
for (const id of ['PIG', 'HEN', 'DUCK', 'GOAT', 'COW']) G.flags[`SAVED:${id}`] = G.flags[`Q:SAVE_${id}`] = true;
G.flags['Q:TABLE'] = true;
const at = (map) => { G.pos = { map, x: 5, y: 5, dir: 'DOWN' }; return currentQuest()?.id; };
assert.equal(at('TOWER101'), 'LIFT'); assert.equal(at('TPE_PLAZA'), 'LIFT');
G.tower = 10; G.flags['Q:LIFT'] = true;
assert.equal(at('TOWER101'), 'TOP'); assert.equal(at('TPE_PLAZA'), 'STAMPS');
G.flags['Q:STAMPS'] = true; assert.equal(at('TPE_PLAZA'), 'DEX');
G.flags['Q:DEX'] = true; assert.equal(at('TPE_PLAZA'), 'TOP');
G.flags['Q:TOP'] = true; assert.equal(at('TOWER101'), undefined);

console.log('101 層挑戰測試通過（10 區、最少 41 場）✔');
