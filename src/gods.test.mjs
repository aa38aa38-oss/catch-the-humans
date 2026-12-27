// 神級人類的測試：文字塞得進對話框、站的位置走得到、有線索才出現、全世界只有一位、神級球怎麼來。
const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
import fs from 'node:fs';
import assert from 'node:assert';
const { G, newGame, save, load, addItem, itemCount } = await import('./save.js');
const { GODS, GOD_TIPS, GOD_GIFTS } = await import('./data/gods.js');
const { godOpen, godHere, ownsGod, newClues, godGifts, godIn } = await import('./gods.js');
const { isGod, starsOf } = await import('./stars.js');
const { HUMANS, MOVES } = await import('./data/index.js');
const { ITEMS, SHOP } = await import('./data/items.js');
const { RECIPES, recipeTo } = await import('./data/recipes.js');
const { AREAS, habitatsOf } = await import('./data/areas.js');
const { MAPS } = await import('./data/maps/index.js');
const { TRIP_IDS } = await import('./trip.js');
const { ART } = await import('./sprites.js');
const { STORY_ART } = await import('./scenes.js');
const { CARDS } = await import('./data/story.js');
const { npcsOf, npcAt, passable } = await import('./field.js');
const { createIndividual } = await import('./individual.js');
const { synthBlock } = await import('./ranch.js');
const { currentQuest, claimQuest } = await import('./quests.js');
const { chaosOf } = await import('./capture.js');

// ───── 文字：最多兩行，一行 21 個字 ─────
let pages = 0;
const fits = (line, where, rows = 2) => {
  const ls = line.split('\n');
  pages++;
  assert(ls.length <= rows && ls.every((l) => [...l].length <= 21), `${where} 太長：${line}`);
};
for (const [id, g] of Object.entries(GODS)) {
  [...g.meet, g.again, g.leave, g.home, g.tip].forEach((t) => fits(t, HUMANS[id].name));
  assert(g.quest[0].length <= 14 && g.quest[1].length <= 34, `${id} 的任務文字太長`);
  assert(CARDS[g.boss]?.clue, `${id} 的線索要在 ${g.boss} 的圖卡裡`);
  assert(STORY_ART.includes(g.art) && fs.existsSync(`art/bg/${g.art}.png`), `沒有出場的圖 ${g.art}`);
  assert(ART.includes(id) && fs.existsSync(`art/humans/${id}.png`), `沒有角色圖 ${id}`);
}
[...GOD_TIPS, ...Object.values(GOD_GIFTS)].forEach((t) => fits(t, '神級球的說明'));

// ───── 數值：一種屬性一位，總和 420 上下，兩招都有 ─────
const ids = Object.keys(HUMANS).filter(isGod);
assert.deepEqual([...ids].sort(), Object.keys(GODS).sort(), 'humans.js 的四星要跟 gods.js 一樣');
assert.equal(new Set(ids.map((id) => HUMANS[id].element)).size, 4, '一種屬性一位');
const sum = (id) => Object.values(HUMANS[id].base).reduce((a, b) => a + b);
for (const id of ids) {
  assert(sum(id) >= 410 && sum(id) <= 430, `${id} 的能力總和 ${sum(id)}`);
  assert(HUMANS[id].moves.length === 2 && HUMANS[id].moves.every((m) => MOVES[m]));
  assert(!recipeTo(id) && !habitatsOf(id).length && !RECIPES.some((r) => r.a === id || r.b === id), `${id} 不能合成、也不在野外`);
}
const best3 = Math.max(...Object.keys(HUMANS).filter((id) => starsOf(id) === 3).map(sum));
assert(sum('THOR') === best3 && best3 < 400 && HUMANS.THOR.element === 'WIND', '雷神索爾是三星裡最強的，風屬性');
assert(Object.values(AREAS).every((a) => !a.rare.some(isGod) && !a.encounters.some((e) => isGod(e.species))));

