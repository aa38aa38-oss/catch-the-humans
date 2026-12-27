// 任務引導：一次只給一個任務。畫面上方一行字＋地圖上的箭頭，完成就給獎勵，不做長教學。
// 要加任務：在 QUESTS 裡加一筆。at 是箭頭指的地方（地圖代號、x、y）；done 是完成條件。
// 完成紀錄存在 G.flags['Q:代號']。
import { MAPS } from './data/maps/index.js';
import { ITEMS } from './data/items.js';
import { HUMANS } from './data/humans.js';
import { G, addItem, SAVE_LOCK } from './save.js';
import { nodeOf } from './data/stages.js';
import { RESCUES } from './data/rescues.js';
import { saved, rescueOpen, tableReady, TABLE_AT } from './rescue.js';
import { LIFT_AT } from './tower.js';
import { GODS } from './data/gods.js';
import { godHere } from './gods.js';
import { medals, nextRematch } from './rematch.js';
import { TRIP_IDS, hasStamp, stampCount, stampAt, nextStamp } from './trip.js';

const kinds = () => Object.keys(G.best).length;
const badge = (b) => () => !!G.flags[`BADGE:${b}`];
const q = (id, title, tip, at, done, reward = {}, count = null) => ({ id, title, tip, at, done, reward, count });
/** 救援任務：不擋主線，人在附近才會提示，所以不會跟著主線自動完成 */
const save = (id, reward) => {
  const r = RESCUES.find((x) => x.id === id);
  return { ...q(`SAVE_${id}`, r.title, r.tip, r.at, () => saved(id), reward), side: true, open: () => rescueOpen(r) };
};

const LIFT = [LIFT_AT.map, LIFT_AT.x, LIFT_AT.y];
/** 景點大地圖的紀念章：走進那張地圖才會提示 */
const stamp = (id) => {
  const s = MAPS[id].trip.stamp;
  return { ...q(`STAMP_${id}`, `蓋「${s.name}」的章`, s.tip, stampAt(id), () => hasStamp(id), s.gift), side: true, local: true, open: () => !!G.flags[`SEEN:${id}`] };
};
/** 神級人類：打贏那一位天王就有線索。在附近才提示；主線走完再用箭頭一位一位帶過去。見過面就算完成 */
const god = ([id, g]) => ({ ...q(`GOD_${id}`, g.quest[0], g.quest[1], g.at, () => !!G.flags[`MET:${id}`], { ESSENCE_BIG: 2 }), side: true, open: () => godHere(id) || !!G.flags[`MET:${id}`] });
/** 再戰天王：有人可以比的時候才提示，箭頭指向那一位 */
const medal = (rank, id, title, tip, reward) => ({
  ...q(id, title, tip, null, () => medals(rank) === 5, reward, () => `${medals(rank)}/5`),
  side: true, open: () => medals(rank) === 5 || !!nextRematch(rank),
  get at() { return nextRematch(rank) ?? [G.pos.map, G.pos.x, G.pos.y]; },
});
/** 十個章都蓋滿：蓋下第十個就領獎。打完四大天王還沒蓋滿的話，用箭頭帶去下一個還沒蓋的 */
const ALL_STAMPS = {
  ...q('STAMPS', '集滿十個景點紀念章', '每一關旁邊都有兩個景點，地標前面有紀念章。跟著箭頭去蓋。', null, () => stampCount() === TRIP_IDS.length, { GOLD_BALL: 5, FEED: 3 }, () => `${stampCount()}/${TRIP_IDS.length}`),
  side: true, open: () => !!G.flags.CHAMPION || stampCount() === TRIP_IDS.length,
  get at() { return stampAt(nextStamp()); },
};

