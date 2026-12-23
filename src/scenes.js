// 場景美術（Gemini 原圖 → scripts/process-scenes.py）：戰鬥背景和地圖圖塊。
// 圖載入失敗或沒有圖的地方，畫面會退回用程式畫的版本。

/** 有戰鬥背景的地圖代號（art/bg/代號.png，384×192） */
export const BATTLE_BG = ['TPE_PLAZA', 'TPE_HALL', 'TPE_PLATFORM', 'RANCH', 'TRAIN_GYM',
  'NIGHT_MARKET', 'HARBOR', 'GORGE', 'TOWER101'];

/** 開場劇情的畫面（跟戰鬥背景同尺寸，放同一個資料夾） */
export const STORY_ART = ['INTRO1', 'INTRO2', 'INTRO3', 'INTRO4', 'INTRO5'];

/** art/tiles/atlas.png 裡圖塊的順序（跟 process-scenes.py 一樣） */
const ATLAS = ['grass', 'brick', 'road', 'asphalt', 'wall', 'tree', 'bench', 'door', 'floor', 'checker',
  'iwall', 'counter', 'ticket', 'board', 'pillar', 'gate', 'stairs', 'benchf'];

/** art/tiles/regions.png 裡圖塊的順序（4×4：夜市、港口、峽谷、樓頂），值是地圖格子代號 */
const REGION = ['a', 'A', 'z', 'Z', 'j', 'J', 'y', 'Y', 'i', 'I', 't', 'R', 'u', 'U', 'l', 'L'];

const bgs = {};
let atlas = null;
let regions = null;

const load = (src) => new Promise((done) => {
  const img = new Image();
  img.onload = () => done(img);
  img.onerror = () => done(null);
  img.src = src;
});

export async function loadScenes() {
  await Promise.all([
    ...[...BATTLE_BG, ...STORY_ART].map(async (id) => { bgs[id] = await load(`art/bg/${id}.png`); }),
    load('art/tiles/atlas.png').then((img) => { atlas = img; }),
    load('art/tiles/regions.png').then((img) => { regions = img; }),
  ]);
}

export const battleBg = (mapId) => bgs[mapId] ?? null;

/** 畫一個圖塊；還沒有圖就回傳 false */
export function drawAtlasTile(ctx, name, x, y, size) {
  if (!atlas) return false;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(atlas, ATLAS.indexOf(name) * size, 0, size, size, Math.round(x), Math.round(y), size, size);
  return true;
}

export function drawRegionTile(ctx, ch, x, y, size) {
  const i = REGION.indexOf(ch);
  if (!regions || i < 0) return false;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(regions, i * size, 0, size, size, Math.round(x), Math.round(y), size, size);
  return true;
}
