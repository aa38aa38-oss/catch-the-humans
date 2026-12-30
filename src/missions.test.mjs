// 能力（遇到障礙 → 找師傅學 → 回來通過）、每一關打天王之前的任務卡、登場圖卡的測試
const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
const { MAPS } = await import('./data/maps/index.js');
const { SKILLS } = await import('./data/skills.js');
const { MISSIONS } = await import('./data/missions.js');
const { LANDING } = await import('./data/stages.js');
const { G, newGame, SAVE_LOCK } = await import('./save.js');
const { passable, objectAt, wallAt, metWall, storyWall, hasSkill, removeObject, npcAt, markVisited, GATE } = await import('./field.js');
const { missionOf, missionDone, missionStep, missionCount, sealed, freshSeals, sealKey, openCards, faceOf } = await import('./missions.js');
const { QUESTS, currentQuest, claimQuest, questLabel, questPoint } = await import('./quests.js');
const { rescueTrainer } = await import('./rescue.js');
const { rivalTrainer } = await import('./story.js');
const { rematchTrainer } = await import('./rematch.js');
const { RESCUES } = await import('./data/rescues.js');
const { ANIMALS } = await import('./data/animals.js');

const ART = readFileSync(new URL('./sprites.js', import.meta.url), 'utf8').match(/export const ART = (\[[^\]]*\])/)[1];
const drawn = (id) => ART.includes(`'${id}'`) && existsSync(`art/humans/${id}.png`);
/** 一頁最多兩行、一行 21 個字 */
const fits = (t, who) => { const ls = t.replaceAll('{animal}', '奇異果').split('\n'); assert.ok(ls.length <= 2 && ls.every((l) => l.length <= 21), `${who} 的文字太長：${t}`); assert.ok(!/undefined|\{(?!animal)/.test(t), `${who}：${t}`); };
const width = (s) => [...s].reduce((a, c) => a + (c.charCodeAt(0) < 256 ? 8 : 16), 0);
const WAYS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
/** 從這張地圖的入口走得到的格子。jump：訓練家都當作走得過去 */
function reach(id, [sx, sy] = LANDING[id]) {
  const m = MAPS[id], seen = new Set([`${sx},${sy}`]), queue = [[sx, sy]];
  G.pos = { map: id, x: sx, y: sy, dir: 'UP' };
  for (const [x, y] of queue) for (const [dx, dy] of WAYS) {
    const k = `${x + dx},${y + dy}`;
    if (!seen.has(k) && passable(m, x + dx, y + dy)) { seen.add(k); queue.push([x + dx, y + dy]); }
  }
  return seen;
}
const beside = (cells, x, y) => WAYS.some(([dx, dy]) => cells.has(`${x + dx},${y + dy}`));

// ───── 師傅：文字、圖、站的位置（什麼都不會也走得到，而且不擋路）─────
for (const [id, { wall, teacher, short }] of Object.entries(SKILLS)) {
  [...wall.lines, wall.idle, wall.again, teacher.early, teacher.lesson, ...teacher.after].filter(Boolean).forEach((t) => fits(t, short));
  assert.ok(wall.bump.length <= 6 && teacher.name.length <= 8 && drawn(teacher.who), `${short} 的師傅`);
  for (const p of [wall, teacher]) assert.ok(p.tip.length <= 42 && MAPS[p.at[0]].rows[p.at[2]]?.[p.at[1]], `${short} 的任務`);
  newGame('DOG');
  const [map, x, y] = teacher.at, m = MAPS[map], cells = reach(map);
  assert.equal(npcAt(m, x, y)?.teach, id, `${short} 的師傅不在那裡`);
  assert.ok(beside(cells, x, y), `${short}：走不到師傅旁邊`);
  assert.ok(!m.signs?.some((s) => s.x === x && s.y === y) && !m.warps.some((w) => Math.abs(w.x - x) + Math.abs(w.y - y) <= 1), `${short} 的師傅擋住出口或看板`);
  const at = npcAt(m, x, y), keep = { x: at.x, y: at.y };
  Object.assign(at, { x: -9, y: -9 }); // 師傅不在的時候
  const all = reach(map);
  Object.assign(at, keep);
  assert.deepEqual([...all].filter((c) => !cells.has(c)), [`${x},${y}`], `${short} 的師傅擋住了別的路`);
}

// ───── 障礙：學會之前真的過不去，學會之後就通了 ─────
newGame('DOG');
const exit = (map, to) => MAPS[map].warps.filter((w) => w.to === to);
{
  const near = () => exit('TPE_HALL', 'TPE_PLATFORM').every((w) => !reach('TPE_HALL').has(`${w.x},${w.y}`));
  assert.ok(near(), '發財樹沒有把剪票口擋住');
  G.pos.map = 'TPE_HALL';
  assert.equal(wallAt(MAPS.TPE_HALL, 17, 5), 'CUT');
  G.flags['SKILL:CUT'] = true;
  assert.equal(wallAt(MAPS.TPE_HALL, 17, 5), null);
  removeObject(objectAt(17, 5));
  assert.ok(!near(), '砍掉發財樹還是進不了月台');
}
for (const [map, x, y, id] of [['NIGHT_MARKET', 9, 8, 'PUSH'], ['NIGHT_MARKET', 9, 1, 'FLY'], ['NIGHT_MARKET', 10, 1, 'FLY'], ['HARBOR', 9, 10, 'SWIM']]) {
  newGame('DOG');
  G.pos.map = map;
  assert.ok(wallAt(MAPS[map], x, y) === id && storyWall(id), `${map} (${x},${y}) 要擋住還不會 ${id} 的人`);
  G.flags[`SKILL:${id}`] = true;
  assert.equal(wallAt(MAPS[map], x, y), null);
}
G.pos.map = 'LOTUS';
assert.ok(!storyWall('SWIM'), '別的地方的水，不演港口那一段');
newGame('DOG');
G.flags['SEEN:TPE_PLATFORM'] = true;
markVisited();
assert.ok(G.flags[`CUT:${GATE}`] && metWall('CUT') && !hasSkill('CUT'), '進過月台的舊存檔：樹不會長回來，還是可以去學砍樹');

// ───── 任務卡：資料 ─────
let words = 0;
for (const [map, m] of Object.entries(MISSIONS)) {
  const people = MAPS[map].npcs, boss = people.find((n) => n.trainer?.id === m.boss);
  assert.ok(boss?.trainer.leader && boss.trainer.badge === m.badge, `${map} 的天王`);
  [m.no, m.full, ...m.steps.map((s) => s.line)].forEach((t) => { fits(t, m.name); words++; });
  assert.ok(m.sub.length <= 18 && m.name.length <= 6 && [m.paper, m.ink].every((c) => /^#[0-9a-f]{6}$/.test(c)), `${m.name} 的卡片`);
  for (const s of m.steps) {
    assert.ok(s.seal.length === 2 && (s.who === '#DRINK' || drawn(s.who)), `${m.name}「${s.seal}」的印章`);
    const [kind, ...rest] = s.id.split(':');
    if (kind === 'SKILL') { assert.ok(SKILLS[rest[0]] && s.skill === rest[0]); continue; }
    assert.ok(s.tip.length <= 42 && s.goal.length <= 12 && s.at[0] === map, `${s.goal} 的任務文字`);
    const [, x, y] = s.at, n = people.find((p) => p.x === x && p.y === y);
    if (kind === 'GOT') assert.ok(MAPS[map].objects.some((o) => o.flag === s.id && o.x === x && o.y === y), `${s.goal}：沒有這個寶箱`);
    else if (kind === 'SIGN') assert.ok(n?.sign === s.id && n.sprite === s.who, `${s.goal}：沒有人簽名`);
    else assert.ok(n?.trainer?.id === s.id && n.trainer.sprite === s.who, `${s.goal}：對手不對`);
  }
}

// ───── 流程：每一步都指得到路，做完一格蓋一個章，集滿了天王才肯見 ─────
newGame('DOG');
Object.assign(G.flags, { QUESTS: true, MISSIONS: true });
for (const id of ['CATCH', 'REST', 'CREW']) G.flags[`Q:${id}`] = true;
const main = [];
/** 把現在的任務做完：flags 是玩家做了什麼 */
const play = (id, ...flags) => {
  const x = currentQuest();
  assert.equal(x.id, id, `現在應該是 ${id}`);
  assert.ok(width(`新任務：${questLabel(x)}`) <= 346, `任務欄放不下：${questLabel(x)}`);
  for (const f of [].concat(flags)) {
    const at = currentQuest().at;
    if (at) assert.ok(questPoint(currentQuest(), at[0]), id);
    G.flags[f] = true;
    for (const [map, i] of freshSeals()) { G.flags[sealKey(map, i)] = true; main.push(`${map}${i}`); }
  }
  assert.equal(claimQuest()?.quest.id, id, `${id} 沒有完成`);
};
play('WALL_CUT', 'WALL:CUT');
play('RANCH', 'SKILL:CUT');
G.flags['Q:SAVE_PIG'] = true;
play('CUT', `CUT:${GATE}`);
G.pos.map = 'TRAIN_GYM'; markVisited();
assert.deepEqual([missionOf('TRAIN_LEADER'), missionDone('TRAIN_GYM'), missionCount('TRAIN_GYM'), openCards()], ['TRAIN_GYM', false, '補票單 0/2', ['TRAIN_GYM']]);
play('CARD_TRAIN_GYM', 'TRAIN_RAT', 'TRAIN_SEAT');
assert.ok(missionDone('TRAIN_GYM'));
play('TRAIN', 'TRAIN_LEADER', 'BADGE:列車徽章');
assert.deepEqual(openCards(), [], '打贏之後，卡片就從背包收走');
G.flags['Q:SAVE_HEN'] = true;
G.pos.map = 'NIGHT_MARKET'; markVisited();
assert.equal(currentQuest().title, '蓋第一個章：彈珠台');
{
  const seen = [];
  for (const f of ['NM_CAT', 'NM_DUCK', 'WALL:PUSH']) { G.flags[f] = true; seen.push(currentQuest().title); }
  assert.deepEqual(seen, ['蓋第二個章：撈金魚', '去找黑熊老闆', '去陽明山學推石頭'], '要先撞到石頭，才會叫你去學');
}
assert.deepEqual(freshSeals(), [['NIGHT_MARKET', 0], ['NIGHT_MARKET', 1]]);
G.pos.map = 'YANGMING'; markVisited();
assert.equal(currentQuest().title, '去陽明山學推石頭', '到了陽明山先找師傅，紀念章等一下再蓋');
play('CARD_NIGHT_MARKET', 'SKILL:PUSH');
assert.equal(currentQuest().id, 'STAMP_YANGMING');
G.pos.map = 'NIGHT_MARKET';
play('BEAR', 'BOSS_BEAR', 'BADGE:火焰徽章');
G.flags['Q:SAVE_DUCK'] = true;
play('WALL_FLY', 'WALL:FLY');
play('LEARN_FLY', 'SKILL:FLY');
G.pos.map = 'HARBOR'; markVisited();
play('CARD_HARBOR', 'HB_FROG', 'HB_TURTLE', 'WALL:SWIM', 'SKILL:SWIM');
play('PENGUIN', 'BOSS_PENGUIN', 'BADGE:海潮徽章');
G.flags['Q:SAVE_GOAT'] = true;
G.pos.map = 'GORGE'; markVisited();
play('CARD_GORGE', 'GOT:GORGE:22,12', 'GG_MONKEY', 'GG_RAT'); // 飲料可以先拿
play('BOAR', 'BOSS_BOAR', 'BADGE:磐石徽章');
G.flags['Q:SAVE_COW'] = true;
G.pos.map = 'TOWER101'; markVisited();
play('CARD_TOWER101', 'TW_RABBIT', 'TW_STAFF', 'SIGN:TW_DUCK');
play('EAGLE', 'BOSS_EAGLE', 'BADGE:蒼空徽章');
assert.equal(main.length, Object.values(MISSIONS).reduce((n, m) => n + m.steps.length, 0), '每一格都蓋過一次章');
assert.deepEqual(freshSeals(), [], '蓋過的不會再蓋');
assert.ok(QUESTS.filter((x) => x.quiet).every((x) => !Object.keys(x.reward).length), '沒有通知的任務不能有獎勵，不然玩家不知道拿到了');

// 玩到一半的舊存檔：以前做過的不會一口氣全部重演，沒做完的接著做
newGame('DOG');
G.flags = { QUESTS: true, TRAIN_RAT: true, TRAIN_SEAT: true, TRAIN_LEADER: true, NM_CAT: true, 'BADGE:列車徽章': true, 'SKILL:CUT': true, ...Object.fromEntries(['CATCH', 'REST', 'CREW', 'RANCH', 'TRAIN', 'SAVE_PIG', 'SAVE_HEN'].map((k) => [`Q:${k}`, true])) };
G.pos = { map: 'NIGHT_MARKET', x: 9, y: 14, dir: 'UP' };
markVisited();
assert.ok(currentQuest().id === 'CARD_NIGHT_MARKET' && sealed('NIGHT_MARKET') === 1 && freshSeals().length === 0, '舊存檔接著集點');
assert.equal(missionStep('NIGHT_MARKET').goal, '蓋第二個章：撈金魚');
SAVE_LOCK.on = true;
G.flags.NM_DUCK = true;
assert.deepEqual(freshSeals(), [], '測試室裡不蓋章');
SAVE_LOCK.on = false;

// ───── 登場圖卡 ─────
const trainers = Object.values(MAPS).flatMap((m) => m.npcs ?? []).map((n) => n.trainer).filter(Boolean);
const bosses = trainers.filter((t) => faceOf(t));
assert.deepEqual(bosses.map((t) => t.id), ['TRAIN_LEADER', 'BOSS_BEAR', 'BOSS_PENGUIN', 'BOSS_BOAR', 'BOSS_EAGLE'], '只有館主和天王出圖卡，路上的小兵不用');
const cards = [...bosses, ...bosses.flatMap((t) => [1, 2].map((r) => rematchTrainer(t, r))), rivalTrainer(3), ...RESCUES.map((r) => rescueTrainer(r, 'ＯＯＯ'))].map(faceOf);
for (const c of cards) {
  assert.ok(c && existsSync(`art/boss/${c.id}.webp`), `${c?.name} 沒有大張的人像`);
  assert.ok(c.seat && c.name.length <= 9 && width(c.seat) <= 300 && !c.name.includes('・'), `${c.name} 的圖卡`);
  if (c.trick) assert.ok(c.trick.line.length <= 40 && c.trick.name.length <= 6, `${c.name} 的花招說明`);
}
for (const id of Object.keys(ANIMALS)) assert.ok(existsSync(`art/boss/${id}.webp`), `${id} 當勁敵時沒有大張的人像`);
assert.ok(!faceOf(rivalTrainer(1)) && !faceOf({ lift: {}, leader: true }), '前兩次遇到勁敵、101 層不用出圖卡');
console.log(`師傅、任務卡、登場圖卡測試通過（${Object.keys(SKILLS).length} 位師傅、${main.length} 個章、${words} 段任務台詞、${cards.length} 張圖卡）✔`);
