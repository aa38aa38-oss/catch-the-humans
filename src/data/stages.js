// 台灣旅行地圖和每一關的開頭劇情。
//
// NODES：旅行地圖（art/bg/TAIWAN.png，384×192）上的地點，照走訪順序。x、y 是圖上的位置；maps 是這個地點有哪些地圖；hint 是還沒去過時的提示。
//   side：景點大地圖（data/maps/trips.js），不在主線上，圖示畫小一點。
// LANDING：每張地圖的入口 [x, y, 面向]（飛天、測試室參觀都降落在這裡）。
// STAGES：第一次走進這張地圖時播的劇情。
//   boss：這一關的館主或天王（訓練家代號，已經打贏的舊存檔不重播）
//   ride：來這一關的交通工具，沿著 path 在旅行地圖上移動
//   pages：[圖, 文字, 站出來的角色]。文字最多兩行、一行 21 個字。角色 [代號, 腳底的 x, 放大幾倍]，# 開頭的是地圖物件
export const NODES = [
  { id: 'TPE', name: '台北車站', x: 92, y: 108, maps: ['TPE_PLAZA', 'TPE_HALL', 'TPE_PLATFORM'] },
  { id: 'RANCH', name: '人類養殖場', x: 150, y: 108, maps: ['RANCH'], hint: '在台北車站外廣場的右邊。' },
  { id: 'XIMEN', name: '西門町', x: 52, y: 92, maps: ['XIMEN'], side: true, hint: '在台北車站外廣場的左邊。' },
  { id: 'ZOO', name: '木柵動物園', x: 176, y: 92, maps: ['ZOO'], side: true, hint: '在西門町搭捷運就到。' },
  { id: 'TRAIN', name: '自強號', x: 200, y: 143, maps: ['TRAIN_GYM'], hint: '停在台北車站的地下月台。' },
  { id: 'NIGHT', name: '士林夜市', x: 72, y: 68, maps: ['NIGHT_MARKET'], hint: '打贏鴿子列車長才到得了。' },
  { id: 'YANGMING', name: '陽明山・北投', x: 88, y: 36, maps: ['YANGMING'], side: true, hint: '在士林夜市入口的右邊。' },
  { id: 'PALACE', name: '故宮博物院', x: 108, y: 50, maps: ['PALACE'], side: true, hint: '在士林夜市便當店的左邊。' },
  { id: 'HARBOR', name: '高雄港', x: 292, y: 154, maps: ['HARBOR'], hint: '打倒夜市的黑熊才到得了。' },
  { id: 'LOTUS', name: '蓮池潭', x: 240, y: 124, maps: ['LOTUS'], side: true, hint: '在高雄港入口的右邊。' },
  { id: 'KENTING', name: '墾丁', x: 346, y: 112, maps: ['KENTING'], side: true, hint: '在高雄港便當店的左邊。' },
  { id: 'GORGE', name: '太魯閣', x: 204, y: 54, maps: ['GORGE'], hint: '打倒港口的企鵝才到得了。' },
  { id: 'QIXING', name: '七星潭', x: 246, y: 50, maps: ['QIXING'], side: true, hint: '在太魯閣入口的左邊。' },
  { id: 'ALISHAN', name: '阿里山', x: 284, y: 92, maps: ['ALISHAN'], side: true, hint: '在太魯閣便當店的左邊。' },
  { id: 'TOWER', name: '台北101', x: 130, y: 72, maps: ['TOWER101'], hint: '打倒峽谷的山豬才到得了。' },
  { id: 'JIUFEN', name: '九份', x: 154, y: 37, maps: ['JIUFEN'], side: true, hint: '從101 樓頂入口搭飛天客運。' },
  { id: 'PINGXI', name: '平溪・十分', x: 164, y: 60, maps: ['PINGXI'], side: true, hint: '從101 樓頂便當店旁搭客運。' },
];

export const LANDING = {
  TPE_PLAZA: [9, 9, 'UP'], TPE_HALL: [8, 11, 'UP'], TPE_PLATFORM: [1, 4, 'RIGHT'], RANCH: [1, 7, 'RIGHT'], TRAIN_GYM: [1, 2, 'RIGHT'],
  NIGHT_MARKET: [9, 17, 'UP'], HARBOR: [9, 19, 'UP'], GORGE: [9, 19, 'UP'], TOWER101: [9, 19, 'UP'],
  XIMEN: [38, 14, 'LEFT'], ZOO: [5, 27, 'RIGHT'], YANGMING: [1, 25, 'RIGHT'], PALACE: [38, 26, 'LEFT'], LOTUS: [1, 20, 'RIGHT'],
  KENTING: [38, 7, 'LEFT'], QIXING: [1, 7, 'RIGHT'], ALISHAN: [38, 24, 'LEFT'], JIUFEN: [1, 35, 'RIGHT'], PINGXI: [38, 23, 'LEFT'],
};

