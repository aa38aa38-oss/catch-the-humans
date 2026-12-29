// 第一個道館：停在月台的台鐵自強號。車廂走道上有訓練家擋路，最後面是館主。
// npcs 裡有 trainer 的就是訓練家：對他按 A 會開打；打贏之後他會坐到 sit 的位置讓出走道。
// plus：比玩家隊伍高幾級（負的就是低幾級）。實際等級在開打時才決定，規則見 src/levels.js
const t = (species, plus, gradeId = 'CHOICE') => ({ species, plus, gradeId });

export const TRAIN_GYM = {
  name: '自強號 車廂（道館）',
  rows: [
    '######################',
    '#.ss.ss.ss.ss.ss.ss..#',
    'D....................D',
    '#.ss.ss.ss.ss.ss.ss..#',
    '######################',
  ],
  warps: [
    { x: 0, y: 2, to: 'TPE_PLATFORM', tx: 11, ty: 2, dir: 'DOWN' },
    { x: 21, y: 2, to: 'NIGHT_MARKET', tx: 9, ty: 17, dir: 'UP' },
  ],
  npcs: [
    {
      x: 7, y: 2, sprite: 'RAT', sit: { x: 7, y: 1 },
      trainer: {
        id: 'TRAIN_RAT', sprite: 'RAT', name: '偷便當的老鼠', reward: 150,
        team: [t('ACE', -2), t('FIREFIGHTER', -2)],
        intro: ['偷便當的老鼠：「這節車廂的便當都是我的！」', '「想過去？先打贏我養的人類再說！」'],
        win: ['偷便當的老鼠：「我的排骨便當……」'],
        after: ['偷便當的老鼠：「其實我只是想吃排骨而已……」', '……牠完全沒發現這句話有多恐怖。'],
      },
    },
    {
      x: 13, y: 2, sprite: 'RAT', sit: { x: 13, y: 3 },
      trainer: {
        id: 'TRAIN_SEAT', sprite: 'RAT', name: '霸佔博愛座的老鼠', reward: 200,
        team: [t('IRON_FAN', -2), t('THING', -1)],
        intro: ['霸佔博愛座的老鼠：「這個位子是我先坐的！」', '「要我讓座？除非你打贏我！」'],
        win: ['霸佔博愛座的老鼠：「好啦好啦，讓給你。」'],
        after: ['霸佔博愛座的老鼠：「博愛座是給老弱婦孺坐的。」', '「……人類不算在裡面。」'],
      },
    },
    {
      x: 20, y: 2, sprite: 'PIGEON', sit: { x: 20, y: 1 },
      trainer: {
        id: 'TRAIN_LEADER', sprite: 'PIGEON', name: '鴿子列車長', reward: 500, badge: '列車徽章', leader: true, trick: 'TICKET',
        team: [t('FIREFIGHTER', -1, 'PRIME'), t('IRON_FAN', -1), t('ACE', -1), t('THING', 1, 'PRIME')],
        intro: [
          '鴿子列車長：「三十年前，我爸去送信，\n再也沒有飛回來。」',
          '「從那天起，我就發誓：這班車上，\n誰都不准再……準時下班！」',
          '「來吧！讓我看看，你的人類，\n有沒有資格坐到終點站！」',
        ],
        win: ['鴿子列車長：「爸，我輸了……但是我不後悔！\n列車徽章拿去。替我……坐到最後一站。」', '「有了這枚徽章，下一站的人類……\n看到你，都會發抖！」'],
        after: ['鴿子列車長：「下一站，士林夜市……\n從車尾下車。一路上，要好好的！」', '「那裡是四大天王的地盤！先把隊伍\n練一練……我不想，再送走誰了！」'],
      },
    },
  ],
  signs: [],
  labels: [],
};
