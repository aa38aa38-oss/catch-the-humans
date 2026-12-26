// 合成配方：主體和材料湊齊 a、b 兩種人類（誰當主體都可以），就會合成出指定的人類。
// hint：還沒發現時，配方筆記上的提示（一行，最多 21 個字）。
// 每一種人類至少用在一個配方裡。合成出來的（to）一定比兩種材料都強，野外幾乎遇不到（data/areas.js 的第三項）。
// 順序照著地圖排：走到哪張地圖，兩種材料才都抓得到。
const r = (id, a, b, to, hint) => ({ id, a, b, to, hint });

export const RECIPES = [
  // 車站外廣場
  r('R_HELL', 'CHEF', 'ANGLER', 'RAMSAY', '有魚、有爐火，還缺一個很兇的嘴。'),
  r('R_FLAME', 'ACE', 'ASH', 'RENGOKU', '鞭炮加瓦斯，拿來烤香腸剛剛好。'),
  r('R_ROCK', 'MASON', 'DANCING_UNCLE', 'THE_ROCK', '水泥塊被風箏線吊上了天。'),
  r('R_NINJA', 'RONALD', 'MOUNTAIN_MONKEY', 'HANZO', '半夜出沒又飆得快，沒人看清過他的臉。'),
  r('R_MAGMA', 'RENGOKU', 'ACE', 'AKAINU', '炭火加鞭炮，窯就點起來了。'),
  // 車站大廳
  r('R_SEA', 'LIFEGUARD', 'RAFTING', 'AQUAMAN', '兩個都很會待在水裡。'),
  r('R_FIST', 'ANGLER', 'IRON_FAN', 'BRUCE_LEE', '耐心加上勁風。'),
  r('R_OX', 'BIAO_GE', 'RYOTSU', 'BULL_KING', '做牛做馬一輩子，頭上就長出角了。'),
  // 地下月台
  r('R_HERO', 'BATMAN', 'DANCING_UNCLE', 'SUPERMAN', '雨傘加風箏，就差一台電扇。'),
  r('R_THUNDER', 'GLADIATOR', 'WEATHERMAN', 'THOR', '上古戰士站在氣象圖前面，天色變了。'),
  r('R_SPARTA', 'GLADIATOR', 'MASON', 'SPARTAN', '競技場的漢子學會了砌牆。'),
  // 士林夜市
  r('R_SNAP', 'FIREFIGHTER', 'TANG_KI', 'MUSTANG', '一桶水遇上過火的腳，鍋子就滾了。'),
  r('R_WIND', 'WEATHERMAN', 'TANG_KI', 'ZHUGE', '會看天氣，又會作法。'),
  r('R_WIZARD', 'TONGSHEN', 'RETAKE_WITCH', 'OLD_MAGE', '熬夜準備補考，一考就是四十年。'),
  r('R_QUEEN', 'COLONEL', 'CHEN_CAIYOU', 'AMAZON', '女王的盔甲做好防水，就能出海打仗。'),
  r('R_KUNGFU', 'BRUCE_LEE', 'BEGGAR_CHIEF', 'HUO_YUANJIA', '兩位高手過招，影子多了一個。'),
  // 高雄港
  r('R_SNOW', 'SANTA', 'STORM', 'ELSA', '從北極加完班回來，頭髮吹成了暴風雪。'),
  r('R_ICE', 'AQUAMAN', 'KISAME', 'AOKIJI', '水族館搬進魚市場的冷凍庫。'),
  // 太魯閣
  r('R_GREEN', 'THING', 'CHEN_PINGWEI', 'HULK', '石頭遇上很容易生氣的打鐵匠。'),
  r('R_TOMB', 'MINER', 'GAARA', 'PHARAOH', '往沙子底下一直挖，吵醒了一位老闆。'),
  // 台北 101
  r('R_MOON', 'ASTRONAUT', 'WINDOW_FLYER', 'CHANGE', '飄得太高，就回不來了。'),
];

/** 這種人類是哪個配方合成出來的；野外抓得到、不用合成的就是 undefined */
export const recipeTo = (species) => RECIPES.find((x) => x.to === species);
