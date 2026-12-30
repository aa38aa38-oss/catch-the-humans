// 救援劇情測試：站的位置、文字長度、圖有沒有做、覺醒的人類的規則、小幫助、任務順序、圓桌。執行：node src/rescue.test.mjs
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { RESCUES, TABLE } = await import('./data/rescues.js');
const { MAPS } = await import('./data/maps/index.js');
const { HUMANS, ANIMALS, GRADES } = await import('./data/index.js');
const { LANDING, NODES, nodeOf } = await import('./data/stages.js');
const { G, newGame, itemCount, addItem } = await import('./save.js');
const { guests: everyone, cooking, saved, rescueTrainer, layBalls, soup, tableReady, TABLE_AT } = await import('./rescue.js');
const { passable, npcsOf, npcAt, removeObject, objectAt } = await import('./field.js');
const { QUESTS, currentQuest, claimQuest, questPoint } = await import('./quests.js');
const { createIndividual } = await import('./individual.js');
const { createBattle, active, damageOf, hitMult, runTurn, rollWild, RADAR_LUCK, AWAKE_WEAK } = await import('./battle.js');
const { AREAS } = await import('./data/areas.js');
const { MOVES } = await import('./data/moves.js');
const { ART } = await import('./sprites.js');

const guests = (m) => everyone(m).filter((p) => p.action !== 'tower'); // 101 的電梯在 tower.test.mjs 檢查

// ───── 資料：圖都做好了、文字放得下 ─────
const len = (s) => [...s].reduce((n, c) => n + (c.charCodeAt(0) < 256 ? 0.6 : 1), 0); // 數字和空格比較窄
const fits = (s, where) => {
  const lines = s.replaceAll('{animal}', '奇異果').split('\n');
  assert(lines.length <= 2 && lines.every((l) => len(l) <= 21), `${where} 太長：${s}`);
};
const free = (s, where) => assert(s.replaceAll('{animal}', '奇異果').length <= 42, `${where} 太長：${s}`); // 對話會自己換行，最多兩行
assert(new Set(RESCUES.map((r) => r.id)).size === 5 && new Set(RESCUES.map((r) => nodeOf(r.at[0]).id)).size === 5, '五隻，一站一隻');
for (const r of RESCUES) {
  assert(HUMANS[r.who] && ART.includes(r.pet) && existsSync(`art/humans/${r.pet}.png`), `${r.id} 的圖`);
  for (const p of ['COOK', 'TRUTH']) assert(existsSync(`art/bg/${p}_${r.id}.png`), `缺圖 ${p}_${r.id}`);
  [...r.before, ...r.truth, r.join, r.perk].forEach((t) => fits(t, r.id));
  [...r.mid.flatMap((m) => m.lines), ...r.win, ...r.talk].forEach((t) => free(t, r.id));
  assert(r.title.length <= 14 && r.tip.length <= 42, `${r.id} 的任務文字太長`);
  assert(r.mid.every((m, i) => m.hp < (r.mid[i - 1]?.hp ?? 1)), `${r.id} 的中場劇情要照體力由多到少排`);
  assert(QUESTS.some((q) => q.id === r.after && !q.side), `${r.id} 的 after 不是主線任務`);
}
for (const [art, t] of [...TABLE.before, ...TABLE.choices.flatMap((c) => c.pages)]) { assert(existsSync(`art/bg/${art}.png`), `缺圖 ${art}`); fits(t, 'TABLE'); }
fits(TABLE.last, 'TABLE');

