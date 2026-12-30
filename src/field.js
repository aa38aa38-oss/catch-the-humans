// 地圖上的機關：小樹、大石頭、寶箱、可以游泳的水，還有對付它們的特殊能力。
// 這裡只有規則，不碰畫面（方便測試）。畫法在 overworld.js，名字和說明在 data/skills.js。
//
// 存檔記在 G.flags：SKILL:代號（學會的能力）、WALL:代號（遇到過那個障礙）、CUT:地圖:x,y（砍掉的樹）、GOT:地圖:x,y（開過的寶箱）、
// SEEN:地圖（去過的地圖）、STORY:地圖（看過的關卡劇情）。石頭的位置記在 G.rocks，離開地圖就歸位。
import { MAPS } from './data/maps/index.js';
import { TILES } from './data/tiles.js';
import { SKILLS } from './data/skills.js';
import { HUMANS } from './data/humans.js';
import { G, findHuman, badgeCount } from './save.js';
import { guests } from './rescue.js';
import { TRIP_IDS } from './trip.js';

export const hasSkill = (id) => !!G.flags[`SKILL:${id}`];
export const isSeen = (id) => !!G.flags[`SEEN:${id}`];

/** 走訪順序：走到後面的地圖，表示前面的都去過了（養殖場和景點大地圖是岔路，另外算） */
const ROUTE = ['TPE_PLAZA', 'TPE_HALL', 'TPE_PLATFORM', 'TRAIN_GYM', 'NIGHT_MARKET', 'HARBOR', 'GORGE', 'TOWER101'];
/** 記下目前去過哪些地圖。舊存檔沒有紀錄，就從回復點和打贏過的訓練家推回去 */
export function markVisited() {
  const been = (id) => isSeen(id) || G.pos.map === id || G.respawn.map === id || MAPS[id].npcs?.some((n) => n.trainer && G.flags[n.trainer.id]);
  ROUTE.slice(0, ROUTE.findLastIndex(been) + 1).forEach((id) => { G.flags[`SEEN:${id}`] = true; });
  if (G.flags.RANCHED || been('RANCH')) G.flags['SEEN:RANCH'] = true;
  for (const id of TRIP_IDS) if (been(id)) G.flags[`SEEN:${id}`] = true;
  if (isSeen('TPE_PLATFORM')) G.flags[`CUT:${GATE}`] = true; // 剪票口的發財樹是後來才長的，進去過的人不用再砍
}
/** 剪票口的發財樹是哪一棵 */
export const GATE = `${SKILLS.CUT.wall.at[0]}:${SKILLS.CUT.wall.at.slice(1)}`;

/** 遇到過這種過不去的地方了：師傅才肯教。剪票口的樹早就不見了（舊存檔），就當作看過 */
export const metWall = (id) => !!G.flags[`WALL:${id}`] || (id === 'CUT' && !!G.flags[`CUT:${GATE}`]);
/** 站在這張地圖上碰到的，是不是劇情裡的那個障礙（夜市的大石頭、港口的海…）；其他地方的樹和石頭只提醒一句 */
export const storyWall = (id, map = G.pos.map) => SKILLS[id].wall.at[0] === map;
/** 能力本來要先遇到障礙、再去找師傅學（missions.js）。這裡是給舊存檔補的：那個障礙早就過去了，就直接會 */
const PAST = {
  CUT: () => badgeCount() >= 1,
  PUSH: () => G.flags['BADGE:火焰徽章'],
  FLY: () => isSeen('HARBOR'),
  SWIM: () => G.flags['BADGE:海潮徽章'],
};
/** 把現在該會的能力都學起來，回傳這次新學會的代號 */
export function learnSkills() {
  const got = Object.keys(SKILLS).filter((id) => !hasSkill(id) && PAST[id]());
  for (const id of got) G.flags[`SKILL:${id}`] = true;
  return got;
}

