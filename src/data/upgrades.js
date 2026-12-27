// 養殖場升級：買了就永遠有效，記在 G.flags 的 UP:代號。畫面在 main.js 的 upgradeMenu。
// effect：說明（右邊的框，一行 9 個字左右）；story：裝好之後的話（兩行，一行 21 個字）
export const UPGRADES = [
  { id: 'WIFI', name: '免費 Wi-Fi', price: 3000, effect: '出貨的價格多三成。', story: '裝好之後，再也沒有一隻想逃。\n有一隻還問你，能不能續住。' },
  { id: 'FEEDER', name: '自動餵食機', price: 6000, effect: '沒上場的人類，每次打完也拿得到三成經驗值。', story: '每天三次，準時掉下來。\n人類說，比公司的下午茶還準時。' },
  { id: 'TRACE', name: '產銷履歷', price: 9000, effect: '野生人類的肉質變好，A5和牛的機會多一倍。', story: '每一隻都掛上條碼，掃了就看得到\n畢業學校，和上一份工作為什麼離職。' },
  { id: 'CHAIR', name: '人體工學椅', price: 12000, effect: '合成的時候，強化再多 +1。', story: '椅子送來那天，有三隻哭了。\n他們說上一間公司，申請了五年。' },
];
