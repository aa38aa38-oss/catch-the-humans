// 存檔：只存在這支手機的瀏覽器裡。
// 存檔有版本號，之後格式改變時寫一個 migrate 步驟，舊存檔就能升級而不會壞掉。
import { createIndividual, learnedMoves, gainMove, refillPp } from './individual.js';
import { START, FIRST_RESPAWN, MAPS } from './data/maps/index.js';
import { ITEMS, STARTING_BAG, STARTING_MONEY } from './data/items.js';
import { ANIMALS, HUMANS } from './data/index.js';
import { RECIPES, recipeTo } from './data/recipes.js';
import { isGod } from './stars.js';
import { cleanLook } from './data/wear.js';

/** 存檔格：一共 5 格。第 1 格沿用以前的名字，所以舊的進度自動就是第 1 格 */
export const SLOTS = 5;
const keyOf = (n) => (n === 1 ? 'cth-save' : `cth-save-${n}`);
let slot = 1; // 現在玩的是第幾格
try { const n = Number(localStorage.getItem('cth-slot')); if (n >= 1 && n <= SLOTS) slot = n; } catch {}
export const currentSlot = () => slot;
function useSlot(n) {
  slot = n;
  try { localStorage.setItem('cth-slot', String(n)); } catch {}
}
export const SAVE_VERSION = 2;
export const TEAM_HUMANS = 5; // 隊伍：家畜 1 + 人類 5
export const ALWAYS_LAST = 99; // animalSlot 的特別值：家畜永遠排最後，之後加入的人類都在牠前面

/** 遊戲進度。humans：所有收服的人類個體（多了 no 耳標編號） */
export const G = {
  v: SAVE_VERSION,
  animal: null,
  humans: [],
  team: [], // 上場的人類 uid，最多 TEAM_HUMANS 個
  nextNo: 1,
  pos: { ...START }, // 目前在地圖上的位置
  respawn: { ...FIRST_RESPAWN }, // 最後一次休息的回復點
  money: 0, // 出貨、打贏訓練家賺的錢
  bag: {}, // 背包：道具 id → 數量
  repel: 0, // 驅人噴霧剩幾步
  rocks: null, // 目前這張地圖的石頭推到哪裡 { map, at: [[x, y], …] }；離開地圖就歸位（field.js）
  flags: {}, // 劇情進度：打贏了哪些訓練家、拿到哪些徽章
  seen: [], // 圖鑑：遇過的人類種類
  best: {}, // 圖鑑：每種人類抓過的最高肉質
  caught: {}, // 每種人類總共抓過幾隻（抓滿 4 隻可以快速收服）
  pvp: { w: 0, l: 0, d: 0 },
  animalSlot: ALWAYS_LAST, // 家畜在隊伍裡排第幾個（0 = 第一個上場）
  recipes: [], // 已經發現的合成配方
  tower: 0, // 101 層挑戰：打贏過的最高樓層
  radar: null, // 雷達正在找哪一種人類（沒開就是 null）
  count: {}, // 各種次數：battles 打完幾場、lotAt 拍賣場打到第幾場才有下一批
  lot: null, // 拍賣場現在的拍品（src/auction.js）
  barn: [], // 住進養殖場的牲畜，可以換牠當主角（src/pets.js）
  hero: null, // 一開始選的主角（換過主角才記）
};

/** 開新遊戲，存在第 n 格 */
export function newGame(animalId, n = slot) {
  useSlot(n);
  Object.assign(G, {
    v: SAVE_VERSION, animal: createIndividual('animal', animalId, 5), humans: [], team: [], nextNo: 1,
    pos: { ...START }, respawn: { ...FIRST_RESPAWN }, money: STARTING_MONEY, bag: { ...STARTING_BAG }, repel: 0, rocks: null,
    flags: { QUESTS: true, ANIMAL_LAST: true, TEAM6: true }, seen: [], best: {}, caught: {}, pvp: { w: 0, l: 0, d: 0 }, animalSlot: ALWAYS_LAST, recipes: [], radar: null, tower: 0, count: {}, lot: null, barn: [], hero: null,
  });
  save();
}

export const findHuman = (uid) => G.humans.find((h) => h.uid === uid);
export const findInd = (uid) => (G.animal?.uid === uid ? G.animal : findHuman(uid));

/** 拿到幾個徽章 */
export const badgeCount = () => Object.keys(G.flags).filter((k) => k.startsWith('BADGE:')).length;

/** 全部回滿（體力、PP） */
export function healAll() {
  for (const ind of [G.animal, ...G.humans]) {
    ind.hp = null;
    refillPp(ind);
    if (ind.work) ind.work = 0; // 社會新鮮人：休息過了，連續加班重新算（careers.js）
  }
}
/** 隊伍（照上場順序）：家畜可以排在任何位置，第一個就是戰鬥時先上場的 */
export function teamInds() {
  const hs = G.team.map(findHuman).filter(Boolean);
  const k = Math.max(0, Math.min(G.animalSlot ?? ALWAYS_LAST, hs.length));
  return [...hs.slice(0, k), G.animal, ...hs.slice(k)];
}