// ───── 站的位置：走得到、不會擋住出口、看板和別的路 ─────
const around = (x, y) => [[0, -1], [0, 1], [-1, 0], [1, 0]].map(([dx, dy]) => [x + dx, y + dy]);
function reach(id) {
  const m = MAPS[id], [sx, sy] = LANDING[id], seen = new Set([`${sx},${sy}`]), queue = [[sx, sy]];
  const open = (x, y) => passable(m, x, y) || objectAt(x, y)?.kind === 'rock'; // 石頭推得開
  for (const [x, y] of queue) for (const [nx, ny] of around(x, y)) if (!seen.has(`${nx},${ny}`) && open(nx, ny)) { seen.add(`${nx},${ny}`); queue.push([nx, ny]); }
  return seen;
}
const openMap = (id) => { // 訓練家都讓路、樹和寶箱都處理掉
  G.pos = { map: id, x: LANDING[id][0], y: LANDING[id][1], dir: 'UP' };
  for (const n of MAPS[id].npcs ?? []) if (n.trainer) G.flags[n.trainer.id] = true;
  (MAPS[id].objects ?? []).filter((o) => o.kind !== 'rock').forEach(removeObject);
  G.flags['SKILL:SWIM'] = true;
};
const same = (a, b) => [...a].filter((k) => !b.has(k));
for (const id of [...RESCUES.map((r) => r.at[0]), TABLE_AT.map]) {
  newGame('DOG'); openMap(id);
  const visitors = () => guests(MAPS[id]).filter((g) => !g.teach); // 師傅一直都在
  assert(visitors().length === 0, `${id}：還沒開始就有人`);
  const before = reach(id);
  if (id === TABLE_AT.map) RESCUES.forEach((r) => { G.flags[`SAVED:${r.id}`] = true; });
  else G.flags[`Q:${RESCUES.find((r) => r.at[0] === id).after}`] = true;
  const people = visitors();
  assert(people.length === (id === TABLE_AT.map ? 7 : 2), `${id}：該出現的人沒有出現`);
  const after = reach(id), near = (x, y) => around(x, y).some(([nx, ny]) => after.has(`${nx},${ny}`));
  for (const p of people) {
    assert(before.has(`${p.x},${p.y}`), `${id}：(${p.x},${p.y}) 不是空地`);
    assert(npcAt(MAPS[id], p.x, p.y) === p, `${id}：(${p.x},${p.y}) 已經有別人`);
    assert(near(p.x, p.y) || p.action === 'table', `${id}：走不到 (${p.x},${p.y}) 旁邊`);
  }
  assert(same(before, after).length === people.length, `${id}：擋住了 ${same(before, after)}`);
  for (const s of MAPS[id].signs ?? []) if (around(s.x, s.y).some(([x, y]) => before.has(`${x},${y}`))) assert(near(s.x, s.y), `${id}：看板 (${s.x},${s.y}) 被擋住了`);
}
assert(guests(MAPS.RANCH).filter((g) => g.action === 'table').some((g) => around(g.x, g.y).some(([x, y]) => passable(MAPS.RANCH, x, y))), '走得到主位');

// ───── 覺醒的人類：屬性沒有用，家畜打他加倍 ─────
newGame('PIG');
const r0 = RESCUES[0], tr = rescueTrainer(r0, HUMANS[r0.who].name);
assert(tr.id === 'SAVED:PIG' && tr.team.length === 1 && tr.team[0].awake);
const make = (awake) => createBattle({ mode: 'trainer', seed: 7, teams: [[createIndividual('animal', 'PIG', 20), createIndividual('human', 'ANGLER', 20)], [createIndividual('human', r0.who, 20, 'A5', awake ? { awake: true } : {})]] });
const st = make(true), boss = active(st, 1), plain = active(make(false), 1), [pig, angler] = st.sides[0].team;
assert(boss.awake && boss.element === null && boss.stats.hp > plain.stats.hp * 1.5 && boss.stats.atk === plain.stats.atk);
for (const el of ['FIRE', 'WATER', 'EARTH', 'WIND']) assert(hitMult(angler, boss, el) === 1 && hitMult(pig, boss, el) === AWAKE_WEAK, '只怕家畜');
assert(hitMult(angler, plain, 'WATER') === 2 && hitMult(pig, plain, null) === 1, '一般的人類不受影響');
const tackle = pig.moves.map((m) => MOVES[m]).find((m) => m.kind === 'attack');
const hit = (foe) => { const d = damageOf(pig, foe, tackle, () => 0.5); return typeof d === 'number' ? d : d.damage ?? d.dmg; };
assert(hit(boss) >= hit(plain) * 1.8, '家畜打他真的比較痛');
for (let i = 0; i < 60 && st.winner === null; i++) runTurn(st, [{ type: 'move', index: 0 }, { type: 'move', index: 0 }]);
assert(boss.hp < boss.stats.hp, '打得到');

