// 人類養殖場：動物把老穀倉改建成關人類的地方。整間畫成一張圖（art/rooms/RANCH.png），
// 下面的 rows 只決定哪裡能走，要跟圖對得上。養殖場管理台可以合成強化、出貨。
export const RANCH = {
  name: '人類養殖場',
  rows: [
    '################',
    '#vvvvvvvvvvv##H#',
    '#vvvvvvvvvvvxxx#',
    '#cccccccccccxxx#',
    '#kxxKKxxxxkxxxx#',
    '#xxxxxxxxxxxxxx#',
    '#xxxxxxqxxxxxxx#',
    'xxxxxxxxxxxxxkk#',
    '################',
  ],
  // 四間豬欄在圖上的中心 x（像素）；每間最多關 3 隻，位置見 overworld.js 的 PEN
  stalls: [73, 161, 249, 337],
  warps: [{ x: 0, y: 7, to: 'TPE_PLAZA', tx: 18, ty: 6, dir: 'LEFT' }],
  npcs: [],
  signs: [
    ...[4, 5].map((x) => ({ x, y: 4, action: 'ranch', lines: ['管理台上放著一把剁肉刀和一本「出貨登記簿」。'] })),
    ...Array.from({ length: 11 }, (_, i) => ({ x: i + 1, y: 3, lines: ['柵欄後面傳來鐵鏈拖地的聲音。', '人類們抬頭看著{animal}，眼神裡寫滿了「為什麼」。'] })),
    ...[12, 13].map((x) => ({ x, y: 1, lines: ['冷藏庫的門。門縫飄出白霧，裡面安安靜靜的。', '門上貼著：「出貨專用。進去的，通常不會自己走出來。」'] })),
    { x: 14, y: 1, lines: ['鐵勾上吊著一包牛皮紙，麻繩綁得整整齊齊。', '裡面包的東西……還是不要細看比較好。'] },
    { x: 10, y: 4, lines: ['大磅秤的指針停在 68 公斤。', '旁邊用粉筆寫著：「再養兩個月。」'] },
    { x: 1, y: 4, lines: ['一疊飼料袋，上面印著「人類專用・增肥配方」。', '成分：珍珠奶茶、鹹酥雞、消夜。'] },
    { x: 13, y: 7, lines: ['木箱裡全是沒收來的手機，每一支都還在震動。'] },
    { x: 14, y: 7, lines: ['一捆稻草。{animal}以前就睡在這種東西上面。'] },
  ],
  labels: [{ x: 4.5, y: 4.45, text: '管理台' }],
};
