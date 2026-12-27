// 路人支線、住進養殖場的牲畜、社會新鮮人的出路、誘餌的測試
const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
import assert from 'node:assert';
import fs from 'node:fs';
const { G, newGame, save, load, healAll } = await import('./save.js');
const { HUMANS, GRADES, ANIMALS } = await import('./data/index.js');
const { ITEMS } = await import('./data/items.js');
const { MAPS } = await import('./data/maps/index.js');
const D = await import('./data/sides.js');
const { sideStep, claw, clawLeft } = await import('./sides.js');
const { petIn, joinPet, swapHero, canJoin } = await import('./pets.js');
const { rivalId } = await import('./story.js');
const { npcsOf, npcAt, passable } = await import('./field.js');
const { onLane } = await import('./wild.js');
const { CAREERS, NEWBIE, GROWN, HOLD } = await import('./data/careers.js');
const { careerAfterBattle, careerAfterRide, careerPaths, holdBack, turnInto, NEED } = await import('./careers.js');
const { createIndividual, knownMoves } = await import('./individual.js');
const { rollWild } = await import('./battle.js');
const { AREAS } = await import('./data/areas.js');
const { starsOf } = await import('./stars.js');
const { ART } = await import('./sprites.js');

let pages = 0;
const fits = (line, where) => {
  const ls = line.replaceAll('{rival}', '奇異果').replaceAll('{item}', '大滴雞精 ×1').split('\n');
  pages++;
  assert(ls.length <= 2 && ls.every((l) => [...l].length <= 21), `${where} 太長：${line}`);
};

// ───── 支線的資料 ─────
newGame('GOAT' in ANIMALS ? 'GOAT' : 'SHEEP');
for (const s of D.SIDES) {
  [...s.ask, s.question, s.join, ...(s.after ?? []), ...s.pick.flatMap((p) => p.say)].filter(Boolean).forEach((t) => fits(t, s.id));
  assert(MAPS[s.map] && s.pick.length === 2 && s.steps > 0 && fs.existsSync(`art/bg/${s.bg ?? s.map}.png`), s.id);
  for (const id of [s.who, ...s.cast.map((c) => c[0])]) assert(ART.includes(id) && fs.existsSync(`art/humans/${id}.png`), `${s.id} 沒有 ${id} 的圖`);
  for (const p of s.pick) {
    assert(p.label.length <= 6 && (p.money || p.items || p.heal || p.human), `${s.id} 的「${p.label}」沒有好處`);
    for (const [id, n] of Object.entries(p.items ?? {})) assert(ITEMS[id] && n > 0, `${s.id} 的 ${id}`);
  }
  if (s.pet) assert(D.PETS[s.pet] && s.join, s.id);
}
for (const map of ['TPE_PLAZA', 'NIGHT_MARKET', 'HARBOR', 'GORGE', 'TOWER101']) assert.equal(D.SIDES.filter((s) => s.map === map).length, 2, `${map} 要兩個支線`);
for (const [id, p] of Object.entries(D.PETS)) { fits(p.talk, id); assert(ANIMALS[id]); }
[D.RIVAL_JOIN, ...D.CLAW.first, ...D.CLAW.miss, D.CLAW.hit, GROWN, HOLD, ...Object.values(CAREERS).flatMap((c) => c.why), ...D.INSIDE].forEach((t) => fits(t, '其他'));

// ───── 告示牌、夾娃娃機、牲畜的位置：不擋路，前面站得到人 ─────
G.barn = Object.keys(ANIMALS).map((id) => createIndividual('animal', id, 5));
const spots = [...D.SIGNS.map(([map, x, y, ...l]) => { l.forEach((t) => fits(t, '告示牌')); return [map, x, y]; }), D.CLAW.at, ...Object.values(D.PETS).map((p) => ['RANCH', ...p.at])];
for (const [map, x, y] of spots) {
  const m = MAPS[map];
  assert(!onLane(m, x, y), `${map} ${x},${y} 站在專用道上`);
  assert.equal(npcsOf(m).filter((n) => n.x === x && n.y === y).length, 1, `${map} ${x},${y} 跟別人站在一起`);
  assert([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => passable(m, x + dx, y + dy)), `${map} ${x},${y} 沒辦法跟它說話`);
  assert(!m.encounters?.[m.rows[y][x]], `${map} ${x},${y} 擋在遇敵區裡`);
}

