// 四大天王的四張地圖：士林夜市（火）→ 高雄港（水）→ 太魯閣峽谷（土）→ 台北101樓頂（風）。
// 每張地圖的走法：下方入口（旁邊就是合成工廠）→ 打贏第一個訓練家 → 便當店、超商 → 打贏第二個訓練家 → 天王。
// 四種屬性的遇敵區散在各層，中間那層是這張地圖的主屬性；每張地圖藏一個「特殊地點」，有別處沒有的人類。
// 港口、峽谷、101 中間隔著兩格寬的水，要會游泳才過得去；小樹、石頭、寶箱的寫法見 index.js。
import { spots } from '../areas.js';

// 打贏天王，牠讓開之後才能走到最上面的出口，前往下一張地圖。
// plus：比玩家隊伍高幾級（負的就是低幾級）。實際等級在開打時才決定，規則見 src/levels.js
const t = (species, plus, gradeId = 'CHOICE') => ({ species, plus, gradeId });

/**
 * 把一張地圖的共同部分（傳送點、訓練家、天王、店面、工廠、路人）組起來。
 * need：往下一張地圖的出口，要先學會哪一種能力（夜市往南的國道塞死了，要會飛）。people 的 sign：聊過就記下這個旗標（101 的第三個簽名）
 * trips：通往旁邊景點（trips.js）的路 [x, y, 去哪張地圖, 落點 x, y, 面向, 牆上的字, 字的 y（不寫就在路口上面）]，都在不擋主線的邊邊
 */
function region({ id, name, look, base, rows, loot, back, next, need, trips, trainers, boss, people, heal, shop, factory, entrySign, signs = [], labels = [], floats }) {
  const dy = rows.length - 20; // 中間有河的地圖比較高，河以下的東西整個往下移
  const trainerNpc = (tr, x, y, sit = { x: x - 1, y: y - 1 }) => ({ x, y, sprite: tr.sprite, sit, trainer: tr });
  return {
    name, rows, look, loot, base: { '': base }, edge: true, floats,
    encounters: spots(id),
    warps: [
      { x: 9, y: 18 + dy, ...back[0], dir: back[0].dir ?? 'DOWN' },
      { x: 10, y: 18 + dy, ...back[1], dir: back[1].dir ?? 'DOWN' },
      ...(next ? [
        ...[9, 10].map((x) => ({ x, y: 1, to: next, tx: x, ty: 19, dir: 'UP', ...(need && { need }) })),
      ] : []),
      ...trips.map(([x, y, to, tx, ty, dir]) => ({ x, y, to, tx, ty, dir })),
    ],
    npcs: [
      trainerNpc(trainers[0], 9, 15 + dy),
      trainerNpc(trainers[1], 9, 9 + dy, dy ? { x: 7, y: 12 } : undefined), // 上面是河的時候，坐到下面的岸邊；離走道兩格，石頭才推得開
      trainerNpc(boss, 9, 3),
      ...people,
    ],
    signs: [
      ...[2, 3].map((x) => ({ x, y: 11 + dy, heal: true, lines: heal })),
      ...[15, 16].map((x) => ({ x, y: 11 + dy, shop: true, lines: shop })),
      ...[12, 13].map((x) => ({ x, y: 16 + dy, action: 'ranch', lines: factory })),
      ...(next ? [] : [9, 10].map((x) => ({ x, y: 1, lines: entrySign }))),
      ...signs,
    ],
    labels: [{ x: 2.5, y: 11.1 + dy, text: '便當' }, { x: 15.5, y: 11.1 + dy, text: '超商' }, { x: 12.5, y: 14.9 + dy, text: '合成工廠' }, ...trips.map(([x, y, , , , , text, ly = y - 0.95]) => ({ x: x ? x - 1.2 : 1.2, y: ly, text })), ...labels],
  };
}

