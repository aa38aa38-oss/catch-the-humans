// 場景美術（Gemini 原圖 → scripts/process-scenes.py）：戰鬥背景和地圖圖塊。
// 圖載入失敗或沒有圖的地方，畫面會退回用程式畫的版本。
import { loadImage } from './images.js';

/** 有戰鬥背景的地圖代號（art/bg/代號.png，384×192） */
export const BATTLE_BG = ['TPE_PLAZA', 'TPE_HALL', 'TPE_PLATFORM', 'RANCH', 'TRAIN_GYM',
  'NIGHT_MARKET', 'HARBOR', 'GORGE', 'TOWER101'];

/** 整個畫面大小的場景（art/bg/代號.png，384×288）：合成機 */
export const FULL_ART = ['SYNTH'];

/** 劇情的畫面（跟戰鬥背景同尺寸，放同一個資料夾）：開場、每一關開頭、台灣旅行地圖、救援劇情（煮飯、真相、結局） */
export const STORY_ART = ['INTRO1', 'INTRO2', 'INTRO3', 'INTRO4', 'INTRO5', 'INTRO6', 'INTRO7',
  'STAGE_TRAIN', 'STAGE_NIGHT', 'STAGE_HARBOR', 'STAGE_GORGE', 'STAGE_TOWER', 'TAIWAN',
  ...['PIG', 'HEN', 'DUCK', 'GOAT', 'COW'].flatMap((id) => [`COOK_${id}`, `TRUTH_${id}`]), 'END_TABLE', 'END_DOOR',
  // 101 層挑戰：十種樓層的戰鬥背景、電梯裡面、頂樓
  ...['LOBBY', 'FOOD', 'FREEZER', 'BUILD', 'FAN', 'OFFICE', 'CANTEEN', 'CLINIC', 'ARCHIVE', 'BALL', 'LIFT', 'TOP'].map((id) => `FLOOR_${id}`),
  'TRIP_BUS', 'TRIP_ALBUM', // 景點大地圖：飛天客運、紀念章冊
  // 主線故事（data/story.js）：天王的陷阱、最後一晚（STREET 也是最後一場的戰鬥背景）、結局；神級人類出現的畫面、拍賣場
  ...['TRAIN1', 'TRAIN2', 'BEAR1', 'BEAR2', 'PENGUIN1', 'PENGUIN2', 'BOAR1', 'BOAR2', 'EAGLE1', 'EAGLE2'].map((id) => `CARD_${id}`),
  'STREET', 'FIN_MEET', 'FIN_LABEL', 'FIN_COUNT', 'FIN_BITE', 'FIN_WALK', 'FIN_KEYS', 'GOD_FIRE', 'GOD_SEA', 'GOD_EARTH', 'GOD_WIND', 'AUCTION'];

/** 整間畫成一張圖的地圖（art/rooms/代號.png，一格 32 像素）；true 是另外有前景圖（代號_FRONT.png），蓋在人物前面 */
export const ROOMS = { RANCH: true };
/**
 * 景點大地圖（data/maps/trips.js）：整張畫成一張圖（art/rooms/代號.webp，一格 32 像素），戰鬥背景是 art/bg/代號.png。
 * 圖很大，開遊戲時不載，走到附近才載（needRoom）；還沒載到或載不到就先用格子畫
 */
export const BIG_ROOMS = ['XIMEN', 'ZOO', 'YANGMING', 'PALACE', 'LOTUS', 'KENTING', 'QIXING', 'ALISHAN', 'JIUFEN', 'PINGXI'];
/** 不是地圖、但一樣有前景圖的畫面：養殖場選單背景（豬欄近景，384×192） */
export const CLOSEUPS = { RANCH_PEN: true };

/** art/tiles/atlas.png 裡圖塊的順序（跟 process-scenes.py 一樣） */
const ATLAS = ['grass', 'brick', 'road', 'asphalt', 'wall', 'tree', 'bench', 'door', 'floor', 'checker',
  'iwall', 'counter', 'ticket', 'board', 'pillar', 'gate', 'stairs', 'benchf'];

/** art/tiles/regions.png 裡圖塊的順序（4×4：夜市、港口、峽谷、樓頂），值是地圖格子代號 */
const REGION = ['a', 'A', 'z', 'Z', 'j', 'J', 'y', 'Y', 'i', 'I', 't', 'R', 'u', 'U', 'l', 'L'];