// ───── 出現的時機 ─────
newGame('COW');
for (const id of ids) assert(!godOpen(id) && !godHere(id));
assert.deepEqual(newClues(), []);
for (const [id, g] of Object.entries(GODS)) {
  const [map, x, y] = g.at, m = MAPS[map];
  G.pos = { map, x: 0, y: 0, dir: 'DOWN' };
  assert(m && passable(m, x, y), `${id} 站的那一格不能站人`);
  G.flags[g.boss] = true;
  assert(godHere(id) && npcAt(m, x, y)?.god === id, `打贏 ${g.boss} 之後要看得到 ${id}`);
  assert.deepEqual(newClues(), [g], '線索只說一次');
  assert.deepEqual(newClues(), []);
  assert([[0, 1], [0, -1], [1, 0], [-1, 0]].some(([dx, dy]) => passable(m, x + dx, y + dy)), `${id} 旁邊沒有地方可以站`);
}
// 任務：站在那張地圖上，紀念章蓋完就帶去找神；見過面就領獎
for (const [id, g] of Object.entries(GODS)) {
  G.pos = { map: g.at[0], x: 1, y: 1, dir: 'DOWN' };
  assert.equal(currentQuest().id, `GOD_${id}`);
  G.flags[`MET:${id}`] = true;
  assert(claimQuest().got.includes('大滴雞精'));
  assert.notEqual(currentQuest().id, `GOD_${id}`);
}

// ───── 全世界只有一位、一隊最多一位、不能當材料 ─────
const fire = createIndividual('human', 'VOLCANO', 30, 'A5'), sea = createIndividual('human', 'POSEIDON', 30, 'A5'), ace = createIndividual('human', 'ACE', 30);
G.humans.push(fire, sea, ace);
assert(ownsGod('VOLCANO') && !godHere('VOLCANO') && !npcsOf(MAPS.YANGMING).some((n) => n.god), '抓到之後就不會再出現');
assert(godIn([fire, ace], sea) === fire && !godIn([fire, ace], ace) && !godIn([fire], fire) && !godIn([null, ace], sea));
assert(synthBlock(ace, [fire]) && !synthBlock(fire, [ace]), '神不能當材料，但可以當主體');

// ───── 神級寶貝球 ─────
assert(ITEMS.GOD_BALL.star === 4 && chaosOf(4, 4) === 0 && SHOP.includes('GOD_BALL') && ITEMS.GOD_BALL.once);
assert(ITEMS[ITEMS.GOD_FIX.fix] && !SHOP.includes('GOD_CRACK'), '壞掉的球不能賣');
newGame('PIG');
assert.deepEqual(godGifts(), []);
G.flags.FINAL = true;
assert(godGifts().length === 1 && itemCount('GOD_BALL') === 1 && !godGifts().length, '走完最後一晚拿一顆，只拿一次');
for (const id of TRIP_IDS) G.flags[`STAMP:${id}`] = true;
G.tower = 101;
assert(godGifts().length === 2 && itemCount('GOD_BALL') === 3 && Object.keys(GOD_GIFTS).length + 1 === ids.length, '加上超商那顆，剛好一人一顆');

// ───── 舊存檔：合成出來的諸葛孔明留著（變成神級）；隊伍裡有兩位就只留一位；拿掉的配方不算 ─────
const z = [0, 1].map(() => createIndividual('human', 'ZHUGE', 20, 'PRIME'));
G.humans = [...z, ace];
G.team = [z[0].uid, ace.uid, z[1].uid];
G.recipes = ['R_WIND', 'R_THUNDER'];
save();
assert(load());
assert(G.humans.length === 3 && G.team.length === 2 && G.team[0] === z[0].uid && G.team[1] === ace.uid, '第二位諸葛孔明先回養殖場');
assert.deepEqual(G.recipes, ['R_THUNDER']);
G.flags.BOSS_EAGLE = true;
assert(!godHere('ZHUGE'), '已經有諸葛孔明的存檔，平溪不會再出現一位');

console.log(`神級人類測試通過（${ids.length} 位，${pages} 段文字）✔`);