export const NIGHT_MARKET = region({
  id: 'NIGHT_MARKET', name: '士林夜市', base: 'a', look: { W: 'pool', F: 'grate', E: 'rubble', V: 'meadow', X: 'firecracker', 5: 'burner' },
  rows: [
    'zzzzzzzzzzzzzzzzzzzz',
    'z55XXXXzaeeazza9aaaz',
    'z55XXXXzaaaazzaaa9az',
    'zXXXXXXzzazzzzzz7zzz',
    'zXXXXXXzaaaaEEEEEEEz',
    'zzzz7zzzaaaaEEEEEEEz',
    'zVVVV4VVaZZaEEEEENEz',
    'zVVVVVVVaaaaEEEEEEEz',
    'zVVVVVVVa6aaaEEEEEEz',
    'zzzzzzzzzazzzzzzzzzz',
    'zaaaaaaaaaaaaaaaaaaz',
    'zaBBaaaFFFFFFFaMMaaz',
    'zaaaaaadFFFFFFaaaaaz',
    'zaaZaaaFFFFFFFaaZaaz',
    'aaaaaaaaaaaFFFaaaaaz',
    'zzzzzzzzzazzzzzzzzzz',
    'zWWWWWWaaaaa88aaaaaa',
    'zPWWWWWWaaaaaaaaZaaz',
    'zWWWWWWWaeeazzzzzzzz',
    'zzzzzzzzzzzzzzzzzzzz',
  ],
  loot: { '15,1': ['ESSENCE_BIG', 1], '17,2': ['GLUE_BALL', 3] },
  back: [{ to: 'TRAIN_GYM', tx: 19, ty: 2, dir: 'LEFT' }, { to: 'TRAIN_GYM', tx: 19, ty: 2, dir: 'LEFT' }],
  next: 'HARBOR', need: 'FLY',
  trips: [[19, 16, 'YANGMING', 1, 25, 'RIGHT', '陽明山→'], [0, 14, 'PALACE', 38, 26, 'LEFT', '←故宮', 15.05]],
  trainers: [
    { id: 'NM_CAT', name: '打彈珠的野貓', sprite: 'NPC_STUDENT', reward: 350, team: [t('CHEF', -2), t('ANGLER', -1), t('CHEN_PINGWEI', -1)],
      intro: ['打彈珠的野貓：「這台彈珠台我包了三個小時！」', '「想過去？先陪我玩一場人類的！」'], win: ['打彈珠的野貓：「安慰獎也好……」'], after: ['打彈珠的野貓：「夜市的人類最肥了，都是雞排餵的。」'] },
    { id: 'NM_DUCK', name: '撈金魚的鴨阿伯', sprite: 'NPC_DUCK', reward: 400, team: [t('TANG_KI', -1), t('TONGSHEN', -1), t('ACE', 0, 'PRIME')],
      intro: ['撈金魚的鴨阿伯：「少年仔，紙網破了要加錢。」', '「打贏我，裡面那攤隨便你逛。」'], win: ['鴨阿伯：「我的紙網破了……」'], after: ['鴨阿伯：「老闆在裡面，那隻黑熊脾氣很差。」'] },
  ],
  boss: {
    id: 'BOSS_BEAR', name: '天王・黑熊夜市老闆', sprite: 'BOSS_BEAR', reward: 1500, badge: '火焰徽章', leader: true, trick: 'GRILL',
    team: [t('CHEF', -1, 'PRIME'), t('RAMSAY', -2), t('MUSTANG', -2), t('RENGOKU', -2, 'PRIME'), t('AKAINU', 0, 'PRIME')],
    intro: ['黑熊老闆：「整條夜市的鐵板都是我的。」', '「四大天王，火之座。以前人類叫我保育類，現在換我保育他們。」', '「來，看是你的火大，還是我的火大！」'],
    win: ['黑熊老闆：「熄火了……收攤收攤。」', '「火焰徽章拿去。港口那隻企鵝很冷，多穿一點。」'],
    after: ['黑熊老闆：「最近改賣地瓜球。人類圓圓的，看了很有靈感。」'],
  },
  people: [
    { x: 7, y: 16, sprite: 'NPC_RABBIT', lines: ['兔子上班族：「下班就是要來一杯珍奶。」', '「……我養的人類也要下班？他沒有班。」'] },
    { x: 14, y: 14, sprite: 'NPC_FROG', lines: ['青蛙外送員：「這單是三份雞排加一個人類用的鐵籠。」', '「地址寫養殖場，是你叫的嗎？」'] },
    { x: 12, y: 8, sprite: 'NPC_TURTLE', lines: ['烏龜阿嬤：「左上角廟口被一棵小樹擋住了，叫人類去砍。」', '「裡面有起乩的，也有要飯的，只有廟口才有。右上角的樹後面嘛……阿嬤不說。」'] },
  ],
  heal: ['攤販阿姨：「滷肉飯好了！今天的滷肉……是素的。」'],
  shop: ['浣熊店員：「夜市分店開幕！打天王前先補貨喔。」'],
  factory: ['夜市鐵板合成攤。招牌寫著：「三個變一個，現點現做。」'],
  labels: [{ x: 1.5, y: 0.3, text: '★廟口' }],
});

