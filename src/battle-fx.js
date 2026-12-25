// 招式動畫的播放與繪製。動作怎麼動在 fx-motions.js，哪一招用哪個在 data/fx.js，圖在 art/fx/。
// 流程：戰鬥事件 lunge（出招）→ cast()；hit（打中）→ impact()。播的時候按 A 或 B 可以快轉。
import { FX, TILT } from './data/fx.js';
import { PROPS } from './data/fx-atlas.js';
import { MOVES } from './data/moves.js';
import { makeStage } from './fx-motions.js';
import { ctx, W, tween, sfx, waiters, aDown } from './ui.js';

const VIEW_H = 192; // 文字框以上的戰鬥畫面
const BURSTS = ['fire', 'water', 'rock', 'wind', 'ice', 'elec', 'smoke', 'star'];
let sheets = [], bursts = null;
let cur = null; // 目前這一格
let shot = null; // 目前這一招（多段攻擊共用）

const loadImg = (src) => new Promise((done) => { const i = new Image(); i.onload = () => done(i); i.onerror = () => done(null); i.src = src; });
export async function loadFx() {
  [bursts, ...sheets] = await Promise.all(['bursts', 'props1', 'props2', 'props3'].map((n) => loadImg(`art/fx/${n}.png`)));
}

// ───────── 聲音 ─────────
const START = {
  charge: 'rush', smash: 'rush', roll: 'rush', cape: 'rush', brawl: 'rush', pounce: 'boing', throw: 'throw', volley: 'swish', shoot: 'swish', drop: 'fall', rain: 'fall',
  swing: 'swish', slash: 'swish', stab: 'swish', punch: 'swish', sweep: 'swish', boomerang: 'swish', cast: 'swish', bite: 'swish', swoop: 'gust', wave: 'gust', gust: 'gust', tornado: 'gust', spin: 'gust',
  splash: 'spray', pour: 'spray', drain: 'spray', wrap: 'boing', spikes: 'freeze', steps: 'blaze', pendulum: 'lull', float: 'lull', hop: 'lull', moon: 'lull', misfire: 'magic',
  shout: 'yell', popup: 'puff', vanish: 'puff', inflate: 'grow', flash: 'ping', heal: 'heal', aura: 'power', wear: 'clank', wall: 'rumble', orbit: 'spray', bubble: 'spray',
};
const BEAM = { fire: 'blaze', water: 'spray' };
const IMPACT = { fire: 'boom', water: 'splash', rock: 'thud', wind: 'gale', ice: 'freeze', elec: 'zap', smoke: 'puff', star: 'hit' };

// ───────── 播放 ─────────
/** 按過 A／B 就快轉到這一招播完 */
function hurry() {
  let fast = aDown() ? 0.3 : 1;
  const f = (k) => { if (k === 'A' || k === 'B') fast = 0.3; };
  waiters.add(f);
  return { get rate() { return fast; }, done: () => waiters.delete(f) };
}

function apply(part, k) {
  const { E, stand } = shot;
  cur = E.frame(part, k);
  stand.user.fx = E.u;
  stand.foe.fx = E.f;
}
async function run(part, ms) {
  const h = hurry();
  let t = 0, last = 0;
  // 快轉時要馬上變快，所以自己累計進度，不直接用 tween 的 k
  while (t < 1) await tween(40, (k) => { const d = k < last ? k : k - last; last = k; t = Math.min(1, t + (d * 40) / (ms * h.rate)); apply(part, t); });
  h.done();
}
function clear() {
  if (shot) shot.stand.user.fx = shot.stand.foe.fx = null;
  cur = null;
}

/**
 * 播出招的動畫。stand：{ A, D, dir, user, foe }——雙方身體中心、方向（在下面那隻是 1）、兩邊的顯示狀態
 * 打人的招停在打中的瞬間，等 hit 事件再接 impact()；補血、強化、給對方找麻煩的招在這裡整段播完
 */
