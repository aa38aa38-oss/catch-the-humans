// 道具。商店賣的、背包裡裝的都在這裡。新增道具只要加一筆。
// cat：商店分類。need：要有幾個徽章才買得到。
// star：這顆球壓得住幾星的人類；人類的星星比較多，收服的節奏就會亂（見 src/capture.js）
// kind：ball 收服用 / heal 回體力 / revive 救回倒下的 / pp 回招式次數 / cure 解除異常 / stage 戰鬥中提升能力 /
//       level 直接升 1 級 / boost 強化 +1（非賣品）/ repel 驅人噴霧 /
//       誘餌：queue 馬上遇到人類 / lure 難抓的比較常來 / bogo 下一隻多送一隻
// use：'battle' 只能在戰鬥中用、'field' 只能在地圖上用、'both' 都可以、'none' 不能直接用
// once：全店只有一個，買走就沒了，也不能賣回去（記在 G.flags 的 BOUGHT:代號）
// fix：這是修理服務，要有它寫的那個壞掉的東西才會出現，修好變成神級寶貝球
export const ITEMS = {
  BALL: { name: '寶貝球', price: 20, cat: '球', kind: 'ball', use: 'battle', struggle: 1, star: 1, desc: '彈力橡皮球。★ 的人類節奏很穩，星星越多越亂。' },
  GLUE_BALL: { name: '黏膠球', price: 60, cat: '球', kind: 'ball', use: 'battle', struggle: 0.7, star: 2, desc: '黏黏的，掙扎力道打七折。★★ 以下節奏都很穩。' },
  GOLD_BALL: { name: '黃金球', price: 300, cat: '球', need: 2, kind: 'ball', use: 'battle', struggle: 0.4, star: 3, desc: '鍍金的，掙扎力道剩四成。★★★ 以下節奏都很穩。' },

  GOD_BALL: { name: '神級寶貝球', price: 30000, once: true, cat: '球', kind: 'ball', use: 'battle', struggle: 0.5, star: 4, desc: '只抓得住神級人類。全店就這一顆，沒抓到會裂開。' },
  GOD_FIX: { name: '修理神級球', price: 2000, fix: 'GOD_CRACK', cat: '球', use: 'none', desc: '把裂開的神級球黏好。店員說用的是人類的牙膏。' },
  GOD_CRACK: { name: '裂開的神級球', cat: '球', kind: 'broken', use: 'none', desc: '裂了一條縫。拿去超商，花 2000 元就能修好。' },

  ESSENCE: { name: '滴雞精', price: 40, cat: '回復', kind: 'heal', use: 'both', heal: 0.5, desc: '回復一隻隊員一半的體力。雞喝的時候請不要多想。' },
  ESSENCE_BIG: { name: '大滴雞精', price: 120, cat: '回復', need: 1, kind: 'heal', use: 'both', heal: 1, desc: '回復一隻隊員全部的體力。濃縮了很多不該問的東西。' },
  REVIVE: { name: '救心丸', price: 200, cat: '回復', need: 1, kind: 'revive', use: 'both', heal: 0.5, desc: '讓一隻倒下的隊員站起來，回復一半體力。' },
  ENERGY: { name: '提神飲料', price: 60, cat: '回復', kind: 'pp', use: 'both', desc: '一隻隊員的招式次數全部回滿。' },
  WAKE: { name: '清涼藥膏', price: 30, cat: '回復', kind: 'cure', use: 'battle', desc: '塗在鼻子下面。解除睡著和燒傷。' },

  ATK_PILL: { name: '大力丸', price: 70, cat: '戰鬥', kind: 'stage', use: 'battle', stat: 'atk', desc: '這場戰鬥中，出場隊員的攻擊提升一級。' },
  DEF_PILL: { name: '厚皮膏', price: 70, cat: '戰鬥', kind: 'stage', use: 'battle', stat: 'def', desc: '這場戰鬥中，出場隊員的防禦提升一級。' },
  ACC_PILL: { name: '老花眼鏡', price: 50, cat: '戰鬥', kind: 'stage', use: 'battle', stat: 'acc', desc: '這場戰鬥中，出場隊員的命中提升一級。' },

  REPEL: { name: '驅人噴霧', price: 80, cat: '其他', kind: 'repel', use: 'field', steps: 100, desc: '噴了之後 100 步內不會遇到野生人類。人類聞到就想走開。' },
  REPEL_BIG: { name: '濃縮驅人噴霧', price: 200, cat: '其他', need: 2, kind: 'repel', use: 'field', steps: 300, desc: '300 步內不會遇到野生人類。味道很難形容。' },
  QUEUE_ROPE: { name: '排隊繩', price: 50, cat: '其他', kind: 'queue', use: 'field', desc: '在會遇到人類的地方拉開，馬上就有人來排。沒有人會問在排什麼。' },
  WIFI_BOX: { name: '免費 Wi-Fi 機', price: 200, cat: '其他', kind: 'lure', use: 'field', steps: 100, desc: '打開之後 100 步內，★★ 以上的人類比較常靠過來。不用密碼。' },
  BOGO: { name: '買一送一券', price: 500, cat: '其他', need: 1, kind: 'bogo', use: 'field', desc: '貼在球上。下一個抓到的人類，會自己揪一個同事過來。' },
  PREMIUM: { name: '特級飼料', cat: '其他', kind: 'boost', use: 'field', desc: '讓一隻人類的強化 +1，能力全部變強。天王認真打的時候才會給。' },
  FEED: { name: '增肥飼料', price: 250, cat: '其他', need: 1, kind: 'level', use: 'field', desc: '讓一隻隊員直接升 1 級。以前是人類拿來餵你的。' },
};

/** 商店分類（分頁順序） */
export const SHOP_CATS = ['球', '回復', '戰鬥', '其他'];

/** 商店的商品（依序排列）。沒有 price 的是非賣品：買不到，也不能賣掉 */
export const SHOP = Object.keys(ITEMS).filter((id) => ITEMS[id].price);

/** 買寶貝球（任何一種球）每滿 10 個，送 1 個寶貝球 */
export const BONUS_EVERY = 10;

/** 賣回給商店的價格 */
export const sellPrice = (id) => Math.floor(ITEMS[id].price / 2);

/** 新遊戲一開始的背包 */
export const STARTING_BAG = { BALL: 10, ESSENCE: 2 };
export const STARTING_MONEY = 100;
