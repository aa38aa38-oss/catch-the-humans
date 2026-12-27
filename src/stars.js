// 人類的星級：★ 普通、★★ 地區限定、★★★ 進化後、★★★★ 神。星星越多越強，也越難抓（寶貝球的節奏會亂，見 capture.js）。
import { HUMANS } from './data/humans.js';
import { recipeTo } from './data/recipes.js';
import { isLocal } from './data/areas.js';

/** 圖鑑資料有寫 star 就用寫的，沒寫就照出沒方式算 */
export const starsOf = (species) => HUMANS[species]?.star ?? (recipeTo(species) ? 3 : isLocal(species) ? 2 : 1);
/** 神級：全世界只有一位（data/gods.js） */
export const isGod = (species) => HUMANS[species]?.star === 4;
export const STAR_NAMES = [null, '普通', '地區限定', '進化後', '神級'];