export const HARBOR = region({
  id: 'HARBOR', name: '高雄港', base: 'j', look: { W: 'stream', F: 'char', E: 'rubble', V: 'vent', X: 'ice', 5: 'freezer', '~': 'sea' },
  rows: [
    'yyyyyyyyyyyyyyyyyyyyyyyyyyy',
    'yyyyyyyyjeejyyyyyyyyyyyyyyy',
    'yyyyyyyyjjjjyyyyyyyyyyyyyyy',
    'YYYYYYYYYjYYYYYYYYYyyyyyyyy',
    'yFFFFFFjjjjjjEEEEEE~~~~~~~y',
    'yFFFFFFjYYYYjEEEEEE~~~jj~~y',
    'yFFFFFQjjjjjjNEEEEE~~~j9~~y',
    'yFFFFFFjYYYYjEEEEEE~~~~~~~y',
    'yFFFFFjjjjjjjjEEEEE~~~~~~~y',
    'y~~~~~~~~~~~~~~~~~~~~~~~~~y',
    'y~~~~~~~~~~~~~~~~~~~~~~~~~y',
    'YYYYYYYYYjYYYYYYYYYy~~~~~~y',
    'yjjjjjjjjjWWWjjjjjjyXXXXXXy',
    'yjBBjjYWWWWWjYjMMjjyXXXXXXy',
    'jjjjjjYWWWWWWYjjjjjyXXXX55y',
    'yjjjjjjWWWWWWjjjjjjyXXXX55y',
    'yjYYjjjjjjjjjjjjYYjyXXXXXXy',
    'yyyyyyyyyjyyyyyyyyyyyyyyyyy',
    'yVVVVVVjjjjj88jjjjjjyyyyyyy',
    'yCVVVVVVjjjjjjjYYYjyyyyyyyy',
    'yVVVVVVVjeejyyyyyyyyyyyyyyy',
    'yyyyyyyyyyyyyyyyyyyyyyyyyyy',
  ],
  loot: { '23,6': ['GOLD_BALL', 2] },
  back: [{ to: 'NIGHT_MARKET', tx: 9, ty: 2 }, { to: 'NIGHT_MARKET', tx: 10, ty: 2 }],
  next: 'GORGE',
  trips: [[19, 18, 'LOTUS', 1, 20, 'RIGHT', '蓮池潭→'], [0, 14, 'KENTING', 38, 7, 'LEFT', '←墾丁', 15.05]],
  trainers: [
    { id: 'HB_FROG', name: '搬貨的青蛙', sprite: 'NPC_FROG', reward: 550, team: [t('LIFEGUARD', -1), t('CHEN_CAIYOU', -1), t('BRUCE_LEE', -1)],
      intro: ['搬貨的青蛙：「這櫃是進口人類，不能亂碰！」'], win: ['搬貨的青蛙：「報關單……濕掉了。」'], after: ['搬貨的青蛙：「右邊外海游下去有個冷凍貨櫃，裡面的人類不怕冷。」', '「標籤寫的是『冷凍肉』。別的地方抓不到喔。」'] },
    { id: 'HB_TURTLE', name: '碼頭龜阿嬤', sprite: 'NPC_TURTLE', reward: 600, team: [t('RAFTING', -1), t('AQUAMAN', -1, 'PRIME'), t('KISAME', 0)],
      intro: ['龜阿嬤：「阿嬤在這裡曬魚乾六十年了。」', '「現在改曬別的。要不要看看？」'], win: ['龜阿嬤：「少年仔腳手真猛。」'], after: ['龜阿嬤：「船長就在前面，他怕熱。」'] },
  ],
  boss: {
    id: 'BOSS_PENGUIN', name: '天王・企鵝港口船長', sprite: 'BOSS_PENGUIN', reward: 2200, badge: '海潮徽章', leader: true, trick: 'SHELL',
    team: [t('ELSA', -2, 'PRIME'), t('KISAME', -1, 'PRIME'), t('SANTA', -1), t('AQUAMAN', -1, 'PRIME'), t('AOKIJI', 0, 'A5')],
    intro: ['企鵝船長：「這個港口每天進出三千個貨櫃。」', '「四大天王，水之座。人類以前把我關在水族館，隔著玻璃拍照。」', '「現在，換他們在魚缸裡游給我看。」'],
    win: ['企鵝船長：「退潮了啊……」', '「海潮徽章給你。山裡那隻山豬，不吃軟的。」'],
    after: ['企鵝船長：「下一班船載的是人類罐頭。開玩笑的……大概。」'],
  },
  people: [
    { x: 7, y: 18, sprite: 'SALES', action: 'auction' },
    { x: 14, y: 16, sprite: 'NPC_MONKEY', lines: ['猴子觀光客：「我來拍港邊夕陽。」', '「順便拍幾張關在籠子裡的人類，以前他們都這樣拍我。」'] },
    { x: 6, y: 8, sprite: 'STAFF', lines: ['柴犬站務員：「調來港口支援了。」', '「合成強化的時候，同一種人類當材料最划算。」'] },
  ],
  heal: ['豬店員：「虱目魚粥上桌！豬肉的部分，一樣沒有。」'],
  shop: ['浣熊店員：「港口免稅店！貨色比車站齊。」'],
  factory: ['港口貨櫃合成廠。門口貼著：「活體進，精品出。」'],
  labels: [{ x: 22.5, y: 17.1, text: '★冷凍貨櫃' }, { x: 7, y: 17.2, text: '拍賣場' }],
});

