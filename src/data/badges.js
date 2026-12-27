// 徽章（＝捕人執照）。name 要跟地圖資料裡天王的 badge 一樣；圖是 art/badges/代號.png，徽章盒畫面在 src/badge-screen.js。
// back：翻到背面刻的字，最多三行，一行 14 個字。top：破關之後才拿得到的，拿到之前不顯示。
export const BADGES = [
  { id: 'TRAIN', name: '列車徽章', color: '#8a93a8', from: '鴿子列車長', back: ['車廂捕人執照', '限坐票。站著的人類', '已經有人在養了。'] },
  { id: 'FLAME', name: '火焰徽章', color: '#e4572e', from: '黑熊夜市老闆', back: ['夜市捕人執照', '憑本徽章，人類', '第二隻半價。'] },
  { id: 'TIDE', name: '海潮徽章', color: '#3f86d8', from: '企鵝港口船長', back: ['港區捕人執照', '太小隻的請放回去，', '等他繳得起房租再抓。'] },
  { id: 'ROCK', name: '磐石徽章', color: '#a8743a', from: '山豬工頭', back: ['山區捕人執照', '請勿餵食登山客，', '他們會跟你下山。'] },
  { id: 'SKY', name: '蒼空徽章', color: '#4ea468', from: '老鷹董事長', back: ['空域捕人執照', '本公司保留隨時', '把你換掉的權利。'] },
  { id: 'TOP', name: '頂樓徽章', color: '#d09a10', from: '第 101 層', top: true, back: ['背面是一面鏡子。', '', '持有人：你。'] },
];
export const badgeOf = (name) => BADGES.find((b) => b.name === name);
