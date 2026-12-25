// 招式說明：直接從招式資料算出來，所以改數值時說明會自動跟著改，不用另外寫。
import { MOVES } from './data/moves.js';
import { getMultiplier } from './elements.js';

const STAT = { atk: '攻擊', def: '防禦', acc: '命中' };
// 能力變化的好處，用白話講一次
const WHY = { 'self atk': '打人更痛', 'self def': '被打比較不痛', 'foe atk': '打你比較不痛', 'foe def': '你打牠更痛', 'foe acc': '常常打不中你' };
const pct = (v) => `${Math.round(v * 100)}%`;

function effectText(e) {
  if (e.rest) return `體力補滿，但會睡 ${e.rest} 回合`;
  if (e.heal) return `自己回復 ${pct(e.heal)} 體力`;
  if (e.status) return e.status === 'sleep' ? '讓對方睡著，1～3 回合不能動' : '讓對方燒傷，每回合扣體力';
  return `${e.target === 'self' ? '自己' : '對方'}的${STAT[e.stat]}${Math.abs(e.stages) > 1 ? '大幅' : ''}${e.stages > 0 ? '提升' : '下降'}`;
}

/** 這一招有什麼用（兩行以內） */
export function describeMove(id) {
  const m = MOVES[id];
  const e = m.effect;
  if (m.kind !== 'attack') return `${effectText(e)}${e.stat ? `，${WHY[`${e.target} ${e.stat}`]}` : ''}。`;
  const parts = [];
  if (m.priority) parts.push('一定先出手，搶在對方前面');
  if (m.hits) parts.push(`一口氣連打 ${m.hits[0]}～${m.hits[1]} 下`);
  if (m.accuracy === null) parts.push('一定打得中');
  if (m.drain) parts.push('打掉的體力，一半補給自己');
  if (m.recoil) parts.push(`威力大，但自己也會扣 ${pct(m.recoil)} 體力`);
  if (e?.status) parts.push(`${pct(e.chance ?? 1)} 機率讓對方${e.status === 'sleep' ? '睡著' : '燒傷'}`);
  else if (e?.stat) parts.push(e.chance ? `${pct(e.chance)} 機率讓${effectText(e)}` : `威力超大，但${effectText(e)}`);
  return `${parts.join('，') || '普通的攻擊，沒有特別效果'}。`;
}

/** 威力、命中：變化招式沒有威力 */
export function moveStats(id) {
  const m = MOVES[id];
  const hit = m.accuracy === null ? '必中' : `命中${m.accuracy}`;
  if (m.kind === 'attack') return `威力${m.power}${m.hits ? `×${m.hits.join('~')}` : ''} ${hit}`;
  return m.effect.target === 'foe' ? `變化 ${hit}` : '變化招式';
}

/** 這招打某個屬性的倍率；不會造成傷害的招式一律算 1 */
export const moveMult = (id, foeElement) => (MOVES[id].kind === 'attack' ? getMultiplier(MOVES[id].element, foeElement) : 1);
