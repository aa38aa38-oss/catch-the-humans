// 平衡檢查：用電腦自動對戰，看每一位訓練家的勝率，以及整趟玩下來的升級速度。
// 用法：node scripts/balance.mjs [每位訓練家打幾場，預設 300] [只看哪一部分：trainer、boss（天王的本領和勁敵）、trip（景點的對手）、rescue、tower、exp]
// 「玩家」的模擬：隊伍是目前走得到的地方抓得到的人類，八成時候會選傷害最高的招，屬性被剋時一半機會換人，不用道具。
// 有合成的玩家，隊伍裡會有幾隻是目前材料湊得齊的進化人類（MADE）。
import { MAPS } from '../src/data/maps/index.js';
import { AREAS } from '../src/data/areas.js';
import { GRADES, HUMANS, MOVES } from '../src/data/index.js';
import { ANIMAL_ORDER } from '../src/data/animals.js';
import { createIndividual } from '../src/individual.js';
import { createBattle, runTurn, replace, chooseAiAction, active, aliveSlots, damageOf, gainExp, expReward, rollWild } from '../src/battle.js';
import { getMultiplier, fears } from '../src/elements.js';
import { teamPower, trainerLevels } from '../src/levels.js';
import { TEAM_HUMANS } from '../src/save.js';
import { RECIPES } from '../src/data/recipes.js';
import { RESCUES } from '../src/data/rescues.js';
import { ZONES } from '../src/data/tower.js';
import { guardOf, guardTeam, mirrorTeam, nextFloor, isBoss } from '../src/tower.js';
import { RIVAL_TEAMS, RIVAL_PLUS } from '../src/data/story.js';
import { trickAim, trickDamage } from '../src/tricks.js';
import { rematchTrainer } from '../src/rematch.js';

const N = Number(process.argv[2]) || 300, ONLY = process.argv[3];
const part = (name) => !ONLY || ONLY === name;
const ORDER = ['TPE_PLAZA', 'TPE_HALL', 'TPE_PLATFORM', 'TRAIN_GYM', 'NIGHT_MARKET', 'HARBOR', 'GORGE', 'TOWER101'];
const rnd = Math.random, one = (a) => a[Math.floor(rnd() * a.length)];
const grade = () => { let g = rnd(); for (const x of GRADES) { if (g < x.rate) return x.id; g -= x.rate; } return GRADES[0].id; };
const rank = (id) => GRADES.findIndex((g) => g.id === id);
const better = () => { const a = grade(), b = grade(); return rank(a) > rank(b) ? a : b; }; // 玩家會留好一點的肉

