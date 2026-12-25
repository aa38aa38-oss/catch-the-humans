// 野生人類的出沒地點。跟寶可夢一樣，走在哪種地形就遇到哪種屬性：
//   W 水邊 → 水、F 火邊 → 火、E 土堆 → 土、V 風口 → 風
//   X 特殊地點 → 大多是「只有這裡才有」的人類（圖鑑會標 ★）。這些人類不要再放進別的地點。
//   ~ 游泳的時候 → 水（只有港口之後的三張地圖有）
// 一行：格子代號: [地點名稱, { 人類代號: 出現權重 }]，數字越大越常出現。強的人類放在比較後面的地圖。
// band：這張地圖野生人類的等級範圍。實際等級跟著玩家隊伍走，但不會超出這個範圍。
const PLACES = {
  TPE_PLAZA: { name: '車站外廣場', band: [3, 6],
    W: ['噴水池', { FIREFIGHTER: 3, ANGLER: 3, LIFEGUARD: 2, CHEN_CAIYOU: 2 }],
    F: ['烤肉區', { ACE: 3, ASH: 3, CHEF: 2, TONGSHEN: 2, CHEN_PINGWEI: 2 }],
    E: ['工地', { MASON: 3, COLONEL: 3, MINER: 3 }],
    V: ['草皮', { DANCING_UNCLE: 3, WEATHERMAN: 3, MOUNTAIN_MONKEY: 2, IRON_FAN: 1 }],
    X: ['馬路天坑', { ASTRONAUT: 4, RONALD: 4, MINER: 1, IRON_FAN: 1, ACE: 1 }] },
  TPE_HALL: { name: '車站大廳', band: [5, 9],
    W: ['漏水區', { RAFTING: 4, FIREFIGHTER: 2, LIFEGUARD: 2 }],
    F: ['便當廚房', { RAMSAY: 3, CHEF: 2, ACE: 2, CHEN_PINGWEI: 2 }],
    E: ['施工區', { RYOTSU: 3, BIAO_GE: 3, COLONEL: 2, THING: 1 }],
    V: ['冷氣口', { MOUNTAIN_MONKEY: 3, IRON_FAN: 3, WINDOW_FLYER: 1 }],
    X: ['棋盤格', { ZHUGE: 4, OLD_MAGE: 4, THING: 1, WINDOW_FLYER: 1, RAMSAY: 1 }] },
  TPE_PLATFORM: { name: '地下月台', band: [8, 12],
    W: ['積水區', { AQUAMAN: 3, BRUCE_LEE: 3, KISAME: 2, AOKIJI: 1 }],
    F: ['冒煙區', { RENGOKU: 3, GLADIATOR: 3, MUSTANG: 3, AKAINU: 1 }],
    E: ['崩塌處', { THING: 2, GAARA: 3, BULL_KING: 3, HULK: 1, THE_ROCK: 1 }],
    V: ['隧道風口', { HANZO: 3, STORM: 3, SUPERMAN: 1 }],
    X: ['最後一根柱子', { RETAKE_WITCH: 4, BATMAN: 4, HULK: 1, SUPERMAN: 1, AOKIJI: 1 }] },
  NIGHT_MARKET: { name: '士林夜市', band: [13, 19],
    F: ['熱炒區', { CHEF: 2, RAMSAY: 3, TONGSHEN: 3, CHEN_PINGWEI: 2, GLADIATOR: 2, RENGOKU: 2, ACE: 2 }],
    W: ['撈金魚池', { ANGLER: 3, CHEN_CAIYOU: 3, KISAME: 1, AOKIJI: 1 }],
    E: ['拆除工地', { COLONEL: 3, RYOTSU: 3, BULL_KING: 1 }],
    V: ['風車攤', { DANCING_UNCLE: 3, MOUNTAIN_MONKEY: 3, IRON_FAN: 2 }],
    X: ['廟口', { TANG_KI: 4, BEGGAR_CHIEF: 4, RENGOKU: 1, AOKIJI: 1, BULL_KING: 1 }] },
  HARBOR: { name: '高雄港', band: [20, 26],
    W: ['淺灘', { RAFTING: 3, CHEN_CAIYOU: 3, ANGLER: 2, LIFEGUARD: 2, BRUCE_LEE: 2, AQUAMAN: 2, KISAME: 2, AMAZON: 2 }],
    F: ['火桶邊', { CHEN_PINGWEI: 3, RENGOKU: 2, GLADIATOR: 2 }],
    E: ['碎石堤', { MASON: 3, RYOTSU: 3, THE_ROCK: 1 }],
    V: ['通風口', { MOUNTAIN_MONKEY: 3, STORM: 2, WEATHERMAN: 2 }],
    X: ['冷凍貨櫃', { ELSA: 4, SANTA: 4, AMAZON: 1, THE_ROCK: 1, STORM: 1 }],
    '~': ['外海', { KISAME: 3, AQUAMAN: 3, RAFTING: 3, AMAZON: 2, AOKIJI: 1 }] },
  GORGE: { name: '太魯閣', band: [27, 33],
    E: ['落石區', { MASON: 3, BIAO_GE: 3, MINER: 3, GAARA: 2, THING: 2, THE_ROCK: 2, RYOTSU: 2, HULK: 1, BULL_KING: 1 }],
    W: ['溪流', { RAFTING: 3, BRUCE_LEE: 2, AMAZON: 1 }],
    F: ['營火邊', { MUSTANG: 3, RENGOKU: 3, AKAINU: 1 }],
    V: ['芒草原', { DANCING_UNCLE: 3, HANZO: 3, HUO_YUANJIA: 1 }],
    X: ['古代石門', { PHARAOH: 4, SPARTAN: 4, HULK: 1, AKAINU: 1, HUO_YUANJIA: 1 }],
    '~': ['立霧溪', { RAFTING: 4, BRUCE_LEE: 3, AMAZON: 2, KISAME: 1 }] },
  TOWER101: { name: '101 樓頂', band: [34, 41],
    V: ['強風口', { WEATHERMAN: 3, WINDOW_FLYER: 3, IRON_FAN: 2, HANZO: 2, STORM: 2, HUO_YUANJIA: 2, SUPERMAN: 1 }],
    F: ['烤肉區', { RAMSAY: 3, MUSTANG: 3, AKAINU: 2 }],
    W: ['水塔下', { FIREFIGHTER: 3, AMAZON: 2, AOKIJI: 2 }],
    E: ['空中菜園', { GAARA: 3, HULK: 2, THE_ROCK: 2 }],
    X: ['避雷針', { THOR: 4, CHANGE: 4, SUPERMAN: 1, AOKIJI: 1, HULK: 1 }],
    '~': ['無邊際泳池', { LIFEGUARD: 4, AQUAMAN: 2, AMAZON: 2, AOKIJI: 1 }] },
};

