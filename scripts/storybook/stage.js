// 在遊戲頁面裡執行（capture.mjs 放進去的）：真的把一段劇情播一次，每停下來等按鍵就拍一張。
const cth = window.__cth, G = cth.G, imp = (p) => import(`/src/${p}.js`);
const [ui, O, F, { MAPS }, { MOVES, HUMANS }, D, { STAGES }, { RESCUES }, SD, { GODS }, { REMATCH }, { CAREERS }, TRIPS, P, SC, IND, SAVE] = await Promise.all([
  'ui', 'overworld', 'field', 'data/maps/index', 'data/index', 'story', 'data/stages', 'data/rescues', 'data/sides', 'data/gods', 'data/rematch', 'data/careers', 'data/maps/trips', 'pets', 'scenes', 'individual', 'save'].map(imp));
const { UI } = ui, screen = document.getElementById('screen'), st = (window.__stage = { shots: [], errs: [], done: false, at: '' });
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), frame = () => new Promise((r) => requestAnimationFrame(r));
const press = (key = 'z') => { for (const t of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(t, { key, bubbles: true })); };
const until = async (f, ms = 6000) => { for (const t = performance.now(); !f() && performance.now() - t < ms;) await wait(20); };

async function snap(kind, settle = 560) {
  await wait(settle); await frame(); await frame();
  st.shots.push({ id: st.at, kind, title: cth.story?.title ?? null, text: UI.text?.lines.join('\n') ?? '', menu: UI.menu?.items?.map(String) ?? null, png: screen.toDataURL('image/png') });
}

// ───────── 準備 ─────────
const forget = (...keys) => keys.forEach((k) => delete G.flags[k]);
const know = (...keys) => keys.forEach((k) => (G.flags[k] = true));
know(...(await imp('data/wear')).WEAR.map((w) => `WEAR:${w.id}`)); // 拿到新衣服的畫面都當作看過了，不然贏了徽章會停在換衣服那裡
const level = (n) => { for (const x of [G.animal, ...G.humans]) Object.assign(x, { level: x === G.animal ? n - 1 : n, exp: 0, hp: null, pp: null }); };
const free = (map, x, y) => F.passable(MAPS[map], x, y);
/** 站到某個地方旁邊，面向它 */
async function stand(map, x, y) {
  await SC.needRoom(map);
  const side = [[0, 1, 'UP'], [-1, 0, 'RIGHT'], [1, 0, 'LEFT'], [0, -1, 'DOWN'], [0, 2, 'UP'], [-2, 0, 'RIGHT'], [2, 0, 'LEFT']].find(([dx, dy]) => free(map, x + dx, y + dy)) ?? [0, 0, 'DOWN'];
  await O.appear({ map, x: x + side[0], y: y + side[1], dir: side[2] });
  O.OW.title = O.OW.banner = null;
  await cth.go(async () => ui.clearText());
}
/** 附近最空曠的地方（路人會從旁邊跑過來） */
async function openSpot(map) {
  const m = MAPS[map], room = (x, y) => { let n = 0; for (let b = -2; b <= 2; b++) for (let a = -4; a <= 4; a++) n += free(map, x + a, y + b) ? 1 : 0; return n; };
  const all = m.rows.flatMap((r, y) => [...r].map((_, x) => [x, y])).filter(([x, y]) => free(map, x, y) && free(map, x + 1, y) && free(map, x + 2, y) && free(map, x + 3, y));
  const [x, y] = all.sort((a, b) => room(...b) - room(...a))[0];
  await O.appear({ map, x, y, dir: 'DOWN' });
  O.OW.title = O.OW.banner = null;
  await cth.go(async () => ui.clearText());
}

// ───────── 播一段 ─────────
const BORING = /點經驗值|但是沒有打中|升到|升級了|派出了|就決定是你|^隊伍的體力|^大家的體力|倒下了！|效果不太好|效果絕佳|^得到了 \d+ 元/;
const fighter = (s) => { const x = cth.battle.st.sides[s]; return x.team[x.active]; };
/**
 * play(名字, 劇情, 選項)：pick 選單依序選第幾個；menu(選項們, 第幾次) 自己決定；mids 打到剩幾成體力各停一次；flee 打一下就逃
 * 打架一定贏：我方補滿、對手剩 1 滴血。
 */