export async function cast({ move, miss = false }, stand) {
  const m = MOVES[move], recipe = FX[move];
  const make = (i) => makeStage({ ...stand, recipe, tilt: TILT[recipe[1]] ?? 0, element: m.element, effect: m.effect, status: m.kind === 'status', miss, i });
  shot = { E: make(0), make, stand };
  sfx(recipe[0] === 'beam' ? (recipe[2]?.light ? 'power' : BEAM[shot.E.kind] ?? 'spray') : START[recipe[0]] ?? 'swish');
  await run('go', shot.E.ms);
  if (m.kind === 'status' && !miss) await run('hit', shot.E.after);
  if (m.kind === 'status' || miss) { clear(); shot = null; }
}

/** 打中：第二下以後先快速再出一次手，然後爆開。onBoom 在打中的那一刻呼叫（讓身體閃爍、畫面震動） */
export async function impact({ n = 0, mult = 1 }, onBoom = () => {}) {
  if (!shot) { sfx('hit'); onBoom(); return tween(260, () => {}); }
  if (n) { shot.E = shot.make(n); sfx('swish'); await run('go', shot.E.ms * 0.5); }
  const { E } = shot, s = (mult > 1 ? 1.75 : mult < 1 ? 0.85 : 1.25) * (n ? 0.8 : 1);
  sfx(IMPACT[E.burst] ?? 'hit');
  onBoom();
  const h = hurry();
  let t = 0, last = 0;
  while (t < 1) await tween(40, (k) => {
    const d = k < last ? k : k - last; last = k; t = Math.min(1, t + (d * 40) / (E.after * h.rate));
    apply('hit', t);
    E.f.x += E.dir * 12 * Math.sin(Math.min(1, t * 1.6) * Math.PI); // 被打退一步
    cur.front.burst(E.burst, E.D.x, E.D.y, t * 1.15, s);
    if (mult > 1) cur.front.tint('#ffffff', 0.5 * (1 - t * 5));
  });
  h.done();
  clear();
}
/** 這一招結束（換下一個人動作之前） */
export const endCast = () => { clear(); shot = null; };
/** 這一格地面要震多大 */
export const fxShake = () => cur?.shake ?? 0;
/** 測試用：直接擺出某一格 */
export function pose(move, stand, part, k, opt = {}) {
  const m = MOVES[move], recipe = FX[move];
  shot = { stand, E: makeStage({ ...stand, recipe, tilt: TILT[recipe[1]] ?? 0, element: m.element, effect: m.effect, status: m.kind === 'status', ...opt }) };
  apply(part, k);
  if (part === 'hit' && m.kind !== 'status') cur.front.burst(shot.E.burst, shot.E.D.x, shot.E.D.y, k * 1.15, 1.25);
}

