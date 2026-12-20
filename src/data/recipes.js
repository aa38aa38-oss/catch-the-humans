// 合成配方：主體和材料湊齊 a、b 兩種人類（誰當主體都可以），就會合成出指定的人類。
// hint：還沒發現時，配方筆記上的提示。
const r = (id, a, b, to, hint) => ({ id, a, b, to, hint });

export const RECIPES = [
  r('R_HELL', 'CHEF', 'ANGLER', 'RAMSAY', '有魚、有爐火，還缺一個很兇的嘴。'),
  r('R_FLAME', 'ACE', 'ASH', 'RENGOKU', '一把火遇上一個永遠熱血的少年。'),
  r('R_SNAP', 'FIREFIGHTER', 'TANG_KI', 'MUSTANG', '救火的跟玩火的湊在一起。'),
  r('R_SEA', 'LIFEGUARD', 'RAFTING', 'AQUAMAN', '兩個都很會待在水裡。'),
  r('R_ICE', 'AQUAMAN', 'KISAME', 'AOKIJI', '海王加鯊魚，冷得很。'),
  r('R_MAGMA', 'RENGOKU', 'ACE', 'AKAINU', '兩團火燒成岩漿。'),
  r('R_ROCK', 'MASON', 'DANCING_UNCLE', 'THE_ROCK', '工地裡有人在跳舞。'),
  r('R_GREEN', 'THING', 'CHEN_PINGWEI', 'HULK', '石頭遇上很容易生氣的老闆。'),
  r('R_WIND', 'WEATHERMAN', 'TANG_KI', 'ZHUGE', '會看天氣，又會作法。'),
  r('R_HERO', 'BATMAN', 'DANCING_UNCLE', 'SUPERMAN', '黑色的英雄需要一點舞步。'),
  r('R_FIST', 'ANGLER', 'IRON_FAN', 'BRUCE_LEE', '耐心加上勁風。'),
];