async function play(id, f, { pick = [], menu = null, mids = [], flee = false, quiet = false } = {}) {
  st.at = id;
  let over = false, last = null, rode = null, B = null, turn = 0, moving = false, n = 0;
  const picks = [...pick];
  cth.go(f).catch((e) => st.errs.push(`${id}：${e.stack}`)).finally(() => (over = true));
  while (!over) {
    await wait(24);
    const M = UI.menu, T = UI.text;
    if (M) {
      let i = 0;
      if (M.items[0] === '技能') {
        if (cth.battle !== B) { B = cth.battle; turn = 0; if (!quiet) await snap('battle', 900); }
        const me = fighter(0), foe = fighter(1);
        me.hp = me.stats.hp; me.pp = me.pp.map(() => 9);
        B.st.sides[1].team.forEach((x) => { if (x !== foe) x.hp = 0; });
        if (mids[turn] && !foe.big) { foe.big = true; foe.stats = { ...foe.stats, hp: foe.stats.hp * 8 }; }
        foe.hp = mids[turn] ? Math.floor(foe.stats.hp * mids[turn]) : 1;
        if (!mids[turn]) for (const x of [G.animal, ...G.humans]) x.level = 50; // 滿級就不會跳經驗值、學新招
        turn++;
        i = flee ? 3 : 0;
        moving = !flee;
      } else if (moving) {
        moving = false;
        i = Math.max(0, fighter(0).moves.findIndex((m) => MOVES[m].kind === 'attack'));
      } else {
        await snap('menu');
        i = menu?.(M.items.map(String), n++) ?? picks.shift() ?? 0;
      }
      M.index = i;
      press();
      await until(() => UI.menu !== M || over);
    } else if (T?.arrow && T !== last) {
      if (!BORING.test(T.lines.join(''))) await snap('say');
      last = T;
      press();
      await until(() => UI.text !== T || !T.arrow || over);
    } else if (cth.scene === 'map' && T && T.n >= T.total && T !== rode) {
      rode = T;
      await snap('ride', 0);
    }
  }
  ui.clearText();
}