/** art/tiles/habitats.png：遇敵區的地面和擺設，8×4，一塊 64×64（地面一塊鋪 2×2 格） */
const HABITAT = [
  'puddle', 'pool', 'fountain', 'pipe', 'crack', 'capsule', 'chess', 'chesstable',
  'char', 'grate', 'drum', 'stove', 'mist', 'pillar', 'firecracker', 'burner',
  'rubble', 'soil', 'rocks', 'cement', 'ice', 'freezer', 'carving', 'stonegate',
  'meadow', 'vent', 'fan', 'pinwheel', 'storm', 'rod', 'silvergrass', 'stream'];
export const HABITAT_SIZE = 64;

/** art/tiles/objects.png：地圖上的機關、工廠、交通工具、劇情道具和景點擺設，一排 4 個，一個 64×64，靠下置中。交通工具都朝右 */
const OBJECTS = ['tree', 'rock', 'stump', 'loot', 'factory', 'lantern', 'buoy', 'sign', 'train', 'truck', 'ship', 'crate', 'pot', 'table', 'elevator',
  'stamp', 'tea', 'busstop', 'vending', 'skybus', 'cart', 'moneytree'];
const OBJECT_SIZE = 64;

const bgs = {};
const rooms = {};
let atlas = null;
let regions = null;
let habitats = null;
let objects = null;

const later = (id) => /^(FLOOR|TRIP|CARD|FIN|GOD)_|^(STREET|AUCTION)$/.test(id); // 要玩一陣子才看得到的圖：標題畫面出來再慢慢載，開遊戲比較快

export async function loadScenes() {
  await Promise.all([
    ...[...BATTLE_BG, ...STORY_ART, ...FULL_ART].filter((id) => !later(id)).map(async (id) => { bgs[id] = await loadImage(`art/bg/${id}.png`); }),
    ...Object.entries({ ...ROOMS, ...CLOSEUPS }).map(async ([id, hasFront]) => {
      const [back, front] = await Promise.all([loadImage(`art/rooms/${id}.png`), hasFront ? loadImage(`art/rooms/${id}_FRONT.png`) : null]);
      rooms[id] = back && { back, front };
    }),
    loadImage('art/tiles/atlas.png').then((img) => { atlas = img; }),
    loadImage('art/tiles/regions.png').then((img) => { regions = img; }),
    loadImage('art/tiles/habitats.png').then((img) => { habitats = img; }),
    loadImage('art/tiles/objects.png').then((img) => { objects = img; }),
  ]);
  STORY_ART.filter(later).forEach(needArt);
}

const loading = {};
/** 劇情圖載好才結束（已經載過就馬上結束）。播劇情之前先等一下，才不會看到空白的畫面 */
export const needArt = (id) => (bgs[id] || !STORY_ART.includes(id) ? Promise.resolve() : (loading[id] ??= loadImage(`art/bg/${id}.png`).then((img) => { bgs[id] = img; if (!img) delete loading[id]; })));

const coming = {};
/** 把一張景點大地圖和它的戰鬥背景載進來，載好才結束；不是大地圖或已經載過就馬上結束 */
export function needRoom(id) {
  if (!BIG_ROOMS.includes(id)) return Promise.resolve();
  return (coming[id] ??= Promise.all([loadImage(`art/rooms/${id}.webp`), loadImage(`art/bg/${id}.png`)]).then(([back, bg]) => {
    if (back) rooms[id] = { back, front: null };
    if (bg) bgs[id] = bg;
    if (!back || !bg) delete coming[id]; // 沒載到：下次再試
  }));
}

export const battleBg = (mapId) => bgs[mapId] ?? null;
/** 整張圖的房間 { back, front }；沒有圖就是 null（退回用格子畫） */
export const roomArt = (mapId) => rooms[mapId] ?? null;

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

/** 畫一個地圖物件或交通工具。x 是正中間、y 是最下面；flip 左右相反。沒有圖時畫一個木箱色的方塊代替 */
export function drawObject(ctx, name, x, y, scale = 1, flip = false) {
  const i = OBJECTS.indexOf(name), s = OBJECT_SIZE * scale;
  if (!objects) { ctx.fillStyle = '#8a6438'; ctx.fillRect(Math.round(x - s / 4), Math.round(y - s / 2), s / 2, s / 2); return; }
  ctx.save();
  ctx.imageSmoothingEnabled = scale !== 1;
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(Math.round(x), Math.round(y));
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(objects, (i % 4) * OBJECT_SIZE, Math.floor(i / 4) * OBJECT_SIZE, OBJECT_SIZE, OBJECT_SIZE, -s / 2, -s, s, s);
  ctx.restore();
}

/** 遇敵區圖塊的 [圖, 左上角 x, y]；沒有圖回傳 null */
export function habitatArt(name) {
  const i = HABITAT.indexOf(name);
  return habitats && i >= 0 ? [habitats, (i % 8) * HABITAT_SIZE, Math.floor(i / 8) * HABITAT_SIZE] : null;
}
