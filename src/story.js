// 主線故事的規則（不碰畫面，方便測試）。文字在 data/story.js，流程在 main.js（playCard、rivalTalk、finale）。
// 存檔記在 G.flags：POSTER（看過懸賞單）、CARD:天王代號（看過圖卡）、RIVAL:1／RIVAL:2（打贏夜市、太魯閣的勁敵）、
// MET:RIVAL（見過勁敵了）、FINAL（最後一晚走完了）、TRUE:0／TRUE:1（看過哪個結局）。
import { CARDS, RIVALS, RIVAL_TEAMS, RIVAL_PLUS, RIVAL_REWARD, OPENING, poster } from './data/story.js';
import { ANIMALS } from './data/animals.js';
import { G, SAVE_LOCK } from './save.js';
import { guest } from './rescue.js';

/** 勁敵是誰：平常是奇異果，主角自己是奇異果時換成羊 */
/** 一開始選的主角（之後可以換養殖場的牲畜上場，勁敵不會跟著變） */
export const heroId = () => G.hero ?? G.animal?.species;
export const rivalId = (hero = heroId()) => (hero === 'DOG' ? 'SHEEP' : 'DOG');
export const rivalOf = (hero) => RIVALS[rivalId(hero)];
/** 故事文字要填的名字 */
export const storyVars = (hero = heroId()) => ({ rival: ANIMALS[rivalId(hero)].name });

/** 新遊戲的開場 */
export const opening = (hero = G.animal.species) => [...OPENING, ...poster(hero)];

/** 打贏了、但還沒看過圖卡的關卡（舊存檔要補播；剛打贏的也從這裡拿） */
export const missedCards = () => Object.keys(CARDS).filter((id) => G.flags[id] && !G.flags[`CARD:${id}`]);
/** 補播的內容：沒看過懸賞單的先看懸賞單。看過就記下來。沒有要補的就是 null */
export function catchUp() {
  if (SAVE_LOCK.on || !G.animal) return null;
  const cards = missedCards(), pages = G.flags.POSTER ? [] : poster(G.animal.species);
  G.flags.POSTER = true;
  for (const id of cards) { G.flags[`CARD:${id}`] = true; pages.push(...CARDS[id].pages); }
  return pages.length ? pages : null;
}
/** 這張地圖的圖卡（已經打贏才看得到），重看劇情時接在後面 */
export const cardOf = (map) => Object.entries(CARDS).find(([id, c]) => c.map === map && G.flags[id])?.[1] ?? null;

// ───────── 勁敵 ─────────
/** 站在天王正前面，要先打贏牠才走得過去。天王已經打贏的舊存檔就不會再出現 */
export const RIVAL_AT = [
  { n: 1, map: 'NIGHT_MARKET', x: 9, y: 4, boss: 'BOSS_BEAR' },
  { n: 2, map: 'GORGE', x: 9, y: 4, boss: 'BOSS_BOAR' },
];
export const rivalWaiting = (r) => !G.flags[`RIVAL:${r.n}`] && !G.flags[r.boss] && !SAVE_LOCK.on;
for (const r of RIVAL_AT) guest(r.map, () => rivalWaiting(r), { x: r.x, y: r.y, get sprite() { return rivalId(); }, rival: r });

/** 第 n 次對戰（1～3）的訓練家資料；最後一個上場的是牠自己 */
export function rivalTrainer(n) {
  const id = rivalId(), i = n - 1;
  return {
    id: `RIVAL:${n}`, name: RIVALS[id].name, sprite: id, reward: RIVAL_REWARD[i], lose: RIVALS[id].lose, boss: n === 3,
    team: [...RIVAL_TEAMS[i], { kind: 'animal', species: id, plus: RIVAL_PLUS[i] }],
  };
}

// ───────── 結局 ─────────
/** 打贏老鷹了，但最後一晚還沒走完（打輸勁敵、或是還沒有這段故事時就破關的舊存檔） */
export const finalOpen = () => !!G.flags.BOSS_EAGLE && !G.flags.FINAL;
export const TANG_AT = { map: 'TPE_PLAZA', x: 12, y: 2 };
guest(TANG_AT.map, () => !!G.flags.FINAL, { x: TANG_AT.x, y: TANG_AT.y, sprite: 'NPC_TANG', action: 'tang' });