/** 用新的順序設定隊伍（inds 要包含家畜）。家畜排在最後面時記成「永遠最後」，之後抓到新的人類也會排在牠前面 */
export function setTeamOrder(inds) {
  const at = inds.findIndex((x) => x.kind === 'animal');
  G.animalSlot = at < 0 || at === inds.length - 1 ? ALWAYS_LAST : at;
  G.team = inds.filter((x) => x.kind === 'human').map((x) => x.uid);
}

export const GRADE_ORDER = ['CHOICE', 'PRIME', 'A5'];

/** 抓到了但沒有在隊伍裡的人類：等級高的排前面，同等級比肉質，再比編號 */
export function benchHumans() {
  const rank = (h) => GRADE_ORDER.indexOf(h.gradeId);
  return G.humans.filter((h) => !G.team.includes(h.uid)).sort((a, b) => b.level - a.level || rank(b) - rank(a) || (a.no ?? 0) - (b.no ?? 0));
}

/** 從牧場裡的人類算出每種的最高肉質（舊存檔升級用） */
function bestOf(humans) {
  const best = {};
  for (const h of humans) if (GRADE_ORDER.indexOf(h.gradeId) > GRADE_ORDER.indexOf(best[h.species] ?? '')) best[h.species] = h.gradeId;
  return best;
}

function countOf(humans) {
  const c = {};
  for (const h of humans) c[h.species] = (c[h.species] ?? 0) + 1;
  return c;
}

/** 背包加減道具 */
export const itemCount = (id) => G.bag[id] ?? 0;
export function addItem(id, n = 1) {
  G.bag[id] = Math.max(0, itemCount(id) + n);
  if (!G.bag[id]) delete G.bag[id];
}

/** 暗門測試室裡設成 true：在裡面做的事不會寫進存檔 */
export const SAVE_LOCK = { on: false };

/** 寫進存檔格的內容：多記一個存檔時間（at） */
const pack = (d) => JSON.stringify({ ...d, at: Date.now() });

export function save() {
  if (SAVE_LOCK.on) return;
  try {
    localStorage.setItem(keyOf(slot), pack(G));
  } catch {}
}

// v1（第一版原型）→ v2：加入個體編號、隊伍、連線戰績
function migrate(d) {
  if (d.v === undefined && d.animal) {
    const animal = createIndividual('animal', d.animal.id, d.animal.level);
    animal.exp = d.animal.exp ?? 0;
    const humans = (d.caught ?? []).map((c) => createIndividual('human', c.id, c.level, c.gradeId, { no: c.no }));
    d = { v: 2, animal, humans, team: humans.slice(0, TEAM_HUMANS).map((h) => h.uid), nextNo: d.nextNo ?? humans.length + 1 };
  }
  return d;
}

function read(n = slot) {
  try {
    const raw = localStorage.getItem(keyOf(n)) ?? (n === 1 ? localStorage.getItem('cth-save-v1') : null);
    return raw ? migrate(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

const ALL_SLOTS = Array.from({ length: SLOTS }, (_, i) => i + 1);
/** 第 n 格的內容摘要（存檔畫面用）；空的回傳 null */
export function slotInfo(n) {
  const d = read(n);
  if (!d?.animal || !ANIMALS[d.animal.species]) return null;
  const flags = Object.keys(d.flags ?? {});
  return {
    n, species: d.animal.species, wear: cleanLook(d.animal.wear), level: d.animal.level, map: MAPS[d.pos?.map]?.name ?? '', money: d.money ?? 0, at: d.at ?? 0,
    kinds: Object.keys(d.best ?? bestOf(d.humans ?? [])).length, badges: flags.filter((k) => k.startsWith('BADGE:')).map((k) => k.slice(6)),
  };
}
/** 有沒有任何一格有進度 */
export const hasSave = () => ALL_SLOTS.some((n) => slotInfo(n));
/** 第一個空的存檔格；全滿就是 0 */
export const freeSlot = () => ALL_SLOTS.find((n) => !slotInfo(n)) ?? 0;
/** 「繼續」要讀哪一格：上次玩的那格；那格空了就找最近存過的 */
export const lastSlot = () => (slotInfo(slot) ? slot : ALL_SLOTS.map(slotInfo).filter(Boolean).sort((a, b) => b.at - a.at)[0]?.n ?? 0);
/** 把現在的進度另外存一份到第 n 格（接著還是玩原本那一格） */
export function saveCopy(n) {
  try { localStorage.setItem(keyOf(n), pack(G)); return true; } catch { return false; }
}
/** 第 a 格複製到第 b 格 */
export function copySlot(a, b) {
  try { localStorage.setItem(keyOf(b), localStorage.getItem(keyOf(a))); return true; } catch { return false; }
}
export function removeSlot(n) {
  try { localStorage.removeItem(keyOf(n)); if (n === 1) localStorage.removeItem('cth-save-v1'); } catch {}
}

// ───────── 匯出／匯入存檔（換手機用）─────────
// 存檔碼 = 「CTH1-」+ 存檔內容（JSON）轉成 base64。整串複製到新手機貼上就能接著玩。
const CODE_HEAD = 'CTH1-';
const toB64 = (str) => btoa(String.fromCharCode(...new TextEncoder().encode(str)));
const fromB64 = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)));

