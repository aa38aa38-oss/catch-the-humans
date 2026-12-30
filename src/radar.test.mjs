// 雷達和配方提示測試：腳印真的走得到、去不了的會說原因、更容易遇到、找到就算、配方缺誰、存檔
const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
const { G, newGame, save, load, SAVE_LOCK } = await import('./save.js');
const { createIndividual } = await import('./individual.js');
const { locate, radarNow, nearby } = await import('./radar.js');
const { passable, objectAt, npcAt, pushRock, removeObject, resetRocks } = await import('./field.js');
const { rollWild, RARE_LUCK } = await import('./battle.js');
const { recipeState, recipesOf, completedBy, owned } = await import('./ranch.js');
const { HUMANS, GRADES } = await import('./data/index.js');
const { AREAS, habitatsOf } = await import('./data/areas.js');
const { RECIPES, recipeTo } = await import('./data/recipes.js');
const { MAPS } = await import('./data/maps/index.js');
const { LANDING } = await import('./data/stages.js');
const assert = (c, m) => { if (!c) { console.error('✘ ' + m); process.exit(1); } };
const ids = Object.keys(HUMANS).filter((id) => !recipeTo(id) && habitatsOf(id).length); // 雷達只找野外抓得到的；進化後的人類要用合成的
const stand = (map) => { const [x, y, dir] = LANDING[map]; G.pos = { map, x, y, dir }; resetRocks(); };
const everywhere = () => { G.flags = Object.fromEntries([...Object.keys(MAPS).map((m) => `SEEN:${m}`), 'SKILL:CUT', 'SKILL:PUSH', 'SKILL:FLY', 'SKILL:SWIM'].map((k) => [k, true])); };

/** 照著腳印一格一格走（砍樹、推石頭、打訓練家、換地圖都是真的），回傳走了幾步；走不到就是錯誤訊息 */
function follow() {
  for (let n = 0; n < 400; n++) {
    const r = radarNow();
    if (!r) return '沒有路線';
    if (r.here) return n;
    const [x, y] = r.path[0], m = MAPS[G.pos.map], dx = x - G.pos.x, dy = y - G.pos.y;
    if (Math.abs(dx) + Math.abs(dy) !== 1) return `腳印跳格：${G.pos.map} ${G.pos.x},${G.pos.y} → ${x},${y}`;
    if (!passable(m, x, y)) {
      const o = objectAt(x, y), npc = npcAt(m, x, y);
      if (npc?.trainer && !G.flags[npc.trainer.id]) G.flags[npc.trainer.id] = true;
      else if (o?.kind === 'tree') removeObject(o);
      else if (!(o?.kind === 'rock' && pushRock(o, dx, dy))) return `腳印帶去撞牆：${G.pos.map} ${x},${y}`;
      continue;
    }
    Object.assign(G.pos, { x, y });
    const w = m.warps?.find((k) => k.x === x && k.y === y);
    if (w) { G.pos = { map: w.to, x: w.tx, y: w.ty, dir: 'UP' }; resetRocks(); }
  }
  return '走太久';
}

// ───── 每一種人類都走得到：從第一張和最後一張地圖出發，還有在每一張地圖裡找住在那裡的
{
  newGame('DOG');
  let trips = 0, far = 0;
  const go = (from, id) => {
    everywhere(); stand(from); G.radar = id;
    const n = follow();
    assert(typeof n === 'number', `從 ${from} 找${HUMANS[id].name}：${n}`);
    const here = MAPS[G.pos.map].encounters[MAPS[G.pos.map].rows[G.pos.y][G.pos.x]];
    assert(AREAS[here].encounters.some((e) => e.species === id) && nearby(here), `從 ${from} 找${HUMANS[id].name}，走到了沒有牠的 ${here}`);
    trips++; far = Math.max(far, n);
  };
  for (const id of ids) { go('TPE_PLAZA', id); go('TOWER101', id); }
  for (const map of Object.keys(MAPS)) for (const id of ids) if (Object.values(AREAS).some((a) => a.map === map && a.encounters.some((e) => e.species === id))) go(map, id);
  // 石頭推到角落卡死了，還是要指一個方向
  everywhere(); stand('GORGE'); G.radar = 'GAARA';
  G.rocks = { map: 'GORGE', at: [[1, 12], [2, 12]] };
  assert(radarNow()?.path.length, '石頭卡住時雷達不能消失');
  console.log(`雷達帶路測試通過（${trips} 條路，最遠 ${far} 步）✔`);
}

