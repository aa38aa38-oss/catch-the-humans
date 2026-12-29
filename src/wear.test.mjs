// 服飾的測試：文字長度、圖和位置表對不對得起來、怎麼拿到、舊存檔補發、混搭、每隻記得自己的打扮、連線傳送
const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
import assert from 'node:assert';
import fs from 'node:fs';
const { G, newGame, save, load, exportCode, importCode, slotInfo, SAVE_LOCK } = await import('./save.js');
const { WEAR, SLOTS, PIECES, wearOf, cleanLook } = await import('./data/wear.js');
const { ATLAS } = await import('./data/wear-atlas.js');
const { hasWear, myWear, nextWear, freshWear, lookOf, putOn, putSet, setOf, choices, reaction } = await import('./wear.js');
const { hatOver, PAD, DW, DH } = await import('./wear-art.js');
const { ANIMALS } = await import('./data/index.js');
const { BADGES } = await import('./data/badges.js');
const { TRIP_IDS } = await import('./trip.js');
const { createIndividual, toWire, fromWire } = await import('./individual.js');
const { makeFighter } = await import('./battle.js');
const { joinPet, swapHero } = await import('./pets.js');
const { mirrorTeam } = await import('./tower.js');
const { myPresence, checkOpponent, setupBattle } = await import('./pvp.js');

// ───── 文字：一行 21 個字，說明最多兩行 ─────
const len = (s) => [...s].length, names = new Set();
for (const w of WEAR) {
  if (w.set) assert(w.gift.split('\n').length === 2 && w.gift.split('\n').every((l) => len(l) <= 21), `${w.id} 拿到時的話太長`);
  for (const s of SLOTS) {
    if (!w[s]) { assert(!w.set, `${w.id} 少了 ${s}`); continue; }
    const [name, note, see] = w[s];
    assert(len(name) <= 5 && len(note) <= 40 && len(see) <= 21, `${name} 的文字太長`);
    assert(!names.has(name), `${name} 重複`); names.add(name);
  }
}
assert.equal(names.size, PIECES); assert.equal(PIECES, 28);

// ───── 圖：五隻 × 五個角度，每一件都要有，而且不能超出圖檔和畫布 ─────
/** 無失真 WebP 的寬高寫在檔頭 */
const sizeOf = (f) => { const b = fs.readFileSync(f), n = b.readUInt32LE(b.indexOf('VP8L') + 9); return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1]; };
const sheet = { front: sizeOf('art/wear/front.webp'), back: sizeOf('art/wear/back.webp'), walk: sizeOf('art/wear/walk.webp') };
for (const a of Object.keys(ANIMALS)) for (const v of ['', '_BACK', '_UP', '_SIDE1', '_SIDE2']) {
  const at = ATLAS[a + v], [sw, sh] = sheet[v === '' ? 'front' : v === '_BACK' ? 'back' : 'walk'];
  for (const w of WEAR) for (const s of SLOTS) {
    if (!w[s] || (w.id === 'BOSS' && s === 'acc' && v === '_UP')) continue; // 從正後面看不到墨鏡
    assert(at[w.id]?.[s] || (s === 'acc' && at[w.id]?.back), `${a}${v} 沒有${w[s][0]}的圖`);
  }
  for (const [id, parts] of Object.entries(at)) for (const [p, [x, y, pw, ph, dx, dy]] of Object.entries(parts)) {
    assert(wearOf(id) && x >= 0 && y >= 0 && x + pw <= sw && y + ph <= sh && dx >= 0 && dy >= 0 && dx + pw <= DW && dy + ph <= DH, `${a}${v} 的 ${id}.${p} 超出去了`);
  }
}
assert.equal(PAD, 40); assert.equal(hatOver('DOG', null), 0);

// ───── 怎麼拿到 ─────
newGame('DOG');
assert.deepEqual(myWear().map((w) => w.id), ['TAG']); assert.deepEqual(freshWear(), []); assert.equal(nextWear().id, 'TRAIN');
assert.deepEqual(choices('hat'), [null]); assert.deepEqual(choices('acc'), [null, 'TAG']); assert.deepEqual(choices('set'), [null]);
const get = { TRAIN: 0, NIGHT: 1, SEA: 2, BUILD: 3, BOSS: 4 };
for (const [id, i] of Object.entries(get)) { // 打贏一關拿一套，說過一次就不再說
  assert(!hasWear(id));
  G.flags[`BADGE:${BADGES[i].name}`] = true;
  assert(hasWear(id)); assert.deepEqual(freshWear().map((w) => w.id), [id]);
  G.flags[`WEAR:${id}`] = true;
  assert.deepEqual(freshWear(), []);
}
G.flags.FINAL = true; assert(hasWear('WALK'));
G.flags.TABLE = true; assert(hasWear('FEAST'));
for (const t of TRIP_IDS.slice(1)) G.flags[`STAMP:${t}`] = true;
assert(!hasWear('TOUR')); G.flags[`STAMP:${TRIP_IDS[0]}`] = true; assert(hasWear('TOUR'));
G.tower = 100; assert(!hasWear('KING')); G.tower = 101; assert(hasWear('KING'));
assert.equal(nextWear(), null); assert.equal(myWear().length, WEAR.length);
// 更新前就破關的存檔：讀進來的時候一次補齊，衣服還沒穿
G.flags = Object.fromEntries(Object.entries(G.flags).filter(([k]) => !k.startsWith('WEAR:')));
save(); newGame('PIG', 2); assert.equal(freshWear().length, 0); assert(load(1));
assert.equal(freshWear().length, 9); assert.equal(G.animal.wear, undefined);

