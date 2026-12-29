// 「個體」：玩家擁有的每一隻家畜或人類。存檔、組隊、連線傳給對手的都是它。
// 種族值不存在個體裡，只存物種 id，所以之後調整數值會自動套用。
// 個體自己記得會哪些招：moves 是帶上場的（最多 4 招），stock 是存起來的。學過的招不會忘掉，隨時可以換。
import { ANIMALS, HUMANS, MOVES, speciesOf, gradeOf } from './data/index.js';
import { randomId } from './rng.js';
import { MAX_BOOST, boostedName } from './ranch.js';
import { cleanLook } from './data/wear.js';

export const MOVE_SLOTS = 4;

/** 物種在某等級「升級時」會學的招式 */
export const movesLearnedAt = (kind, species, level) =>
  (speciesOf(kind, species).learnset ?? []).filter((e) => e.level === level).map((e) => e.move);

/** 這個物種到某等級為止會的招：初始招式＋升級學到的，照學會的順序 */
export function learnedMoves(kind, species, level) {
  const sp = speciesOf(kind, species);
  const learned = (sp.learnset ?? []).filter((e) => e.level <= level).sort((a, b) => a.level - b.level).map((e) => e.move);
  return [...new Set([...sp.moves, ...learned])];
}

/** 會的招式全部：先是帶上場的，接著是存起來的 */
export const knownMoves = (ind) => [...ind.moves, ...(ind.stock ?? [])];

/** 學會一招。有空位就直接帶上場（回傳 'on'），滿 4 招就先存起來（'stock'），早就會了回傳 null */
export function gainMove(ind, id) {
  if (knownMoves(ind).includes(id)) return null;
  if (ind.moves.length < MOVE_SLOTS) {
    ind.moves.push(id);
    ind.pp?.push(MOVES[id].pp);
    return 'on';
  }
  ind.stock = [...(ind.stock ?? []), id];
  return 'stock';
}

/** knownMoves 裡的第 a、b 招互換位置。剩下的次數（PP）跟著招式走，換來換去不會變多 */
export function swapMoves(ind, a, b) {
  const n = ind.moves.length, list = knownMoves(ind);
  const left = list.map((m, i) => (i < n ? ind.pp?.[i] : ind.stockPp?.[m]) ?? MOVES[m].pp);
  for (const arr of [list, left]) [arr[a], arr[b]] = [arr[b], arr[a]];
  const full = list.every((m, i) => left[i] >= MOVES[m].pp);
  ind.moves = list.slice(0, n);
  ind.stock = list.slice(n);
  ind.pp = full ? null : left.slice(0, n);
  ind.stockPp = full ? null : Object.fromEntries(ind.stock.map((m, i) => [m, left[n + i]]));
}

/** 招式次數全部回滿（存起來的也一起） */
export function refillPp(ind) {
  ind.pp = null;
  ind.stockPp = null;
}

/** 這個物種「有可能」會的所有招式（升級、進化、招式學習器、合成傳承），用來檢查對手傳來的招式 */
export function learnableMoves(kind, species) {
  const sp = speciesOf(kind, species);
  // 人類可以透過合成傳承別的人類的招式
  const inherited = kind === 'human' ? Object.values(HUMANS).flatMap((h) => [...h.moves, ...(h.learnset ?? []).map((e) => e.move)]) : [];
  return new Set([...inherited, ...sp.moves, ...(sp.learnset ?? []).map((e) => e.move), ...(sp.evolveMoves ?? []), ...(sp.tms ?? [])]);
}

/**
 * @param kind 'animal' | 'human'
 * @param species 物種 id，例如 'COW'、'ACE'
 */
export function createIndividual(kind, species, level, gradeId = 'CHOICE', extra = {}) {
  const all = learnedMoves(kind, species, level); // 超過 4 招時帶最後學的，其他先存起來
  return { uid: randomId(), kind, species, level, exp: 0, gradeId, moves: all.slice(-MOVE_SLOTS), stock: all.slice(0, -MOVE_SLOTS), ...extra };
}

export const nameOf = (ind) => boostedName(speciesOf(ind.kind, ind.species).name, ind.boost);

/** 轉成連線傳輸用的精簡格式（不含等級：PK 統一 Lv.50）。w：牲畜身上穿的，沒穿就不寫 */
export const toWire = (ind) => ({ k: ind.kind === 'animal' ? 'a' : 'h', s: ind.species, g: ind.gradeId, m: ind.moves, b: ind.boost ?? 0, ...(ind.wear && { w: ind.wear }) });

/** 把對手傳來的資料還原成個體；資料不合法就回傳 null（對手的資料一律不信任） */
export function fromWire(w, level, i = 0) {
  if (!w || typeof w !== 'object') return null;
  const kind = w.k === 'a' ? 'animal' : w.k === 'h' ? 'human' : null;
  if (!kind || typeof w.s !== 'string' || !Object.hasOwn(kind === 'animal' ? ANIMALS : HUMANS, w.s)) return null;
  const gradeId = kind === 'animal' ? 'CHOICE' : gradeOf(w.g).id;
  const ok = learnableMoves(kind, w.s);
  const moves = Array.isArray(w.m) && w.m.length >= 1 && w.m.length <= MOVE_SLOTS && w.m.every((m) => ok.has(m) && MOVES[m])
    ? [...new Set(w.m)] : null;
  if (!moves) return null;
  const boost = kind === 'human' && Number.isInteger(w.b) && w.b >= 0 && w.b <= MAX_BOOST ? w.b : 0;
  const wear = kind === 'animal' && cleanLook(w.w);
  return { uid: `opp-${i}`, kind, species: w.s, level, exp: 0, gradeId, moves, boost, ...(wear && { wear }) };
}