// ───────── 每一段劇情 ─────────
const trainerAt = (map, id) => MAPS[map].npcs.find((n) => n.trainer?.id === id);
const STATIONS = [['TRAIN_GYM', 'TRAIN_LEADER', 12], ['NIGHT_MARKET', 'BOSS_BEAR', 18], ['HARBOR', 'BOSS_PENGUIN', 23], ['GORGE', 'BOSS_BOAR', 28], ['TOWER101', 'BOSS_EAGLE', 33]];
async function station(k) {
  const [map, boss, lv] = STATIONS[k], n = trainerAt(map, boss), tr = n.trainer, rival = { 1: 1, 3: 2 }[k];
  for (const [m, b] of STATIONS.slice(k)) forget(b, `CARD:${b}`, `STORY:${m}`, `LV:${b}`, `TRICK:${trainerAt(m, b).trainer.trick}`);
  forget('FINAL', 'CHAMPION', 'TRUE:0', 'TRUE:1', 'RIVAL:3', 'LV:RIVAL:3');
  if (k <= 1) forget('RIVAL:1', 'MET:RIVAL', 'LV:RIVAL:1');
  if (k <= 3) forget('RIVAL:2', 'LV:RIVAL:2');
  if (k === 3) know('MET:RIVAL');
  G.barn = [];
  level(lv);
  await play(`STAGE_${map}`, () => cth.fn.playStage(map));
  if (rival) {
    await stand(map, 9, 4);
    st.at = `RIVAL_${rival}`; await snap('map');
    await play(`RIVAL_${rival}`, () => cth.fn.rivalTalk({ n: rival, map }));
    level(lv);
  }
  await stand(map, n.x, n.y);
  st.at = boss; await snap('map');
  await play(boss, () => cth.fn.trainerTalk(tr), { pick: [0] });
}
async function rescue(id) {
  const r = RESCUES.find((x) => x.id === id), [map, x, y] = r.at;
  forget(`SAVED:${id}`, `MET:${id}`, `LV:SAVED:${id}`);
  if (id === 'PIG') forget('AWAKE');
  know(`Q:${r.after}`);
  level({ PIG: 9, HEN: 16, DUCK: 21, GOAT: 26, COW: 31 }[id]);
  await stand(map, x, y);
  st.at = `RESCUE_${id}`; await snap('map');
  await play(`RESCUE_${id}`, () => cth.fn.talk({ rescue: r }), { mids: r.mid.map((m) => m.hp) });
}
async function side(id) {
  const s = SD.SIDES.find((x) => x.id === id);
  for (const [k, letter] of ['A', 'B'].entries()) {
    forget(`SIDE:${id}`);
    G.barn = G.barn.filter((x) => x.species !== s.pet);
    know('FINAL');
    level(20);
    await openSpot(s.map);
    if (!k) {
      await O.visit(s.who, s.big);
      st.at = `SIDE_${id}`; await snap('map', 160);
      await O.visit(s.who, s.big, false);
    }
    await play(`SIDE_${id}_${letter}`, () => cth.fn.sideStory(s), { pick: [k] });
  }
}
async function god(id) {
  const g = GODS[id], [map, x, y] = g.at;
  // 其他三位算見過面了，畫面上的任務名稱才會是這一位的
  know(g.boss, 'FINAL', `CLUE:${id}`, ...Object.keys(GODS).flatMap((k) => [`MET:${k}`, `Q:GOD_${k}`]));
  forget(`MET:${id}`, `Q:GOD_${id}`);
  G.humans = G.humans.filter((h) => h.species !== id);
  level(38);
  await stand(map, x, y);
  st.at = `GOD_${id}`; await snap('map');
  await play(`GOD_${id}`, () => cth.fn.talk({ god: id }), { flee: true });
  await play(`GOD_${id}`, () => cth.fn.playStory([['RANCH', g.home, [[id, 192, 4.4]]]], `神級人類　${HUMANS[id].name}`));
}
async function rematch(k) {
  const [map, boss, lv] = STATIONS[k], n = trainerAt(map, boss), b = REMATCH[boss].badge;
  know('FINAL', 'CHAMPION', ...STATIONS.map((x) => x[1]));
  forget(`SILVER:${b}`, `GOLD:${b}`, `LV:SILVER:${b}`, `LV:GOLD:${b}`);
  for (let i = 0; i < 3; i++) {
    level(lv + 8);
    await stand(map, (n.trainer && n.sit ? n.sit : n).x, (n.trainer && n.sit ? n.sit : n).y);
    if (!i) { st.at = `RE_${boss}`; await snap('map'); }
    await play(`RE_${boss}`, () => cth.fn.trainerTalk(n.trainer), { quiet: true });
  }
}
async function trip(id) {
  const t = MAPS[id].trip.stamp;
  forget(`STORY:${id}`, `STAMP:${id}`);
  await SC.needRoom(id);
  await play(`TRIP_${id}`, () => cth.fn.playStage(id));
  await stand(id, t.x, t.y);
  st.at = `TRIP_${id}`; await snap('map');
  await play(`TRIP_${id}`, () => cth.fn.talk({ action: 'stamp' }));
  const sight = (MAPS[id].signs ?? []).filter((s) => !s.shop && !s.heal && /年|公尺|歲/.test((s.lines ?? []).join('')));
  for (const s of sight.filter((s, i) => sight.findIndex((q) => q.lines[0] === s.lines[0]) === i).slice(0, 2)) {
    await stand(id, s.x, s.y);
    await play(`SIGHT_${id}`, () => cth.fn.talk({ lines: s.lines }));
  }
}
const guard = async (i) => { level(40); await play(`GUARD_${i}`, () => cth.fn.climb(i * 10 + 10), { menu: lift, quiet: true }); };
const floor = async (i) => { forget(`FLOOR:${i}`); level(40); await play(`FLOOR_${i}`, () => cth.fn.climb(i * 10 + 1), { menu: lift, quiet: true }); };
const lift = (items, n) => (items.includes('開門') ? (n ? 3 : 0) : Math.max(0, items.indexOf('離開')));

