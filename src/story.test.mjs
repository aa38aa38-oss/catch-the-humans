// 主線故事和天王本領的測試：每一頁塞得進對話框、圖都在、舊存檔補播一次就好、五種本領照規則走。
const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
import fs from 'node:fs';
import assert from 'node:assert';
const { G, newGame } = await import('./save.js');
const D = await import('./data/story.js');
const S = await import('./story.js');
const { STORY_ART, BATTLE_BG } = await import('./scenes.js');
const { ANIMALS, HUMANS, MOVES } = await import('./data/index.js');
const { ANIMAL_ORDER } = await import('./data/animals.js');
const { MAPS } = await import('./data/maps/index.js');
const { npcsOf } = await import('./field.js');
const { currentQuest, claimQuest } = await import('./quests.js');
const { createIndividual } = await import('./individual.js');
const { createBattle, runTurn, replace, active } = await import('./battle.js');
const { TRICKS } = await import('./tricks.js');
const { hasArt, ART } = await import('./sprites.js');

// ───── 文字：最多兩行，一行 21 個字（名字用最長的「奇異果」算） ─────
let pages = 0;
const fits = (line, where) => {
  const ls = line.replace(/\{(animal|rival)\}/g, '奇異果').split('\n');
  pages++;
  assert(ls.length <= 2 && ls.every((l) => [...l].length <= 21), `${where} 太長：${line}`);
};
const page = (where) => ([art, line, cast]) => {
  fits(line, where);
  assert(STORY_ART.includes(art) || BATTLE_BG.includes(art), `${where}：scenes.js 沒有登記 ${art}`);
  assert(fs.existsSync(`art/bg/${art}.png`), `${where}：沒有圖 art/bg/${art}.png`);
  for (const [id] of cast ?? []) assert(id[0] === '#' || hasArt(id) || ART.includes(id) || ANIMALS[id], `${where}：沒有角色 ${id}`);
};
for (const hero of ANIMAL_ORDER) {
  S.opening(hero).forEach(page(`${hero} 的開場`));
  assert(S.rivalId(hero) !== hero && ANIMALS[S.rivalId(hero)], '勁敵不能是主角自己');
}
for (const [id, c] of Object.entries(D.CARDS)) {
  assert(Object.values(MAPS).some((m) => m.npcs?.some((n) => n.trainer?.id === id)) && MAPS[c.map], `圖卡 ${id} 找不到那位天王`);
  assert(c.pages.length >= 3 && c.pages.length <= 4, `${id} 的圖卡 3～4 頁`);
  c.pages.forEach(page(`圖卡 ${id}`));
}
const F = D.FINALE;
[...F.meet, ...F.truth, ...F.choices.flatMap((c) => c.pages), ...F.keys].forEach(page('最後一晚'));
for (const line of [F.ask, F.lost, F.again, D.TEA, D.TANG_ASK, ...D.TANG_TALK]) fits(line, '最後一晚的對白');
for (const [id, r] of Object.entries(D.RIVALS)) for (const line of [...r.first, ...r.second, ...r.win, ...Object.values(r.places), r.block, r.last, r.lose]) fits(line, `勁敵 ${id}`);
for (const [id, t] of Object.entries(TRICKS)) for (const line of [t.intro, t.hint]) fits(line, `本領 ${id}`);

// ───── 舊存檔：打贏過的關卡補播一次，之後就不再播；新遊戲看過開場就沒有東西要補 ─────
newGame('COW');
Object.assign(G.flags, { TRAIN_LEADER: true, BOSS_BEAR: true, BOSS_PENGUIN: true });
const missed = S.catchUp();
assert.equal(missed.length, D.poster('COW').length + ['TRAIN_LEADER', 'BOSS_BEAR', 'BOSS_PENGUIN'].reduce((s, id) => s + D.CARDS[id].pages.length, 0), '懸賞單＋三張圖卡');
assert(!S.catchUp(), '只補播一次');
assert(S.cardOf('HARBOR') === D.CARDS.BOSS_PENGUIN && !S.cardOf('GORGE'), '還沒打贏的站，重看劇情時不會先洩漏');
newGame('PIG');
G.flags.POSTER = true;
assert(!S.catchUp(), '新遊戲沒有要補的');

