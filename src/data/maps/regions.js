// 四大天王的四張地圖：士林夜市（火）→ 高雄港（水）→ 太魯閣峽谷（土）→ 台北101樓頂（風）。
// 每張地圖的走法：下方入口 → 打贏第一個訓練家 → 便當店、超商 → 打贏第二個訓練家 → 天王。
// 四種屬性的遇敵區散在各層，中間那層是這張地圖的主屬性；每張地圖藏一個「特殊地點」，有別處沒有的人類。
import { spots } from '../areas.js';

// 打贏天王，牠讓開之後才能走到最上面的出口，前往下一張地圖。
const t = (species, level, gradeId = 'CHOICE') => ({ species, level, gradeId });

/** 把一張地圖的共同部分（傳送點、訓練家、天王、店面、路人）組起來 */
function region({ id, name, look, base, rows, back, next, trainers, boss, people, heal, shop, entrySign, labels = [] }) {
  const trainerNpc = (tr, x, y) => ({ x, y, sprite: tr.sprite, sit: { x: x - 1, y: y - 1 }, trainer: tr });
  return {
    name, rows, look, base: { '': base },
    encounters: spots(id),
    warps: [
      { x: 9, y: 18, ...back[0], dir: back[0].dir ?? 'DOWN' },
      { x: 10, y: 18, ...back[1], dir: back[1].dir ?? 'DOWN' },
      ...(next ? [
        { x: 9, y: 1, to: next, tx: 9, ty: 17, dir: 'UP' },
        { x: 10, y: 1, to: next, tx: 10, ty: 17, dir: 'UP' },
      ] : []),
    ],
    npcs: [
      trainerNpc(trainers[0], 9, 15),
      trainerNpc(trainers[1], 9, 9),
      trainerNpc(boss, 9, 3),
      ...people,
    ],
    signs: [
      ...[2, 3].map((x) => ({ x, y: 11, heal: true, lines: heal })),
      ...[15, 16].map((x) => ({ x, y: 11, shop: true, lines: shop })),
      ...(next ? [] : [9, 10].map((x) => ({ x, y: 1, lines: entrySign }))),
    ],
    labels: [{ x: 2.5, y: 11.1, text: '便當' }, { x: 15.5, y: 11.1, text: '超商' }, ...labels],
  };
}

