// 天王的本領（純規則，不碰畫面）。一位天王一招，整場都有效；每一招都至少有兩種破解法，第一次打不贏也沒關係。
// 用法：createBattle({ …, trick: { id: 'GRILL', rank: 0 } })。本領永遠屬於 1 號方（電腦），連線對戰沒有本領。
// battle.js 在出招、打中、換人、回合結束時呼叫這裡的函式；數值變了就丟一個 { t: 'trick' } 事件，畫面才知道要改標籤。
// rank：0 第一次挑戰、1 再戰（銀徽章）、2 三戰（金徽章），越高越難。
// 畫面上的標籤和提示寫在 TRICKS，寫法：intro 開打前說明、hint 破解法（打輸也會再說一次）。

export const TRICKS = {
  TICKET: {
    name: '補票', fee: [0.12, 0.2, 0.25],
    intro: '★ 館主的本領「補票」\n中途換人要補票，會少一成多的體力。',
    hint: '（倒下之後再補位，不用補票。\n家畜沒有屬性，不用一直換來換去。）',
  },
  GRILL: {
    name: '越烤越旺', step: [0.1, 0.14, 0.18], cap: 5,
    intro: '★ 天王的本領「越烤越旺」\n每過一回合，他的攻擊就再熱一成。',
    hint: '（用水屬性打中，火就熄了。\n讓他的人類睡著，火也不會變大。）',
  },
  SHELL: {
    name: '冰殼', hits: [3, 4, 5],
    intro: '★ 天王的本領「冰殼」\n上場就包著一層冰，傷害只剩一半。',
    hint: '（打中三下會碎，連打的招式最快。\n火屬性的招式，一下就融化。）',
  },
  CHARGE: {
    name: '蓄力衝撞', every: 3, power: [2, 2.4, 2.8],
    intro: '★ 天王的本領「蓄力衝撞」\n每三回合蓄力一次，下一擊傷害加倍。',
    hint: '（看到他蓄力，先補血或換耐打的。\n讓他睡著，衝撞就會取消。）',
  },
  TAKEOFF: {
    name: '飛上天', dodge: [0.7, 0.6, 0.5], wind: 1.5,
    intro: '★ 天王的本領「飛上天」\n每隔一回合飛起來，很難打中。',
    hint: '（飛起來時土屬性打不到，風屬性反而\n更痛。也可以趁那回合補血或強化。）',
  },
};

const level = (T, key) => TRICKS[T.id][key][T.rank ?? 0];
/** 畫面要知道的那幾樣 */
const show = (T) => ({ t: 'trick', side: 1, heat: T.heat, shell: T.shell, ready: T.ready, air: T.air, count: T.count });

/** 開打：把本領準備好。trick 是 { id, rank } */
export function startTrick(state, trick) {
  state.trick = { id: trick.id, rank: trick.rank ?? 0, heat: 0, shell: 0, count: 0, ready: false, air: false };
  if (trick.id === 'SHELL') state.trick.shell = level(state.trick, 'hits');
}

/** 換人之後。free：倒下補位，不是自己要換的 */
export function trickSwitch(state, s, f, events, free) {
  const T = state.trick;
  if (!T) return;
  if (T.id === 'TICKET' && s === 0 && !free && f.hp > 1) {
    f.hp = Math.max(1, f.hp - Math.ceil(f.stats.hp * level(T, 'fee')));
    events.push({ t: 'hit', side: s, hp: f.hp, mult: 1, recoil: true });
    events.push({ t: 'text', text: `「請補票。」剪票鉗喀嚓一聲，\n⟦${s}⟧${f.name}的體力少了一截！` });
  }
  if (s !== 1) return;
  if (T.id === 'SHELL') T.shell = level(T, 'hits');
  T.count = 0;
  T.ready = T.air = false;
  events.push(show(T));
}

/** 這一下的傷害倍率 */
export function trickDamage(state, user, target, move) {
  const T = state.trick;
  if (!T) return 1;
  let k = 1;
  if (user.side === 1) {
    if (T.id === 'GRILL') k *= 1 + T.heat * level(T, 'step');
    if (T.id === 'CHARGE' && T.ready) k *= level(T, 'power');
  } else {
    if (T.id === 'SHELL' && T.shell > 0 && move.element !== 'FIRE') k *= 0.5;
    if (T.id === 'TAKEOFF' && T.air && move.element === 'WIND') k *= TRICKS.TAKEOFF.wind;
  }
  return k;
}

/** 打飛在空中的對手：命中率要乘多少（0 就是打不到） */
export function trickAim(state, user, move) {
  const T = state.trick;
  if (T?.id !== 'TAKEOFF' || !T.air || user.side === 1) return 1;
  return move.element === 'EARTH' ? 0 : move.element === 'WIND' ? 1 : level(T, 'dodge');
}

/** 打中之後：敲掉冰殼、澆熄鐵板 */
export function trickHit(state, user, move, events) {
  const T = state.trick;
  if (!T || user.side === 1) return;
  if (T.id === 'SHELL' && T.shell > 0) {
    const melt = move.element === 'FIRE';
    T.shell = melt ? 0 : T.shell - 1;
    events.push(show(T));
    if (!T.shell) events.push({ t: 'text', text: melt ? '滋……冰殼融化了！' : '喀啦！冰殼碎了！' });
  }
  if (T.id === 'GRILL' && T.heat && move.element === 'WATER') {
    T.heat = 0;
    events.push(show(T), { t: 'text', text: '滋——！鐵板被澆熄了！' });
  }
}

/** 他出完手：衝撞用掉了 */
export function trickUsed(state, user, events) {
  const T = state.trick;
  if (T?.id !== 'CHARGE' || user.side !== 1 || !T.ready) return;
  T.ready = false;
  T.count = -1; // 這一回合不算，下一次剛好是三回合之後
  events.push(show(T));
}

/** 回合結束 */
export function trickTurn(state, f, events) {
  const T = state.trick;
  if (!T || f.hp <= 0) return;
  const asleep = f.status === 'sleep';
  if (T.id === 'GRILL' && !asleep && T.heat < TRICKS.GRILL.cap) { T.heat++; events.push(show(T)); }
  if (T.id === 'CHARGE') {
    if (asleep) { T.ready = false; T.count = 0; events.push(show(T)); return; }
    if (T.ready) return; // 上一回合沒機會出手，衝撞還留著
    T.ready = ++T.count >= TRICKS.CHARGE.every - 1;
    events.push(show(T));
    if (T.ready) events.push({ t: 'text', text: `⟦1⟧${f.name}往後退了三步……\n下一回合要衝撞了！` });
  }
  if (T.id === 'TAKEOFF') {
    if (asleep && !T.air) return;
    T.air = !T.air && !asleep;
    events.push(show(T), { t: 'text', text: T.air ? `⟦1⟧${f.name}飛上天了！` : `⟦1⟧${f.name}降落了。` });
  }
}