// ───── 勁敵：擋在兩位天王前面，打贏就讓開；天王已經打贏的舊存檔不會出現 ─────
for (const r of S.RIVAL_AT) {
  newGame('COW');
  const at = () => npcsOf(MAPS[r.map]).find((n) => n.rival);
  const boss = MAPS[r.map].npcs.find((n) => n.trainer?.id === r.boss);
  assert(at()?.sprite === 'DOG' && boss.x === r.x && boss.y === r.y - 1, `${r.map} 的勁敵要站在天王正前面`);
  G.animal.species = 'DOG';
  assert(at().sprite === 'SHEEP', '主角是奇異果，勁敵就是羊');
  G.flags[`RIVAL:${r.n}`] = true;
  assert(!at());
  delete G.flags[`RIVAL:${r.n}`]; G.flags[r.boss] = true;
  assert(!at(), '舊存檔不用回頭打');
}
for (const n of [1, 2, 3]) {
  const tr = S.rivalTrainer(n);
  assert(tr.team.length === 3 + n && tr.team.at(-1).kind === 'animal' && tr.team.slice(0, -1).every((t) => HUMANS[t.species]), `勁敵第 ${n} 場的隊伍`);
}

// ───── 最後一晚：打贏老鷹但還沒走完，箭頭帶回老鷹那裡；走完之後唐先生站在車站外面 ─────
newGame('DOG');
const tang = () => npcsOf(MAPS.TPE_PLAZA).find((n) => n.action === 'tang');
assert(!S.finalOpen() && !tang());
Object.assign(G.flags, { QUESTS: true, BOSS_EAGLE: true, CHAMPION: true, ...Object.fromEntries(['CATCH', 'REST', 'CREW', 'RANCH', 'CUT', 'TRAIN', 'BEAR', 'PENGUIN', 'BOAR', 'EAGLE'].map((k) => [`Q:${k}`, true])) });
for (const id of ['PIG', 'HEN', 'DUCK', 'GOAT', 'COW']) G.flags[`SAVED:${id}`] = G.flags[`Q:SAVE_${id}`] = true;
G.pos.map = 'HARBOR'; // 附近沒有支線的地方
assert(S.finalOpen() && currentQuest().id === 'FINAL' && !claimQuest(), '舊的破關存檔也要去走最後一晚');
G.flags.FINAL = true;
assert(!S.finalOpen() && claimQuest().quest.id === 'FINAL' && tang()?.sprite === 'NPC_TANG');
assert(!MAPS.TPE_PLAZA.npcs.some((n) => n.x === S.TANG_AT.x && n.y === S.TANG_AT.y) && MAPS.TPE_PLAZA.rows[S.TANG_AT.y][S.TANG_AT.x] === 'p', '唐先生站在空地上');
// 還沒有任務系統時的舊存檔：不可以因為這個任務而把主線全部跳過
newGame('PIG');
assert(currentQuest().id === 'CATCH', '新遊戲從第一個任務開始');

// ───── 天王的本領 ─────
const A = (sp, lv = 30) => createIndividual('human', sp, lv, 'CHOICE');
const bout = (id, mine, foes, rank = 0) => createBattle({ mode: 'trainer', seed: 7, teams: [mine, foes], trick: { id, rank } });
// 測試用的招式：每種屬性一招，一定打中、沒有附加效果
for (const el of ['FIRE', 'WATER', 'WIND', 'EARTH']) MOVES[`T_${el}`] = { name: el, kind: 'attack', element: el, pp: 99, power: 60, accuracy: 100 };
const MV = (el) => `T_${el}`;
const REST = Object.keys(MOVES).find((k) => MOVES[k].kind !== 'attack' && MOVES[k].effect?.stat && MOVES[k].effect.target !== 'foe');
/** 雙方血超多、只會我們指定的招，才看得清楚每一回合 */
const drill = (id, { mine = [REST], foe = [REST], rank } = {}) => {
  const st = bout(id, [A('ACE'), A('CHEF')], [A('MASON'), A('MINER')], rank);
  for (const s of [0, 1]) for (const f of st.sides[s].team) { f.stats.hp = f.hp = 9999; f.moves = [...(s ? foe : mine)]; f.pp = f.moves.map(() => 99); f.stats.spd = s ? 10 : 50; f.element = 'EARTH'; }
  return st;
};
let rounds = 0;
const go = (st, a = 0, b = 0) => { // 能力變化每回合清掉，傷害才比得出來
  for (const s of [0, 1]) {
    const f = active(st, s);
    Object.keys(f.stages).forEach((k) => { f.stages[k] = 0; });
    f.pp = f.moves.map(() => 99); // 次數用不完、也不會倒
    if (f.hp > 1 && f.hp < 5000) f.hp = 9999;
  }
  assert(++rounds < 2000, '測試跑不完，規則可能卡住了');
  return runTurn(st, [typeof a === 'number' ? { type: 'move', index: a } : a, { type: 'move', index: b }]);
};