export const NIGHT_MARKET = region({
  id: 'NIGHT_MARKET', name: '士林夜市', base: 'a', look: { W: 'pool', F: 'grate', E: 'rubble', V: 'meadow', X: 'firecracker', 5: 'burner' },
  rows: [
    'zzzzzzzzzzzzzzzzzzzz',
    'z55XXXXzaeeazzzzzzzz',
    'z55XXXXzaaaazzzzzzzz',
    'zzzzzXzzzazzzzzzzzzz',
    'zaaZaXaaaaaaaaaaZaaz',
    'zaVVVVVaaaaaaEEEEEaz',
    'zaVVV4VaaZZaaEEEENaz',
    'zaVVVVVaaaaaaEEEEEaz',
    'zaaaaaaaaaaaaaaaaaaz',
    'zzzzzzzzzazzzzzzzzzz',
    'zaaaaaaaaaaaaaaaaaaz',
    'zaBBaaaaFFFFaaaMMaaz',
    'zaaaaaadFFFFdaaaaaaz',
    'zaaZaaaFFFFFFaaaZaaz',
    'zaaaaaaaaaaaaaaaaaaz',
    'zzzzzzzzzazzzzzzzzzz',
    'zaWWWWaaaaaaaaaaaaaz',
    'zPWWWWaaaaaaaaaaZaaz',
    'zzzzzzzzaeeazzzzzzzz',
    'zzzzzzzzzzzzzzzzzzzz',
  ],
  back: [{ to: 'TRAIN_GYM', tx: 19, ty: 2, dir: 'LEFT' }, { to: 'TRAIN_GYM', tx: 19, ty: 2, dir: 'LEFT' }],
  next: 'HARBOR',
  trainers: [
    { id: 'NM_CAT', name: '打彈珠的野貓', sprite: 'NPC_STUDENT', reward: 350, team: [t('CHEF', 15), t('ANGLER', 15), t('CHEN_PINGWEI', 16)],
      intro: ['打彈珠的野貓：「這台彈珠台我包了三個小時！」', '「想過去？先陪我玩一場人類的！」'], win: ['打彈珠的野貓：「安慰獎也好……」'], after: ['打彈珠的野貓：「夜市的人類最肥了，都是雞排餵的。」'] },
    { id: 'NM_DUCK', name: '撈金魚的鴨阿伯', sprite: 'NPC_DUCK', reward: 400, team: [t('TANG_KI', 17), t('TONGSHEN', 17), t('ACE', 18, 'PRIME')],
      intro: ['撈金魚的鴨阿伯：「少年仔，紙網破了要加錢。」', '「打贏我，裡面那攤隨便你逛。」'], win: ['鴨阿伯：「我的紙網破了……」'], after: ['鴨阿伯：「老闆在裡面，那隻黑熊脾氣很差。」'] },
  ],
  boss: {
    id: 'BOSS_BEAR', name: '天王・黑熊夜市老闆', sprite: 'BOSS_BEAR', reward: 1500, badge: '火焰徽章', leader: true,
    team: [t('CHEF', 19, 'PRIME'), t('RAMSAY', 19), t('RENGOKU', 19, 'PRIME'), t('AKAINU', 20, 'PRIME')],
    intro: ['黑熊老闆：「整條夜市的鐵板都是我的。」', '「四大天王，火之座。以前人類叫我保育類，現在換我保育他們。」', '「來，看是你的火大，還是我的火大！」'],
    win: ['黑熊老闆：「熄火了……收攤收攤。」', '「火焰徽章拿去。港口那隻企鵝很冷，多穿一點。」'],
    after: ['黑熊老闆：「最近改賣地瓜球。人類圓圓的，看了很有靈感。」'],
  },
  people: [
    { x: 7, y: 16, sprite: 'NPC_RABBIT', lines: ['兔子上班族：「下班就是要來一杯珍奶。」', '「……我養的人類也要下班？他沒有班。」'] },
    { x: 14, y: 14, sprite: 'NPC_FROG', lines: ['青蛙外送員：「這單是三份雞排加一個人類用的鐵籠。」', '「地址寫養殖場，是你叫的嗎？」'] },
    { x: 12, y: 8, sprite: 'NPC_TURTLE', lines: ['烏龜阿嬤：「左上角廟口香火很旺，有在起乩的，也有在要飯的。」', '「那兩種只有廟口才有。打到快倒再丟球，不要打昏喔。」'] },
  ],
  heal: ['攤販阿姨：「滷肉飯好了！今天的滷肉……是素的。」'],
  shop: ['浣熊店員：「夜市分店開幕！打天王前先補貨喔。」'],
  labels: [{ x: 1.5, y: 0.3, text: '★廟口' }],
});

