// 養殖場升級的規則（不碰畫面）。清單在 data/upgrades.js。
import { G } from './save.js';
import { GRADES } from './data/humans.js';

export const upgraded = (id) => !!G.flags[`UP:${id}`];
export const WIFI_PRICE = 1.3; // 免費 Wi-Fi：出貨價格幾倍
export const FEED_SHARE = 0.3; // 自動餵食機：養殖場裡的人類拿幾成經驗
/** 產銷履歷：野生人類的肉質機率。沒買就是原本的 */
const FINE = { CHOICE: 0.55, PRIME: 0.35, A5: 0.1 };
export const wildGrades = () => (upgraded('TRACE') ? GRADES.map((g) => ({ ...g, rate: FINE[g.id] })) : GRADES);