/** 走到第 n 張地圖時抓得到的人類（後面的地圖抓的優先） */
function pool(n) {
  const out = [];
  ORDER.slice(0, n + 1).forEach((id, i) => { for (const a of Object.values(MAPS[id].encounters ?? {})) for (const e of AREAS[a].encounters) for (let k = 0; k < e.weight * (i >= n - 2 ? 3 : 1); k++) out.push(e.species); });
  return out;
}
/** 走到第 n 張地圖時合成得出來的人類（材料抓得到，或材料自己也合成得出來） */
function made(n) {
  const have = new Set(pool(n)), out = [];
  for (const r of [...RECIPES, ...RECIPES]) if (!out.includes(r.to) && have.has(r.a) && have.has(r.b)) { have.add(r.to); out.push(r.to); }
  return out;
}
/** 玩家在這張地圖大概合成過幾隻 */
const MADE = { TRAIN_GYM: 1, NIGHT_MARKET: 2, HARBOR: 3, GORGE: 3, TOWER101: 4 };
/** counter：有準備的玩家會帶兩隻剋對方屬性的；synth：隊伍裡有幾隻進化人類；gaps：每一隻比最高等級低幾級（最後一個是家畜） */
function team(n, top, { counter = null, synth = 0, gaps = [0, 1, 2, 3, 4, 3] } = {}) {
  const p = pool(n), good = counter ? p.filter((s) => HUMANS[s].element === counter) : p, seen = new Set(), best = made(n);
  if (synth && counter) for (const id of best.filter((s) => HUMANS[s].element === counter).slice(-2)) seen.add(id);
  while (seen.size < synth) seen.add(one(best));
  while (seen.size < 2) seen.add(one(good));
  while (seen.size < TEAM_HUMANS) seen.add(one(p));
  return [...[...seen].map((s, i) => createIndividual('human', s, Math.max(3, top - gaps[i]), better())), createIndividual('animal', one(ANIMAL_ORDER), Math.max(3, top - gaps.at(-1)))];
}
/** wise：知道天王的本領在做什麼（飛起來時不用土屬性、換人要扣體力就少換） */
const bestMove = (st, s, wise = false) => {
  const me = active(st, s), foe = active(st, 1 - s), trick = (m) => (wise ? trickAim(st, me, m) * trickDamage(st, me, foe, m) : 1);
  const list = me.moves.map((id, index) => ({ index, d: me.pp[index] > 0 && MOVES[id].kind === 'attack' ? damageOf(me, foe, MOVES[id], () => 0.5).dmg * (MOVES[id].hits ? 3 : 1) * ((MOVES[id].accuracy ?? 100) / 100) * trick(MOVES[id]) : 0 }));
  return list.sort((a, b) => b.d - a.d)[0];
};
function player(st, wise = false) {
  const me = active(st, 0), foe = active(st, 1), T = wise && st.trick;
  const bad = getMultiplier(foe.element, me.element) > 1 && !foe.awake;
  if (T?.air && rnd() < 0.7) { // 他在天上：趁現在補血或強化
    const i = me.moves.findIndex((id, k) => me.pp[k] > 0 && ((MOVES[id].effect?.heal && me.hp < me.stats.hp * 0.7) || (MOVES[id].kind === 'status' && MOVES[id].effect?.stat && MOVES[id].effect.stages > 0 && me.stages[MOVES[id].effect.stat] < 2)));
    if (i >= 0) return { type: 'move', index: i };
  }
  if (bad && rnd() < (T?.id === 'TICKET' ? 0.15 : 0.5)) {
    const to = aliveSlots(st, 0).find((i) => i !== st.sides[0].active && getMultiplier(st.sides[0].team[i].element, foe.element) > 1);
    if (to !== undefined) return { type: 'switch', slot: to };
  }
  const b = bestMove(st, 0, wise);
  return rnd() < 0.8 && b.d > 0 ? { type: 'move', index: b.index } : chooseAiAction(st, 0);
}
function fight(mine, foes, trick = null, wise = false) {
  const st = createBattle({ mode: 'trainer', seed: (rnd() * 2 ** 32) >>> 0, teams: [mine, foes], trick });
  for (let i = 0; st.winner === null && i < 400; i++) {
    runTurn(st, [player(st, wise), chooseAiAction(st, 1)]);
    if (st.need.length) {
      const foe = active(st, 1), slots = aliveSlots(st, 0);
      const mineSlot = st.need.includes(0) ? slots.find((k) => getMultiplier(st.sides[0].team[k].element, foe.element) > 1) ?? slots[0] : null;
      replace(st, [mineSlot, st.need.includes(1) ? aliveSlots(st, 1)[0] : null]);
    }
  }
  return st;
}

