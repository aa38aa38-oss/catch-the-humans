// 服飾的規則：拿到了哪些、身上穿什麼、野生人類的反應（不碰畫面，方便測試）。
// 身上穿的記在個體自己身上：ind.wear = { hat, body, acc }（沒穿的不寫）。五隻牲畜各自記得自己的打扮，存檔、匯出時也會一起帶走。
import { G, SAVE_LOCK } from './save.js';
import { WEAR, SLOTS, wearOf, cleanLook } from './data/wear.js';
import { TRIP_IDS, stampCount } from './trip.js';
import { TOP } from './tower.js';

const badge = (name) => () => !!G.flags[`BADGE:${name}`];
/** 怎樣算拿到了：都從原本的進度算出來，所以舊存檔不用重打 */
const EARNED = {
  TAG: () => true,
  TRAIN: badge('列車徽章'), NIGHT: badge('火焰徽章'), SEA: badge('海潮徽章'), BUILD: badge('磐石徽章'), BOSS: badge('蒼空徽章'),
  WALK: () => !!G.flags.FINAL,
  FEAST: () => !!G.flags.TABLE,
  TOUR: () => stampCount() === TRIP_IDS.length,
  KING: () => G.tower >= TOP,
};
/** 暗門測試室裡全部都能穿 */
export const hasWear = (id) => SAVE_LOCK.on || EARNED[id]();
export const myWear = () => WEAR.filter((w) => hasWear(w.id));
/** 下一套怎麼拿：還沒拿到的第一套 */
export const nextWear = () => WEAR.find((w) => !hasWear(w.id)) ?? null;
/** 已經拿到、還沒跟玩家說的（說過了記在 G.flags） */
export const freshWear = () => (SAVE_LOCK.on ? [] : WEAR.filter((w) => w.set && hasWear(w.id) && !G.flags[`WEAR:${w.id}`]));

const ANIMAL_ID = /^(DOG|COW|PIG|SHEEP|CHICKEN)(?=[_@]|$)/;
/** 畫面上要畫的圖（DOG、DOG_BACK、DOG_UP@L…）是自己養的哪一隻，牠現在穿什麼 */
export function lookOf(id) {
  const species = ANIMAL_ID.exec(id)?.[1];
  if (!species) return null;
  return (G.animal?.species === species ? G.animal : G.barn?.find((x) => x.species === species))?.wear ?? null;
}

/** 換一件（id 是 null 就脫掉） */
export function putOn(ind, slot, id) {
  const look = cleanLook({ ...ind.wear, [slot]: id });
  if (look) ind.wear = look; else delete ind.wear;
}
/** 整套換上（id 是 null 就全部脫掉） */
export function putSet(ind, id) {
  for (const s of SLOTS) putOn(ind, s, id && wearOf(id)[s] ? id : null);
}
/** 現在穿的是哪一整套：都沒穿回傳 null，混搭回傳 'MIX' */
export function setOf(ind) {
  const ids = SLOTS.map((s) => ind.wear?.[s] ?? null);
  return ids.every((x) => x === ids[0]) ? ids[0] : 'MIX';
}
/** 某一格可以選的：不穿，加上拿到的 */
export const choices = (slot) => [null, ...myWear().filter((w) => (slot === 'set' ? w.set : w[slot])).map((w) => w.id)];

let last = null; // 上次說過的反應：不要連續說兩次一樣的
/** 野生人類看到這身打扮的反應；三場大約一場會說。沒穿東西、這次不說都是 null */
export function reaction(look, rnd = Math.random) {
  const lines = SLOTS.map((s) => wearOf(look?.[s])?.[s]?.[2]).filter(Boolean);
  if (!lines.length || rnd() > 0.34) return null;
  const line = lines[Math.floor(rnd() * lines.length)];
  last = line === last ? null : line;
  return last;
}
