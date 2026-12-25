// 等級平衡（純規則）：野生人類和訓練家的等級都看玩家的隊伍決定，不再是每張地圖寫死。
// 想調難度：野生改 WILD，訓練家改地圖資料裡每一隻的 plus（比隊伍高幾級），升級快慢改 battle.js 的 expToNext。
// 改完用 node scripts/balance.mjs 看每一場的勝率和整趟的升級速度。
import { LEVEL_CAP } from './battle.js';

/** 隊伍強度：以最高等級的那隻為準。其他隊員落後很多時稍微往下調（最多 5 級），才不會只有一隻打得動 */
export function teamPower(levels) {
  const [top, ...rest] = [...levels].sort((a, b) => b - a);
  if (!rest.length) return top ?? 5;
  const behind = top - rest.reduce((s, x) => s + x, 0) / rest.length;
  return Math.round(top - Math.min(5, behind / 3));
}

const fit = (lv) => Math.max(3, Math.min(LEVEL_CAP, Math.round(lv)));

/** 野生人類跟隊伍差幾級。special 是特殊地點（★），遇到的人類比較少見，也比較強 */
export const WILD = { normal: [-3, -1], special: [-1, 1] };

export const wildRange = (power, special = false) => WILD[special ? 'special' : 'normal'].map((d) => fit(power + d));

export function wildLevel(power, special = false, rand = Math.random) {
  const [lo, hi] = wildRange(power, special);
  return lo + Math.floor(rand() * (hi - lo + 1));
}

/** 打輸之後回去練功，訓練家不會馬上跟著變強：最多讓玩家超前這麼多級 */
export const AHEAD = 4;

/** 訓練家的基準等級。first：第一次挑戰時的隊伍強度（還沒挑戰過就是 null） */
export const trainerPower = (power, first = null) => (first == null ? power : Math.max(Math.min(first, power), power - AHEAD));

/** 訓練家隊伍實際的等級：基準 + 每一隻自己的 plus */
export const trainerLevels = (team, base) => team.map((t) => fit(base + (t.plus ?? 0)));
