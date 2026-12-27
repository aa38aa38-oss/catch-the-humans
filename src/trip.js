// 景點大地圖和紀念章（不碰畫面，方便測試）。地圖和文字在 data/maps/trips.js，任務在 quests.js，蓋章的對話在 main.js 的 stampTalk。
// 存檔記在 G.flags 的 STAMP:地圖代號。
import { MAPS } from './data/maps/index.js';
import { TRIPS } from './data/maps/trips.js';
import { G } from './save.js';

/** 景點大地圖的代號，照關卡順序 */
export const TRIP_IDS = Object.keys(TRIPS);
export const hasStamp = (id) => !!G.flags[`STAMP:${id}`];
export const stampCount = () => TRIP_IDS.filter(hasStamp).length;
/** 紀念章台在哪裡：[地圖, x, y]，任務的箭頭用 */
export const stampAt = (id) => [id, MAPS[id].trip.stamp.x, MAPS[id].trip.stamp.y];
/** 還沒蓋到的第一個；全部蓋滿了就是現在站的這張（讓最後的獎勵馬上可以領） */
export const nextStamp = () => TRIP_IDS.find((id) => !hasStamp(id)) ?? (TRIPS[G.pos.map] ? G.pos.map : TRIP_IDS[0]);
/** 第一次走進景點大地圖嗎（要介紹紀念章冊） */
export const firstTrip = (id) => !TRIP_IDS.some((t) => t !== id && G.flags[`STORY:${t}`]);