// ───── 小幫助 ─────
newGame('DOG'); G.bag = {};
assert(layBalls() === 0 && itemCount('BALL') === 0, '還沒救出九層塔');
G.flags['SAVED:HEN'] = true; addItem('BALL', 3);
assert(layBalls() === 7 && itemCount('BALL') === 10 && layBalls() === 0, '補到 10 顆就好');
addItem('BALL', 20);
assert(layBalls() === 0 && itemCount('BALL') === 30, '已經很多了就不補');
const team = [{ hp: null }, { hp: 0 }, { hp: 50 }, { hp: 95 }];
soup(team, () => 100);
assert(team[2].hp === 50, '還沒救出薑母');
G.flags['SAVED:DUCK'] = true; soup(team, () => 100);
assert.deepEqual(team.map((x) => x.hp), [null, 0, 60, null], '倒下的不會站起來，補滿就是滿的');
const plaza = AREAS[Object.values(MAPS.TPE_PLAZA.encounters)[0]], want = plaza.encounters[0].species;
let odd = 5; const rand = () => ((odd = (odd * 16807) % 2147483647) / 2147483647);
const luck = (k) => { let n = 0; for (let i = 0; i < 4000; i++) n += rollWild(plaza, rand, GRADES, 5, want, k).species === want; return n / 4000; };

assert(luck(RADAR_LUCK.sharp) > luck(RADAR_LUCK.normal) + 0.1, '松露豬讓雷達更準');

// ───── 任務：到了那一站才提示，漏掉的最後再回頭找 ─────
newGame('DOG');
const flag = (...ids) => ids.forEach((id) => { G.flags[`Q:${id}`] = true; });
const at = (map) => { G.pos.map = map; return currentQuest().id; };
assert(at('TPE_HALL') === 'CATCH' && !cooking('PIG'));
flag('CATCH', 'REST', 'CREW', 'RANCH');
assert(at('RANCH') === 'SAVE_PIG' && at('TPE_PLAZA') === 'SAVE_PIG' && at('NIGHT_MARKET') === 'CUT' && cooking('PIG') && !cooking('HEN'));
G.pos.map = 'TPE_PLAZA';
assert(questPoint(currentQuest()), '箭頭指得到車站大廳');
G.flags['SAVED:PIG'] = true;
assert(!cooking('PIG') && saved('PIG') && claimQuest().quest.id === 'SAVE_PIG' && at('TPE_PLAZA') === 'CUT', '救完接著走主線');
flag('CUT', 'TRAIN');
assert(at('TPE_PLAZA') === 'CARD_NIGHT_MARKET' && at('NIGHT_MARKET') === 'SAVE_HEN');
flag('BEAR', 'PENGUIN', 'BOAR', 'EAGLE');
assert(at('TPE_PLAZA') === 'FINAL', '最後一晚還沒走完，先回去找老鷹');
flag('FINAL');
assert(at('TPE_PLAZA') === 'SAVE_HEN' && at('TOWER101') === 'SAVE_COW', '漏掉的最後再回頭找');
RESCUES.forEach((r) => { G.flags[`SAVED:${r.id}`] = true; });
for (const id of ['HEN', 'DUCK', 'GOAT', 'COW']) assert(claimQuest().quest.id.startsWith('SAVE_'), id);
assert(!tableReady() && at('TPE_PLAZA') === 'DEX', '天王還沒打完就不開飯');
G.flags.CHAMPION = true;
assert(tableReady() && at('GORGE') === 'TABLE' && questPoint(currentQuest()));
G.flags.TABLE = true;
assert(claimQuest().quest.id === 'TABLE' && currentQuest().id === 'LIFT');
// 舊存檔：主線走到一半的人，前面幾站的牲畜還是等著他
newGame('DOG'); delete G.flags.QUESTS; G.flags.RANCHED = true; G.flags['BADGE:列車徽章'] = G.flags['BADGE:火焰徽章'] = true;
assert(at('HARBOR') === 'SAVE_DUCK' && at('TPE_HALL') === 'SAVE_PIG' && cooking('HEN') && !cooking('GOAT'));

assert(NODES.length && ANIMALS.DOG && npcsOf(MAPS.TPE_HALL).length > 0);
console.log('✔ 救援劇情：位置、文字、圖、覺醒的人類、五個小幫助、任務順序、圓桌');