{ // 補票：自己換人要扣體力，倒下補位不用；不會扣到倒下
  const st = drill('TICKET');
  const next = st.sides[0].team[1];
  let ev = go(st, { type: 'switch', slot: 1 });
  assert.equal(next.hp, 9999 - Math.ceil(9999 * 0.12), '換人扣一成多');
  assert(ev.some((e) => e.text?.includes('請補票')));
  st.sides[0].team[0].hp = 1;
  go(st, { type: 'switch', slot: 0 });
  assert.equal(st.sides[0].team[0].hp, 1, '只剩 1 點也不會倒下');
  st.sides[0].team[0].hp = 0; st.need = [0];
  const hp = next.hp;
  ev = replace(st, [1, null]);
  assert(next.hp === hp && !ev.some((e) => e.text?.includes('補票')), '補位免費');
}
{ // 越烤越旺：每回合 +1 階、最多 5；水屬性打中歸零；睡著不會變大
  const st = drill('GRILL', { mine: [REST, MV('WATER')] });
  for (let i = 0; i < 7; i++) go(st);
  assert.equal(st.trick.heat, 5);
  const ev = go(st, 1);
  assert(ev.some((e) => e.text?.includes('澆熄')) && st.trick.heat === 1, '澆熄之後從頭熱起');
  Object.assign(active(st, 1), { status: 'sleep', sleepTurns: 9 });
  go(st);
  assert.equal(st.trick.heat, 1, '睡著的時候不會變大');
}
{ // 冰殼：傷害減半，三下會碎；火一下就融化；換人重新包一層
  const st = drill('SHELL', { mine: [MV('EARTH'), MV('FIRE')] });
  const hit = (i) => { const f = active(st, 1), hp = f.hp; const ev = go(st, i); return [hp - f.hp, ev]; };
  const [half] = hit(0); hit(0);
  assert.equal(st.trick.shell, 1);
  const [, third] = hit(0);
  assert(st.trick.shell === 0 && third.some((e) => e.text?.includes('冰殼碎了')));
  const [full] = hit(0);
  assert(full > half * 1.5, `碎掉之後打得比較痛：${half} → ${full}`);
  active(st, 1).hp = 0; st.need = [1];
  replace(st, [null, 1]);
  assert.equal(st.trick.shell, 3, '下一位也包著冰');
  assert(hit(1)[1].some((e) => e.text?.includes('融化')) && st.trick.shell === 0);
}
{ // 蓄力衝撞：每三回合一次，先講再撞；出手之後歸零；睡著就取消
  const st = drill('CHARGE', { foe: [MV('EARTH')] });
  const seen = [];
  for (let i = 0; i < 7; i++) { const f = active(st, 0), hp = f.hp, was = st.trick.ready; go(st); seen.push([was, hp - f.hp, st.trick.ready]); }
  assert.deepEqual(seen.map(([w]) => w), [false, false, true, false, false, true, false], '每三回合撞一次');
  assert(seen[2][1] > seen[1][1] * 1.6 && seen[5][1] > seen[4][1] * 1.6, `蓄力的那一下比較痛：${seen.map((x) => x[1])}`);
  while (!st.trick.ready) go(st);
  Object.assign(active(st, 1), { status: 'sleep', sleepTurns: 9 });
  go(st);
  assert(!st.trick.ready && st.trick.count === 0, '睡著就取消');
}
{ // 飛上天：隔一回合飛起來；土打不到、風更痛、其他比較難中
  const E = MV('EARTH'), W = MV('WIND'), FI = MV('FIRE');
  const st = drill('TAKEOFF', { mine: [E, W, FI, REST] });
  const flying = [];
  for (let i = 0; i < 6; i++) { go(st, 3); flying.push(st.trick.air); }
  assert.deepEqual(flying, [true, false, true, false, true, false]);
  const up = () => { while (!st.trick.air) go(st, 3); };
  const dealt = (i) => { const f = active(st, 1), hp = f.hp; go(st, i); return hp - f.hp; };
  let hitE = 0, hitF = 0, wind = 0;
  for (let i = 0; i < 40; i++) { up(); hitE += dealt(0) > 0; up(); hitF += dealt(2) > 0; up(); wind += dealt(1) > 0; }
  assert(hitE === 0 && wind === 40 && hitF > 10 && hitF < 34, `飛起來：土 ${hitE}、火 ${hitF}、風 ${wind}（各 40 次）`);
}
{ // 本領的狀態是單純的資料；沒有本領的對戰完全不受影響
  const st = drill('SHELL');
  assert.deepEqual(JSON.parse(JSON.stringify(st.trick)), st.trick);
  assert(createBattle({ mode: 'pvp', seed: 1, teams: [[A('ACE')], [A('CHEF')]] }).trick === undefined);
  for (const [id, t] of Object.entries(TRICKS)) for (const v of Object.values(t)) if (Array.isArray(v)) assert.equal(v.length, 3, `${id} 要有三種強度`);
}
console.log(`主線故事與天王本領測試通過（${pages} 段文字）✔`);
