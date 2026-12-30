// 打天王之前的任務、還有「遇到障礙 → 找師傅學 → 回來通過」的規則（不碰畫面，方便測試）。
// 文字在 data/missions.js、data/skills.js，流程在 main.js 的 seals、wallTalk、lesson。
// 存檔記在 G.flags：WALL:能力（遇到過那個障礙了）、SEAL:地圖:第幾格（這一格蓋章的畫面演過了）、MISSIONS（這個存檔知道有任務了）。
import { MISSIONS, AWAKE_CARD, LAST_CARD } from './data/missions.js';
import { TRICKS } from './tricks.js';
import { SKILLS } from './data/skills.js';
import { G, SAVE_LOCK } from './save.js';
import { hasSkill, isSeen, metWall } from './field.js';
import { guest } from './rescue.js';

// 四位師傅一直都站在那裡，沒遇到障礙之前只會閒聊
for (const [id, { teacher: t }] of Object.entries(SKILLS)) guest(t.at[0], () => true, { x: t.at[1], y: t.at[2], sprite: t.who, teach: id });

export const missionOf = (boss) => Object.keys(MISSIONS).find((map) => MISSIONS[map].boss === boss) ?? null;
const did = (s) => !!G.flags[s.id];
export const sealed = (map) => MISSIONS[map].steps.filter(did).length;
export const missionDone = (map) => MISSIONS[map].steps.every(did);
export const missionCount = (map) => `${MISSIONS[map].name} ${sealed(map)}/${MISSIONS[map].steps.length}`;

/** 學某一種能力，現在該去哪裡：還沒遇到障礙就先去撞一次，遇到了就去找師傅 */
export const lessonStep = (skill) => { const { wall, teacher } = SKILLS[skill]; return metWall(skill) ? teacher : wall; };
/** 這張卡的下一格要做什麼：{ goal, tip, at }；集滿就是 null */
export function missionStep(map) {
  const s = MISSIONS[map].steps.find((x) => !did(x));
  return s ? (s.skill ? lessonStep(s.skill) : s) : null;
}

/** 剛做完、還沒演過蓋章畫面的格子 [地圖, 第幾格]，演完要自己記下來（sealKey） */
export const sealKey = (map, i) => `SEAL:${map}:${i}`;
export function freshSeals() {
  if (SAVE_LOCK.on) return [];
  return Object.entries(MISSIONS).filter(([, m]) => !G.flags[m.boss]).flatMap(([map, m]) => m.steps.flatMap((s, i) => (did(s) && !G.flags[sealKey(map, i)] ? [[map, i]] : []))); // 天王打贏了，卡片就不用再蓋
}
/** 以前的存檔第一次進來：早就做過的格子不要一口氣全部重演 */
export function settleMissions() {
  if (G.flags.MISSIONS) return false;
  G.flags.MISSIONS = true;
  for (const [map, i] of freshSeals()) G.flags[sealKey(map, i)] = true;
  return true;
}
// ───── 開打前的登場圖卡（boss-card.js）─────
/** 這位訓練家要不要先出圖卡：館主、天王（再戰也算）、勁敵的最後一戰、救援劇情裡覺醒的人類。回傳圖卡上的內容，不用就是 null */
export function faceOf(tr) {
  if (tr.lift) return null;
  if (tr.rescue) return { id: tr.sprite, seat: AWAKE_CARD.seat, name: tr.name, el: null, trick: AWAKE_CARD };
  if (tr.boss) return { id: tr.sprite, ...LAST_CARD, name: tr.name, el: null };
  const m = Object.values(MISSIONS).find((x) => tr.leader && x.badge === tr.badge);
  if (!m) return null;
  const rank = tr.rank ?? 0, T = TRICKS[tr.trick];
  return {
    id: tr.sprite, seat: rank ? `${m.seat}　${['', '再戰', '最終戰'][rank]}` : m.seat, name: tr.name.replace('天王・', ''), el: m.element,
    trick: T && { name: T.name, line: T.intro.split('\n')[1] }, prize: rank ? `${tr.badge}鑲${['', '銀', '金'][rank]}框` : tr.badge,
  };
}

/** 還在集的卡片（背包的「重要」那一頁） */
export const openCards = () => Object.keys(MISSIONS).filter((map) => isSeen(map) && !G.flags[MISSIONS[map].boss]);
