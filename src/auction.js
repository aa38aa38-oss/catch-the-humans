// 人類拍賣場的規則（不碰畫面，方便測試）。文字在 data/auction.js，流程在 main.js 的 auctionTalk。
// 一次拍一隻，記在 G.lot：離開再回來還是同一隻。賣掉（不管誰買走）之後，再打 WAIT 場才有下一隻。
import { HUMANS } from './data/humans.js';
import { PITCH, BIDDERS } from './data/auction.js';
import { starsOf } from './stars.js';
import { G } from './save.js';

export const WAIT = 5;
const VALUE = { 2: 1500, 3: 3500 }; // 行情：看星級
const hundreds = (n) => Math.max(100, Math.round(n / 100) * 100);

export function rollLot(rand = Math.random) {
  const of = (list) => list[Math.floor(rand() * list.length)];
  const star = rand() < 0.45 ? 3 : 2;
  const all = Object.keys(HUMANS).filter((id) => starsOf(id) === star), fresh = all.filter((id) => !G.best[id]);
  const species = of(fresh.length && rand() < 0.7 ? fresh : all); // 比較常拍還沒抓過的
  const gradeId = rand() < 0.3 ? 'A5' : 'PRIME', boost = 1 + Math.floor(rand() * 3);
  const value = hundreds(VALUE[star] * (gradeId === 'A5' ? 1.5 : 1) + boost * 300);
  return { species, gradeId, boost, price: hundreds(value / 2), limits: BIDDERS.map(() => hundreds(value * (0.6 + rand() * 0.9))), pitch: Math.floor(rand() * PITCH.length) };
}

export const lotWait = () => Math.max(0, (G.count.lotAt ?? 0) - (G.count.battles ?? 0));
/** 現在要拍的那一隻；還在卸貨就是 null */
export function currentLot(rand) {
  if (!HUMANS[G.lot?.species]) G.lot = null;
  if (!G.lot && !lotWait()) G.lot = rollLot(rand);
  return G.lot;
}
/** 賣掉了 */
export function closeLot() {
  G.lot = null;
  G.count.lotAt = (G.count.battles ?? 0) + WAIT;
}

/** 下一口至少要加多少 */
export const step = (price) => hundreds(price * 0.2);
/** 一口氣加五成 */
export const bold = (price) => hundreds(price * 1.5);
/**
 * 玩家喊了 bid 之後別的客人怎麼反應。scare：這一口加很多，會把他們嚇到（心裡的上限打八折）。
 * 回傳 { price, by }：by 是誰喊到這個價錢（BIDDERS 的第幾個），-1 表示沒有人要跟，玩家得標
 */
export function answer(lot, bid, scare = false, rand = Math.random) {
  if (scare) lot.limits = lot.limits.map((x) => (rand() < 0.6 ? x * 0.8 : x));
  const price = bid + step(bid), by = lot.limits.reduce((best, x, i) => (x >= price && (best < 0 || x > lot.limits[best]) ? i : best), -1);
  return by < 0 ? { price: bid, by } : { price, by };
}