// ── 每位訓練家的勝率 ──
const TOP = { TRAIN_GYM: 13, NIGHT_MARKET: 20, HARBOR: 27, GORGE: 34, TOWER101: 41 };
/** 景點大地圖的對手：逛的時候大概在哪一站、最高幾級 */
const TRIP_AT = { XIMEN: ['TPE_PLATFORM', 9], ZOO: ['TPE_PLATFORM', 10], YANGMING: ['NIGHT_MARKET', 20], PALACE: ['NIGHT_MARKET', 20], LOTUS: ['HARBOR', 27], KENTING: ['HARBOR', 27], QIXING: ['GORGE', 34], ALISHAN: ['GORGE', 34], JIUFEN: ['TOWER101', 41], PINGXI: ['TOWER101', 41] };
const STOPS = [...(part('trainer') ? ORDER.map((id) => [id, id, TOP[id]]) : []), ...(part('trip') ? Object.entries(TRIP_AT).map(([id, [near, top]]) => [id, near, top]) : [])];
if (STOPS.length) console.log(`勝率（滿血、${TEAM_HUMANS} 人類＋家畜、不用道具）：隨便帶／隨便帶＋有合成／帶剋屬性的／剋屬性＋有合成／剋屬性但隊友落後 8 級`);
for (const [id, near, top] of STOPS) for (const n of MAPS[id].npcs ?? []) {
  const tr = n.trainer; if (!tr) continue;
  const els = tr.team.map((t) => HUMANS[t.species].element), main = els.sort((a, b) => els.filter((x) => x === b).length - els.filter((x) => x === a).length)[0];
  const rate = (opt) => {
    let win = 0, turns = 0;
    for (let i = 0; i < N; i++) {
      const mine = team(ORDER.indexOf(near), top, opt), lv = trainerLevels(tr.team, teamPower(mine.map((x) => x.level)));
      const st = fight(mine, tr.team.map((t, k) => createIndividual('human', t.species, lv[k], t.gradeId)), tr.trick && { id: tr.trick, rank: 0 }, true);
      turns += st.turn; if (st.winner === 0) win++;
    }
    return [Math.round((win / N) * 100), Math.round(turns / N)];
  };
  const counter = fears(main), synth = MADE[near] ?? 0;
  const [a, turns] = rate({}), [b] = rate({ synth }), [c] = rate({ counter }), [d] = rate({ counter, synth }), [e] = rate({ counter, gaps: [0, 8, 8, 9, 9, 6] });
  console.log(`${[a, b, c, d, e].map((x) => `${String(x).padStart(4)}%`).join(' ')}  ${String(turns).padStart(3)} 回合  ${tr.name}`);
}

