// 101 層挑戰的規則（不碰畫面，方便測試）。文字在 data/tower.js，畫面在 tower-screen.js，流程在 main.js 的 towerTalk。
// 給打完四大天王的玩家玩，用來代替提高等級上限：對手的等級一樣跟著隊伍走（最高 50），樓層越高「強化」越多，
// 所以要靠合成把隊伍養強。存檔只記 G.tower（打贏過的最高樓層），可以從哪一層出發都是用它算出來的。
import { ZONES, GUARDS } from './data/tower.js';
import { HUMANS } from './data/humans.js';
import { MAPS } from './data/maps/index.js';
import { starsOf } from './stars.js';
import { createIndividual, refillPp } from './individual.js';
import { trainerLevels } from './levels.js';
import { randomId } from './rng.js';
import { G, addItem, SAVE_LOCK } from './save.js';

export const TOP = 101, ZONE = 10;
export const EXPRESS = 3; // 沒有人倒下，一次上幾層

/** 電梯的位置：台北101 入口右邊的牆上，打贏老鷹才開 */
export const LIFT_AT = { map: 'TOWER101', x: 15, y: 17 };
export const liftOpen = () => !!G.flags.CHAMPION || SAVE_LOCK.on;

export const isBoss = (floor) => floor % ZONE === 0;
/** 第幾區（0～9）；第 101 層不屬於任何一區 */
export const zoneIndex = (floor) => Math.min(ZONES.length - 1, Math.floor((floor - 1) / ZONE));
export const zoneOf = (floor) => ZONES[zoneIndex(floor)];

/** 打贏 floor 之後電梯停在哪一層。不會跳過天王 */
export const nextFloor = (floor, clean) => (isBoss(floor) ? floor + 1 : Math.min(floor + (clean ? EXPRESS : 1), (zoneIndex(floor) + 1) * ZONE));

/** 可以從哪幾層出發：第 1 層，和打贏過的每一位天王的上一層。最高的排前面。測試室裡全部可以選 */
export const starts = (best = SAVE_LOCK.on ? TOP : G.tower) => Array.from({ length: Math.floor(best / ZONE) + 1 }, (_, i) => i * ZONE + 1).reverse();

// ───────── 對手 ─────────
/** 對手的強化值：每上 10 層多 1，天王再多 1 */
export const boostAt = (floor) => Math.min(ZONE, zoneIndex(floor) + (isBoss(floor) ? 1 : 0));
/** 這一層有幾隻：一般樓層 1 隻，51 層以上 2 隻；天王帶最強的幾隻 */
export const countAt = (floor) => (isBoss(floor) ? 3 + (floor > 10) + (floor > 60) : 1);

const BOSSES = Object.fromEntries(Object.values(MAPS).flatMap((m) => m.npcs ?? []).filter((n) => n.trainer?.leader).map((n) => [n.trainer.id, n.trainer]));
/** 野外很難遇到的（合成才有）從第 31 層開始才會出現；神級全世界只有一位，不會來這裡上班 */
const pool = (floor) => {
  const el = zoneOf(floor).element;
  return Object.keys(HUMANS).filter((id) => (!el || HUMANS[id].element === el) && starsOf(id) < (floor > 30 ? 4 : 3));
};

/** 這一層的守衛和他的隊伍 { name, sprite, line, boss, team: [{ species, plus, gradeId, boost }] } */
export function guardOf(floor, rand = Math.random) {
  const boost = boostAt(floor);
  if (isBoss(floor)) {
    const b = BOSSES[zoneOf(floor).boss];
    return { name: b.name, sprite: b.sprite, line: zoneOf(floor).taunt, boss: true, team: b.team.slice(-countAt(floor)).map((t) => ({ ...t, plus: 0, boost })) };
  }
  const [sprite, name, line] = GUARDS[Math.floor(rand() * GUARDS.length)];
  const left = pool(floor), team = [];
  while (team.length < countAt(floor) && left.length) team.push({ species: left.splice(Math.floor(rand() * left.length), 1)[0], plus: 0, gradeId: 'PRIME', boost });
  return { name, sprite, line, team };
}

/** 把守衛的隊伍變成可以上場的個體 */
export const guardTeam = (guard, power) => {
  const levels = trainerLevels(guard.team, power);
  return guard.team.map((t, i) => createIndividual('human', t.species, levels[i], t.gradeId, { boost: t.boost }));
};

/** 第 101 層：玻璃裡的自己。跟現在的隊伍一模一樣，體力全滿 */
export const mirrorTeam = (team) => team.map((ind) => {
  const twin = { ...structuredClone(ind), uid: randomId(), hp: null };
  refillPp(twin);
  return twin;
});

// ───────── 獎勵 ─────────
/** 打贏天王拿到的東西 [[道具, 數量]…, 錢]。每次都有特級飼料；第一次打贏多很多 */
export function rewardOf(floor, first) {
  if (floor >= TOP) return first ? { items: [['PREMIUM', 5], ['GOLD_BALL', 10]], money: 10100 } : { items: [['PREMIUM', 2]], money: 1010 };
  return first ? { items: [['PREMIUM', 2], [floor % 20 ? 'REVIVE' : 'GOLD_BALL', 2]], money: floor * 100 } : { items: [['PREMIUM', 1]], money: floor * 10 };
}

/** 記錄打贏這一層。打贏天王或頂樓時領獎，回傳 { items, money, first }；一般樓層回傳 null */
export function recordWin(floor) {
  const first = floor > G.tower;
  if (first) G.tower = floor;
  if (!isBoss(floor) && floor < TOP) return null;
  const r = rewardOf(floor, first);
  for (const [id, n] of r.items) addItem(id, n);
  G.money += r.money;
  return { ...r, first };
}
