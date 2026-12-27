// 再戰天王的規則（不碰畫面，方便測試）。文字在 data/rematch.js，流程在 main.js 的 trainerTalk。
// 銀：打贏下一位天王之後（老鷹是走完最後一晚）；金：走完最後一晚、而且已經有銀。
// 存檔記在 G.flags：SILVER:徽章代號、GOLD:徽章代號（徽章盒 badge-screen.js 也看這個）。
import { REMATCH } from './data/rematch.js';
import { MAPS } from './data/maps/index.js';
import { G } from './save.js';

const ORDER = Object.keys(REMATCH);
export const MEDAL = [null, { flag: 'SILVER', name: '銀' }, { flag: 'GOLD', name: '金' }];
/** 強化幾點、獎金幾倍、特級飼料幾包（第 0 項是第一次挑戰） */
export const HARDER = [{ boost: 0, pay: 1, feed: 0 }, { boost: 5, pay: 2, feed: 2 }, { boost: 10, pay: 4, feed: 5 }];

const won = (id, rank) => !!G.flags[`${MEDAL[rank].flag}:${REMATCH[id].badge}`];
/** 這位天王現在的狀況：{ rank 下一場是 1 銀 2 金, talk } 可以再比；{ done } 兩場都贏了；null 還不能比 */
export function rematchOf(id) {
  const r = REMATCH[id];
  if (!r || !G.flags[id]) return null;
  if (won(id, 2)) return { done: r.done };
  const rank = won(id, 1) ? 2 : 1, next = ORDER[ORDER.indexOf(id) + 1];
  return (rank === 1 && next ? G.flags[next] : G.flags.FINAL) ? { rank, ...r.fights[rank - 1] } : null;
}

/** 再戰的訓練家資料：同一支隊伍，等級高一點、強化多一點，本領也更厲害（tricks.js 的 rank） */
export const rematchTrainer = (tr, rank) => ({
  ...tr, id: `${MEDAL[rank].flag}:${REMATCH[tr.id].badge}`, rank, champion: false,
  reward: tr.reward * HARDER[rank].pay, gift: { PREMIUM: HARDER[rank].feed }, win: REMATCH[tr.id].fights[rank - 1].win,
  team: tr.team.map((t, i, all) => ({ ...t, plus: Math.max(0, (t.plus ?? 0) + 1), gradeId: i === all.length - 1 || rank === 2 && i === all.length - 2 ? 'A5' : 'PRIME', boost: Math.round(HARDER[rank].boost * (REMATCH[tr.id].ease ?? 1)) })),
});

// ───── 任務用 ─────
const AT = Object.fromEntries(Object.entries(MAPS).flatMap(([map, m]) => (m.npcs ?? []).filter((n) => REMATCH[n.trainer?.id]).map((n) => [n.trainer.id, [map, n.sit?.x ?? n.x, n.sit?.y ?? n.y]])));
export const medals = (rank) => ORDER.filter((id) => won(id, rank)).length;
/** 下一位可以比的天王站在哪裡；人就在那張地圖上的優先，沒有就是 null */
export function nextRematch(rank) {
  const list = ORDER.filter((id) => rematchOf(id)?.rank === rank).map((id) => AT[id]);
  return list.find(([map]) => map === G.pos.map) ?? list[0] ?? null;
}