// ── 天王的本領：沒有本領／看不懂提示／照提示打（rank 0、1、2 = 第一次、再戰、三戰），隊伍都帶剋屬性的＋有合成。勁敵三場 ──
if (part('boss')) {
  console.log('\n天王本領：隨便帶的隊伍（沒有本領／不理它／照提示打）｜剋屬性的隊伍（不理它／照提示打）｜剋屬性＋有合成（照提示打）｜再戰（銀，走到下一站、強化 +2）、三戰（金，走完主線、強化 +5）：剋屬性＋有合成');
  const pct = (f) => { let win = 0, turns = 0; for (let i = 0; i < N; i++) { const st = f(); turns += st.turn; win += st.winner === 0; } return `${String(Math.round((win / N) * 100)).padStart(4)}%（${Math.round(turns / N)}）`; };
  for (const id of ORDER) for (const { trainer: tr } of MAPS[id].npcs ?? []) if (tr?.trick) {
    const main = HUMANS[tr.team.at(-1).species].element, counter = tr.trick === 'TICKET' ? null : fears(main);
    const run = (trick, wise, opt, up = 0) => () => {
      const mine = team(ORDER.indexOf(id), TOP[id], opt), lv = trainerLevels(tr.team, teamPower(mine.map((x) => x.level)) + up);
      return fight(mine, tr.team.map((t, k) => createIndividual('human', t.species, lv[k], t.gradeId)), trick, wise);
    };
    const T = { id: tr.trick }, ready = { counter, synth: MADE[id] };
    const again = (rank) => () => {
      const at = rank === 1 ? Math.min(ORDER.length - 1, ORDER.indexOf(id) + 1) : ORDER.length - 1, re = rematchTrainer(tr, rank), boost = [0, 2, 5][rank];
      const mine = team(at, TOP[ORDER[at]] ?? 45, { counter, synth: MADE[ORDER[at]] ?? 4 }).map((x) => (x.kind === 'human' ? { ...x, boost, gradeId: GRADES.findIndex((g) => g.id === x.gradeId) ? x.gradeId : 'PRIME' } : x));
      const lv = trainerLevels(re.team, teamPower(mine.map((x) => x.level)));
      return fight(mine, re.team.map((t, k) => createIndividual('human', t.species, lv[k], t.gradeId, { boost: t.boost })), { ...T, rank }, true);
    };
    console.log(`${[run(null, false, {}), run(T, false, {}), run(T, true, {})].map(pct).join(' ')} ｜${[run(T, false, { counter }), run(T, true, { counter })].map(pct).join(' ')} ｜${[run(T, true, ready), again(1), again(2)].map(pct).join(' ')}  ${tr.name}`);
  }
  console.log('勁敵：隨便帶／帶剋屬性的＋有合成');
  [['NIGHT_MARKET', 20], ['GORGE', 34], ['TOWER101', 43]].forEach(([id, top], n) => {
    const foes = [...RIVAL_TEAMS[n], { kind: 'animal', species: 'DOG', plus: RIVAL_PLUS[n] }];
    const run = (opt) => () => {
      const mine = team(ORDER.indexOf(id), top, opt), lv = trainerLevels(foes, teamPower(mine.map((x) => x.level)));
      return fight(mine, foes.map((t, k) => createIndividual(t.kind ?? 'human', t.species, lv[k], t.gradeId)));
    };
    console.log(`${pct(run({}))} ${pct(run({ counter: 'EARTH', synth: MADE[id] }))}  第 ${n + 1} 場（${MAPS[id].name}）`);
  });
}

// ── 救援劇情：覺醒的人類。家畜先上場，打到一半鍋子翻倒會降一項能力 ──
const EARLY = { TPE_HALL: 9, ...TOP };
if (part('rescue')) console.log('\n救援（家畜先上）：隊伍 6 隻／隊伍 3 隻／家畜落後 6 級／家畜不上場　（回合數）');
if (part('rescue')) for (const r of RESCUES) {
  const n = ORDER.indexOf(r.at[0]), top = EARLY[r.at[0]];
  const rate = ({ size = 9, late = 0, bench = false }) => {
    let win = 0, turns = 0;
    for (let i = 0; i < N; i++) {
      const all = team(n, top), pet = all.pop(), mine = [...all.slice(0, size - 1), pet];
      pet.level = Math.max(3, top - late);
      const lv = trainerLevels([r], teamPower(mine.map((x) => x.level)));
      const foe = createIndividual('human', r.who, lv[0], 'A5', { awake: true });
      const st = createBattle({ mode: 'trainer', seed: (rnd() * 2 ** 32) >>> 0, teams: [bench ? all : mine, [foe]] });
      if (!bench) st.sides[0].active = mine.length - 1;
      let dropped = false;
      for (let k = 0; st.winner === null && k < 400; k++) {
        runTurn(st, [player(st), chooseAiAction(st, 1)]);
        const f = active(st, 1), m = r.mid.find((x) => x.drop);
        if (!dropped && f.hp / f.stats.hp <= m.hp) { dropped = true; f.stages[m.drop]--; }
        if (st.need.length) replace(st, [aliveSlots(st, 0)[0], null]);
      }
      turns += st.turn; if (st.winner === 0) win++;
    }
    return `${String(Math.round((win / N) * 100)).padStart(4)}%（${Math.round(turns / N)}）`;
  };
  console.log(`${[rate({}), rate({ size: 3 }), rate({ late: 6 }), rate({ bench: true })].join(' ')}  ${HUMANS[r.who].name}`);
}

