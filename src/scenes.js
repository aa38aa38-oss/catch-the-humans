// 場景美術（Gemini 原圖 → scripts/process-scenes.py）：戰鬥背景和地圖圖塊。
// 圖載入失敗或沒有圖的地方，畫面會退回用程式畫的版本。

/** 有戰鬥背景的地圖代號（art/bg/代號.png，384×192） */
export const BATTLE_BG = ['TPE_PLAZA', 'TPE_HALL', 'TPE_PLATFORM', 'RANCH', 'TRAIN_GYM'];

/** art/tiles/atlas.png 裡圖塊的順序（跟 process-scenes.py 一樣） */
const ATLAS = ['grass', 'brick', 'road', 'asphalt', 'wall', 'tree', 'bench', 'door', 'floor', 'checker',
  'iwall', 'counter', 'ticket', 'board', 'pillar', 'gate', 'stairs', 'benchf'];

const bgs = {};
let atlas = null;

const load = (src) => new Promise((done) => {
  const img = new Image();
  img.onload = () => done(img);
  img.onerror = () => done(null);
  img.src = src;
});

export async function loadScenes() {
  await Promise.all([
    ...BATTLE_BG.map(async (id) => { bgs[id] = await load(`art/bg/${id}.png`); }),
    load('art/tiles/atlas.png').then((img) => { atlas = img; }),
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