export const HARBOR = region({
  id: 'HARBOR', name: '高雄港', base: 'j', look: { W: 'stream', F: 'char', E: 'rubble', V: 'vent', X: 'ice', 5: 'freezer' },
  rows: [
    'yyyyyyyyyyyyyyyyyyyyyyyyyyy',
    'yyyyyyyyjeejyyyyyyyyyyyyyyy',
    'yyyyyyyyjjjjyyyyyyyyyyyyyyy',
    'YYYYYYyyyjyyyYYYYYYyyyyyyyy',
    'yjjjjjjjjjjjjjjjjjjyyyyyyyy',
    'yjFFFFjjYYYYjjEEEEjyyyyyyyy',
    'yjFFFFQjjjjjjNEEEEjyyyyyyyy',
    'yjFFFFjjYYYYjjEEEEjyyyyyyyy',
    'yjjjjjjjjjjjjjjjjjjyyyyyyyy',
    'yyyyyyyyyjyyyyyyyyyyyyyyyyy',
    'yjjjjjjjjjjjjjjjjjjyyyXXXXy',
    'yjBBjjYjWWWWjYjMMjjyyyXXXXy',
    'yjjjjjYjWWWWjYjjjjjjjjXX55y',
    'yjjjjjjWWWWWWjjjjjjyyyXX55y',
    'yjYYjjjjjjjjjjjjYYjyyyyyyyy',
    'yyyyyyyyyjyyyyyyyyyyyyyyyyy',
    'yjVVVVjjjjjjjjjjjjjyyyyyyyy',
    'yCVVVVjjjjjjjjjYYYjyyyyyyyy',
    'yyyyyyyyjeejyyyyyyyyyyyyyyy',
    'yyyyyyyyyyyyyyyyyyyyyyyyyyy',
  ],
  back: [{ to: 'NIGHT_MARKET', tx: 9, ty: 2 }, { to: 'NIGHT_MARKET', tx: 10, ty: 2 }],
  next: 'GORGE',
  trainers: [
    { id: 'HB_FROG', name: '搬貨的青蛙', sprite: 'NPC_FROG', reward: 550, team: [t('LIFEGUARD', 22), t('CHEN_CAIYOU', 22), t('BRUCE_LEE', 23)],
      intro: ['搬貨的青蛙：「這櫃是進口人類，不能亂碰！」'], win: ['搬貨的青蛙：「報關單……濕掉了。」'], after: ['搬貨的青蛙：「右邊碼頭走到底有個冷凍貨櫃，裡面的人類不怕冷。」', '「標籤寫的是『冷凍肉』。別的地方抓不到喔。」'] },
    { id: 'HB_TURTLE', name: '碼頭龜阿嬤', sprite: 'NPC_TURTLE', reward: 600, team: [t('RAFTING', 24), t('AQUAMAN', 24, 'PRIME'), t('KISAME', 25)],
      intro: ['龜阿嬤：「阿嬤在這裡曬魚乾六十年了。」', '「現在改曬別的。要不要看看？」'], win: ['龜阿嬤：「少年仔腳手真猛。」'], after: ['龜阿嬤：「船長就在前面，他怕熱。」'] },
  ],
  boss: {
    id: 'BOSS_PENGUIN', name: '天王・企鵝港口船長', sprite: 'BOSS_PENGUIN', reward: 2200, badge: '海潮徽章', leader: true,
    team: [t('ELSA', 26, 'PRIME'), t('KISAME', 26, 'PRIME'), t('AQUAMAN', 26, 'PRIME'), t('AOKIJI', 27, 'A5')],
    intro: ['企鵝船長：「這個港口每天進出三千個貨櫃。」', '「四大天王，水之座。人類以前把我關在水族館，隔著玻璃拍照。」', '「現在，換他們在魚缸裡游給我看。」'],
    win: ['企鵝船長：「退潮了啊……」', '「海潮徽章給你。山裡那隻山豬，不吃軟的。」'],
    after: ['企鵝船長：「下一班船載的是人類罐頭。開玩笑的……大概。」'],
  },
  people: [
    { x: 7, y: 16, sprite: 'SALES', lines: ['狐狸推銷員：「漁船保險、人類保險，通通有。」', '「人類逃跑險不理賠喔。」'] },
    { x: 14, y: 14, sprite: 'NPC_MONKEY', lines: ['猴子觀光客：「我來拍港邊夕陽。」', '「順便拍幾張關在籠子裡的人類，以前他們都這樣拍我。」'] },
    { x: 6, y: 8, sprite: 'STAFF', lines: ['柴犬站務員：「調來港口支援了。」', '「合成強化的時候，同一種人類當材料最划算。」'] },
  ],
  heal: ['豬店員：「虱目魚粥上桌！豬肉的部分，一樣沒有。」'],
  shop: ['浣熊店員：「港口免稅店！貨色比車站齊。」'],
  labels: [{ x: 24.5, y: 14.1, text: '★冷凍貨櫃' }],
});

