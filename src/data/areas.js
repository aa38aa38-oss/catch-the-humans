// 野生人類的出沒地點。跟寶可夢一樣，走在哪種地形就遇到哪種屬性：
//   W 水邊 → 水、F 火邊 → 火、E 土堆 → 土、V 風口 → 風
//   X 特殊地點 → 有「只有這裡才有」的人類（圖鑑會標 ★）。這些人類不要再放進別的地點。
//   ~ 游泳的時候 → 水（只有港口之後的三張地圖有）
// 一行：格子代號: [地點名稱, { 人類代號: 出現權重 }]，數字越大越常出現。每到一張新地圖都有沒看過的人類，配方也跟著一張一張開放。
// 特殊地點的第三項是藏在那裡的三種「進化後的人類」：平常要用合成的（data/recipes.js），在那裡偶爾會遇到。
//   每一種只住一個特殊地點，普通地形不放，不然就沒有人要合成了。
// 野生人類的等級跟著玩家的隊伍走，每個地方都一樣；特殊地點的會強一點。規則見 src/levels.js。
const PLACES = {
  TPE_PLAZA: { name: '車站外廣場',
    W: ['噴水池', { FIREFIGHTER: 3, ANGLER: 3, LIFEGUARD: 2 }],
    F: ['烤肉區', { ACE: 3, ASH: 3, CHEF: 3 }],
    E: ['工地', { MASON: 3, COLONEL: 3, MINER: 3 }],
    V: ['草皮', { DANCING_UNCLE: 3, WEATHERMAN: 3, MOUNTAIN_MONKEY: 2 }],
    X: ['馬路天坑', { ASTRONAUT: 4, RONALD: 4, MINER: 1, ACE: 1, DANCING_UNCLE: 1 }, ['THE_ROCK', 'RENGOKU', 'HANZO']] },
  TPE_HALL: { name: '車站大廳',
    W: ['漏水區', { RAFTING: 4, FIREFIGHTER: 2, LIFEGUARD: 2 }],
    F: ['便當廚房', { CHEN_PINGWEI: 3, CHEF: 3, ACE: 2, ASH: 1 }],
    E: ['施工區', { BIAO_GE: 4, COLONEL: 2, MASON: 2 }],
    V: ['冷氣口', { IRON_FAN: 4, MOUNTAIN_MONKEY: 3, WEATHERMAN: 1 }],
    X: ['棋盤格', { RYOTSU: 5, BIAO_GE: 1, IRON_FAN: 1, CHEN_PINGWEI: 1 }, ['ZHUGE', 'OLD_MAGE', 'RAMSAY']] },
  TPE_PLATFORM: { name: '地下月台',
    W: ['積水區', { RAFTING: 3, FIREFIGHTER: 2, ANGLER: 2 }],
    F: ['冒煙區', { GLADIATOR: 4, CHEN_PINGWEI: 2, ASH: 2 }],
    E: ['崩塌處', { BIAO_GE: 3, MINER: 3, MASON: 2 }],
    V: ['隧道風口', { STORM: 4, IRON_FAN: 2, MOUNTAIN_MONKEY: 2 }],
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
