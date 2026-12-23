// 地區：決定在這裡會遇到哪些野生人類。地圖的遇敵格子會指到這裡。
// encounters：weight 出現權重；levels 等級範圍
// 設計：每一區四種屬性都有，玩家一開始就會遇到屬性相剋的情況；強的人類放在比較後面的區域。
const e = (species, weight, lo, hi) => ({ species, weight, levels: [lo, hi] });
// band：這一區野生人類的等級範圍。實際等級跟著玩家隊伍走，但不會超出這個範圍。
const region = (name, band, list) => ({ name, band, encounters: list.map(([id, w]) => e(id, w, band[0], band[1])) });

export const AREAS = {
  TPE_PLAZA_GRASS: {
    name: '台北車站 廣場草皮',
    band: [3, 6],
    encounters: [
      e('FIREFIGHTER', 3, 3, 5), e('LIFEGUARD', 2, 3, 5), e('ANGLER', 3, 3, 5), // 水
      e('ACE', 2, 3, 5), e('ASH', 2, 3, 5), e('CHEF', 2, 3, 5), // 火
      e('COLONEL', 2, 3, 5), e('RONALD', 2, 3, 5), // 土、風
      e('IRON_FAN', 1, 3, 4), e('MOUNTAIN_MONKEY', 1, 4, 5),
      e('DANCING_UNCLE', 2, 3, 5), e('WEATHERMAN', 2, 3, 5), e('MASON', 2, 3, 5), e('CHEN_CAIYOU', 2, 3, 5), e('TONGSHEN', 2, 3, 5), e('CHEN_PINGWEI', 2, 3, 5), // 第三批
      e('RETAKE_WITCH', 2, 3, 5), e('ASTRONAUT', 2, 3, 5), e('MINER', 2, 3, 5), // 第四批
    ],
  },
  TPE_HALL_CROWD: {
    name: '台北車站 大廳黑白格',
    band: [5, 9],
    encounters: [
      e('TANG_KI', 2, 5, 8), e('ACE', 2, 5, 8), e('CHEF', 1, 5, 8), // 火
      e('RAFTING', 2, 5, 8), e('FIREFIGHTER', 1, 5, 8), // 水
      e('RYOTSU', 2, 5, 8), e('THING', 1, 6, 8), e('COLONEL', 1, 5, 8), // 土
      e('MOUNTAIN_MONKEY', 2, 5, 8), e('IRON_FAN', 2, 5, 8), e('BATMAN', 1, 6, 8), // 風
      e('RAMSAY', 2, 5, 8), e('ELSA', 2, 5, 8), e('BIAO_GE', 2, 5, 8), e('ZHUGE', 2, 5, 8), // 第三批
      e('OLD_MAGE', 2, 5, 8), e('BEGGAR_CHIEF', 2, 5, 8), e('WINDOW_FLYER', 1, 6, 8), e('CHANGE', 1, 6, 8), // 第四批
    ],
  },
  TPE_PLATFORM_QUEUE: {
    name: '台北車站 月台排隊區',
    band: [8, 12],
    encounters: [
      e('RENGOKU', 2, 8, 11), e('AKAINU', 1, 9, 12), // 火
      e('AOKIJI', 1, 9, 12), e('AQUAMAN', 2, 8, 11), // 水
      e('BULL_KING', 2, 8, 11), e('GAARA', 2, 8, 11), e('HULK', 1, 9, 12), e('THING', 1, 8, 11), // 土
      e('HANZO', 2, 8, 11), e('BATMAN', 2, 8, 11), // 風
      e('MUSTANG', 2, 8, 11), e('KISAME', 1, 9, 12), e('BRUCE_LEE', 2, 8, 11), e('THE_ROCK', 1, 9, 12), e('SUPERMAN', 1, 9, 12), e('STORM', 2, 8, 11), // 第三批
      e('GLADIATOR', 2, 8, 11), e('PHARAOH', 2, 8, 11), e('AMAZON', 1, 9, 12), e('SANTA', 1, 9, 12), // 第四批
    ],
  },
  NIGHT_CROWD: region('士林夜市 人潮', [13, 19], [
    ['CHEF', 3], ['TANG_KI', 3], ['TONGSHEN', 3], ['CHEN_PINGWEI', 3], ['ACE', 2], ['RAMSAY', 2], ['RENGOKU', 1],
    ['DANCING_UNCLE', 2], ['ANGLER', 1], ['RYOTSU', 1], ['COLONEL', 1],
    ['GLADIATOR', 2], ['OLD_MAGE', 2], ['BEGGAR_CHIEF', 2],
  ]),
  HARBOR_NETS: region('高雄港 漁網碼頭', [20, 26], [
    ['ANGLER', 2], ['RAFTING', 3], ['LIFEGUARD', 2], ['CHEN_CAIYOU', 3], ['BRUCE_LEE', 2], ['AQUAMAN', 2], ['KISAME', 2], ['ELSA', 1], ['AOKIJI', 1],
    ['CHEN_PINGWEI', 1], ['MOUNTAIN_MONKEY', 1], ['THE_ROCK', 1],
    ['SANTA', 2], ['AMAZON', 2], ['BEGGAR_CHIEF', 1],
  ]),
  GORGE_GRASS: region('太魯閣 長草叢', [27, 33], [
    ['MASON', 3], ['BIAO_GE', 3], ['GAARA', 2], ['THING', 2], ['THE_ROCK', 2], ['HULK', 1], ['BULL_KING', 1], ['RYOTSU', 2],
    ['HANZO', 1], ['BRUCE_LEE', 1], ['MUSTANG', 1],
    ['SPARTAN', 2], ['PHARAOH', 2], ['MINER', 3], ['HUO_YUANJIA', 1],
  ]),
  TOWER_CLOUDS: region('101 雲霧區', [34, 41], [
    ['WEATHERMAN', 3], ['IRON_FAN', 2], ['BATMAN', 2], ['HANZO', 2], ['STORM', 2], ['ZHUGE', 2], ['SUPERMAN', 1], ['RONALD', 2],
    ['AKAINU', 1], ['AOKIJI', 1], ['MUSTANG', 2],
    ['THOR', 2], ['CHANGE', 2], ['HUO_YUANJIA', 2], ['WINDOW_FLYER', 3], ['ASTRONAUT', 2], ['SANTA', 1],
  ]),
};
