// 背包「重要」那一頁：徽章盒、唐先生留下的線索、裂開的神級球。任務要收集的東西也會放進來（missions.js）。
import { G, itemCount } from './save.js';
import { ITEMS } from './data/items.js';
import { BADGES } from './data/badges.js';
import { GODS } from './data/gods.js';
import { drawBadge, hasBadge } from './badge-screen.js';
import { ownsGod } from './gods.js';
import { drawItem } from './item-art.js';
import { MISSIONS } from './data/missions.js';
import { openCards, sealed, missionStep } from './missions.js';
import { drawMissionIcon } from './mission-card.js';

/** [{ id, name, n?, desc, act? 按 A 會做什麼, draw?(x, y, now) 自己畫圖 }] */
export function keyItems() {
  const won = BADGES.filter(hasBadge), clues = Object.entries(GODS).filter(([, g]) => G.flags[g.boss]);
  return [
    ...openCards().map((map) => { // 正在集的任務卡
      const m = MISSIONS[map], next = missionStep(map);
      return { id: `MISSION_${map}`, name: `${m.name} ${sealed(map)}/${m.steps.length}`, desc: `${m.sub}。${next ? `下一個：${next.goal}` : '都集滿了，去找他！'}`, draw: (x, y) => drawMissionIcon(map, x, y) };
    }),
    ...(won.length ? [{ id: 'BADGES', name: '徽章盒', n: won.length, act: '打開', desc: '打贏的證明，也是捕人的執照。', draw: (x, y) => drawBadge(won.at(-1), x, y, 0.62) }] : []),
    ...(itemCount('GOD_CRACK') ? [{ id: 'GOD_CRACK', name: ITEMS.GOD_CRACK.name, n: itemCount('GOD_CRACK'), desc: ITEMS.GOD_CRACK.desc }] : []),
    ...clues.map(([id, g]) => ({ id: `CLUE_${id}`, name: `唐先生的${g.clue}`, desc: ownsGod(id) ? '線索解開了。祂已經住在養殖場。' : g.tip.replace('\n', ''), draw: (x, y) => drawItem(`CLUE_${id}`, x, y, 96) })),
  ];
}