export const GORGE = region({
  id: 'GORGE', name: '太魯閣峽谷', base: 'i', look: { W: 'stream', F: 'char', E: 'rubble', V: 'silvergrass', X: 'carving', 5: 'stonegate', '~': 'stream' },
  rows: [
    'tttttttttttttttttttttttttt',
    'ttttttttieeitttttttttttttt',
    'ttttttttiiiittttttttXXXXXt',
    'tttttttttittttttttttXXXXXt',
    'tWWWRWWWiiiiFFFRFFFtX55XXt',
    'tWWWWWWWiiiiFFFFFFFtX55XXt',
    'tWWWWWWiRiiRFFFFFQi7XXXXXt',
    'tWWWWWWWiiiiFFFFFFFtXXXXXt',
    'tWWWWWWWiiiiiiFFFFFttttttt',
    't~~~~~~~~~~~~~~~~~~~~~~~tt',
    't~~~~~~~~~~~~~~~~~~~~~~~tt',
    'tttttttttittttttttttttt~tt',
    'tiiiiiiiiiiiiiiiiiitti9iit',
    'tiBBiiREEEEEERiMMiittttttt',
    'iiiiiiiEEEEEEiiiiiittttttt',
    'tiiiiiNEEEEEENiiiiittiittt',
    'tiiiiiiii6EEEEiiiiiii6ii9t',
    'tttttttttittttttttttttittt',
    'iiiiiiiiiiii88iVVVVVVttttt',
    'tVVVVViiiiiiiiiRRVVVVVVVVt',
    'tVVVVVVVieeittVVVVVVVVVVVt',
    'tttttttttttttttttttttttttt',
  ],
  loot: { '22,12': ['ESSENCE_BIG', 2], '24,16': ['GOLD_BALL', 3] },
  signs: [{ x: 20, y: 15, action: 'reset', lines: ['告示牌：「推錯了？敲三下，石頭會自己滾回去。」'] }],
  back: [{ to: 'HARBOR', tx: 9, ty: 2 }, { to: 'HARBOR', tx: 10, ty: 2 }],
  next: 'TOWER101',
  trips: [[0, 18, 'QIXING', 1, 7, 'RIGHT', '←七星潭'], [0, 14, 'ALISHAN', 38, 24, 'LEFT', '←阿里山', 15.05]],
  trainers: [
    { id: 'GG_MONKEY', name: '搶背包的獼猴', sprite: 'NPC_MONKEY', reward: 750, team: [t('MASON', -1), t('GAARA', -1), t('BIAO_GE', 0, 'PRIME')],
      intro: ['搶背包的獼猴：「背包留下，人也留下！」'], win: ['獼猴：「吱……我只是想要裡面的香蕉。」'], after: ['獼猴：「人類以前叫我們不要搶。現在他們在籠子裡搶我的香蕉皮。」'] },
    { id: 'GG_RAT', name: '挖隧道的老鼠', sprite: 'RAT', reward: 800, team: [t('RYOTSU', -1), t('THE_ROCK', 0), t('HULK', 0)],
      intro: ['挖隧道的老鼠：「這條隧道我挖了三年！過路費！」'], win: ['老鼠：「隧道塌了，心也塌了。」'], after: ['老鼠：「工頭在上面，他一鎚下去山都會抖。」'] },
  ],
  boss: {
    id: 'BOSS_BOAR', name: '天王・山豬工頭', sprite: 'BOSS_BOAR', reward: 3000, badge: '磐石徽章', leader: true, trick: 'CHARGE',
    team: [t('MASON', 0, 'PRIME'), t('MINER', 0), t('GAARA', 0, 'PRIME'), t('THE_ROCK', 0, 'PRIME'), t('BULL_KING', 1, 'A5')],
    intro: ['山豬工頭：「安全帽戴好。這裡落石多，落人類更多。」', '「四大天王，土之座。我阿公被人類做成香腸，掛在老街上賣。」', '「今天就讓你看看，誰才是該被灌腸的那一邊。」'],
    win: ['山豬工頭：「停工……今天停工。」', '「磐石徽章拿好。最後那隻老鷹在101樓頂，看什麼都很小。」'],
    after: ['山豬工頭：「我在蓋新的養殖場，缺工人。你那裡有多的嗎？」'],
  },
  people: [
    { x: 7, y: 18, sprite: 'CAT_STAFF', lines: ['黑貓站務員：「公車一天兩班。錯過就跟人類一起露營。」'] },
    { x: 14, y: 16, sprite: 'NPC_RABBIT', lines: ['兔子登山客：「我看到野生人類在直播登山。」', '「沒訊號還在比讚，很好抓。」'] },
    { x: 13, y: 8, sprite: 'NPC_TURTLE', lines: ['烏龜阿嬤：「風屬性剋水、水剋火、火剋土、土剋風。」', '「阿嬤背了八十年，你背一次就好。右邊小樹後面有座古代石門，晚上會有人類走出來。」'] },
  ],
  heal: ['攤販阿姨：「小米酒配山菜便當。吃飽才有力氣抓人。」'],
  shop: ['浣熊店員：「山上的東西貴一點……沒有啦，一樣價錢。」'],
  factory: ['峽谷隧道合成廠。機器一開，整座山都在抖。'],
  labels: [{ x: 22, y: 1.3, text: '★古代石門' }],
});