// ───────── 畫 ─────────
const DOTS = { // 由新到舊的顏色
  fire: ['#fff6b0', '#ffc840', '#f87828', '#c03820'], water: ['#f4fdff', '#a8e4ff', '#58b0f0', '#2c74c4'], ice: ['#ffffff', '#d4f6ff', '#98d8f4', '#68b0dc'],
  rock: ['#dcc49c', '#ac885c', '#7c6444', '#5c4a34'], sand: ['#fff0b8', '#f0d078', '#cca858', '#a48444'], wind: ['#ffffff', '#dcfff2', '#a8e4cc', '#80c4ac'],
  elec: ['#ffffff', '#fff8a0', '#ffe030', '#f0a818'], smoke: ['#ffffff', '#e8e8ee', '#c4c4ce', '#a0a0ae'], star: ['#ffffff', '#fff4a8', '#ffd840', '#f0a030'],
  heal: ['#f4ffe8', '#b0fc9c', '#5cd86c', '#34a454'], magic: ['#ffecff', '#f8a8f4', '#cc68e4', '#8c44bc'], mud: ['#a8845c', '#86643c', '#64482a', '#4a341e'],
  milk: ['#ffffff', '#fffdf4', '#f0ece0', '#d8d2c4'], wool: ['#ffffff', '#f8f4e8', '#e4dcc8', '#ccc2ac'], oil: ['#fff8c0', '#ffe470', '#ecb83c', '#bc8424'],
  sauce: ['#fffcec', '#f8eabc', '#eccf90', '#ccac70'], chili: ['#ffb868', '#f4582c', '#cc241c', '#841812'], goo: ['#70707e', '#3c3c46', '#24242c', '#141418'],
  cement: ['#dcdcd6', '#b4b4ac', '#8c8c84', '#6c6c64'], tea: ['#ffecc8', '#e4a860', '#bc7836', '#844c1c'], pepper: ['#ffffff', '#c8bca8', '#7c6c5c', '#3c342c'], brick: ['#e08868', '#c06048', '#984434', '#6c3026'],
};
const MIXED = { // 每一顆固定一種顏色
  confetti: ['#ff6890', '#ffd040', '#58c8f8', '#80e070', '#c890ff'], gem: ['#ff5878', '#50d0ff', '#70e880', '#ffd848', '#c080ff'], key: ['#484854', '#686876', '#30303a', '#ff70b0', '#60d0ff'],
  gold: ['#ffe060', '#f8c030', '#fff0a0'], leaf: ['#8cc850', '#60a038', '#b4e070'], feather: ['#ffffff', '#f0ece4', '#e4e0d8'],
};
function dot({ kind, x, y, size, life, i }) {
  const mix = MIXED[kind], set = DOTS[kind];
  const s = Math.max(2, Math.round(size)), px = Math.round(x), py = Math.round(y);
  ctx.globalAlpha *= life > 0.7 ? Math.max(0, 1 - (life - 0.7) / 0.3) : 1;
  ctx.fillStyle = mix ? mix[i % mix.length] : (set ?? DOTS.star)[Math.max(0, Math.min(3, Math.floor(life * 4)))];
  if (kind === 'heal') { const t = Math.max(2, Math.round(s / 3)); ctx.fillRect(px - s / 2, py - t / 2, s, t); ctx.fillRect(px - t / 2, py - s / 2, t, s); }
  else if (kind === 'star' || kind === 'magic') { ctx.fillRect(px - s / 2, py - 1, s, 2); ctx.fillRect(px - 1, py - s / 2, 2, s); ctx.fillRect(px - s / 4, py - s / 4, s / 2, s / 2); }
  else if (kind === 'smoke' || kind === 'wool' || kind === 'milk' || kind === 'goo') { ctx.beginPath(); ctx.arc(px, py, s * 0.62, 0, 7); ctx.fill(); }
  else if (kind === 'ice' || kind === 'gem') { ctx.beginPath(); ctx.moveTo(px, py - s * 0.75); ctx.lineTo(px + s * 0.5, py); ctx.lineTo(px, py + s * 0.75); ctx.lineTo(px - s * 0.5, py); ctx.fill(); }
  else if (kind === 'wind') ctx.fillRect(px - s, py - 1, s * 2, 2);
  else if (kind === 'elec') { ctx.fillRect(px - s / 2, py - s / 2, s / 2, 2); ctx.fillRect(px - 1, py - s / 2, 2, s); ctx.fillRect(px, py + s / 2 - 2, s / 2, 2); }
  else if (kind === 'feather' || kind === 'leaf') { ctx.translate(px, py); ctx.rotate(life * 7 + i); ctx.beginPath(); ctx.ellipse(0, 0, s, s * 0.4, 0, 0, 7); ctx.fill(); }
  else if (kind === 'gold') { ctx.beginPath(); ctx.ellipse(px, py, s * 0.6 * Math.abs(Math.cos(life * 9 + i)) + 1, s * 0.6, 0, 0, 7); ctx.fill(); }
  else if (kind === 'confetti') ctx.fillRect(px - s / 2, py - s / 4, s * Math.abs(Math.cos(life * 9 + i)) + 1, s / 2);
  else ctx.fillRect(px - s / 2, py - s / 2, s, s);
}
function prop(c, dir) {
  const at = PROPS[c.name];
  if (!at) return;
  const [n, u, v, w, h] = at, img = sheets[n - 1], { r = 0, s = 1, px = 0.5, py = 0.5 } = c;
  if (!img) return dot({ kind: 'star', x: c.x, y: c.y, size: 20, life: 0.4, i: 0 }); // 圖沒載到也要看得出有東西
  ctx.translate(Math.round(c.x), Math.round(c.y));

  ctx.rotate(r * dir);
  ctx.scale(s * (c.sx ?? 1) * (dir < 0 && !c.noflip ? -1 : 1), s * (c.sy ?? 1));
  let sy = v, sh = h, oy = -h * py;
  if (c.half === 'top') sh = h / 2;
  if (c.half === 'bottom') { sy = v + h / 2; sh = h / 2; oy += h / 2; }
  if (c.rise !== undefined) { const seen = Math.max(0.01, Math.min(1, c.rise)); sh = h * seen; oy = -h * seen - h * Math.max(0, c.rise - 1); } // 從地面長出來
  ctx.drawImage(img, u, sy, w, sh, -w * px, oy, w, sh);
}
function zap({ x0, y0, x1, y1, seed }) {
  const pts = [[x0, y0]];
  for (let i = 1; i < 6; i++) { const t = i / 6, j = Math.sin(seed * 91 + i * 47) * 13; pts.push([x0 + (x1 - x0) * t + j * 0.5, y0 + (y1 - y0) * t + j]); }
  pts.push([x1, y1]);
  for (const [col, w] of [['#f8b818', 5], ['#fff8a0', 3], ['#ffffff', 1]]) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); }
}
const DRAW = {
  put: prop, dot, zap,
  burst({ name, x, y, f, s }) { if (bursts) ctx.drawImage(bursts, f * 96, BURSTS.indexOf(name) * 96, 96, 96, Math.round(x - 48 * s), Math.round(y - 48 * s), 96 * s, 96 * s); },
  arc({ x, y, r, a0, a1, color, w }) { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(x, y, r, Math.min(a0, a1), Math.max(a0, a1)); ctx.stroke(); },
  oval({ x, y, rx, ry, a0, a1, color, w }) { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, a0, a1); ctx.stroke(); },
  line({ x0, y0, x1, y1, color, w }) { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); },
  tint({ color }) { ctx.fillStyle = color; ctx.fillRect(-12, 0, W + 24, VIEW_H); },
  shade({ x, y, r }) { ctx.fillStyle = '#181420'; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.22, 0, 0, 7); ctx.fill(); },
  z({ x, y, s }) { ctx.lineJoin = 'round'; for (const [col, w] of [['#3c4468', 5], ['#ffffff', 2]]) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 5 * s, y); ctx.lineTo(x, y + 6 * s); ctx.lineTo(x + 5 * s, y + 6 * s); ctx.stroke(); } },
  arrow({ x, y, up, color }) { const d = up ? 1 : -1; for (const [col, o] of [['#ffffff', 2], [color, 0]]) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y - d * (11 + o)); ctx.lineTo(x + 8 + o, y + d * o * 0.4); ctx.lineTo(x - 8 - o, y + d * o * 0.4); ctx.fill(); ctx.fillRect(x - 3 - o, d > 0 ? y - 1 : y - 11 - o, 6 + 2 * o, 12 + o); } },
};
/** 畫其中一層：back 在人物後面，front 在人物前面 */
export function drawFx(layer) {
  if (!cur) return;
  const fade = cur.fade ?? 1;
  for (const c of cur[layer].list) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, (c.a ?? 1) * fade));
    if (ctx.globalAlpha > 0.01) DRAW[c.t](c, cur.dir);
    ctx.restore();
  }
}
