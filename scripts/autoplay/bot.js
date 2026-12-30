// 自動玩家：跟著任務箭頭走，會打架、抓人、選選單。opts：{ cheat, animal, max（真實秒數）, want（抓幾種） }
const opts = __OPTS__;
const base = location.href.replace(/[?#].*$/, '').replace(/[^/]*$/, '');
const [F, S, Q, U, O, C, E, I, W0] = await Promise.all(['field', 'save', 'quests', 'ui', 'overworld', 'capture', 'elements', 'data/index', 'wild'].map((n) => import(base + 'src/' + n + '.js').catch(() => null)));
const W = W0 ?? { zoneArea: (m, x, y) => m.encounters?.[m.rows[y]?.[x]] };
const { MAPS } = await import(base + 'src/data/maps/index.js'), { MOVES } = await import(base + 'src/data/moves.js'), { ITEMS } = await import(base + 'src/data/items.js');
const { starsOf } = await import(base + 'src/stars.js').catch(() => ({ starsOf: () => 1 }));
const BT = await import(base + 'src/battle.js'), TR = await import(base + 'src/tricks.js').catch(() => ({ trickAim: () => 1, trickDamage: () => 1 }));
const src = await (await fetch(base + 'src/radar.js')).text();
const R = await import(URL.createObjectURL(new Blob([src.replaceAll("from './", `from '${base}src/`) + '\nexport { route };'], { type: 'text/javascript' })));
const G = S.G, cth = window.__cth, UI = U.UI, OW = O.OW;
const bot = (window.__bot = { log: [], done: null, stats: { battles: 0, wild: 0, caught: 0, wiped: 0, escaped: 0, ran: 0 }, menus: {}, texts: 0, long: [] });
const t0 = performance.now(), secs = () => Math.round((performance.now() - t0) / 1000);
const note = (...a) => bot.log.push(`${String(secs()).padStart(5)}s ${a.join(' ')}`);
const send = (t, k) => dispatchEvent(new KeyboardEvent(t, { key: k, bubbles: true }));
const tap = (k) => { send('keydown', k); send('keyup', k); };
const KEY = { UP: 'ArrowUp', DOWN: 'ArrowDown', LEFT: 'ArrowLeft', RIGHT: 'ArrowRight' };
let held = null;
const hold = (d) => { const k = d ? KEY[d] : null; if (k === held) return; if (held) send('keyup', held); held = k; if (k) send('keydown', k); };
const dirTo = (x, y) => (x > G.pos.x ? 'RIGHT' : x < G.pos.x ? 'LEFT' : y > G.pos.y ? 'DOWN' : 'UP');
const kinds = () => Object.keys(G.best).length;
const team = () => [...G.team.map((u) => (u === G.animal.uid ? G.animal : G.humans.find((h) => h.uid === u))).filter(Boolean)];
const lv = () => Math.max(G.animal.level, ...G.humans.map((h) => h.level));
const badges = () => Object.keys(G.flags).filter((k) => k.startsWith('BADGE:')).length;

// ───── 選單 ─────
const choose = (n) => { UI.menu.index = n; tap('z'); };
const find = (M, re) => M.items.findIndex((x) => re.test(typeof x === 'string' ? x : JSON.stringify(x)));
const FIRST = [/^新遊戲$/, /就是牠/, /便當|休息|泡|喝|坐|吃|好啊|進去/, /救牠/, /^挑戰$/, /再比一場/, /下樓/, /讓他去/, /還是要丟/, /快速收服/, /^開門$/, /^合成$/, /現在穿上/, /現在飛/];
const LAST = [/^投降$/, /換牠上場/, /去換衣服/, /投錢/, /進場/, /再走一次/];
let lastB = null, foeUid = null, turns = 0, throws = 0, flips = 0;
function onMenu(M) {
  const items = M.items.map(String), key = items.join('｜').replace(/\d+/g, '#').slice(0, 90);
  if (items[0] === '技能') return onBattle(M);
  bot.menus[key] = (bot.menus[key] ?? 0) + 1;
  if (cth.scene === 'title') { const n = find(M, opts.resume ? /繼續/ : /新遊戲|重新開始/); return choose(Math.max(0, n)); }
  if (cth.scene === 'battle' && M.cols === 2) return choose(plan?.type === 'move' ? plan.index : bestMove());
  if (cth.scene === 'bag') { // 背包有分頁：這一頁沒有要的東西就往右翻
    if (find(M, / Lv\d+ /) >= 0) { plan = null; return choose(cth.battle.st.sides[0].active); }
    const want = plan?.type === 'item' ? find(M, /雞精/) : find(M, /球　×/) >= 0 ? bestBall(M) : -1;
    if (want >= 0) { flips = 0; return choose(want); }
    if (++flips > 6) { flips = 0; plan = null; return tap('x'); }
    return tap('ArrowRight');
  }
  if (cth.scene === 'battle' && find(M, / Lv\d+ /) >= 0 && plan?.type === 'switch') { const k = plan.slot; plan = null; return choose(k); }
  if (cth.scene === 'battle' && find(M, / Lv\d+ /) >= 0 && !opts.cheat) return choose(bestSlot());
  if (cth.scene === 'battle' && find(M, / Lv\d+ /) >= 0) { const st = cth.battle.st, i = st.sides[0].team.findIndex((f, k) => f.hp > 0 && k !== st.sides[0].active); return choose(Math.max(0, i)); }
  if (items.includes('離開') && items.includes('出貨')) return choose(items.indexOf('離開'));
  if (/從第 \d+ 層出發/.test(items[0])) return choose(0);
  if (items[0] === '開門') return choose(!opts.top && G.tower >= 10 ? 3 : 0);
  if (items[0] === '繼續挑戰') return choose(1);
  for (const re of LAST) if (re.test(items[0])) return choose(items.length - 1);
  for (const re of FIRST) if (re.test(items[0])) return choose(0);
  if (cth.scene === 'story') return choose(Math.floor(Math.random() * items.length));
  if (!bot.menus['?' + key]) { bot.menus['?' + key] = 1; note('沒看過的選單', cth.scene, key); }
  return choose(0);
}
const act = (s) => { const x = cth.battle.st.sides[s]; return x.team[x.active]; };
let plan = null, swapped = -9, healed = 0;
const edge = (f, foe) => (foe.awake ? (f.kind === 'animal' ? 2 : 0.4) : f.kind === 'animal' ? 1 : E.getMultiplier(f.element, foe.element) / E.getMultiplier(foe.element, f.element));
/** 派誰上場：剋對方、體力多、等級高 */
function bestSlot() {
  const side = cth.battle.st.sides[0], foe = act(1);
  return side.team.map((f, i) => ({ i, v: f.hp <= 0 || i === side.active ? -1 : edge(f, foe) * (0.4 + f.hp / f.stats.hp) * f.level })).sort((a, b) => b.v - a.v)[0].i;
}
/** 普通玩家的打法：不利就換人、快倒了用一次精華、選打最痛的招 */
function decide() {
  const st = cth.battle.st, side = st.sides[0], me = act(0), foe = act(1), i = bestSlot(), f = side.team[i];
  if (f && f.hp > 0 && i !== side.active && turns - swapped > 4 && edge(f, foe) >= edge(me, foe) * 1.9 && f.level > me.level - 8 && st.trick?.id !== 'TICKET') { swapped = turns; return { type: 'switch', slot: i }; }
  if (st.mode !== 'wild' && me.hp < me.stats.hp * 0.35 && (G.bag.ESSENCE ?? 0) + (G.bag.ESSENCE_BIG ?? 0) > 0 && healed < 5 && edge(me, foe) >= 1) { healed++; return { type: 'item' }; }
  return { type: 'move', index: bestMove() };
}
function bestMove() {
  if (!opts.cheat) {
    const st = cth.battle.st, me = act(0), foe = act(1);
    const list = me.moves.map((id, index) => ({ index, d: me.pp[index] > 0 && MOVES[id].kind === 'attack' ? BT.damageOf(me, foe, MOVES[id], () => 0.5).dmg * (MOVES[id].hits ? 3 : 1) * ((MOVES[id].accuracy ?? 100) / 100) * TR.trickAim(st, me, MOVES[id]) * TR.trickDamage(st, me, foe, MOVES[id]) : me.pp[index] > 0 ? 0.1 : -1 }));
    return list.sort((a, b) => b.d - a.d)[0].index;
  }
  const me = act(0), foe = act(1);
  let best = 0, top = -1;
  me.moves.forEach((id, i) => {
    const m = MOVES[id];
    if (me.pp[i] <= 0) return;
    const mult = foe.awake ? 1 : me.kind === 'animal' ? 1 : E.getMultiplier(m.element ?? me.element, foe.element);
    const v = m.kind === 'attack' ? (m.power ?? 40) * mult * (m.acc ?? 1) : 1;
    if (v > top) { top = v; best = i; }
  });
  return best;
}
function bestBall(M) {
  const foe = act(1).species, star = starsOf(foe), of = (re) => find(M, re);
  if (star === 4) return Math.max(0, of(/神級寶貝球/));
  const list = star >= 3 ? [/黃金球/, /黏膠球/, /^寶貝球/] : star === 2 ? [/黏膠球/, /^寶貝球/, /黃金球/] : [/^寶貝球/, /黏膠球/, /黃金球/];
  for (const re of list) if (of(re) >= 0) return of(re);
  return 0;
}
const balls = (god) => (god ? G.bag.GOD_BALL ?? 0 : (G.bag.BALL ?? 0) + (G.bag.GLUE_BALL ?? 0) + (G.bag.GOLD_BALL ?? 0));
function onBattle(M) {
  const B = cth.battle, st = B.st, me = act(0), foe = act(1);
  if (B !== lastB) {
    lastB = B; turns = 0; throws = 0; swapped = -9; healed = 0; bot.stats.battles++;
    if (st.mode === 'wild') bot.stats.wild++; else note(`對戰 ${st.sides[1].team.map((f) => f.name + f.level).join('、')}｜我方 ${st.sides[0].team.map((f) => f.name + f.level).join('、')}`);
    if (opts.cheat) for (const f of st.sides[0].team) { f.stats = { ...f.stats, atk: f.stats.atk * (opts.power ?? 2.4), def: f.stats.def * (opts.power ?? 2.4) }; f.hp = f.stats.hp; f.pp = f.moves.map((m) => MOVES[m].pp); }
  }
  turns++;
  if (opts.verbose && st.mode !== 'wild') note(`   第${turns}手 ${me.name} ${Math.round(me.hp)}/${Math.round(me.stats.hp)} 用 ${MOVES[me.moves[bestMove()]].name}(${me.pp[bestMove()]}) → ${foe.name} ${Math.round(foe.hp)}/${foe.stats.hp}　${JSON.stringify(st.trick ?? '')}`);
  if (turns > 80) { note('打太久了', me.name, foe.name); bot.done = '卡在戰鬥'; return; }
  if (st.mode === 'wild') {
    const god = starsOf(foe.species) === 4, fresh = !G.best[foe.species];
    if (fresh && kinds() < (opts.want ?? 99) && balls(god) && throws < 6 || god && balls(true)) {
      if (opts.cheat) foe.hp = Math.min(foe.hp, 1);
      if (opts.cheat || foe.hp < foe.stats.hp * 0.4) { throws++; return choose(2); }
      return choose(0);
    }
    if (opts.cheat && !god) { bot.stats.ran++; return choose(3); }
    if (hpRatio(st.sides[0].team.map((f) => [f.hp, f.stats.hp])) < 0.25) { bot.stats.ran++; return choose(3); }
  }
  if (!opts.cheat) { plan = decide(); return choose({ move: 0, switch: 1, item: 2 }[plan.type]); }
  return choose(0);
}

const hpRatio = (list) => list.reduce((a, [h]) => a + h, 0) / Math.max(1, list.reduce((a, [, m]) => a + m, 0));
const teamHp = () => hpRatio([...G.team.map((u) => G.humans.find((h) => h.uid === u)), G.animal].filter(Boolean).map((ind) => { const f = BT.makeFighter(ind, 0, 0); return [f.hp, f.stats.hp]; }));
// ───── 走路 ─────
let goal = null, quest = null, wander = 0, stuck = 0, sig = '';
const near = (x, y) => Math.abs(G.pos.x - x) + Math.abs(G.pos.y - y) === 1;
function follow(path) {
  const [x, y] = path[0], d = dirTo(x, y), m = MAPS[G.pos.map], o = F.objectAt(x, y), n = F.npcAt(m, x, y);
  if (n || o?.kind === 'tree') return face(x, y);
  hold(d);
}
function face(x, y) {
  const d = dirTo(x, y);
  if (G.pos.dir === d) { hold(null); tap('z'); } else { hold(d); wander = 0; window.__realTimeout(() => hold(null), 12); }
}
/** 往 (map, x, y) 走一步；到了就面對它按 A */
function go(map, x, y) {
  const m = MAPS[G.pos.map];
  if (G.pos.map !== map) {
    const w = Q.questPoint({ at: [map, x, y] }), p = w && R.route((a, b) => a === w.x && b === w.y);
    if (!p?.length) { hold(null); return '沒有路去 ' + map; }
    follow(p); return null;
  }
  const solid = !F.passable(m, x, y);
  if (near(x, y) && solid) { face(x, y); return null; }
  if (!solid && G.pos.x === x && G.pos.y === y) { hold(null); return 'here'; }
  const p = R.route(solid ? (a, b) => Math.abs(a - x) + Math.abs(b - y) === 1 : (a, b) => a === x && b === y);
  if (!p?.length) { hold(null); return `走不到 ${map} ${x},${y}`; }
  follow(p); return null;
}
/** 在會遇到人類的地方來回走 */
function roam() {
  const m = MAPS[G.pos.map], { x, y } = G.pos;
  if (held && Math.random() < 0.9) return;
  const ways = [['UP', 0, -1], ['DOWN', 0, 1], ['LEFT', -1, 0], ['RIGHT', 1, 0]].filter(([, a, b]) => F.passable(m, x + a, y + b) && !m.warps?.some((w) => w.x === x + a && w.y === y + b));
  const wild = ways.filter(([, a, b]) => W.zoneArea(m, x + a, y + b));
  const w = (wild.length ? wild : ways)[Math.floor(Math.random() * (wild.length || ways.length))];
  hold(w?.[0] ?? null);
}
/** 去抓一種還沒抓過、現在去得了的人類（星星少的先） */
function hunt(el = null) {
  if (!G.radar || G.best[G.radar] || (el && I.HUMANS[G.radar].element !== el)) {
    tried++;
    const memo = {}, list = Object.keys(I.HUMANS).filter((id) => !G.best[id] && (!el || I.HUMANS[id].element === el) && starsOf(id) <= (opts.star ?? (badges() ? 2 : 1))).map((id) => ({ id, at: R.locate(id, memo) })).filter((r) => r.at && !r.at.locked).sort((a, b) => a.at.hops - b.at.hops);
    if (!list.length) return false;
    G.radar = list[0].id; note('雷達找', I.HUMANS[G.radar].name, list[0].at.spot);
  }
  const p = R.radarNow();
  if (!p) { G.radar = null; return false; }
  if (p.here || !p.path.length) roam(); else follow(p.path);
  return true;
}
const NEED = { TRAIN: 'WATER', BEAR: 'WATER', PENGUIN: 'WIND', BOAR: 'FIRE', EAGLE: 'EARTH', FINAL: 'WATER' };
let resting = false, tried = 0, spent = 0;
function healSpot() {
  const seenM = new Set([G.pos.map]), list = [G.pos.map];
  for (const id of list) {
    const h = [...(MAPS[id].signs ?? []), ...(MAPS[id].npcs ?? [])].find((s) => s.heal);
    if (h) return [id, h.x, h.y];
    for (const w of MAPS[id].warps ?? []) if (!seenM.has(w.to) && F.isSeen(w.to)) { seenM.add(w.to); list.push(w.to); }
  }
  return null;
}
function shopping() {
  const buy = (id, n) => { const c = ITEMS[id].price * n; if (G.money < c + 200) return; G.money -= c; spent += c; G.bag[id] = (G.bag[id] ?? 0) + n; note('買', ITEMS[id].name, '×' + n, `剩 ${G.money} 元`); };
  if ((G.bag.BALL ?? 0) < 4) buy('BALL', 6);
  if (badges() >= 1 && (G.bag.GLUE_BALL ?? 0) < 2) buy('GLUE_BALL', 3);
  if (badges() >= 1 && (G.bag.ESSENCE ?? 0) < 3) buy('ESSENCE', 3);
}
/** 換隊伍：剋對方的先，等級高的先 */
function arrange(need) {
  const val = (h) => h.level + starsOf(h.species) * 2 + (I.HUMANS[h.species].element === need ? 6 : 0) + (h.boost ?? 0);
  const best = [...G.humans].sort((a, b) => val(b) - val(a)).slice(0, S.TEAM_HUMANS ?? 5).map((h) => h.uid);
  if (best.join() !== G.team.join()) { G.team = best; note('換隊伍', best.map((u) => { const h = G.humans.find((x) => x.uid === u); return I.HUMANS[h.species].name + h.level; }).join('、')); }
}
let was = {}, idle = 0;
function walk() {
  if (OW.walking) return;
  const now = { map: G.pos.map, badges: badges() };
  if (now.map !== was.map) note('→', MAPS[now.map].name);
  if (now.badges !== was.badges && now.badges) note(`★ 徽章 ${now.badges} 個　Lv${lv()}　${G.money} 元　球 ${balls()}　抓過 ${kinds()} 種　打了 ${bot.stats.battles} 場（野生 ${bot.stats.wild}）　隊伍 ${G.team.map((u) => { const h = G.humans.find((x) => x.uid === u); return I.HUMANS[h.species].name + h.level; }).join('、')}、${G.animal.species}${G.animal.level}`);
  was = now;
  let q = Q.currentQuest();
  if ((q?.id === 'TOP' && !opts.top) || q?.id === 'DEX') q = Q.QUESTS.find((x) => x.side && !['TOP', 'DEX'].includes(x.id) && !G.flags['Q:' + x.id] && !x.id.startsWith('STAMP_') && x.open()) ?? q;
  if (q && !['TOP', 'DEX'].includes(q.id) && q.done() && q !== Q.currentQuest()) { const h = Q.QUESTS.find((x) => x.id === q.id); if (h) q = { ...h, at: h.at ?? ['RANCH', 4, 4] }; }
  if (q?.id !== quest) { note(`任務：${q?.title ?? '沒有了'}`); quest = q?.id; G.radar = null; }
  if (opts.stop && opts.stop.includes(quest)) { hold(null); bot.done = '到了 ' + quest; return; }
  if (!q || q.id === 'DEX') { hold(null); bot.done = '任務都做完了'; return; }
  if (opts.cheat && balls() < 3) { G.bag.BALL = (G.bag.BALL ?? 0) + 10; note('球用完了，補 10 顆'); }
  if (!opts.cheat) {
    if (resting || teamHp() < (NEED[q.id] ? 0.55 : 0.4)) {
      resting = teamHp() < 0.98;
      if (resting) { const h = healSpot(); if (h && !go(...h)) return; }
    }
    shopping();
    const need = NEED[q.id];
    if (need && kinds() >= 3) {
      const top = lv(), fit = G.humans.filter((h) => I.HUMANS[h.species].element === need && h.level >= top - 9);
      if (fit.length < 2 && balls() && tried < 40) { if (hunt(need)) return; }
      arrange(need);
    }
  }
  if (q.id === 'CATCH' || q.id === 'CREW') { if (hunt()) return; }
  if (!q.at) { if (!hunt()) roam(); return; }
  let r = go(...q.at);
  if (r && r !== 'here') { // 勁敵擋在前面：先去找牠
    const v = F.npcsOf(MAPS[G.pos.map]).find((x) => x.rival);
    if (v) r = go(G.pos.map, v.x, v.y);
  }
  if (!r) { idle = 0; return; }
  if (r === 'here') { roam(); return; }
  if (++idle > 200) { note('走不到：', r); bot.done = r; }
}

// ───── 每一刻 ─────
let n = 0, sel = 0, seen = '';
function tick() {
  if (bot.done) return hold(null);
  n++;
  const sc = cth.scene, T = UI.text, B = cth.battle;
  const now = [sc, G.pos.map, G.pos.x, G.pos.y, T?.lines.join(''), UI.menu?.items.length, B?.st?.turn, B?.cap?.beat, quest, OW.px, OW.py].join('|');
  if (now === sig) { if (++stuck > 1400) { note('卡住了：', now); bot.done = '卡住'; } } else { sig = now; stuck = 0; }
  if (T) { const s = T.lines.join('\n'); if (s !== seen) { seen = s; bot.texts++; (bot.freq ??= {})[s] = (bot.freq[s] ?? 0) + 1; if (/undefined|NaN|\{|\[object/.test(s)) bot.long.push(s); } }
  if (sc !== 'world' || T || UI.menu) hold(null);
  if (UI.menu) { if (UI.menu !== bot.m) { bot.m = UI.menu; bot.mt = n; return; } if (n - bot.mt >= 2) onMenu(UI.menu); return; }
  if (sc === 'battle' && B?.cap && !B.cap.result) {
    const c = B.cap, off = c.t - (c.now?.start ?? 0) - (c.now?.hit ?? 0);
    if (!c.now) { if (Math.abs((c.t % C.BEAT) - C.HIT_AT) < 0.05) tap('z'); return; } // 舊版：固定的拍子
    if (c.pressed !== c.beat && Math.abs(off) < 0.05) tap('z');
    return;
  }
  if (sc === 'select') { if (n % 4) return; if (sel++ < (opts.animal ?? 0)) tap('ArrowRight'); else tap('z'); return; }
  if (T || !['world', 'battle', 'boot'].includes(sc)) { if (n % 2 === 0) tap('z'); return; }
  if (sc === 'world') walk();
}
const loop = () => { try { tick(); } catch (e) { bot.log.push('！機器人錯誤 ' + e.stack.slice(0, 300)); bot.done = '機器人錯誤'; } if (!bot.done) window.__realTimeout(loop, 3); };
loop();
return 'ok';