// ───── 剛開始玩：走得進去的地圖就能找，還沒開放的說明原因；近的優先
{
  newGame('DOG');
  const at = (id) => locate(id);
  assert(at('ANGLER').map === 'TPE_PLAZA' && at('ANGLER').hops === 0 && !at('ANGLER').locked, '釣客就在廣場');
  assert(at('RYOTSU').map === 'TPE_HALL' && at('RYOTSU').hops === 1 && !at('RYOTSU').locked, '大廳沒去過也能找，走進去就好');
  assert(/砍樹/.test(at('BATMAN').locked), '月台被發財樹擋住了，要先學會砍樹');
  G.flags['CUT:TPE_HALL:17,5'] = true;
  assert(at('BATMAN').map === 'TPE_PLATFORM' && at('BATMAN').hops === 2, '月台要換兩張地圖');
  Object.assign(G.flags, { 'SEEN:NIGHT_MARKET': true, BOSS_BEAR: true });
  assert(/飛天/.test(at('KISAME').locked), '打贏黑熊了，去港口還要會飛');
  G.flags = { 'CUT:TPE_HALL:17,5': true };
  assert(/鴿子/.test(at('TANG_KI').locked) && /黑熊/.test(at('SANTA').locked) && /山豬/.test(at('WINDOW_FLYER').locked), '還去不了的，說明要先打贏誰');
  assert(/企鵝/.test(at('THING').locked), '好幾個地方都去不了時，講最早能去的那個');
  for (const r of RECIPES) assert(at(r.to).special && at(r.to).share === 0, `${HUMANS[r.to].name}也查得到牠藏在哪裡`);
  for (const id of ids) assert(at(id).locked === null || at(id).locked.length <= 18, `${id} 的說明太長`);
  G.radar = 'TANG_KI';
  assert(radarNow() === null, '還去不了的不會亂指路');
  G.radar = 'KISAME';
  everywhere(); stand('HARBOR');
  assert(locate('KISAME').map === 'HARBOR' && locate('KISAME').tile === 'W', '同一張地圖有兩個地方時，岸邊優先，不用特地游泳');
  SAVE_LOCK.on = true;
  assert(radarNow() === null && !nearby('HARBOR_W'), '測試室裡沒有雷達');
  SAVE_LOCK.on = false;
}

// ───── 更容易遇到：至少一半是要找的那隻；沒開雷達、或牠不住這裡時，機率跟原本一樣
{
  /** 在 area 遇敵 6000 次，who 裡的人類佔多少 */
  const count = (area, who, want) => { let n = 0, k = 0; const rand = () => ((k = (k * 16807 + 11) % 2147483647) / 2147483647); for (let i = 0; i < 6000; i++) if (who.includes(rollWild(AREAS[area], rand, GRADES, 10, want).species)) n++; return n / 6000; };
  const W = 'TPE_PLATFORM_W', base = count(W, ['ANGLER'], null), on = count(W, ['ANGLER'], 'ANGLER');
  assert(Math.abs(base - 2 / 7) < 0.03, `沒開雷達時釣客的機率 ${base}`);
  assert(Math.abs(on - (0.5 + 0.5 * 2 / 7)) < 0.03, `開雷達後釣客的機率 ${on}`);
  assert(Math.abs(count(W, ['ANGLER'], 'ACE') - base) < 0.03, '找的人不住這裡，機率不變');
  // 進化後的人類：只在特殊地點偶爾出現，開雷達也不會變多
  for (const [id, a] of Object.entries(AREAS).filter(([, x]) => x.special)) {
    const rare = count(id, a.rare, null);
    assert(Math.abs(rare - RARE_LUCK) < 0.015, `${id} 遇到進化人類的機率 ${rare}`);
    for (const s of a.rare) assert(count(id, [s], s) < RARE_LUCK, `${HUMANS[s].name}不能靠雷達抓`);
  }
}

// ───── 配方：缺誰、齊了沒、抓到誰就能合成
{
  newGame('COW');
  const r = RECIPES.find((x) => x.id === 'R_HELL'), add = (id) => G.humans.push(createIndividual('human', id, 5, 'CHOICE', { no: G.nextNo++ }));
  assert(recipeState(r).missing.join() === 'CHEF,ANGLER' && !completedBy('ANGLER').length, '兩種都缺');
  add('CHEF');
  assert(recipeState(r).missing.join() === 'ANGLER' && completedBy('ANGLER')[0] === r && !completedBy('CHEF').length, '只差釣客');
  add('ANGLER');
  assert(recipeState(r).ready && owned('CHEF') === 1 && !completedBy('ANGLER').length, '材料齊了');
  G.humans = []; add('CHEF'); G.recipes = ['R_HELL'];
  assert(recipeState(r).found && !completedBy('ANGLER').length, '合成過的不再提醒');
  assert(recipesOf('ACE').length === 2 && recipesOf('ACE').every((x) => x.partner !== 'ACE') && !recipesOf('THOR').length, '每種人類用得到的配方');
  assert(recipeTo('THOR').id === 'R_THUNDER' && !recipeTo('ACE'), '查得到是哪個配方合成的');
  for (const x of RECIPES) assert(x.hint.length <= 21, `${x.id} 的提示一行放不下`);
}

// ───── 存檔
{
  newGame('PIG');
  G.radar = 'SANTA'; save(); G.radar = null; load();
  assert(G.radar === 'SANTA', '雷達要存檔');
  G.radar = 'ELSA'; save(); load();
  assert(G.radar === null, '舊存檔正在找進化後的人類：關掉，改用合成的');
  const old = JSON.parse(JSON.stringify(G)); delete old.radar; Object.assign(G, old, { radar: undefined }); save(); load();
  assert(G.radar === null, '舊存檔沒有雷達也讀得進來');
  G.radar = '不存在'; save(); load();
  assert(G.radar === null, '代號不對就關掉');
  newGame('PIG');
  assert(G.radar === null, '新遊戲沒有雷達');
}
console.log('雷達機率、配方提示、存檔測試通過 ✔');
