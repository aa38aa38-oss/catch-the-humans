// 花錢和再戰的測試：拍賣場、養殖場升級、超商的神級球、銀金徽章。
const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
import fs from 'node:fs';
import assert from 'node:assert';
const { G, newGame, save, load } = await import('./save.js');
const { HUMANS, GRADES } = await import('./data/index.js');
const { starsOf } = await import('./stars.js');
const A = await import('./auction.js');
const AD = await import('./data/auction.js');
const { REMATCH } = await import('./data/rematch.js');
const { rematchOf, rematchTrainer, nextRematch, medals, MEDAL } = await import('./rematch.js');
const { UPGRADES } = await import('./data/upgrades.js');
const { wildGrades } = await import('./upgrades.js');
const { shipPrice, synthPlan } = await import('./ranch.js');
const { createIndividual } = await import('./individual.js');
const { MAPS } = await import('./data/maps/index.js');
const { BADGES } = await import('./data/badges.js');
const { currentQuest, claimQuest, QUESTS } = await import('./quests.js');
const { TRICKS } = await import('./tricks.js');

let pages = 0;
const fits = (line, where, rows = 2) => {
  const ls = line.split('\n');
  pages++;
  assert(ls.length <= rows && ls.every((l) => [...l].length <= 21), `${where} 太長：${line}`);
};

// ───── 再戰天王 ─────
const kings = Object.fromEntries(Object.values(MAPS).flatMap((m) => m.npcs ?? []).filter((n) => n.trainer?.leader).map((n) => [n.trainer.id, n.trainer]));
assert.deepEqual(Object.keys(REMATCH).sort(), Object.keys(kings).sort(), '五位天王都可以再戰');
for (const [id, r] of Object.entries(REMATCH)) {
  assert.equal(BADGES.find((b) => b.id === r.badge)?.name, kings[id].badge, `${id} 的徽章代號不對`);
  assert(r.fights.length === 2 && r.done.length);
  for (const t of [...r.fights.flatMap((f) => [...f.talk, ...f.win]), ...r.done]) fits(t, id);
}
newGame('COW');
const order = Object.keys(REMATCH);
assert(order.every((id) => !rematchOf(id)) && !nextRematch(1));
G.flags[order[0]] = true;
assert(!rematchOf(order[0]), '剛打贏還不能再戰');
G.flags[order[1]] = true;
assert(rematchOf(order[0]).rank === 1 && !rematchOf(order[1]), '打贏下一位之後，前一位可以比銀徽章');
assert.deepEqual(nextRematch(1), ['TRAIN_GYM', 20, 1]);
const silver = rematchTrainer(kings.TRAIN_LEADER, 1), gold = rematchTrainer(kings.TRAIN_LEADER, 2);
assert(silver.id === 'SILVER:TRAIN' && gold.id === 'GOLD:TRAIN' && silver.reward < gold.reward && silver.gift.PREMIUM < gold.gift.PREMIUM && !silver.champion);
assert(gold.team.every((t, i) => t.boost > silver.team[i].boost && t.gradeId !== 'CHOICE') && TRICKS[silver.trick], '金的比銀的強');
G.flags['SILVER:TRAIN'] = true;
assert(!rematchOf(order[0]), '金徽章要等走完主線');
for (const id of order) G.flags[id] = true;
assert(!rematchOf('BOSS_EAGLE'), '老鷹要等最後一晚走完');
G.flags.FINAL = true;
assert(rematchOf('BOSS_EAGLE').rank === 1 && rematchOf(order[0]).rank === 2 && medals(1) === 1);
for (const r of [1, 2]) for (const id of order) G.flags[`${MEDAL[r].flag}:${REMATCH[id].badge}`] = true;
assert(order.every((id) => rematchOf(id).done) && medals(2) === 5 && !nextRematch(2));
const quest = QUESTS.find((x) => x.id === 'GOLD');
assert(quest.open() && quest.done() && quest.at[0] === G.pos.map, '五個都金了，在哪裡都能領獎');

// ───── 養殖場升級 ─────
newGame('COW');
for (const u of UPGRADES) { fits(u.story, u.name); assert(u.price >= 1000 && u.effect.length <= 27 && u.name.length <= 8); }
const ace = createIndividual('human', 'ACE', 20, 'PRIME'), ace2 = createIndividual('human', 'ACE', 20);
const price = shipPrice(ace), boost = synthPlan(ace, [ace2]).boost;
G.flags['UP:WIFI'] = G.flags['UP:CHAIR'] = true;
assert(shipPrice(ace) === Math.round(price * 1.3) && synthPlan(ace, [ace2]).boost === boost + 1);
assert.equal(wildGrades(), GRADES);
G.flags['UP:TRACE'] = true;
assert(Math.abs(wildGrades().reduce((s, g) => s + g.rate, 0) - 1) < 1e-9 && wildGrades().at(-1).rate > GRADES.at(-1).rate);

// ───── 拍賣場 ─────
[...AD.AUCTION_INTRO, ...AD.PITCH, AD.BOLD, AD.SOLD, AD.LOST.replace('{who}', '河馬太太'), ...AD.BIDDERS.flatMap((b) => [b.quit, ...b.lines])].forEach((t) => fits(t, '拍賣場'));
assert(fs.existsSync('art/bg/AUCTION.png'));
for (let i = 0; i < 400; i++) {
  const lot = A.rollLot();
  assert([2, 3].includes(starsOf(lot.species)) && HUMANS[lot.species] && lot.price >= 500 && lot.price % 100 === 0 && lot.limits.every((x) => x % 100 === 0) && AD.PITCH[lot.pitch], JSON.stringify(lot));
}
const lot = A.currentLot();
assert(lot && A.currentLot() === lot, '還沒賣掉之前都是同一隻');
save(); load();
assert.deepEqual(G.lot, lot, '存檔記得拍品');
A.closeLot();
assert(!A.currentLot() && A.lotWait() === A.WAIT);
G.count.battles = A.WAIT;
assert(A.currentLot(), '打滿場數就有下一隻');
// 每次只加一點，最後一定有人得標；價錢不會倒退
let mine = 0, sum = 0;
for (let i = 0; i < 500; i++) {
  const l = A.rollLot(); let p = l.price, by = null, k = 0;
  for (;;) {
    const bid = by === null ? p : p + A.step(p), r = A.answer(l, bid, false);
    assert(r.price >= bid && ++k < 60, '喊價停不下來');
    p = r.price; by = r.by;
    if (by < 0) { mine++; sum += k; break; }
  }
}
assert(mine === 500 && sum / 500 < 9, `平均要喊 ${(sum / 500).toFixed(1)} 次，太多了`);

// ───── 舊存檔沒有這些欄位也能讀 ─────
const old = JSON.parse(store.get([...store.keys()].find((k) => k.startsWith('cth-save'))));
delete old.count; delete old.lot;
store.set([...store.keys()].find((k) => k.startsWith('cth-save')), JSON.stringify(old));
assert(load() && G.count && !G.lot && A.currentLot());

console.log(`花錢和再戰的測試通過（${pages} 段文字，拍賣平均喊 ${(sum / 500).toFixed(1)} 次）✔`);
