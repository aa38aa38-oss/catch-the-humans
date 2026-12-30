// 通用戰鬥文案。{animal} 主角、{human} 野生人類、{user} 使用者、{foe} 對手
export const TEXT = {
  whatToDo: '{animal}要做什麼？',
  useMove: '{user}使出了{move}！',
  miss: '但是沒有打中！',
  recoil: '{user}受到了反作用力的傷害！',
  drain: '{user}吸收了{foe}的養分！',
  restSleep: '{user}吃飽就睡著了。',
  noPp: '這招已經用完了！',
  superEffective: '效果絕佳！',
  notEffective: '效果不太好……',
  hits: '打中了 {n} 次！',
  heal: '{user}回復了體力！',
  healFull: '但是{user}的體力已經是滿的。',
  statUp: { atk: '{target}的攻擊上升了！', def: '{target}的防禦上升了！', acc: '{target}的命中上升了！' },
  statDown: { atk: '{target}的攻擊下降了！', def: '{target}的防禦下降了！', acc: '{target}的命中下降了！' },
  statMax: '{target}的能力已經不會再變了。',
  sleep: ['{target}睡著了。睡相安詳，很適合印在產品包裝上。'],
  alreadyAsleep: '但是{target}已經在睡了。',
  asleep: '{user}還在呼呼大睡。',
  wakeUp: '{user}醒過來了！',
  burn: ['{target}被燒傷了！聞起來……有點香。'],
  burnTick: '{user}被燒傷折磨著。滋滋作響。',

  throwBall: '{animal}丟出了寶貝球！',
  mash: '連打 A！把球收緊！',
  humanFainted: ['{human}昏倒了。', '救護車把他載走了。到手的肉飛了。'],
  playerFainted: ['{animal}倒下了。', '人類圍了過來，開始討論要紅燒還是清燉。', '……幸好他們吵太久，你趁機逃回了便當店。'],
  run: '你逃走了。不丟臉，你的祖先都沒這個機會。',
  expGain: '{animal}得到了 {exp} 點經驗值！',
  levelUp: '{animal}升到了 Lv.{level}！',
};

/** 投降時的一句話。{animal} 主角、{foe} 對手、{pet} 等著被救的牲畜 */
export const QUIT = {
  trainer: '{animal}舉起白旗……是擦過嘴的衛生紙。\n{foe}：「好啦，下次再來。」',
  rescue: '「先撤退！」{pet}在後面大喊：\n「你去哪裡！不要留我一個……在這裡！」',
  lift: '{foe}收下白旗，幫你按了一樓。\n「慢走，小心夾到尾巴。」',
  mirror: '玻璃裡的{animal}，也舉起了白旗。\n電梯把大家送回了一樓。',
};

