// 野生人類的出沒地點。跟寶可夢一樣，走在哪種地形就遇到哪種屬性：
//   W 水邊 → 水、F 火邊 → 火、E 土堆 → 土、V 風口 → 風
//   X 特殊地點 → 有「只有這裡才有」的人類（圖鑑會標 ★）。這些人類不要再放進別的地點。
//   ~ 游泳的時候 → 水（只有港口之後的三張地圖有）
// 後面十個是景點大地圖（maps/trips.js）：普通地形放那一關已經看過的人類；特殊地點沒有限定人類，只藏一種進化後的人類，
//   那一種在這裡比較容易遇到（看板和路人會暗示是誰）。限定人類還是只住原本的特殊地點。
// 一行：格子代號: [地點名稱, { 人類代號: 出現權重 }]，數字越大越常出現。每到一張新地圖都有沒看過的人類，配方也跟著一張一張開放。
// 特殊地點的第三項是藏在那裡的兩三種「進化後的人類」：平常要用合成的（data/recipes.js），在那裡偶爾會遇到。
//   每一種只住一個特殊地點，普通地形不放，不然就沒有人要合成了。
// 野生人類的等級跟著玩家的隊伍走，每個地方都一樣；特殊地點的會強一點。規則見 src/levels.js。
const PLACES = {
  TPE_PLAZA: { name: '車站外廣場',
    W: ['噴水池', { FIREFIGHTER: 3, ANGLER: 3, LIFEGUARD: 2 }],
    F: ['烤肉區', { ACE: 3, ASH: 3, CHEF: 3 }],
    E: ['工地', { MASON: 3, COLONEL: 3, MINER: 3 }],
    V: ['草皮', { DANCING_UNCLE: 3, WEATHERMAN: 3, MOUNTAIN_MONKEY: 2, FRESH: 1 }],
    X: ['馬路天坑', { ASTRONAUT: 4, RONALD: 4, MINER: 1, ACE: 1, DANCING_UNCLE: 1 }, ['THE_ROCK', 'RENGOKU', 'HANZO']] },
  TPE_HALL: { name: '車站大廳',
    W: ['漏水區', { RAFTING: 4, FIREFIGHTER: 2, LIFEGUARD: 2 }],
    F: ['便當廚房', { CHEN_PINGWEI: 3, CHEF: 3, ACE: 2, ASH: 1 }],
    E: ['施工區', { BIAO_GE: 4, COLONEL: 2, MASON: 2 }],
    V: ['冷氣口', { IRON_FAN: 4, MOUNTAIN_MONKEY: 3, WEATHERMAN: 1 }],
    X: ['棋盤格', { RYOTSU: 5, BIAO_GE: 1, IRON_FAN: 1, CHEN_PINGWEI: 1 }, ['OLD_MAGE', 'RAMSAY']] },
  TPE_PLATFORM: { name: '地下月台',
    W: ['積水區', { RAFTING: 3, FIREFIGHTER: 2, ANGLER: 2 }],
    F: ['冒煙區', { GLADIATOR: 4, CHEN_PINGWEI: 2, ASH: 2 }],
    E: ['崩塌處', { BIAO_GE: 3, MINER: 3, MASON: 2 }],
    V: ['隧道風口', { STORM: 4, IRON_FAN: 2, MOUNTAIN_MONKEY: 2, FRESH: 1 }],
    X: ['最後一根柱子', { RETAKE_WITCH: 4, BATMAN: 4, GLADIATOR: 1, STORM: 1, BIAO_GE: 1 }, ['MUSTANG', 'BULL_KING', 'BRUCE_LEE']] },
  NIGHT_MARKET: { name: '士林夜市',
    F: ['熱炒區', { TONGSHEN: 4, CHEF: 3, CHEN_PINGWEI: 2, GLADIATOR: 2, ACE: 2 }],
    W: ['撈金魚池', { CHEN_CAIYOU: 4, ANGLER: 3, LIFEGUARD: 1 }],
    E: ['拆除工地', { COLONEL: 3, BIAO_GE: 3, MASON: 2 }],
    V: ['風車攤', { DANCING_UNCLE: 3, MOUNTAIN_MONKEY: 3, IRON_FAN: 2 }],
    X: ['廟口', { TANG_KI: 4, BEGGAR_CHIEF: 4, TONGSHEN: 1, CHEN_CAIYOU: 1, COLONEL: 1 }, ['HUO_YUANJIA', 'AKAINU', 'AMAZON']] },
  HARBOR: { name: '高雄港',
    W: ['淺灘', { KISAME: 4, RAFTING: 3, CHEN_CAIYOU: 2, ANGLER: 2, LIFEGUARD: 2 }],
    F: ['火桶邊', { CHEN_PINGWEI: 3, GLADIATOR: 3, TONGSHEN: 2 }],
    E: ['碎石堤', { MASON: 3, MINER: 3, COLONEL: 2 }],
    V: ['通風口', { STORM: 3, MOUNTAIN_MONKEY: 3, WEATHERMAN: 2 }],
    X: ['冷凍貨櫃', { SANTA: 5, KISAME: 2, STORM: 1, CHEN_CAIYOU: 1 }, ['ELSA', 'AQUAMAN', 'AOKIJI']],
    '~': ['外海', { KISAME: 4, RAFTING: 3, LIFEGUARD: 1 }] },
  GORGE: { name: '太魯閣',
    E: ['落石區', { THING: 4, MASON: 3, BIAO_GE: 3, MINER: 3 }],
    W: ['溪流', { RAFTING: 3, ANGLER: 3, FIREFIGHTER: 2 }],
    F: ['營火邊', { GLADIATOR: 3, ASH: 3, CHEF: 2 }],
    V: ['芒草原', { DANCING_UNCLE: 3, WEATHERMAN: 3, STORM: 2 }],
    X: ['古代石門', { GAARA: 5, THING: 1, MINER: 1, GLADIATOR: 1 }, ['PHARAOH', 'SPARTAN', 'HULK']],
    '~': ['立霧溪', { RAFTING: 4, KISAME: 2, ANGLER: 2 }] },
  TOWER101: { name: '101 樓頂',
    V: ['強風口', { STORM: 3, WEATHERMAN: 3, IRON_FAN: 2, MOUNTAIN_MONKEY: 2 }],
    F: ['烤肉區', { GLADIATOR: 3, TONGSHEN: 3, CHEF: 2, ACE: 2 }],
    W: ['水塔下', { FIREFIGHTER: 3, CHEN_CAIYOU: 3, KISAME: 2 }],
    E: ['空中菜園', { THING: 3, BIAO_GE: 3, MINER: 2 }],
    X: ['避雷針', { WINDOW_FLYER: 5, STORM: 1, THING: 1, GLADIATOR: 1 }, ['THOR', 'CHANGE', 'SUPERMAN']],
    '~': ['無邊際泳池', { LIFEGUARD: 4, KISAME: 3, CHEN_CAIYOU: 1 }] },
  // ── 景點大地圖 ──
  XIMEN: { name: '西門町',
    W: ['廣場噴水池', { RAFTING: 3, LIFEGUARD: 3, FIREFIGHTER: 2 }],
    F: ['炸物攤', { CHEF: 4, ACE: 3, ASH: 2 }],
    E: ['挖開的馬路', { MASON: 4, COLONEL: 3, MINER: 2 }],
    V: ['街角小公園', { STORM: 3, MOUNTAIN_MONKEY: 3, IRON_FAN: 2 }],
    X: ['塗鴉巷', { STORM: 3, MOUNTAIN_MONKEY: 2, ACE: 2, RAFTING: 1, COLONEL: 1 }, ['HANZO']] },
  ZOO: { name: '木柵動物園',
    W: ['水鳥池', { LIFEGUARD: 4, RAFTING: 2, ANGLER: 2, FIREFIGHTER: 1 }],
    F: ['烤肉區', { ASH: 3, CHEF: 3, ACE: 2 }],
    E: ['翻土區', { BIAO_GE: 4, MINER: 3, MASON: 1 }],
    V: ['野餐草地', { DANCING_UNCLE: 4, WEATHERMAN: 3, IRON_FAN: 1 }],
    X: ['熱帶雨林館', { MOUNTAIN_MONKEY: 3, DANCING_UNCLE: 2, BIAO_GE: 2, RAFTING: 2, ANGLER: 1 }, ['AMAZON']] },
  YANGMING: { name: '陽明山',
    W: ['溫泉溪', { RAFTING: 3, FIREFIGHTER: 3, CHEN_CAIYOU: 2 }],
    F: ['小油坑', { CHEN_PINGWEI: 4, GLADIATOR: 2, ACE: 2 }],
    E: ['火山岩地', { MINER: 4, MASON: 2, BIAO_GE: 2 }],
    V: ['擎天崗', { WEATHERMAN: 3, DANCING_UNCLE: 3, IRON_FAN: 3 }],
    X: ['地熱谷', { CHEN_PINGWEI: 3, RAFTING: 2, FIREFIGHTER: 2, TONGSHEN: 2, MINER: 1 }, ['AKAINU']] },
  PALACE: { name: '故宮',
    W: ['至善園水池', { ANGLER: 4, LIFEGUARD: 2, CHEN_CAIYOU: 2 }],
    F: ['香腸攤', { TONGSHEN: 3, CHEF: 3, ASH: 2 }],
    E: ['考古坑', { MINER: 3, COLONEL: 3, BIAO_GE: 2 }],
    V: ['前庭草皮', { IRON_FAN: 4, DANCING_UNCLE: 2, WEATHERMAN: 2 }],
    X: ['山洞庫房', { GLADIATOR: 3, IRON_FAN: 3, COLONEL: 2, CHEN_PINGWEI: 2, MASON: 1 }, ['PHARAOH']] },
  LOTUS: { name: '蓮池潭',
    W: ['荷花池', { ANGLER: 3, KISAME: 3, RAFTING: 2 }],
    F: ['廟口小吃', { CHEF: 3, ACE: 3, TONGSHEN: 2 }],
    E: ['左營舊城', { MASON: 4, BIAO_GE: 3, MINER: 1 }],
    V: ['湖邊草地', { MOUNTAIN_MONKEY: 3, DANCING_UNCLE: 3, STORM: 2 }],
    X: ['龍虎塔', { ACE: 3, IRON_FAN: 2, ANGLER: 2, COLONEL: 2, GLADIATOR: 1 }, ['BRUCE_LEE']],
    '~': ['湖中心', { KISAME: 3, RAFTING: 3, ANGLER: 2 }] },
  KENTING: { name: '墾丁',
    W: ['衝浪區', { LIFEGUARD: 4, RAFTING: 3, KISAME: 2 }],
    F: ['沙灘營火', { ACE: 3, ASH: 3, GLADIATOR: 2 }],
    E: ['風吹砂', { MINER: 3, COLONEL: 3, MASON: 2 }],
    V: ['鵝鑾鼻草原', { STORM: 4, DANCING_UNCLE: 3, WEATHERMAN: 1 }],
    X: ['海生館', { LIFEGUARD: 3, KISAME: 3, CHEN_CAIYOU: 2, ANGLER: 2 }, ['AQUAMAN']],
    '~': ['南灣外海', { LIFEGUARD: 3, KISAME: 3, RAFTING: 2 }] },
  QIXING: { name: '七星潭',
    W: ['礫石浪邊', { RAFTING: 3, ANGLER: 3, KISAME: 2 }],
    F: ['烤魚寮', { GLADIATOR: 3, CHEN_PINGWEI: 3, CHEF: 2 }],
    E: ['海蝕岩堆', { THING: 4, MINER: 2, MASON: 2 }],
    V: ['海邊芒草', { WEATHERMAN: 3, STORM: 3, IRON_FAN: 2 }],
    X: ['石雕公園', { THING: 3, MASON: 3, GLADIATOR: 2, STORM: 1, COLONEL: 1 }, ['THE_ROCK']],
    '~': ['太平洋', { KISAME: 4, LIFEGUARD: 2, RAFTING: 2 }] },
  ALISHAN: { name: '阿里山',
    W: ['姊妹潭', { ANGLER: 3, RAFTING: 3, FIREFIGHTER: 2 }],
    F: ['山中營火', { ASH: 3, GLADIATOR: 2, CHEF: 2, TONGSHEN: 1 }],
    E: ['樹根泥地', { BIAO_GE: 4, THING: 3, MINER: 2 }],
    V: ['雲海草原', { WEATHERMAN: 4, IRON_FAN: 2, STORM: 2 }],
    X: ['神木', { THING: 3, DANCING_UNCLE: 2, WEATHERMAN: 2, BIAO_GE: 2, FIREFIGHTER: 1 }, ['CHANGE']] },
  JIUFEN: { name: '九份',
    W: ['黃金瀑布', { CHEN_CAIYOU: 3, FIREFIGHTER: 3, RAFTING: 2 }],
    F: ['老街小吃', { CHEF: 3, TONGSHEN: 3, CHEN_PINGWEI: 2 }],
    E: ['挖礦坡地', { MINER: 5, THING: 2, MASON: 2 }],
    V: ['山腰芒草', { DANCING_UNCLE: 3, MOUNTAIN_MONKEY: 3, IRON_FAN: 2 }],
    X: ['金礦坑', { MINER: 3, CHEN_PINGWEI: 2, THING: 2, GLADIATOR: 2, STORM: 1 }, ['OLD_MAGE']] },
  PINGXI: { name: '平溪',
    W: ['十分瀑布', { RAFTING: 3, ANGLER: 3, LIFEGUARD: 2 }],
    F: ['河邊營火', { ACE: 4, ASH: 3, GLADIATOR: 1 }],
    E: ['運煤場', { MINER: 4, COLONEL: 2, THING: 2 }],
    V: ['芒草坡', { DANCING_UNCLE: 4, WEATHERMAN: 2, MOUNTAIN_MONKEY: 2 }],
    X: ['天燈廣場', { DANCING_UNCLE: 3, ACE: 3, WEATHERMAN: 2, ASH: 2, IRON_FAN: 1 }, ['THOR']] },
};