export const TOWER101 = region({
  id: 'TOWER101', name: '台北101 樓頂', base: 'u', look: { W: 'puddle', F: 'char', E: 'soil', V: 'vent', X: 'storm', 5: 'rod', '~': 'pool' },
  rows: [
    'llllllllllllllllllllllllll',
    'lllllllluuuulXXXXXXXXXX55l',
    'lllllllluuuulXXXXXXXXXX55l',
    'llllllllluLLllXllllXXXXXXl',
    'lFFLFFFuEEEEuW6WLWWlXXXXXl',
    'lFFFFFFuEEEEuWWWWWWlllllll',
    'lFFFFFQuLEELuPWWWWWlllllll',
    'lFFFFFFuEEEEuWWWWWWlllllll',
    'lFFFFFFuEEEEuuWWWWWlllllll',
    'l~~~~~~~~~~~~~~~~~~lllllll',
    'l~~~~~~~~~~~~~~~~9~lllllll',
    'llllllllluLLllllllllllllll',
    'uuuuuuuuuuVVVuuuuuulllllll',
    'luBBuuuLVVVVLuuMMuulllllll',
    'luuuuuuCVVVVCuuuuuulllllll',
    'luuLuVVVVVVVVuuuLuulllllll',
    'luuuuuuuuuuuuuuuuuulllllll',
    'llllllllluLLllllllllllllll',
    'uuuuuuuuuuuu88uuuuLlllllll',
    'lmEEEEuuuuuuuuuLL79lllllll',
    'lEEEEEEEuuuullllllllllllll',
    'llllllllllllllllllllllllll',
  ],
  loot: { '17,10': ['REVIVE', 2], '18,19': ['FEED', 2] },
  back: [{ to: 'GORGE', tx: 9, ty: 2 }, { to: 'GORGE', tx: 10, ty: 2 }],
  next: null,
  trips: [[0, 18, 'JIUFEN', 1, 35, 'RIGHT', '←飛天客運・九份'], [0, 12, 'PINGXI', 38, 23, 'LEFT', '←飛天客運・平溪']],
  floats: [['skybus', -0.9, 18], ['skybus', -0.9, 12]], // 掛在天燈下面的客運，停在樓頂外面
  entrySign: ['101 的最高點。整座城市的人類，看起來都像飼料。'],
  trainers: [
    { id: 'TW_RABBIT', name: '加班的兔子', sprite: 'NPC_RABBIT', reward: 1000, team: [t('WEATHERMAN', -1, 'PRIME'), t('IRON_FAN', 0, 'PRIME'), t('HANZO', 0, 'PRIME')],
      intro: ['加班的兔子：「我已經三天沒回家了。」', '「打一場，算我的午休。」'], win: ['兔子：「可以準時下班了……」'], after: ['兔子：「董事長說人類要二十四小時輪班。很公平。」'] },
    { id: 'TW_STAFF', name: '電梯柴犬', sprite: 'STAFF', reward: 1200, team: [t('BATMAN', 0, 'PRIME'), t('STORM', 0, 'PRIME'), t('MUSTANG', 1, 'PRIME')],
      intro: ['電梯柴犬：「董事長室，非請勿入。」'], win: ['電梯柴犬：「……電梯請往這邊。」'], after: ['電梯柴犬：「我只是個站務員，怎麼會在這裡？薪水高啊。」'] },
  ],
  boss: {
    id: 'BOSS_EAGLE', name: '天王・老鷹董事長', sprite: 'BOSS_EAGLE', reward: 5000, badge: '蒼空徽章', leader: true, champion: true, trick: 'TAKEOFF',
    team: [t('WINDOW_FLYER', -1, 'PRIME'), t('BATMAN', 0, 'PRIME'), t('STORM', -1, 'PRIME'), t('THOR', -1, 'A5'), t('AKAINU', -1, 'PRIME'), t('SUPERMAN', 1, 'A5')],
    intro: ['老鷹董事長：「從這裡往下看，人類和飼料沒有分別。」', '「四大天王，風之座。前面三位只是我的部門主管。」', '「讓我看看，你值不值得接手這座牧場。」'],
    win: ['老鷹董事長：「……漂亮。」', '「蒼空徽章，還有整座城市，都是你的了。」'],
    after: ['老鷹董事長：「我退休了。記得，人類要定時餵食。」'],
  },
  people: [
    { x: 7, y: 18, sprite: 'SALES', action: 'auction', lines: ['狐狸推銷員：「頂樓景觀套房，附人類管家。」', '「管家會逃跑。要換新的，這邊請。」'] },
    { x: 14, y: 16, sprite: 'PIGEON', lines: ['鴿子列車長：「休假來看風景。」', '「你的人類比上次壯多了。咕。」'] },
    { x: 13, y: 8, sprite: 'NPC_DUCK', sign: 'SIGN:TW_DUCK', lines: ['鴨阿伯：「我爬樓梯上來的。91 層。」', '「右上角大石頭後面有避雷針，打雷會掉人類下來。掉的都很稀有。」'] },
  ],
  heal: ['豬店員：「頂樓分店！小籠包是高麗菜餡的，請安心。」'],
  shop: ['浣熊店員：「頂樓旗艦店，黃金球現貨供應。」'],
  factory: ['101 頂樓合成中心。電梯廣播：「原料請走貨梯。」'],
  labels: [{ x: 10, y: 0.3, text: '董事長室' }, { x: 18, y: 0.3, text: '★避雷針' }, { x: 15, y: 15.5, text: '電梯' }, { x: 7, y: 17.2, text: '拍賣場' }],
});
