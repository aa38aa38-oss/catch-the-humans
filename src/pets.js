// 沒選到的牲畜：路人支線走完就住進養殖場，隨時可以換牠當主角（不碰畫面，方便測試）。
// 存檔記在 G.barn（住在養殖場的牲畜）、G.hero（一開始選的主角，換過才有；勁敵是誰要看這個）。
import { PETS } from './data/sides.js';
import { createIndividual, gainMove, movesLearnedAt, refillPp } from './individual.js';
import { guest, TABLE_AT } from './rescue.js';
import { heroId, rivalId } from './story.js';
import { G } from './save.js';

export const petIn = (id) => G.barn.some((x) => x.species === id);
/** 勁敵要等最後一晚走完才會搬進來 */
export const canJoin = (id) => heroId() !== id && G.animal?.species !== id && !petIn(id) && (id !== rivalId() || !!G.flags.FINAL);
export function joinPet(id) {
  if (!canJoin(id)) return false;
  G.barn.push(createIndividual('animal', id, G.animal.level));
  return true;
}
/** 換牠當主角。等級跟著原本的主角走，換誰都不吃虧 */
export function swapHero(id) {
  const i = G.barn.findIndex((x) => x.species === id);
  if (i < 0) return null;
  const old = G.animal, next = G.barn[i];
  for (let lv = next.level + 1; lv <= old.level; lv++) for (const m of movesLearnedAt('animal', id, lv)) gainMove(next, m);
  if (next.level < old.level) Object.assign(next, { level: old.level, exp: old.exp });
  for (const x of [old, next]) { x.hp = null; refillPp(x); }
  G.hero ??= old.species;
  G.barn[i] = old;
  G.animal = next;
  return next;
}
for (const [id, { at: [x, y] }] of Object.entries(PETS)) guest(TABLE_AT.map, () => petIn(id), { x, y, sprite: id, pet: id });