export const GORGE = region({
  id: 'GORGE', name: '太魯閣峽谷', base: 'i', look: { W: 'stream', F: 'char', E: 'rubble', V: 'silvergrass', X: 'carving', 5: 'stonegate' },
  rows: [
    'tttttttttttttttttttttttttt',
    'ttttttttieeitttttttttttttt',
    'ttttttttiiiitttttttttttttt',
    'tttttttttitttttttttttttttt',
    'tiiiRiiiiiiiiiiRiiitt55XXt',
    'tWWWWWWiiiiiiFFFFFitt55XXt',
    'tiWWWWWiRiiRiFFFFQiiiXXXXt',
    'tWWWWWWiiiiiiFFFFFittXXXXt',
    'tiiiiiiiiiiiiiiiiiittttttt',
    'tttttttttitttttttttttttttt',
    'tiiiiiiiiiiiiiiiiiittttttt',
    'tiBBiiRiEEEEiRiMMiittttttt',
    'tiiiiiiiEEEEiiiiiiittttttt',
    'tiiiiiNEEEEEENiiiiittttttt',
    'tiiiiiiiiiiiiiiiiiittttttt',
    'tttttttttitttttttttttttttt',
    'tiVVVViiiiiiiiiiiiittttttt',
    'tiVVVViiiiiiiiiRRiittttttt',
    'ttttttttieeitttttttttttttt',
    'tttttttttttttttttttttttttt',
  ],
  back: [{ to: 'HARBOR', tx: 9, ty: 2 }, { to: 'HARBOR', tx: 10, ty: 2 }],
  next: 'TOWER101',
  trainers: [
    { id: 'GG_MONKEY', name: '搶背包的獼猴', sprite: 'NPC_MONKEY', reward: 750, team: [t('MASON', 29), t('GAARA', 29), t('BIAO_GE', 30, 'PRIME')],
      intro: ['搶背包的獼猴：「背包留下，人也留下！」'], win: ['獼猴：「吱……我只是想要裡面的香蕉。」'], after: ['獼猴：「人類以前叫我們不要搶。現在他們在籠子裡搶我的香蕉皮。」'] },
    { id: 'GG_RAT', name: '挖隧道的老鼠', sprite: 'RAT', reward: 800, team: [t('RYOTSU', 31), t('THE_ROCK', 31), t('HULK', 32)],
      intro: ['挖隧道的老鼠：「這條隧道我挖了三年！過路費！」'], win: ['老鼠：「隧道塌了，心也塌了。」'], after: ['老鼠：「工頭在上面，他一鎚下去山都會抖。」'] },
  ],
  boss: {
    id: 'BOSS_BOAR', name: '天王・山豬工頭', sprite: 'BOSS_BOAR', reward: 3000, badge: '磐石徽章', leader: true,
    team: [t('MASON', 33, 'PRIME'), t('GAARA', 33, 'PRIME'), t('THE_ROCK', 33, 'PRIME'), t('BULL_KING', 34, 'A5')],
    intro: ['山豬工頭：「安全帽戴好。這裡落石多，落人類更多。」', '「四大天王，土之座。我阿公被人類做成香腸，掛在老街上賣。」', '「今天就讓你看看，誰才是該被灌腸的那一邊。」'],
    win: ['山豬工頭：「停工……今天停工。」', '「磐石徽章拿好。最後那隻老鷹在101樓頂，看什麼都很小。」'],
    after: ['山豬工頭：「我在蓋新的養殖場，缺工人。你那裡有多的嗎？」'],
  },
  people: [
    { x: 7, y: 16, sprite: 'CAT_STAFF', lines: ['黑貓站務員：「公車一天兩班。錯過就跟人類一起露營。」'] },
    { x: 14, y: 14, sprite: 'NPC_RABBIT', lines: ['兔子登山客：「我看到野生人類在直播登山。」', '「沒訊號還在比讚，很好抓。」'] },
    { x: 13, y: 8, sprite: 'NPC_TURTLE', lines: ['烏龜阿嬤：「風屬性剋水、水剋火、火剋土、土剋風。」', '「阿嬤背了八十年，你背一次就好。右邊山洞有座古代石門，晚上會有人類走出來。」'] },
  ],
  heal: ['攤販阿姨：「小米酒配山菜便當。吃飽才有力氣抓人。」'],
  shop: ['浣熊店員：「山上的東西貴一點……沒有啦，一樣價錢。」'],
  labels: [{ x: 21.5, y: 3.3, text: '★古代石門' }],
});