const SPOT_ELEMENT = { W: 'WATER', F: 'FIRE', E: 'EARTH', V: 'WIND', X: null, '~': 'WATER' };

/** 地區代號（地圖_格子）→ { name, place, spot, tile, element, special, band, encounters } */
export const AREAS = {};
for (const [id, { name, band, ...tiles }] of Object.entries(PLACES)) {
  for (const [tile, [spot, list]] of Object.entries(tiles)) {
    AREAS[`${id}_${tile}`] = {
      name: `${name}・${spot}`, place: name, spot, tile, element: SPOT_ELEMENT[tile], special: tile === 'X', band,
      encounters: Object.entries(list).map(([species, weight]) => ({ species, weight, levels: band })),
    };
  }
}

/** 地圖用：每一種格子對應哪個地區 */
export const spots = (id) => Object.fromEntries(Object.keys(SPOT_ELEMENT).filter((t) => PLACES[id][t]).map((t) => [t, `${id}_${t}`]));

/** 這種人類會在哪些地區出現（圖鑑用） */
export const habitatsOf = (species) => Object.values(AREAS).filter((a) => a.encounters.some((e) => e.species === species));
/** 地區限定：只有一個特殊地點才有 */
export const isLocal = (species) => {
  const list = habitatsOf(species);
  return list.length === 1 && list[0].special;
};