const BLOCK = { tree: 'CUT', rock: 'PUSH' };
/** (x, y) 這一格是不是現在的能力過不去的東西。回傳要學哪一種能力，過得去就是 null */
export function wallAt(m, x, y) {
  const o = objectAt(x, y), warp = m.warps?.find((w) => w.x === x && w.y === y);
  const need = o ? BLOCK[o.kind] : warp ? warp.need : m.rows[y]?.[x] === '~' ? 'SWIM' : null;
  return need && !hasSkill(need) ? need : null;
}

/** 派誰去做：屬性對的優先，再來是排第一的；一個人類都沒有就是 null（家畜自己來） */
export function worker(skill) {
  const team = G.team.map(findHuman).filter(Boolean);
  return team.find((h) => HUMANS[h.species].element === SKILLS[skill].element) ?? team[0] ?? null;
}

// ───────── 機關在哪裡 ─────────
/** 地圖上還在的機關。石頭給的是現在的位置 */
export function objects(id = G.pos.map) {
  const moved = id === G.pos.map && G.rocks?.map === id ? G.rocks.at : null;
  return (MAPS[id].objects ?? []).flatMap((o) => {
    if (o.kind !== 'rock') return G.flags[o.flag] ? [] : [o];
    const p = moved?.[o.i];
    return [p ? { ...o, x: p[0], y: p[1] } : o];
  });
}
export const objectAt = (x, y) => objects().find((o) => o.x === x && o.y === y);
/** 砍掉的樹、打開的寶箱：以後都不會再出現 */
export const removeObject = (o) => { G.flags[o.flag] = true; };

// ───────── 哪裡能走 ─────────
/** 訓練家被打敗後會坐到旁邊（sit），讓出走道 */
export const npcPos = (n) => (n.trainer && n.sit && G.flags[n.trainer.id] ? n.sit : n);
/** 地圖上現在有哪些人：一直都在的，加上劇情裡來來去去的（救援劇情的廚師和鍋子、救出來的牲畜） */
export const npcsOf = (m) => [...(m.npcs ?? []), ...guests(m)];
export const npcAt = (m, x, y) => npcsOf(m).find((n) => npcPos(n).x === x && npcPos(n).y === y);

/** 這一格的地面能不能站（不管上面有沒有東西）。~ 是要會游泳才能下去的水 */
export function ground(m, x, y, swim = hasSkill('SWIM')) {
  const ch = m.rows[y]?.[x], t = TILES[ch];
  return !!t && !t.solid && (ch !== '~' || swim);
}
export const passable = (m, x, y) => ground(m, x, y) && !npcAt(m, x, y) && !objectAt(x, y);

// ───────── 推石頭 ─────────
/** 把石頭往 (dx, dy) 推一格，推得動就回傳 true。石頭不能推進水裡，也不能堵住出口（左右兩邊的出口，連門口那一格也不行） */
export function pushRock(rock, dx, dy) {
  const m = MAPS[G.pos.map];
  const free = (n) => { // 往前第 n 格放不放得下石頭
    const x = rock.x + dx * n, y = rock.y + dy * n;
    return ground(m, x, y, false) && passable(m, x, y) && !m.warps?.some((w) => w.y === y && Math.abs(w.x - x) < 2);
  };
  // 訓練家看守的走道只有一格寬：後面還有兩格空地，石頭出得去才可以推進去，不然會塞住
  const gate = m.npcs?.some((n) => n.trainer && n.x === rock.x + dx && n.y === rock.y + dy);
  if (!hasSkill('PUSH') || !free(1) || (gate && !(free(2) && free(3)))) return false;
  const at = objects().filter((o) => o.kind === 'rock').sort((a, b) => a.i - b.i).map((o) => [o.x, o.y]);
  at[rock.i] = [rock.x + dx, rock.y + dy];
  G.rocks = { map: G.pos.map, at };
  return true;
}
/** 石頭全部歸位 */
export const resetRocks = () => { G.rocks = null; };
