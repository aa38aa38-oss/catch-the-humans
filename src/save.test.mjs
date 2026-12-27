// 匯出／匯入存檔測試：匯出的碼在「另一支手機」（清空的儲存空間）匯入後，進度要一模一樣
const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
const { G, newGame, exportCode, importCode, addItem } = await import('./save.js');
const { createIndividual } = await import('./individual.js');
const assert = (c, m) => { if (!c) { console.error('✘ ' + m); process.exit(1); } };

newGame('PIG');
G.humans.push(createIndividual('human', 'ELSA', 7, 'A5', { no: 1 }));
G.money = 1234; addItem(Object.keys((await import('./data/items.js')).ITEMS)[0], 2);
const before = JSON.stringify(G);
const code = exportCode();
assert(code.startsWith('CTH1-'), '存檔碼開頭');

store.clear(); // 換到新手機
newGame('COW'); G.money = 0;
assert(!importCode('亂打的字'), '亂碼要失敗');
assert(!importCode('CTH1-abc'), '壞掉的碼要失敗');
assert(G.money === 0, '失敗時原本進度不變');
assert(importCode(' ' + code.slice(0, 30) + '\n' + code.slice(30) + ' '), '正確的碼（含換行空白）要成功');
if (JSON.stringify(G) !== before) { const a = JSON.parse(before), b = G; for (const k in a) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) console.error(k, JSON.stringify(a[k]).slice(0,200), JSON.stringify(b[k]).slice(0,200)); }
assert(JSON.stringify(G) === before, '匯入後進度一模一樣');
console.log('匯出／匯入存檔測試全部通過 ✔');

