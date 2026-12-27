// 社會新鮮人什麼時候會變身（不碰畫面，方便測試）。文字在 data/careers.js，流程在 main.js 的 careerTalk。
// 記在他自己身上：work 連打幾場沒休息（save.js 的 healAll 會歸零）、rides 搭過幾次天燈。
import { NEWBIE, CAREERS } from './data/careers.js';
import { G } from './save.js';

export const NEED = { work: 10, rides: 5, money: 20000 };
export const isCareer = (id) => !!CAREERS[id];

/** 打完一場（輸掉的不算）。leveled：這一場有升級；water：在水池邊打的。回傳要變成誰，還沒有就是 null */
export function careerAfterBattle(ind, { leveled = false, water = false } = {}) {
  if (ind.species !== NEWBIE) return null;
  ind.work = (ind.work ?? 0) + 1;
  if (leveled && water) return 'BOBA';
  if (ind.work >= NEED.work) return 'BURNOUT';
  return leveled && G.money >= NEED.money ? 'TYCOON' : null;
}
/** 搭了一次天燈 */
export function careerAfterRide(ind) {
  if (ind.species !== NEWBIE) return null;
  ind.rides = (ind.rides ?? 0) + 1;
  return ind.rides >= NEED.rides ? 'WINDY' : null;
}
/** 玩家拉住他：那件事重新算 */
export const holdBack = (ind) => { ind.work = ind.rides = 0; };
/** 變身：等級、肉質、強化、學過的招都留著 */
export function turnInto(ind, to) {
  ind.species = to;
  ind.hp = null;
  delete ind.work;
  delete ind.rides;
}
/** 「進化」頁：四種出路和現在的進度 */
export const careerPaths = (ind) => Object.entries(CAREERS).map(([id, c]) => {
  const [n, need] = { BURNOUT: [ind.work ?? 0, NEED.work], WINDY: [ind.rides ?? 0, NEED.rides] }[id] ?? [];
  return { id, hint: c.hint.replace('{need}', need), note: need ? `${Math.min(n, need)}/${need}` : id === 'TYCOON' ? `現在 ${G.money} 元` : '' };
});