// ── 101 層挑戰：從每一區的第一層打到天王，體力和招式次數不會回復。強化是玩家隊伍平均 +幾 ──
const carry = (st, mine) => st.sides[0].team.forEach((f) => { const x = mine.find((m) => m.uid === f.uid); x.hp = f.hp; x.pp = [...f.pp]; });
const climber = (boost, el) => team(7, 50, { counter: el && fears(el), synth: 4, gaps: [0, 0, 1, 1, 2, 0] })
  .map((x) => (x.kind === 'human' ? { ...x, boost, gradeId: rank(x.gradeId) ? x.gradeId : 'PRIME' } : x));
/** 從 floor 開始打到這一區的天王，回傳 { win, fights } */
function climb(floor, mine, power = 50) {
  for (let fights = 1; ; fights++) {
    const down = new Set(mine.filter((x) => x.hp === 0).map((x) => x.uid));
    const st = fight(mine, guardTeam(guardOf(floor), power));
    if (st.winner !== 0) return { win: false, fights, floor };
    if (isBoss(floor)) return { win: true, fights, floor };
    carry(st, mine);
    floor = nextFloor(floor, mine.every((x) => x.hp !== 0 || down.has(x.uid)));
  }
}
if (part('tower')) {
  const BOOSTS = [0, 2, 4, 6, 8, 10];
  console.log(`\n101 層：帶剋屬性的隊伍，不用道具，一口氣從第 1 層打到天王的機率。直排是隊伍強化 ${BOOSTS.map((b) => `+${b}`).join('、')}　（平均打幾場）`);
  for (const [i, z] of ZONES.entries()) {
    const out = BOOSTS.map((b) => {
      let win = 0, n = 0;
      for (let k = 0; k < N; k++) { const r = climb(i * 10 + 1, climber(b, z.element)); n += r.fights; win += r.win; }
      return `${String(Math.round((win / N) * 100)).padStart(4)}%（${(n / N).toFixed(1)}）`;
    });
    console.log(`${String(i * 10 + 1).padStart(3)}～${String(i * 10 + 10).padEnd(3)} ${out.join(' ')}  ${z.name}`);
  }
  let win = 0;
  for (let k = 0; k < N; k++) { const mine = climber(8, null); win += fight(mine, mirrorTeam(mine)).winner === 0; }
  console.log(`101 層（玻璃裡的自己） ${Math.round((win / N) * 100)}%`);
}

// ── 整趟的升級速度：每張地圖打 WILDS 場野生 ──
if (part('exp')) for (const WILDS of [6, 12, 20]) {
  const mine = [createIndividual('animal', 'DOG', 5)], out = [];
  for (const [n, id] of ORDER.entries()) {
    const areas = Object.values(MAPS[id].encounters ?? {});
    const give = (exp, who) => mine.forEach((x) => gainExp(x, who.includes(x) ? exp : Math.ceil(exp / 2)));
    for (let i = 0; areas.length && i < WILDS; i++) {
      const w = rollWild(AREAS[one(areas)], rnd, GRADES, teamPower(mine.map((x) => x.level)));
      const lead = mine.length > 1 ? one(mine.slice(0, -1)) : mine[0];
      give(expReward({ level: w.level }), [lead]);
      if (mine.length <= TEAM_HUMANS && i % 2) mine.splice(mine.length - 1, 0, createIndividual('human', w.species, w.level, w.gradeId));
    }
    for (const npc of MAPS[id].npcs ?? []) if (npc.trainer) {
      const lv = trainerLevels(npc.trainer.team, teamPower(mine.map((x) => x.level)));
      give(Math.round(lv.reduce((s, l) => s + l * 6, 0) * 1.5), mine.slice(0, 3));
    }
    out.push(`${MAPS[id].name.slice(0, 6)} ${Math.max(...mine.map((x) => x.level))}（最低 ${Math.min(...mine.map((x) => x.level))}）`);
  }
  console.log(`\n每區打 ${WILDS} 場野生，離開每張地圖時的最高等級：\n  ${out.join(' → ')}`);
}
