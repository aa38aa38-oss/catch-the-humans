// 路人支線、告示牌、夾娃娃機的規則（不碰畫面，方便測試）。文字在 data/sides.js。
// 存檔記在 G.flags 的 SIDE:代號（1 選了上面、2 選了下面），走了幾步記在 G.count 的 step:地圖。
import { SIDES, SIGNS, CLAW } from './data/sides.js';
import { guest } from './rescue.js';
import { heroId } from './story.js';
import { G, SAVE_LOCK } from './save.js';

for (const [map, x, y, ...lines] of SIGNS) guest(map, () => true, { x, y, prop: 'sign', lines });
guest(CLAW.at[0], () => true, { x: CLAW.at[1], y: CLAW.at[2], sprite: 'NPC_CLAW', big: 1.4, action: 'claw' });

const open = (s) => !G.flags[`SIDE:${s.id}`] && !(s.pet === s.who && heroId() === s.pet) && Object.keys(G.best).length >= (s.kinds ?? 1);
/** 在地圖上走了一步。該有人跑過來找主角的時候，回傳那個支線 */
export function sideStep() {
  const map = G.pos.map, k = `step:${map}`;
  if (SAVE_LOCK.on || !SIDES.some((s) => s.map === map)) return null;
  G.count[k] = (G.count[k] ?? 0) + 1;
  return SIDES.find((s) => s.map === map && G.count[k] >= s.steps && open(s)) ?? null;
}

/** 夾一次：中了回傳 [道具, 幾個]，沒中回傳 null。連續沒中 sure 次就一定中 */
export function claw(rand = Math.random) {
  G.count.claw = (G.count.claw ?? 0) + 1;
  if (G.count.claw < CLAW.sure && rand() >= 0.3) return null;
  G.count.claw = 0;
  let r = rand() * CLAW.prizes.reduce((s, p) => s + p[2], 0);
  return CLAW.prizes.find((p) => (r -= p[2]) < 0) ?? CLAW.prizes[0];
}
export const clawLeft = () => CLAW.sure - (G.count.claw ?? 0);