/** 目前進度的存檔碼 */
export function exportCode() {
  save();
  return CODE_HEAD + toB64(JSON.stringify(G));
}

/** 讀入存檔碼，存在第 n 格。成功回傳 true，碼不對回傳 false（原本的存檔不會被動到） */
export function importCode(code, n = slot) {
  const raw = String(code ?? '').replace(/\s+/g, '');
  if (!raw.startsWith(CODE_HEAD)) return false;
  let d;
  try { d = migrate(JSON.parse(fromB64(raw.slice(CODE_HEAD.length)))); } catch { return false; }
  if (!d?.animal || !ANIMALS[d.animal.species]) return false;
  let old = null;
  try { old = localStorage.getItem(keyOf(n)); localStorage.setItem(keyOf(n), JSON.stringify(d)); } catch { return false; }
  if (load(n)) return true;
  try { if (old) localStorage.setItem(keyOf(n), old); else localStorage.removeItem(keyOf(n)); } catch {}
  return false;
}

/** 讀第 n 格，之後就存在這一格 */
export function load(n = slot) {
  const d = read(n);
  if (!d?.animal || !ANIMALS[d.animal.species]) return false;
  useSlot(n);
  Object.assign(G, {
    v: SAVE_VERSION,
    animal: d.animal,
    humans: (d.humans ?? []).filter((h) => HUMANS[h.species]),
    team: d.team ?? [],
    nextNo: d.nextNo ?? 1,
    pos: d.pos && MAPS[d.pos.map] ? d.pos : { ...START },
    respawn: d.respawn && MAPS[d.respawn.map] ? d.respawn : { ...FIRST_RESPAWN },
    money: d.money ?? 0,
    // 背包是後來才加的：舊存檔送一份新手禮包
    bag: d.bag ? Object.fromEntries(Object.entries(d.bag).filter(([id, n]) => ITEMS[id] && n > 0)) : { ...STARTING_BAG },
    repel: d.repel ?? 0,
    rocks: d.rocks && d.rocks.map === d.pos?.map ? d.rocks : null,
    flags: d.flags ?? {},
    seen: d.seen ?? [...new Set((d.humans ?? []).map((h) => h.species))],
    best: d.best ?? bestOf(d.humans ?? []),
    caught: d.caught ?? countOf(d.humans ?? []),
    pvp: { w: 0, l: 0, d: 0, ...d.pvp },
    animalSlot: Number.isInteger(d.animalSlot) ? d.animalSlot : ALWAYS_LAST,
    recipes: (d.recipes ?? []).filter((id) => RECIPES.some((r) => r.id === id)), // 拿掉的配方不算
    tower: Number.isInteger(d.tower) ? Math.max(0, Math.min(101, d.tower)) : 0,
    radar: HUMANS[d.radar] && !recipeTo(d.radar) ? d.radar : null, // 進化後的人類要用合成的，雷達不找
    count: { ...d.count }, lot: d.lot ?? null,
    barn: (d.barn ?? []).filter((x) => ANIMALS[x?.species]), hero: ANIMALS[d.hero] ? d.hero : null,
  });
  const gods = G.team.filter((uid) => isGod(findHuman(uid)?.species)); // 一隊只能有一位神（諸葛孔明後來才變成神級）
  G.team = G.team.filter((uid) => findHuman(uid) && !gods.slice(1).includes(uid)).slice(0, TEAM_HUMANS);
  // 舊存檔第一次進來：家畜換到最後面。之後玩家自己調整的順序會保留
  if (!G.flags.ANIMAL_LAST) Object.assign(G, { animalSlot: ALWAYS_LAST, flags: { ...G.flags, ANIMAL_LAST: true } });
  // 隊伍上限以前是 5 隻，「永遠排最後」記成 4；現在 4 是真的第五個，要換成新的記法
  if (!G.flags.TEAM6) Object.assign(G, { animalSlot: G.animalSlot >= 4 ? ALWAYS_LAST : G.animalSlot, flags: { ...G.flags, TEAM6: true } });
  for (const ind of [G.animal, ...G.barn]) if (ind.wear) ind.wear = cleanLook(ind.wear); // 認不得的衣服不要
  // 以前的招式會忘掉：把升級學過的補回來，放不下的存起來
  for (const ind of [G.animal, ...G.humans]) if (!ind.stock) {
    ind.moves ??= [];
    ind.stock = [];
    for (const m of learnedMoves(ind.kind, ind.species, ind.level)) gainMove(ind, m);
  }
  save();
  try { localStorage.removeItem('cth-save-v1'); } catch {}
  return true;
}
