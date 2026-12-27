// 神級人類的規則（不碰畫面，方便測試）。文字和位置在 data/gods.js，流程在 main.js 的 godTalk、capture。
// 全世界只有一位：養殖場裡有了就不會再出現；不能出貨、不能當合成的材料，一隊最多一位。
// 存檔記在 G.flags：CLUE:代號（線索說過了）、MET:代號（見過面）、GODBALL:來源（那顆神級球領過了）、BOUGHT:GOD_BALL（超商那顆買走了）。
import { GODS, GOD_GIFTS } from './data/gods.js';
import { isGod } from './stars.js';
import { G, addItem, SAVE_LOCK } from './save.js';
import { guest } from './rescue.js';
import { stampCount, TRIP_IDS } from './trip.js';

/** 有線索了：打贏那一位天王就有 */
export const godOpen = (id) => !!G.flags[GODS[id].boss] && !SAVE_LOCK.on;
export const ownsGod = (id) => G.humans.some((h) => h.species === id);
/** 現在站在地圖上嗎 */
export const godHere = (id) => godOpen(id) && !ownsGod(id);
for (const [id, { at: [map, x, y] }] of Object.entries(GODS)) guest(map, () => godHere(id), { x, y, sprite: id, god: id, big: 1.5 });

/** 剛拿到、還沒說明過的線索（說過就記起來） */
export function newClues() {
  const list = Object.keys(GODS).filter((id) => godOpen(id) && !G.flags[`CLUE:${id}`]);
  for (const id of list) G.flags[`CLUE:${id}`] = true;
  return list.map((id) => GODS[id]);
}

const EARNED = { FINAL: () => !!G.flags.FINAL, STAMPS: () => stampCount() === TRIP_IDS.length, TOP: () => G.tower >= 101 };
/** 該送的神級寶貝球：做到了、還沒領的，一次全部放進背包，回傳每一顆要說的話 */
export function godGifts() {
  if (SAVE_LOCK.on) return [];
  const list = Object.keys(EARNED).filter((k) => !G.flags[`GODBALL:${k}`] && EARNED[k]());
  for (const k of list) { G.flags[`GODBALL:${k}`] = true; addItem('GOD_BALL', 1); }
  return list.map((k) => GOD_GIFTS[k]);
}

/** 一隊只能有一位神：team 裡面已經有的那一位（不算 ind 自己）；ind 不是神就不用管 */
export const godIn = (team, ind) => (isGod(ind.species) ? team.find((x) => x && x !== ind && isGod(x.species)) ?? null : null);
