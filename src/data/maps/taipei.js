// 台北車站：車站外廣場、一樓大廳、地下月台
import { spots } from '../areas.js';

export const TPE_PLAZA = {
  name: '台北車站 外廣場',
  rows: [
    'wwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwweewwwwwwwww',
    '*VVVVVVVppppFFFFF*9*',
    '*VVVVVVVppppFFFFQ*p*',
    '*VVV4VVVppppFFFFF*7*',
    '*VVVVVVVppppFFFFFpp*',
    'pppppppppppppppppppp',
    '*WWWWWWpppppEEEEEmp*',
    '*WWOOWWpppppEEEEEEp*',
    '*WWOOWWpppppENEEEEp*',
    '*WWWWWWpppppEEEEEEp*',
    '*WWWWWWpppppppppppp*',
    'oooooooooXXXXXXXXXXo',
    'oooooooooXXXX55XXXXo',
    'oooooooooXXXX55XXXXo',
    'oooooooooooooooooooo',
  ],
  edge: true,
  loot: { '18,2': ['GLUE_BALL', 3] },
  encounters: spots('TPE_PLAZA'),
  look: { W: 'pool', F: 'char', E: 'rubble', V: 'meadow', X: 'crack', 5: 'capsule' },
  base: { '': 'p', X: 'o' },
  warps: [
    { x: 9, y: 1, to: 'TPE_HALL', tx: 8, ty: 13, dir: 'UP' },
    { x: 10, y: 1, to: 'TPE_HALL', tx: 9, ty: 13, dir: 'UP' },
    { x: 19, y: 6, to: 'RANCH', tx: 1, ty: 7, dir: 'RIGHT' },
    { x: 0, y: 6, to: 'XIMEN', tx: 38, ty: 14, dir: 'LEFT' },
  ],
  npcs: [
    {
      x: 11, y: 8, sprite: 'SALES',
      lines: ['狐狸推銷員：「水邊有水屬性、火邊有火屬性，人類跟野草一樣，看地方長的。」', '狐狸推銷員：「馬路那個天坑喔……掉下去的人類很特別，別的地方沒有。」', '狐狸推銷員：「這位{animal}，要不要辦一張信用卡？」', '狐狸推銷員：「現在辦卡，抓人類的寶貝球打九折喔。」'],
    },
  ],
  signs: [
    // 暗門（測試室入口）：廣場左下角，站在最左邊樹叢前面、面向左邊按 A
    { x: 0, y: 10, lines: ['樹叢後面，好像藏著一扇小小的門……'], action: 'secret' },
    { x: 9, y: 0, lines: ['台北車站。每天有幾十萬個人類從這裡經過。', '對{animal}來說，這裡就是一座巨大的牧場。'] },
    { x: 10, y: 0, lines: ['台北車站。每天有幾十萬個人類從這裡經過。', '對{animal}來說，這裡就是一座巨大的牧場。'] },
  ],
  labels: [{ x: 10, y: 0.25, text: '台北車站' }, { x: 17.5, y: 5.3, text: '養殖場→' }, { x: 1.4, y: 5.3, text: '←西門町' }, { x: 13.5, y: 15.1, text: '★馬路天坑' }],
};