const SPOT_ELEMENT = { W: 'WATER', F: 'FIRE', E: 'EARTH', V: 'WIND', X: null, '~': 'WATER' };

/** 地區代號（地圖_格子）→ { map, name, place, spot, tile, element, special, encounters, rare 偶爾出現的進化後人類 } */
export const AREAS = {};
for (const [id, { name, ...tiles }] of Object.entries(PLACES)) {
  for (const [tile, [spot, list, rare = []]] of Object.entries(tiles)) {
    AREAS[`${id}_${tile}`] = {
      map: id, name: `${name}・${spot}`, place: name, spot, tile, element: SPOT_ELEMENT[tile], special: tile === 'X',
      encounters: Object.entries(list).map(([species, weight]) => ({ species, weight })), rare,
    };
  }
}

/** 地圖用：每一種格子對應哪個地區 */
export const spots = (id) => Object.fromEntries(Object.keys(SPOT_ELEMENT).filter((t) => PLACES[id][t]).map((t) => [t, `${id}_${t}`]));

/** 這種人類會在哪些地區出現（圖鑑用） */
export const habitatsOf = (species) => Object.values(AREAS).filter((a) => a.rare?.includes(species) || a.encounters.some((e) => e.species === species));
/** 地區限定：只有一個特殊地點才有，而且在那裡很常見（進化後的人類不算，牠們要用合成的） */
export const isLocal = (species) => {
  const list = habitatsOf(species);
  return list.length === 1 && list[0].special && !list[0].rare.includes(species);
};