export const TOWER101 = region({
  id: 'TOWER101', name: '台北101 樓頂', base: 'u', look: { W: 'puddle', F: 'char', E: 'soil', V: 'vent', X: 'storm', 5: 'rod' },
  rows: [
    'llllllllllllllllllll',
    'lllllllluuuulXXXX55l',
    'lllllllluuuulXXXX55l',
    'llllllllluLLllXlllll',
    'luuLuuuuuuuuuuXuLuul',
    'luFFFFFuuuuuuWWWWWul',
    'luFFFFQuLuuLuPWWWWul',
    'luFFFFFuuuuuuWWWWWul',
    'luuuuuuuuuuuuuuuuuul',
    'llllllllluLLllllllll',
    'luuuuuuuuuuuuuuuuuul',
    'luBBuuuLVVVVLuuMMuul',
    'luuuuuuCVVVVCuuuuuul',
    'luuLuuuVVVVVVuuuLuul',
    'luuuuuuuuuuuuuuuuuul',
    'llllllllluLLllllllll',
    'luEEEEuuuuuuuuuuuuul',
    'lmEEEEuuuuuuuuuLLuul',
    'lllllllluuuullllllll',
    'llllllllllllllllllll',
  ],
  back: [{ to: 'GORGE', tx: 9, ty: 2 }, { to: 'GORGE', tx: 10, ty: 2 }],
  next: null,
  entrySign: ['101 的最高點。整座城市的人類，看起來都像飼料。'],
  trainers: [
    { id: 'TW_RABBIT', name: '加班的兔子', sprite: 'NPC_RABBIT', reward: 1000, team: [t('WEATHERMAN', 36, 'PRIME'), t('IRON_FAN', 36, 'PRIME'), t('HANZO', 37, 'PRIME')],
      intro: ['加班的兔子：「我已經三天沒回家了。」', '「打一場，算我的午休。」'], win: ['兔子：「可以準時下班了……」'], after: ['兔子：「董事長說人類要二十四小時輪班。很公平。」'] },
    { id: 'TW_STAFF', name: '電梯柴犬', sprite: 'STAFF', reward: 1200, team: [t('BATMAN', 38, 'PRIME'), t('STORM', 38, 'PRIME'), t('MUSTANG', 39, 'PRIME')],
      intro: ['電梯柴犬：「董事長室，非請勿入。」'], win: ['電梯柴犬：「……電梯請往這邊。」'], after: ['電梯柴犬：「我只是個站務員，怎麼會在這裡？薪水高啊。」'] },
  ],
  boss: {
    id: 'BOSS_EAGLE', name: '天王・老鷹董事長', sprite: 'BOSS_EAGLE', reward: 5000, badge: '蒼空徽章', leader: true, champion: true,
    team: [t('BATMAN', 40, 'PRIME'), t('STORM', 40, 'PRIME'), t('ZHUGE', 41, 'A5'), t('AKAINU', 41, 'PRIME'), t('SUPERMAN', 42, 'A5')],
    intro: ['老鷹董事長：「從這裡往下看，人類和飼料沒有分別。」', '「四大天王，風之座。前面三位只是我的部門主管。」', '「讓我看看，你值不值得接手這座牧場。」'],
    win: ['老鷹董事長：「……漂亮。」', '「蒼空徽章，還有整座城市，都是你的了。」'],
    after: ['老鷹董事長：「我退休了。記得，人類要定時餵食。」'],
  },
  people: [
    { x: 7, y: 16, sprite: 'SALES', lines: ['狐狸推銷員：「頂樓景觀套房，附人類管家。」', '「管家會逃跑，需另外加購鐵鍊。」'] },
    { x: 14, y: 14, sprite: 'PIGEON', lines: ['鴿子列車長：「休假來看風景。」', '「你的人類比上次壯多了。咕。」'] },
    { x: 13, y: 8, sprite: 'NPC_DUCK', lines: ['鴨阿伯：「我爬樓梯上來的。91 層。」', '「右上角的避雷針，打雷的時候會掉人類下來。掉的都很稀有。」'] },
  ],
  heal: ['豬店員：「頂樓分店！小籠包是高麗菜餡的，請安心。」'],
  shop: ['浣熊店員：「頂樓旗艦店，黃金球現貨供應。」'],
  labels: [{ x: 10, y: 0.3, text: '董事長室' }, { x: 17, y: 0.3, text: '★避雷針' }],
});