export const QUESTS = [
  q('CATCH', '抓第一個人類', '離開綠色的牲畜專用道，走到哪都會遇到人類。打到快倒，再丟寶貝球。', ['TPE_PLAZA', 6, 9], () => kinds() > 0, { BALL: 5 }),
  q('REST', '去便當店休息', '往上走進台北車站，左上角的便當店能補滿體力。', ['TPE_HALL', 3, 1], () => !!G.flags.RESTED, { ESSENCE: 2 }),
  q('CREW', '抓滿 3 種人類', '打開選單的「雷達」，選一隻想抓的，跟著地上的腳印走就會遇到。', ['TPE_HALL', 3, 9], () => kinds() >= 3, { BALL: 5 }, () => `${Math.min(3, kinds())}/3`),
  q('RANCH', '參觀人類養殖場', '在廣場右邊。厲害的人類野外很難遇到，要在這裡照「配方筆記」合成。', ['RANCH', 4, 4], () => !!G.flags.RANCHED, { money: 200 }),
  save('PIG', { BALL: 5 }),
  q('CUT', '砍掉一棵小樹', '廣場右上角有棵樹擋著寶箱。面對它按 A，叫人類去砍。', ['TPE_PLAZA', 18, 4], () => Object.keys(G.flags).some((k) => k.startsWith('CUT:')), { ESSENCE: 2 }),
  q('TRAIN', '打贏鴿子列車長', '大廳右邊通往月台，自強號就是道館。先把隊伍湊滿再上車。', ['TRAIN_GYM', 20, 2], badge('列車徽章'), { GLUE_BALL: 2 }),
  save('HEN', { GLUE_BALL: 2 }),
  q('BEAR', '打倒夜市天王黑熊', '從自強號車尾下車就是夜市。他用火，帶水屬性去澆熄他。', ['NIGHT_MARKET', 9, 3], badge('火焰徽章'), { ESSENCE_BIG: 1 }),
  save('DUCK', { ESSENCE_BIG: 1 }),
  q('PENGUIN', '打倒港口天王企鵝', '夜市的下一站是高雄港。他用水，帶風屬性去吹翻他。', ['HARBOR', 9, 3], badge('海潮徽章'), { REVIVE: 1 }),
  save('GOAT', { REVIVE: 1 }),
  q('BOAR', '打倒峽谷天王山豬', '港口的下一站是太魯閣。他用土，帶火屬性去烤他。', ['GORGE', 9, 3], badge('磐石徽章'), { GOLD_BALL: 1 }),
  save('COW', { GOLD_BALL: 1 }),
  q('EAGLE', '打倒 101 天王老鷹', '最後一站，101 頂樓。他用風，帶土屬性去壓扁他。', ['TOWER101', 9, 3], badge('蒼空徽章'), { GOLD_BALL: 1 }),
  q('FINAL', '去樓下倒垃圾', '活了一千年的人類還在樓下。跟老鷹說一聲，電梯直接下去。', ['TOWER101', 8, 2], () => !!G.flags.FINAL, { REVIVE: 2 }),
  { ...q('TABLE', '回養殖場吃飯', '五隻牲畜在養殖場的圓桌等你。主位是空的。', [TABLE_AT.map, TABLE_AT.x, TABLE_AT.y], () => !!G.flags.TABLE, { GOLD_BALL: 3 }), side: true, open: tableReady },
  { ...q('LIFT', '搭 101 大樓的電梯', '老鷹的電梯可以搭了，就在台北101 入口的右邊。先打到第 10 層看看。', LIFT, () => G.tower >= 10, { GOLD_BALL: 2 }), side: true, open: () => !!G.flags.CHAMPION },
  ...Object.entries(GODS).map(god),
  medal(1, 'SILVER', '把徽章鑲上銀框', '打贏過的天王，過一陣子回去找他聊聊，可以再比一場。', { REVIVE: 3 }),
  medal(2, 'GOLD', '把徽章鑲上金框', '天王這次會拿出全力。先把隊伍合成強一點再去。', { GOLD_BALL: 5 }),
  // 要打很久，排在同一站的其他任務後面，才不會一直擋住它們
  { ...q('TOP', '登上第 101 層', '樓層越高，對手強化越多。用合成把隊伍養強，才上得去。', LIFT, () => G.tower >= 101, { money: 9999 }, () => `${G.tower}/101`), side: true, local: true, open: () => G.tower >= 10 },
  ...TRIP_IDS.map(stamp),
  ALL_STAMPS,
  q('DEX', '抓齊所有人類', '你已經是牧場之王了。剩下的人類，一個都別放過。', null, () => kinds() >= Object.keys(HUMANS).length, { money: 9999 },
    () => `${kinds()}/${Object.keys(HUMANS).length}`),
];

const key = (x) => `Q:${x.id}`;

/** 舊存檔第一次進來：已經做過的任務直接算完成，不重新引導。後來才加的任務，如果更後面的已經做完了，也直接跳過 */
function settle() {
  const main = QUESTS.filter((x) => !x.side);
  const last = main.findLastIndex((x) => G.flags[key(x)] || (!G.flags.QUESTS && x.done()));
  G.flags.QUESTS = true;
  main.slice(0, last + 1).forEach((x) => { G.flags[key(x)] = true; });
}

const placeOf = (map) => (map === 'RANCH' ? 'TPE' : nodeOf(map)?.id); // 養殖場就在台北車站旁邊

/** 現在的任務；全部完成就是 null。做完的先領獎；這一站有牲畜等著救就先去救，不然走主線；打完四大天王再回頭找漏掉的。local 的只在那一站提示。測試室裡沒有任務 */
export function currentQuest() {
  if (SAVE_LOCK.on) return null;
  settle();
  const left = QUESTS.filter((x) => !G.flags[key(x)]), side = left.filter((x) => x.side && x.open());
  // 做完的先領獎，不用回到特定的地方
  return side.find((x) => x.done()) ?? side.find((x) => placeOf(x.at[0]) === placeOf(G.pos.map)) ?? left.find((x) => !x.side && x.id !== 'DEX') ?? side.find((x) => !x.local) ?? left.find((x) => !x.side) ?? side[0] ?? null;
}

export const questLabel = (x) => x.title + (x.count ? `　${x.count()}` : '');

/** 目前的任務完成了就領獎，回傳 { quest, got }；還沒完成回傳 null */
export function claimQuest() {
  const x = currentQuest();
  if (!x?.done()) return null;
  G.flags[key(x)] = true;
  const got = Object.entries(x.reward).map(([id, n]) => {
    if (id === 'money') { G.money += n; return `${n} 元`; }
    addItem(id, n);
    return `${ITEMS[id].name} ×${n}`;
  }).join('、');
  return { quest: x, got };
}

/** 箭頭要指哪裡：目標在別張地圖時，指向通往那裡的出口 */
export function questPoint(x, from = G.pos.map) {
  if (!x?.at) return null;
  const [to, tx, ty] = x.at;
  if (from === to) return { x: tx, y: ty };
  const seen = new Set([from]);
  const queue = (MAPS[from].warps ?? []).map((w) => ({ map: w.to, first: w }));
  for (const s of queue) {
    if (seen.has(s.map)) continue;
    seen.add(s.map);
    if (s.map === to) return { x: s.first.x, y: s.first.y };
    for (const w of MAPS[s.map].warps ?? []) queue.push({ map: w.to, first: s.first });
  }
  return null;
}
