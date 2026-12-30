// 地圖資料。一張地圖一個物件，之後新地圖放在同一個資料夾，再加到下面的 MAPS。
//
// rows：地圖格子，每個字元是一格（意思見 src/tiles.js 的 TILES）
// encounters：哪一種格子會遇敵（W 水邊、F 火邊、E 土堆、V 風口、X 特殊地點），對應的地區在 src/data/areas.js
// look：這五種格子在這張地圖上用哪一張圖（圖的名字見 src/scenes.js 的 HABITAT）；base：遇敵區邊緣露出來的地面
// warps：踩到 (x, y) 就傳送到另一張地圖的 (tx, ty)
// npcs：站在地圖上的人，A 鍵對話。{animal} 會換成主角的名字；有 trainer 的是訓練家（見 train.js）
// shop: true 的看板是商店
// signs：看板、櫃台等「面對它按 A」會出現的文字；heal: true 是回復點；action: 'ranch' 打開養殖場管理（合成工廠）、'reset' 石頭歸位
// stalls：養殖場的豬欄位置，收服的人類被關在裡面
// labels：畫在地圖上的字
// trip、tall：景點大地圖才有的，寫法見 trips.js
// edge: true 是戶外：地圖外面會照最邊邊那一格繼續鋪，不會看到一片黑
// 機關：rows 裡的 6 是可以推的大石頭、7 是可以砍的小樹、9 是寶箱（內容寫在 loot：{ 'x,y': [道具, 數量] }），
//       8 是合成工廠（左右連兩格）、~ 是要會游泳才能下去的水。規則在 src/field.js
// treeArt：這張地圖的小樹改用哪一張圖。warps 的 need：要先學會哪一種能力才出得去（data/skills.js 的 wall）
import { TPE_PLAZA, TPE_HALL, TPE_PLATFORM } from './taipei.js';
import { RANCH } from './ranch.js';
import { TRAIN_GYM } from './train.js';
import { NIGHT_MARKET, HARBOR, GORGE, TOWER101 } from './regions.js';
import { TRIPS } from './trips.js';

export const MAPS = { TPE_PLAZA, TPE_HALL, TPE_PLATFORM, RANCH, TRAIN_GYM, NIGHT_MARKET, HARBOR, GORGE, TOWER101, ...TRIPS };

// 6、7、9 是放在地板上的東西：這裡換回地板，位置記進 objects
const KIND = { 6: 'rock', 7: 'tree', 9: 'loot' };
for (const [id, m] of Object.entries(MAPS)) {
  let rocks = 0;
  m.objects = [];
  m.rows = m.rows.map((row, y) => [...row].map((ch, x) => {
    const kind = KIND[ch];
    if (!kind) return ch;
    const o = { kind, x, y, flag: `${kind === 'tree' ? 'CUT' : 'GOT'}:${id}:${x},${y}` }; // flag：砍掉、打開之後記在 G.flags 的名字
    if (kind === 'rock') o.i = rocks++; // 第幾顆石頭（存檔記位置用）
    if (kind === 'tree' && m.treeArt) o.art = m.treeArt; // 換一張圖畫
    if (kind === 'loot') [o.item, o.n] = m.loot?.[`${x},${y}`] ?? [];
    m.objects.push(o);
    return m.base[''];
  }).join(''));
}

/** 新遊戲的出發點 */
export const START = { map: 'TPE_PLAZA', x: 9, y: 9, dir: 'UP' };
/** 第一個回復點（全滅時回到這裡） */
export const FIRST_RESPAWN = { map: 'TPE_HALL', x: 3, y: 2, dir: 'UP' };