export const STAGES = {
  TRAIN_GYM: {
    boss: 'TRAIN_LEADER',
    pages: [
      ['STAGE_TRAIN', '月台上排滿了上班族。鴿子列車長\n拿著剪票鉗，一個一個打上耳標。'],
      ['STAGE_TRAIN', '「補票的站左邊，上桌的站右邊。」\n人類很守秩序，沒有人問右邊是哪裡。'],
      ['TRAIN_GYM', '打贏車上這三隻，就能拿到列車徽章，\n搭著自強號前往四大天王的地盤。', [['RAT', 150, 2], ['RAT', 214, 2], ['PIGEON', 306, 3.6]]],
    ],
  },
  NIGHT_MARKET: {
    boss: 'BOSS_BEAR',
    ride: { by: 'train', path: [[200, 143], [160, 132], [128, 124], [92, 108], [74, 92], [72, 70]], line: '自強號開了，整車的人類都在發抖。\n下一站：士林夜市。' },
    pages: [
      ['STAGE_NIGHT', '士林夜市。以前這裡賣雞排、賣烤羊。\n攤子都還在，只是老闆和食材對調了。'],
      ['STAGE_NIGHT', '撈人類一次五十，撈破了不退錢。\n整條街都歸「火之座」黑熊老闆管。'],
      ['NIGHT_MARKET', '黑熊用火屬性，帶水屬性去澆熄他。\n他在夜市最裡面，路上有兩隻動物擋著。', [['BOSS_BEAR', 306, 3.8]]],
      ['NIGHT_MARKET', '一進夜市，右手邊就有合成工廠。\n人類不夠強，不用再跑回養殖場了。', [['#factory', 306, 2.2]]],
    ],
  },
  HARBOR: {
    boss: 'BOSS_PENGUIN',
    ride: { by: 'truck', path: [[72, 70], [92, 108], [150, 126], [204, 140], [250, 146], [292, 154]], line: '黑熊要去港口補貨，餐車順路載你一程。\n下一站：高雄港。' },
    pages: [
      ['STAGE_HARBOR', '高雄港。水族館照常營業，\n只是玻璃裡面和外面的，交換了位置。'],
      ['STAGE_HARBOR', '「十點開始表演，跳不好的沒有魚吃。」\n這裡歸「水之座」企鵝船長管。'],
      ['HARBOR', '企鵝用水屬性，帶風屬性去吹翻他。\n他的船在對岸，得騎著人類游過去。', [['BOSS_PENGUIN', 306, 3.8]]],
      ['HARBOR', '碼頭旁邊有合成工廠。聽說外海上，\n還漂著一個沒人領的寶箱。', [['#factory', 306, 2.2], ['#chest', 216, 1.6]]],
    ],
  },
  GORGE: {
    boss: 'BOSS_BOAR',
    ride: { by: 'ship', path: [[292, 160], [322, 172], [372, 138], [366, 92], [312, 46], [250, 22], [210, 34]], line: '企鵝的貨船繞過台灣尾巴，開往東岸。\n下一站：太魯閣。' },
    pages: [
      ['STAGE_GORGE', '太魯閣。以前牛在這裡拖石頭開路，\n拖不動的那天，就變成牛肉麵。'],
      ['STAGE_GORGE', '現在換登山客來拖，一樣沒有午休。\n工頭是「土之座」的山豬。'],
      ['GORGE', '山豬用土屬性，帶火屬性去烤他。\n溪水、石頭、小樹，人類的用處很多。', [['BOSS_BOAR', 306, 3.8]]],
      ['GORGE', '隧道口有合成工廠。右邊的山洞裡，\n有座晚上會走出人類的古代石門。', [['#factory', 306, 2.2]]],
    ],
  },
  TOWER101: {
    boss: 'BOSS_EAGLE',
    ride: { by: 'lantern', path: [[204, 62], [186, 57], [156, 56], [131, 66]], line: '山路斷了。{animal}點起天燈，直接飛。\n最後一站：台北 101。' },
    pages: [
      ['STAGE_TOWER', '台北 101。以前關雞的格子，\n一格一格，現在都坐著上班族。'],
      ['STAGE_TOWER', '一天要下兩份報告。下不出來的，\n關燈三天再說。這招是跟人類學的。'],
      ['TOWER101', '「風之座」老鷹董事長，四大天王之首。\n他用風屬性，帶土屬性去壓扁他。', [['BOSS_EAGLE', 306, 3.8]]],
      ['TOWER101', '最後一間合成工廠就在電梯旁。\n把隊伍養好，牧場之王只差這一步。', [['#factory', 306, 2.2]]],
    ],
  },
};

/** 這張地圖屬於哪個地點 */
export const nodeOf = (map) => NODES.find((n) => n.maps.includes(map));

const WAY = { LEFT: [-1, 0], RIGHT: [1, 0], UP: [0, -1], DOWN: [0, 1] };
/** 旅行地圖上按方向鍵：從第 i 個地點跳到那個方向最近的地點；那邊沒有就留在原地 */
export function nextNode(i, key) {
  const [dx, dy] = WAY[key], a = NODES[i];
  let best = null;
  NODES.forEach((b, j) => {
    const d = Math.hypot(b.x - a.x, b.y - a.y), c = ((b.x - a.x) * dx + (b.y - a.y) * dy) / d;
    if (j !== i && c > 0.35 && (!best || d / c < best.s)) best = { j, s: d / c };
  });
  return best?.j ?? i;
}