const GROUPS = {
  main1: async () => { for (const k of [0, 1]) await station(k); },
  main2: async () => { for (const k of [2, 3]) await station(k); },
  main3: async () => {
    await station(4); // 打贏老鷹會直接接到最後一晚
    await play('ENDING_2', () => cth.fn.lastChoice(), { pick: [1] });
    G.barn = [];
    know('GODBALL:FINAL');
    await stand('TPE_PLAZA', 8, 2);
    await play('AFTER', () => cth.fn.arrive());
    await stand('TPE_PLAZA', 8, 2);
    st.at = 'TANG'; await snap('map');
    await play('TANG', () => cth.fn.tangTalk(), { pick: [1] });
  },
  rescue1: async () => { for (const id of ['PIG', 'HEN', 'DUCK']) await rescue(id); },
  rescue2: async () => {
    for (const id of ['GOAT', 'COW']) await rescue(id);
    for (const r of RESCUES) know(`SAVED:${r.id}`);
    know('CHAMPION', 'FINAL');
    forget('TABLE', 'END:0', 'END:1');
    await stand('RANCH', 7, 6);
    st.at = 'TABLE'; await snap('map');
    for (const k of [0, 1]) { await stand('RANCH', 7, 6); await play(`TABLE_${k}`, () => cth.fn.talk({ action: 'table' }), { pick: [k] }); }
    for (const r of RESCUES) await play(`TALK_${r.id}`, () => cth.fn.talk({ lines: r.talk }));
  },
  sides1: async () => { for (const s of SD.SIDES.slice(0, 5)) await side(s.id); },
  sides2: async () => { for (const s of SD.SIDES.slice(5)) await side(s.id); },
  gods: async () => {
    forget(...Object.keys(GODS).map((id) => `CLUE:${id}`));
    know(...Object.values(GODS).map((g) => g.boss), 'FINAL', 'GODBALL:FINAL');
    await stand('TPE_PLAZA', 8, 2);
    await play('CLUES', () => cth.fn.arrive());
    for (const id of Object.keys(GODS)) await god(id);
  },
  rematch: async () => { for (let k = 0; k < 5; k++) await rematch(k); },
  tower1: async () => {
    await stand('TOWER101', 9, 2);
    forget('BOSS_EAGLE', 'FINAL', 'CHAMPION', 'TOWER_RULES');
    const talk = () => cth.fn.talk({ action: 'tower' }), leave = { menu: (items) => items.length - 1 };
    await play('LIFT', talk, leave); // 還沒打贏老鷹：不能搭
    know('FINAL', 'CHAMPION', 'BOSS_EAGLE');
    G.tower = 0;
    await play('LIFT', talk, leave);
    G.tower = 100;
    for (let i = 0; i < 5; i++) await floor(i);
  },
  tower2: async () => {
    G.tower = 100;
    for (let i = 5; i < 10; i++) await floor(i);
    level(45);
    await play('TOP', () => cth.fn.climb(101), { menu: lift });
  },
  tower3: async () => { G.tower = 100; for (let i = 0; i < 5; i++) await guard(i); },
  tower4: async () => { G.tower = 100; for (let i = 5; i < 10; i++) await guard(i); },
  trips: async () => {
    const ids = Object.keys(MAPS).filter((id) => MAPS[id].trip);
    forget(...ids.map((id) => `STAMP:${id}`));
    await play('ALBUM', () => cth.fn.playStory(TRIPS.ALBUM, '紀念章冊'));
    for (const id of ids) await trip(id); // 蓋到第十個會自動接到最後一頁
  },
  heroes: async () => { // 換別的主角：開場那一句不一樣，擋路的勁敵變成奇異果
    const as = (h) => { G.hero = h; G.animal = IND.createIndividual('animal', h, 18, 'CHOICE'); };
    for (const h of ['COW', 'PIG', 'SHEEP', 'CHICKEN']) { as(h); await play(`POSTER_${h}`, () => cth.fn.playStory(D.opening(h).slice(5, 6))); }
    as('COW');
    forget('RIVAL:1', 'RIVAL:2', 'RIVAL:3', 'MET:RIVAL', 'BOSS_BEAR', 'BOSS_BOAR', 'FINAL', 'CHAMPION', 'TRUE:0', 'TRUE:1');
    for (const [i, map] of [[1, 'NIGHT_MARKET'], [2, 'GORGE']]) { level(20); await stand(map, 9, 4); await play(`DOG_${i}`, () => cth.fn.rivalTalk({ n: i, map })); }
    level(33);
    await play('DOG_3', () => cth.fn.finale(), { pick: [1] });
  },
  misc: async () => {
    for (const to of Object.keys(CAREERS)) {
      const ind = IND.createIndividual('human', 'FRESH', 20, 'A5', { no: G.nextNo++ });
      G.humans.push(ind);
      await stand('TPE_PLAZA', 8, 2);
      await play(`CAREER_${to}`, () => cth.fn.careerTalk(ind, to));
    }
    forget('MET:CLAW'); G.money = 9999;
    await stand(...SD.CLAW.at);
    st.at = 'CLAW'; await snap('map');
    await play('CLAW', () => cth.fn.clawTalk(), { menu: (items, n) => (n < 14 ? 0 : 1) });
    for (const [i, [map, x, y, ...lines]] of SD.SIGNS.entries()) { await stand(map, x, y); await play(`SIGN_${i}`, () => cth.fn.talk({ lines })); }
    know('FINAL');
    for (const id of Object.keys(SD.PETS)) { G.barn = []; for (const k of Object.keys(SD.PETS)) P.joinPet(k); const [x, y] = SD.PETS[id].at; await stand('RANCH', x, y); await play(`PET_${id}`, () => cth.fn.petTalk(id), { menu: (items) => items.length - 1 }); }
    forget('MET:AUCTION'); G.money = 60000;
    await stand('TPE_PLAZA', 8, 2);
    await play('AUCTION', () => cth.fn.talk({ action: 'auction' }), { menu: (items, n) => (n === 0 || n < 5 ? 0 : 2) });
  },
};
await Promise.all(SC.STORY_ART.map(SC.needArt)); // 圖先全部載好，才不會拍到黑畫面
st.play = async (name) => { try { await GROUPS[name](); } catch (e) { st.errs.push(e.stack); } st.done = true; };