export const TPE_HALL = {
  name: '台北車站 一樓大廳',
  rows: [
    '####################',
    '#BBBB#nnnnnn#======#',
    '#....#......#.VVVV##',
    '#.............VVVVg#',
    '#FFFdF|XXXX|.CVVVVg#',
    '#FFFFF.XXXX...VVV7G#',
    '#FFFFF.XXXX...VVV.g#',
    '#FFFFF.X55X.......g#',
    '#EEEEE.X55X...WWW.g#',
    '#EEEEE.XXXX...WWWWg#',
    '#NEEEE|XXXX|..WPWW##',
    '#EEEEE........WWWW##',
    '#MM...........WWWWW#',
    '#.............WWWWW#',
    '########ee##########',
  ],
  encounters: spots('TPE_HALL'),
  look: { W: 'puddle', F: 'grate', E: 'rubble', V: 'vent', X: 'chess', 5: 'chesstable' },
  base: { '': '.' },
  treeArt: 'moneytree', // 剪票口的發財樹：把往月台的路塞死，要學會砍樹才進得去
  warps: [
    { x: 8, y: 14, to: 'TPE_PLAZA', tx: 9, ty: 2, dir: 'DOWN' },
    { x: 9, y: 14, to: 'TPE_PLAZA', tx: 10, ty: 2, dir: 'DOWN' },
    { x: 18, y: 5, to: 'TPE_PLATFORM', tx: 1, ty: 4, dir: 'RIGHT' },
  ],
  npcs: [
    {
      x: 11, y: 12, sprite: 'STAFF',
      lines: ['柴犬站務員：「大廳中間那個棋盤格，坐著兩個怪人，別的地方看不到。」', '柴犬站務員：「天花板又漏水、便當廚房又冒火，什麼屬性的人類都跑來了。」', '柴犬站務員：「你是新來的{animal}吧？抓累了就去便當店休息。」'],
    },
  ],
  signs: [
    ...[1, 2, 3, 4].map((x) => ({
      x, y: 1, heal: true,
      lines: ['豬店員：「歡迎光臨台鐵便當本舖！今天……今天沒有賣排骨便當。」'],
    })),
    ...[6, 7, 8, 9, 10, 11].map((x) => ({ x, y: 1, lines: ['往 高雄　自強號　誤點 30 分鐘', '往 牧場　單程票　已售完'] })),
    ...[13, 14, 15, 16, 17, 18].map((x) => ({ x, y: 1, lines: ['鸚鵡售票員：「請問要買到哪裡？請問要買到哪裡？」', '鸚鵡售票員：「往養殖場的票？養殖場就在廣場旁邊，走路就到了。」'] })),
    ...[3, 4, 6, 7, 8, 9].map((y) => ({ x: 18, y, lines: ['剪票口。往地下月台。', '{animal}直接從閘門底下鑽過去了。'] })),
    ...[1, 2].map((x) => ({ x, y: 12, shop: true, lines: ['浣熊店員：「歡迎光臨！今天的寶貝球是新鮮進貨的喔。」'] })),
  ],
  labels: [
    { x: 2.5, y: 1.25, text: '台鐵便當' },
    { x: 9, y: 1.25, text: '列車時刻' },
    { x: 15.5, y: 1.25, text: '售票口' },
    { x: 1.5, y: 11.3, text: '超商' },
    { x: 9, y: 6.3, text: '★棋盤格' },
  ],
};

export const TPE_PLATFORM = {
  name: '台北車站 地下月台',
  rows: [
    '######################',
    'TTTTTTTTTTTDTTTTTTTTTT',
    '______________________',
    '#.EEEENEE.VVVCVVVXX55#',
    'S.EEEEEEE.VVVVVVVXX55#',
    '#EEEEEE|E.VV|VVVVXXXX#',
    '#WWWWWWWW.FFFFFFFXXXX#',
    '#WWWWWW|W.FF|FFFFXXXX#',
    '#WWPWWWWW.FFFQFFFXXXX#',
    '______________________',
    'rrrrrrrrrrrrrrrrrrrrrr',
    '######################',
  ],
  encounters: spots('TPE_PLATFORM'),
  look: { W: 'puddle', F: 'char', E: 'rubble', V: 'vent', X: 'mist', 5: 'pillar' },
  base: { '': '.' },
  warps: [
    { x: 0, y: 4, to: 'TPE_HALL', tx: 17, ty: 5, dir: 'LEFT' },
    { x: 11, y: 1, to: 'TRAIN_GYM', tx: 1, ty: 2, dir: 'RIGHT' },
  ],
  npcs: [
    {
      x: 9, y: 6, sprite: 'CAT_STAFF',
      lines: ['黑貓站務員：「最後面那根柱子，每個月都有人類推著行李撞上去。」', '黑貓站務員：「撞進去的沒幾個，在旁邊補考的倒是很多。」', '黑貓站務員：「這班自強號停在這裡不走了。」', '黑貓站務員：「車上的列車長是一隻鴿子，在車廂裡開了道館。想挑戰就上車吧。」'],
    },
  ],
  signs: Array.from({ length: 22 }, (_, x) => x).filter((x) => x !== 11).map((x) => ({ x, y: 1, lines: ['自強號。車門上貼著「道館」兩個字。', '{animal}心想：總有一天，要把整列車的人類都抓起來。'] })),
  labels: [{ x: 11, y: 0.3, text: '道館入口' }, { x: 19, y: 2.2, text: '★最後一根柱子' }],
};