// ───── 誰會跑過來 ─────
newGame('COW');
G.pos = { map: 'HARBOR', x: 5, y: 8, dir: 'UP' };
const walk = (n) => { let s = null; for (let i = 0; i < n && !s; i++) s = sideStep(); return s; };
assert(!walk(300), '一隻人類都還沒抓到，先不要來');
G.best = { ACE: 'CHOICE' }; G.count = {};
assert.equal(walk(300).id, 'TANK');
G.flags['SIDE:TANK'] = 1;
assert(!walk(300), '主角就是牛：牛排店沒有人');
newGame('DOG'); G.best = { ACE: 'CHOICE', CHEF: 'CHOICE', MASON: 'CHOICE' };
G.pos = { map: 'HARBOR', x: 5, y: 8, dir: 'UP' }; G.flags['SIDE:TANK'] = 2;
assert.equal(walk(300).id, 'STEAK');
G.pos.map = 'TPE_HALL'; assert(!walk(300));

// ───── 牲畜搬進來、換主角 ─────
assert.equal(rivalId(), 'SHEEP');
assert(!canJoin('DOG') && !canJoin('SHEEP') && joinPet('COW') && !joinPet('COW'), '主角、勁敵、已經在的都不能再搬進來');
G.animal.level = 30; G.animal.exp = 7;
const dog = G.animal, cow = swapHero('COW');
assert(G.animal === cow && cow.level === 30 && petIn('DOG') && !petIn('COW') && G.barn.includes(dog));
assert(knownMoves(cow).includes('BULLFIGHT'), '升上來的時候，該學的招式都要會');
assert.equal(rivalId(), 'SHEEP', '換了主角，勁敵還是同一隻');
G.flags.FINAL = true;
assert(joinPet('SHEEP') && G.barn.length === 2);
save(); assert(load() && G.barn.length === 2 && G.hero === 'DOG' && G.animal.species === 'COW');
assert(npcAt(MAPS.RANCH, ...D.PETS.DOG.at).pet === 'DOG' && !npcAt(MAPS.RANCH, ...D.PETS.COW.at), '主角自己的位子空著');

// ───── 社會新鮮人 ─────
const fresh = () => createIndividual('human', NEWBIE, 20);
let f = fresh(); G.money = 0;
for (let i = 1; i < NEED.work; i++) assert.equal(careerAfterBattle(f, { leveled: true }), null);
assert.equal(careerAfterBattle(f), 'BURNOUT');
holdBack(f); assert.equal(careerAfterBattle(f), null, '拉住之後重新算');
G.humans.push(f); f.work = 9; healAll(); assert.equal(careerAfterBattle(f), null, '休息過就重新算');
assert.equal(careerAfterBattle(f, { leveled: true, water: true }), 'BOBA');
G.money = NEED.money; assert.equal(careerAfterBattle(f, { leveled: true }), 'TYCOON'); assert.equal(careerAfterBattle(f), null);
for (let i = 1; i < NEED.rides; i++) assert.equal(careerAfterRide(f), null);
assert.equal(careerAfterRide(f), 'WINDY');
assert.equal(careerAfterBattle(createIndividual('human', 'ACE', 20), { leveled: true, water: true }), null);
assert(careerPaths(f).length === 4 && careerPaths(f).every((p) => HUMANS[p.id] && starsOf(p.id) === 3 && [...p.hint].length <= 15));
turnInto(f, 'WINDY'); assert(f.species === 'WINDY' && f.rides === undefined);
assert.equal(starsOf(NEWBIE), 1);

// ───── 誘餌 ─────
let more = 0, usual = 0;
for (let i = 0; i < 6000; i++) {
  if (starsOf(rollWild(AREAS.TPE_PLAZA_X, Math.random, GRADES, 10).species) > 1) usual++;
  if (starsOf(rollWild(AREAS.TPE_PLAZA_X, Math.random, GRADES, 10, null, undefined, true).species) > 1) more++;
}
assert(more > usual, `免費 Wi-Fi 機沒有用（${usual} → ${more}）`);

// ───── 夾娃娃機：不會一直沒中，也不能靠它賺錢 ─────
let dry = 0, worth = 0;
G.count.claw = 0;
for (let i = 0; i < 6000; i++) {
  const w = claw();
  if (w) { dry = 0; assert(ITEMS[w[0]]); worth += ITEMS[w[0]].price * w[1]; } else assert(++dry < D.CLAW.sure, '保證取物沒有兌現');
  assert(clawLeft() >= 1);
}
assert(worth / 6000 < D.CLAW.price, `每次平均拿回 ${(worth / 6000).toFixed(0)} 元，太多了`);

// ───── 舊存檔 ─────
const key = [...store.keys()].find((k) => k.startsWith('cth-save')), old = JSON.parse(store.get(key));
for (const k of ['barn', 'hero', 'count', 'lot']) delete old[k];
store.set(key, JSON.stringify(old));
assert(load() && G.barn.length === 0 && G.hero === null && rivalId() === 'DOG');

console.log(`路人支線、牲畜、社會新鮮人、誘餌測試通過（${pages} 段文字，夾一次平均拿回 ${(worth / 6000).toFixed(0)} 元）✔`);
