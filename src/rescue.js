// 救援劇情的規則（不碰畫面，方便測試）。劇情文字在 data/rescues.js，流程和畫面在 main.js。
// 會出現、會消失的角色和道具都登記在這裡的 GUESTS（101 層挑戰的電梯也是）。
// 存檔記在 G.flags：SAVED:代號（救出來了）、TABLE（在養殖場吃過那頓飯）、END:0／END:1（看過哪個結局）。
import { RESCUES } from './data/rescues.js';
import { MAPS } from './data/maps/index.js';
import { G, addItem, itemCount, SAVE_LOCK } from './save.js';
import { LIFT_AT } from './tower.js';

export const rescueOf = (id) => RESCUES.find((r) => r.id === id);
export const saved = (id) => !!G.flags[`SAVED:${id}`];
export const allSaved = () => RESCUES.every((r) => saved(r.id));
/** 這段劇情開始了沒：前一個主線任務做完，覺醒的人類才會出現 */
export const rescueOpen = (r) => !!G.flags[`Q:${r.after}`] || SAVE_LOCK.on;
/** 覺醒的人類和鍋子現在還在地圖上嗎 */
export const cooking = (id) => !saved(id) && rescueOpen(rescueOf(id));
/** 可以坐下來吃飯了：四大天王打完、五隻都到齊 */
export const tableReady = () => allSaved() && !!G.flags.CHAMPION;

// ───────── 地圖上來來去去的人 ─────────
/** 養殖場的圓桌（佔兩格）和五個位子。主位（桌子下面）空著；蔥花挑了離門最近的那一邊 */
export const TABLE_AT = { map: 'RANCH', x: 7, y: 6 };
const SEATS = { PIG: [6, 5], HEN: [7, 5], DUCK: [8, 5], COW: [6, 6], GOAT: [9, 6] };
const anySaved = () => RESCUES.some((r) => saved(r.id));

/** 地圖 → [{ when 什麼時候看得到, npc }]。prop：畫成道具（pot 坐著牲畜的鍋子、table 圓桌），角色圖用 sprite */
const GUESTS = new Map();
export const guest = (map, when, npc) => GUESTS.set(MAPS[map], [...(GUESTS.get(MAPS[map]) ?? []), { when, npc }]);
for (const r of RESCUES) {
  const [map, x, y] = r.at, [sx, sy] = SEATS[r.id];
  guest(map, () => cooking(r.id), { x, y, sprite: r.who, awake: true, rescue: r });
  guest(map, () => cooking(r.id), { x: x + 1, y, sprite: r.pet, prop: r.prop ?? 'pot', rescue: r });
  guest(TABLE_AT.map, () => saved(r.id), { x: sx, y: sy, sprite: r.pet, lines: r.talk });
}
guest(TABLE_AT.map, anySaved, { x: TABLE_AT.x, y: TABLE_AT.y, prop: 'table', action: 'table' });
guest(TABLE_AT.map, anySaved, { x: TABLE_AT.x + 1, y: TABLE_AT.y, action: 'table' }); // 桌子的右半邊，圖已經在左邊那格畫了

guest(LIFT_AT.map, () => true, { x: LIFT_AT.x, y: LIFT_AT.y, prop: 'elevator', action: 'tower' }); // 還沒打贏老鷹時只能看

/** 現在站在這張地圖上的劇情角色 */
export const guests = (m) => (GUESTS.get(m) ?? []).filter((g) => g.when()).map((g) => g.npc);

/** 覺醒的人類當成一位訓練家，只有一隻、不能抓。等級一樣跟著玩家的隊伍走 */
export const rescueTrainer = (r, name) => ({
  id: `SAVED:${r.id}`, name, sprite: r.who, reward: r.reward, win: r.win, rescue: r, exp: 3,
  team: [{ species: r.who, plus: r.plus, gradeId: 'A5', awake: true }],
});

// ───────── 牲畜的小幫助 ─────────
export const BALLS_TO = 10; // 九層塔：休息時寶貝球補到幾顆
export const SOUP = 0.1; // 薑母：每場打完回復幾成體力
export const CALM = 0.65; // 當歸：收服時掙扎的力道打幾折

/** 休息時九層塔下的寶貝球，回傳補了幾顆 */
export function layBalls() {
  const n = saved('HEN') ? Math.max(0, BALLS_TO - itemCount('BALL')) : 0;
  if (n) addItem('BALL', n);
  return n;
}
/** 打完一場，薑母的湯：還站著的隊員回一點體力。max 是算出最大體力的函式 */
export function soup(team, max) {
  if (!saved('DUCK')) return;
  for (const ind of team) {
    if (ind.hp == null || ind.hp <= 0) continue;
    const top = max(ind), hp = ind.hp + Math.ceil(top * SOUP);
    ind.hp = hp >= top ? null : hp;
  }
}