// 美術：ART 清單裡的每張圖都要存在，而且是有效的人類或家畜代號（家畜背面 = 代號_BACK）
const fs = await import('node:fs');
const { HUMANS, ANIMALS } = await import('./data/index.js');
const src = fs.readFileSync(new URL('./sprites.js', import.meta.url), 'utf8');
const art = JSON.parse(src.match(/export const ART = (\[[^\]]*\])/)[1].replace(/'/g, '"'));
for (const id of art) {
  assert(HUMANS[id] || ANIMALS[id.replace(/_(BACK|UP|SIDE1|SIDE2)$/, '')] || /^(NPC|BOSS|RES)_/.test(id) || ['RAT', 'PIGEON', 'STAFF', 'CAT_STAFF', 'SALES'].includes(id), `ART 裡的 ${id} 不是人類或家畜代號`);
  assert(fs.existsSync(new URL(`../art/humans/${id}.png`, import.meta.url)), `少了 art/humans/${id}.png`);
}
const { BATTLE_BG, STORY_ART, ROOMS, CLOSEUPS } = await import('./scenes.js');
const { MAPS } = await import('./data/maps/index.js');
for (const id of BATTLE_BG) {
  assert(MAPS[id], `BATTLE_BG 裡的 ${id} 不是地圖代號`);
  assert(fs.existsSync(new URL(`../art/bg/${id}.png`, import.meta.url)), `少了 art/bg/${id}.png`);
}
for (const id of STORY_ART) assert(fs.existsSync(new URL(`../art/bg/${id}.png`, import.meta.url)), `少了 art/bg/${id}.png`);
// 整張圖的房間：圖的大小要剛好等於地圖格子數 × 32
for (const [id, front] of Object.entries(ROOMS)) {
  assert(MAPS[id], `ROOMS 裡的 ${id} 不是地圖代號`);
  for (const f of front ? [id, `${id}_FRONT`] : [id]) {
    const png = fs.readFileSync(new URL(`../art/rooms/${f}.png`, import.meta.url));
    const size = [png.readUInt32BE(16), png.readUInt32BE(20)], want = [MAPS[id].rows[0].length * 32, MAPS[id].rows.length * 32];
    assert(size.join() === want.join(), `art/rooms/${f}.png 是 ${size.join('×')}，應該是 ${want.join('×')}`);
  }
}
for (const id of Object.keys(CLOSEUPS)) for (const f of [id, `${id}_FRONT`]) assert(fs.existsSync(new URL(`../art/rooms/${f}.png`, import.meta.url)), `少了 art/rooms/${f}.png`);
console.log(`美術檔案檢查通過（${art.length} 張）✔`);

// 隊伍順序：家畜預設排最後（抓到新的人類也會排在牠前面），也可以自己換到任何位置，存檔後順序不變
{
  const { teamInds, setTeamOrder, benchHumans, save, load } = await import('./save.js');
  newGame('COW');
  const a = createIndividual('human', 'ACE', 5, 'CHOICE', { no: 1 }), b = createIndividual('human', 'ELSA', 5, 'CHOICE', { no: 2 });
  assert(teamInds()[0].kind === 'animal', '還沒抓到人類：家畜自己上');
  G.humans.push(a); G.team.push(a.uid);
  assert(teamInds()[0].uid === a.uid && teamInds()[1].kind === 'animal', '抓到第一個人類之後，家畜自動排最後');
  G.humans.push(b); G.team.push(b.uid);
  save(); load();
  let t = teamInds();
  assert(t[0].uid === a.uid && t[1].uid === b.uid && t[2].kind === 'animal', '再抓一個，家畜還是最後');
  setTeamOrder([a, G.animal, b]);
  save(); load();
  t = teamInds();
  assert(t[0].uid === a.uid && t[1].kind === 'animal' && t[2].uid === b.uid, '自己換到第二個，存檔後還是第二個');
  // 舊存檔（家畜排第一）第一次讀進來：自動換到最後，只換這一次
  setTeamOrder([G.animal, a, b]); delete G.flags.ANIMAL_LAST;
  save(); load();
  assert(teamInds().at(-1).kind === 'animal' && G.flags.ANIMAL_LAST, '舊存檔的家畜換到最後');
  setTeamOrder([G.animal, a, b]); save(); load();
  assert(teamInds()[0].kind === 'animal', '之後自己調回第一個，不會再被換掉');
  // 隊伍上限從 5 變 6：舊存檔的「永遠排最後」記成 4，讀進來之後再加一隻人類，家畜還是最後
  const { TEAM_HUMANS } = await import('./save.js');
  newGame('COW');
  const five = ['ACE', 'ELSA', 'CHEF', 'THING', 'STORM'].map((id, i) => createIndividual('human', id, 5, 'CHOICE', { no: i + 1 }));
  G.humans.push(...five); G.team = five.slice(0, 4).map((h) => h.uid); G.animalSlot = 4; delete G.flags.TEAM6;
  // 同一份舊存檔：升級學過的招以前會忘掉，讀進來要補回來
  G.animal.level = 30; G.animal.moves = ['RAMMING', 'RUMINATE', 'BULL_TEMPER', 'BULLFIGHT']; delete G.animal.stock; for (const h of G.humans) delete h.stock;
  save(); load();
  G.team.push(five[4].uid);
  assert(TEAM_HUMANS === 5 && teamInds().length === 6 && teamInds().at(-1).kind === 'animal', '6 隻時家畜還是最後');
  assert(G.animal.moves.length === 4 && G.animal.stock.join() === 'REVERSE_MILKING' && G.humans.every((h) => h.stock.length === 0 && h.moves.length === 2), '舊存檔忘掉的招補回來');
  setTeamOrder([...five.slice(0, 4), G.animal, five[4]]); save(); load();
  assert(teamInds()[4].kind === 'animal', '自己把家畜排第五個，存檔後還是第五個');
  newGame('COW'); G.humans.push(a, b); setTeamOrder([a, b, G.animal]);
  // 沒上場的名單：不含隊伍裡的，等級高的在前面，同等級比肉質
  const extra = [['ACE', 3, 'A5'], ['ELSA', 8, 'CHOICE'], ['ACE', 8, 'PRIME'], ['ELSA', 8, 'A5']].map(([id, lv, g], i) => createIndividual('human', id, lv, g, { no: 3 + i }));
  G.humans.push(...extra);
  assert(benchHumans().map((h) => h.no).join() === '6,5,4,3', `沒上場的順序不對：${benchHumans().map((h) => h.no)}`);
  setTeamOrder([a, G.animal, extra[3]]);
  assert(benchHumans().map((h) => h.no).join() === '5,4,2,3', '換上場之後，名單要跟著變');
  console.log('隊伍順序與沒上場名單測試通過 ✔');
}

// 任務引導：每個任務都指得到路、獎勵道具存在、完成後會換下一個
{
  const { QUESTS, currentQuest, claimQuest, questPoint } = await import('./quests.js');
  const { ITEMS } = await import('./data/items.js');
  const { INTRO } = await import('./data/text.js');
  const { G } = await import('./save.js');
  for (const q of QUESTS) {
    for (const id of Object.keys(q.reward)) assert(id === 'money' || ITEMS[id], `${q.id} 的獎勵 ${id} 不存在`);
    assert(q.tip.length <= 42, `${q.id} 的提示太長`);
    if (!q.at) continue;
    const [map, x, y] = q.at;
    assert(MAPS[map].rows[y]?.[x], `${q.id} 的箭頭指到地圖外`);
    for (const from of Object.keys(MAPS)) assert(questPoint(q, from), `從 ${from} 找不到去 ${map} 的路`);
  }
  for (const [art, line] of INTRO) {
    assert(STORY_ART.includes(art), art);
    const ls = line.split('\n');
    assert(ls.length <= 2 && ls.every((l) => l.replace('{animal}', '奇異果').length <= 21), `開場文字太長：${line}`);
  }
  const keep = JSON.stringify(G);
  // 新遊戲：第一個任務 → 抓到人就完成
  Object.assign(G, { flags: { QUESTS: true }, best: {}, bag: {} });
  assert(currentQuest().id === 'CATCH' && claimQuest() === null, '第一個任務');
  G.best = { ACE: 'CHOICE' };
  assert(claimQuest().quest.id === 'CATCH' && G.bag.BALL === 5 && currentQuest().id === 'REST', '完成後換下一個');
  // 舊存檔：打贏過夜市天王的，直接從下一位開始
  Object.assign(G, { flags: { 'BADGE:列車徽章': true, 'BADGE:火焰徽章': true }, best: { ACE: 'CHOICE' } });
  G.pos.map = 'TRAIN_GYM'; // 這一站沒有牲畜要救
  assert(currentQuest().id === 'PENGUIN', '舊存檔接續');
  Object.assign(G, JSON.parse(keep));
  console.log(`任務引導測試通過（${QUESTS.length} 個任務）✔`);
}

// 存檔格：5 格各存各的；舊的進度就是第 1 格；新遊戲、匯入都不會動到別格
{
  const m = await import('./save.js');
  store.clear();
  newGame('PIG', 1); G.money = 111; m.save();
  assert(store.has('cth-save') && m.slotInfo(1).money === 111 && m.lastSlot() === 1 && m.freeSlot() === 2, '第 1 格沿用以前的名字');
  newGame('COW', m.freeSlot()); G.money = 222; m.save();
  assert(m.currentSlot() === 2 && m.slotInfo(1).money === 111 && m.slotInfo(1).species === 'PIG', '開新遊戲不會動到第 1 格');
  assert(m.saveCopy(5) && m.currentSlot() === 2 && m.slotInfo(5).money === 222, '另存一份，繼續玩原本那格');
  assert(m.load(1) && G.money === 111 && G.animal.species === 'PIG' && m.currentSlot() === 1, '讀第 1 格');
  G.money = 112; m.save();
  assert(m.slotInfo(2).money === 222 && m.slotInfo(1).money === 112, '各存各的');
  m.copySlot(1, 3); m.removeSlot(1);
  assert(!m.slotInfo(1) && m.slotInfo(3).money === 112 && [2, 3, 5].includes(m.lastSlot()), '刪掉第 1 格之後，「繼續」改讀最近存過的那格');
  const code = exportCode(); // 存檔碼不含存檔時間，匯到別格之後內容一樣
  assert(importCode(code, 4) && m.currentSlot() === 4 && m.slotInfo(4).money === G.money, '匯入到指定的格子');
  assert(!importCode('CTH1-abc', 5) && m.slotInfo(5).money === 222, '碼不對，那一格不變');
  console.log('存檔格測試全部通過 ✔');
}
