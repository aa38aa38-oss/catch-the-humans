// 合成配方：主體和材料湊齊 a、b 兩種人類（誰當主體都可以），就會合成出指定的人類。
// hint：還沒發現時，配方筆記上的提示。
const r = (id, a, b, to, hint) => ({ id, a, b, to, hint });

export const RECIPES = [
  r('R_HELL', 'CHEF', 'ANGLER', 'RAMSAY', '有魚、有爐火，還缺一個很兇的嘴。'),
  r('R_FLAME', 'ACE', 'ASH', 'RENGOKU', '鞭炮加瓦斯，拿來烤香腸剛剛好。'),
  r('R_SNAP', 'FIREFIGHTER', 'TANG_KI', 'MUSTANG', '一桶水遇上過火的腳，鍋子就滾了。'),
  r('R_SEA', 'LIFEGUARD', 'RAFTING', 'AQUAMAN', '兩個都很會待在水裡。'),
  r('R_ICE', 'AQUAMAN', 'KISAME', 'AOKIJI', '水族館搬進魚市場的冷凍庫。'),
  r('R_MAGMA', 'RENGOKU', 'ACE', 'AKAINU', '炭火加鞭炮，窯就點起來了。'),
  r('R_ROCK', 'MASON', 'DANCING_UNCLE', 'THE_ROCK', '水泥塊被風箏線吊上了天。'),
  r('R_GREEN', 'THING', 'CHEN_PINGWEI', 'HULK', '石頭遇上很容易生氣的打鐵匠。'),
  r('R_WIND', 'WEATHERMAN', 'TANG_KI', 'ZHUGE', '會看天氣，又會作法。'),
  r('R_HERO', 'BATMAN', 'DANCING_UNCLE', 'SUPERMAN', '雨傘加風箏，就差一台電扇。'),
  r('R_FIST', 'ANGLER', 'IRON_FAN', 'BRUCE_LEE', '耐心加上勁風。'),
  r('R_THUNDER', 'GLADIATOR', 'WEATHERMAN', 'THOR', '上古戰士站在氣象圖前面，天色變了。'),
  r('R_KUNGFU', 'BRUCE_LEE', 'BEGGAR_CHIEF', 'HUO_YUANJIA', '兩位高手過招，影子多了一個。'),
  r('R_SPARTA', 'GLADIATOR', 'MASON', 'SPARTAN', '競技場的漢子學會了砌牆。'),
];