// ───── 穿、脫、混搭；每一隻記得自己的 ─────
const me = G.animal;
putSet(me, 'TRAIN'); assert.equal(setOf(me), 'TRAIN'); assert.equal(lookOf('DOG').hat, 'TRAIN');
putOn(me, 'hat', 'KING'); assert.equal(setOf(me), 'MIX'); assert.deepEqual(me.wear, { hat: 'KING', body: 'TRAIN', acc: 'TRAIN' });
for (const id of ['DOG_BACK', 'DOG_UP', 'DOG_SIDE1', 'DOG@L', 'DOG_UP@R']) assert.equal(lookOf(id).hat, 'KING', id);
for (const id of ['RES_PIG', 'COW', 'DOGE', 'NPC_WOLF', 'BOSS_BEAR']) assert.equal(lookOf(id), null, id);
assert(joinPet('PIG')); assert.equal(lookOf('PIG'), null);
putSet(G.barn[0], 'SEA'); swapHero('PIG');
assert.equal(lookOf('PIG').body, 'SEA'); assert.equal(lookOf('DOG').hat, 'KING');
save(); const code = exportCode(); newGame('COW', 3); assert.equal(lookOf('PIG'), null);
assert(importCode(code, 4)); assert.equal(lookOf('PIG').body, 'SEA'); assert.equal(lookOf('DOG').hat, 'KING'); // 換手機也帶得走
assert.equal(slotInfo(4).wear.body, 'SEA'); assert.equal(slotInfo(3).wear, null);
putSet(G.animal, null); assert.equal(setOf(G.animal), null); assert(!('wear' in G.animal));
putOn(G.animal, 'acc', 'TAG'); assert.deepEqual(G.animal.wear, { acc: 'TAG' }); putOn(G.animal, 'acc', null); assert(!('wear' in G.animal));
G.animal.wear = { hat: 'NOPE', body: 'KING', shoes: 'KING' }; save(); load(4); assert.deepEqual(G.animal.wear, { body: 'KING' }); // 認不得的不要

// ───── 只換外表：能力一點都不能變；玻璃裡的倒影穿得跟你一樣 ─────
const bare = { ...G.animal }; delete bare.wear;
const strip = ({ wear, ...f }) => f;
assert.deepEqual(strip(makeFighter(G.animal, 0, 0)), strip(makeFighter(bare, 0, 0)));
assert.deepEqual(mirrorTeam([G.animal])[0].wear, G.animal.wear);

// ───── 連線：對手看得到；亂傳的打扮不要，但是照樣可以打 ─────
const human = createIndividual('human', 'ANGLER', 20, 'PRIME'), pig = createIndividual('animal', 'PIG', 20);
putSet(pig, 'BOSS');
assert(!('w' in toWire(human)) && !('w' in toWire(bare)));
assert.deepEqual(fromWire(JSON.parse(JSON.stringify(toWire(pig))), 50).wear, pig.wear);
for (const w of [null, 5, 'KING', [], { hat: 'constructor' }, { hat: 'TAG' }, { hat: { toString: 1 } }, { __proto__: { hat: 'KING' }, acc: 7 }]) {
  const got = fromWire({ ...toWire(bare), w }, 50);
  assert(got && !got.wear?.acc && (!got.wear || got.wear.hat === 'KING'), JSON.stringify(w));
}
assert(!fromWire({ ...toWire(human), w: { hat: 'KING' } }, 50).wear); // 人類沒有衣服穿
const a = myPresence({ nonce: 'aaa', team: [human, pig] }), b = myPresence({ nonce: 'bbb', team: [bare, human] });
assert(checkOpponent(JSON.parse(JSON.stringify(a))).ok);
assert.deepEqual(setupBattle(a, b).state.sides[0].team[1].wear, pig.wear); assert.equal(setupBattle(a, b).state.sides[1].team[0].wear, null);
assert.equal(cleanLook({}), null);

// ───── 野生人類的反應 ─────
assert.equal(reaction(null), null); assert.equal(reaction({}), null);
assert.equal(reaction(pig.wear, () => 0.9), null);
const say = [0, 0, 0, 0].map(() => reaction(pig.wear, () => 0)); // 同一句不連著說
assert.equal(say[0], wearOf('BOSS').hat[2]); say.reduce((p, q) => { assert(p === null || p !== q); return q; });
SAVE_LOCK.on = true; newGame('CHICKEN'); assert.equal(myWear().length, WEAR.length); assert.deepEqual(freshWear(), []); SAVE_LOCK.on = false; // 暗門測試室：全部可以試穿
console.log(`服飾測試全部通過 ✔（${PIECES} 件 × 五隻 × 五個角度的圖都在）`);
process.exit(0);
