// 畫面與操作的共用工具：畫布、按鍵、文字框、選單、音效、繪圖小工具。
// 之後加地圖畫面、商店畫面時都共用這些。
import { setMuted } from './music.js';
import { getSprite, solid, SIZE } from './sprites.js';
import { dressed, PAD, DW, DH } from './wear-art.js';
import { lookOf } from './wear.js';

// ───────── 畫布 ─────────
// 舞台 384×288（4:3）：每個畫面都照這個大小排版，座標從舞台的左上角算起。
// 畫布鋪滿整支手機，舞台外面多出來的地方：地圖會一直畫下去，其他畫面鋪一層背景（backdrop.js）。
export const W = 384, H = 288;
/** 文字框：剛好放兩行字，盡量少擋到遊戲畫面。0～TALK.y 是上面的場景 */
export const TALK = { y: 222, h: 66 };
/** 文字框上面的場景（圖都是 384×192）怎麼擺。橫著拿：放大到貼齊文字框，左右會比舞台多一點；直著拿：維持原樣，貼著文字框 */
export const SCENE = { k: TALK.y / 192, x: (W / 2) * (1 - TALK.y / 192), y: 0 };
/** 在場景裡畫東西，座標照原本的 384×192 */
export function inScene(draw) {
  SCENE.on = true; // 外框的影子要跟著場景往下（backdrop.js）
  ctx.save();
  ctx.translate(SCENE.x, SCENE.y);
  ctx.scale(SCENE.k, SCENE.k);
  if (SCENE.k !== 1) { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; }
  draw();
  ctx.restore();
}
const cv = document.getElementById('screen');
export const ctx = cv.getContext('2d');
/** 整張畫布的四邊（舞台座標，所以 l、t 是 0 或負的）。s：遊戲的一點等於網頁的幾 px；tall：手機直著拿 */
export const VIEW = { l: 0, t: 0, r: W, b: H, s: 1, tall: false };
/** 沒有被按鍵和瀏海蓋住的範圍（舞台座標）：地圖上的主角、任務提示都放在這裡面 */
export const CLEAR = { l: 0, t: 0, r: W, b: H };

/** 算畫布多大、舞台放哪裡。能用多少空間一律用量的：瀏海、按鍵的位置每台手機都不一樣 */
export function fit() {
  const pad = document.querySelector('.dpad'), ab = document.querySelector('.ab');
  if (!pad || !ab || window.__stageOnly) return; // __stageOnly：截圖用的工具只要舞台
  const root = document.documentElement, vw = root.clientWidth, vh = root.clientHeight; // 不用 innerWidth：iPhone 被放大時它會跟著變小
  if (!vw || !vh) return;
  const css = getComputedStyle(root), top = parseFloat(css.getPropertyValue('--safe-t')) || 0;
  const Z = pad.parentElement.getBoundingClientRect(), Q = ab.getBoundingClientRect();
  const P = { top: Z.top + pad.offsetTop, right: Z.left + pad.offsetLeft + pad.offsetWidth }; // 細步搖桿會把十字鍵推著走，所以用原本的位置
  const dpr = window.devicePixelRatio || 1, tall = matchMedia('(orientation: portrait)').matches;
  // 橫的：舞台夾在左右按鍵中間，可以疊到一點點框線；直的：舞台貼在按鍵上面
  const l = tall ? 0 : P.right - 14, r = tall ? vw : Q.left + 14, b = tall ? Math.min(P.top, Q.top) - 8 : vh;
  const max = Math.max(0.5, Math.min((r - l) / W, (tall ? b - top : vh) / H));
  // 一點剛好等於整數個螢幕像素時，字的粗細才會一樣；為了整數要縮小太多的話，就寧可放大
  const whole = Math.floor(max * dpr + 0.001) / dpr, s = whole > max * 0.87 ? whole : max;
  const w = Math.max(W, Math.ceil(vw / s - 0.01)), h = Math.max(H, Math.ceil(vh / s - 0.01));
  const x = Math.max(0, Math.min(w - W, Math.round(tall ? (w - W) / 2 : (l + r) / 2 / s - W / 2)));
  const y = Math.max(0, Math.min(h - H, tall ? Math.floor(b / s) - H : Math.round((h - H) / 2)));
  Object.assign(VIEW, { l: -x, t: -y, r: w - x, b: h - y, s, tall });
  Object.assign(CLEAR, tall ? { l: -x, t: Math.min(0, Math.ceil(top / s) - y), r: w - x, b: H + 4 }
    : { l: Math.min(0, Math.ceil((P.right + 6) / s) - x), t: Math.min(0, Math.ceil(top / s) - y), r: Math.max(W, Math.floor((Q.left - 6) / s) - x), b: h - y });
  const k = tall ? 1 : TALK.y / 192;
  Object.assign(SCENE, { k, x: (W / 2) * (1 - k), y: tall ? TALK.y - 192 : 0 });
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  cv.style.width = `${w * s}px`;
  cv.style.height = `${h * s}px`;
}
window.addEventListener('resize', fit);
if (window.ResizeObserver) new ResizeObserver(fit).observe(document.querySelector('.console'));
fit();
const FAMILY = '"DotGothic16", "PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif';
export const FONT = `16px ${FAMILY}`;
export const BIG = `32px ${FAMILY}`;
/** 字的上緣到基線的距離。畫字一律用基線對齊：textBaseline = 'top' 在 iPhone 會低 4 像素，字會掉出框 */
export const baseOf = (font) => (font === BIG ? 29 : 14);
export const C = {
  bg: '#f6f4ea', ink: '#2c2c3c', soft: '#8a8c98', box: '#fdfcf6', line: '#d8d4c4',
  grass: '#cfdca8', grassDk: '#a9bf82', ball: '#f0648c', ballHi: '#ffd2df',
  hpG: '#46b45c', hpY: '#e6b632', hpR: '#e04848', exp: '#4c88e0', night: '#22202c',
  tight: '#f0648c', struggle: '#f08a2c', win: '#d09a10', good: '#3c7a3c', radar: '#2f7fdc',
};
export const ELEMENT_COL = { FIRE: '#e45a32', EARTH: '#a8743a', WIND: '#4ea468', WATER: '#4686d8' };
export const GRADE_COL = { CHOICE: '#7a6a58', PRIME: '#3c70c8', A5: '#d09a10' };

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const ease = (k) => 1 - (1 - k) * (1 - k);
export function tween(ms, fn) {
  return new Promise((res) => {
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / ms);
      fn(k);
      k < 1 ? requestAnimationFrame(step) : res();
    };
    requestAnimationFrame(step);
  });
}
export async function loadFont() {
  try {
    await Promise.race([document.fonts.load(FONT, '人類捕捉'), sleep(2500)]);
  } catch {}
}

// ───────── 音效（GB 方波嗶嗶聲）─────────
let ac = null;
let soundOn = true;
try { soundOn = localStorage.getItem('cth-sound') !== 'off'; } catch {}
const SFX = {
  blip: [[880, 0.04]], move: [[660, 0.03]], hit: [[160, 0.05], [90, 0.12]], throw: [[400, 0.06], [600, 0.12]],
  boing: [[220, 0.06], [440, 0.06], [330, 0.12]], squeeze: [[560, 0.03]], pop: [[300, 0.04], [80, 0.25]],
  caught: [[660, 0.1], [880, 0.1], [1320, 0.25]], faint: [[400, 0.1], [300, 0.1], [200, 0.3]], heal: [[520, 0.08], [780, 0.12]],
  rock: [[180, 0.06]], ping: [[990, 0.06], [1480, 0.1]],
  zap: [[1760, 0.02], [440, 0.03], [1980, 0.02], [330, 0.04], [1560, 0.05]], fall: [[1200, 0.07], [1000, 0.07], [800, 0.08], [600, 0.09]], power: [[220, 0.07], [330, 0.07], [440, 0.07], [660, 0.2]],
  lull: [[660, 0.16], [784, 0.16], [660, 0.2]], yell: [[300, 0.05], [420, 0.05], [300, 0.05], [420, 0.05], [280, 0.14]], magic: [[880, 0.05], [1175, 0.05], [740, 0.05], [1480, 0.1]],
  grow: [[260, 0.1], [310, 0.1], [370, 0.1], [440, 0.1], [520, 0.14]], clank: [[1320, 0.03], [990, 0.05], [1320, 0.12]], freeze: [[1960, 0.04], [2340, 0.04], [2790, 0.12]],
  drop: [[190, 0.05], [80, 0.12]], motor: [[62, 0.07], [78, 0.07], [62, 0.07]], bubble: [[420, 0.03], [640, 0.04]],
};
/** 沙沙聲做的音效（風、水、火、爆炸）：[濾波, 開始頻率, 結束頻率, 秒數, 音量] */
const HISS = {
  swish: ['bandpass', 700, 2600, 0.2, 0.2], rush: ['lowpass', 300, 1100, 0.45, 0.22], gust: ['bandpass', 420, 1300, 0.8, 0.22], gale: ['bandpass', 1500, 500, 0.35, 0.28],
  boom: ['lowpass', 1400, 70, 0.5, 0.4], thud: ['lowpass', 500, 60, 0.32, 0.5], rumble: ['lowpass', 160, 260, 0.6, 0.4], puff: ['bandpass', 900, 300, 0.25, 0.25],
  spray: ['highpass', 1800, 2600, 0.6, 0.1], splash: ['bandpass', 2400, 500, 0.4, 0.3], blaze: ['bandpass', 600, 1100, 0.65, 0.26],
};
let hiss = null;
function noise([type, from, to, dur, vol]) {
  if (!hiss) {
    hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = hiss.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime;
  src.buffer = hiss; src.loop = true;
  f.type = type; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.12); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(ac.destination);
  src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.02);
}
/** 播音效：名字，或直接給 [[頻率, 秒數], …] */
export function sfx(name) {
  if (!soundOn) return;
  try {
    ac ??= new (window.AudioContext || window.webkitAudioContext)();
    if (HISS[name]) return noise(HISS[name]);
    let t = ac.currentTime;
    for (const [f, d] of SFX[name] ?? name) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(name === 'squeeze' ? f + Math.random() * 120 : f, t);
      g.gain.setValueAtTime(0.065, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(ac.destination);
      o.start(t);
      o.stop(t + d + 0.02);
      t += d;
    }
  } catch {}
}
setMuted(!soundOn);
const soundBtn = document.getElementById('sound');
const syncSound = () => {
  soundBtn.textContent = soundOn ? '聲音 開' : '聲音 關';
  soundBtn.setAttribute('aria-pressed', String(soundOn));
};
soundBtn.addEventListener('click', () => {
  soundOn = !soundOn;
  setMuted(!soundOn);
  try { localStorage.setItem('cth-sound', soundOn ? 'on' : 'off'); } catch {}
  syncSound();
});
syncSound();

// ───────── 按鍵 ─────────
export const waiters = new Set();
export function emit(key) {
  for (const w of [...waiters]) w(key);
}
export function waitKey(keys) {
  return new Promise((res) => {
    const f = (k) => {
      if (keys.includes(k)) { waiters.delete(f); res(k); }
    };
    waiters.add(f);
  });
}
/** 每 100ms 檢查一次條件，直到成立（'ok'）、按 B 取消（'cancel'）或逾時（'timeout'） */
export async function waitUntil(pred, { cancel = false, timeoutMs = 0 } = {}) {
  let cancelled = false;
  const f = (k) => { if (cancel && k === 'B') cancelled = true; };
  waiters.add(f);
  try {
    const t0 = performance.now();
    for (;;) {
      if (pred()) return 'ok';
      if (cancelled) return 'cancel';
      if (timeoutMs && performance.now() - t0 > timeoutMs) return 'timeout';
      await sleep(100);
    }
  } finally {
    waiters.delete(f);
  }
}
const KEYMAP = {
  ArrowUp: 'UP', ArrowDown: 'DOWN', ArrowLeft: 'LEFT', ArrowRight: 'RIGHT',
  w: 'UP', s: 'DOWN', a: 'LEFT', d: 'RIGHT',
  z: 'A', Z: 'A', ' ': 'A', Enter: 'A', j: 'A',
  x: 'B', X: 'B', Escape: 'B', Backspace: 'B', k: 'B',
};
// 按住方向鍵（地圖走路用）：記住目前按著的方向，最後按下的優先
const DIRS = ['UP', 'DOWN', 'LEFT', 'RIGHT'];
const held = [];
let tapped = null; // 很快按一下就放開的方向，也要算走一步
let aHeld = false; // 按住 A：文字快轉
export const aDown = () => aHeld;
/** 最近一次按方向鍵：dir 現在的方向、t0 什麼時候按的、up 放開了沒、used 走過了沒。手指滑到別的方向還算同一次（細步搖桿用） */
export let stroke = { dir: null, t0: 0, up: true, used: true };
export const hold = (k) => {
  if (k === 'A') aHeld = true;
  if (!DIRS.includes(k)) return;
  tapped = k;
  if (!held.length) stroke = { dir: k, t0: performance.now(), up: false, used: false };
  if (!held.includes(k)) held.push(k);
  stroke.dir = k;
};
export const release = (k) => {
  if (k === 'A') aHeld = false;
  const i = held.indexOf(k);
  if (i < 0) return;
  held.splice(i, 1);
  if (held.length) stroke.dir = held.at(-1); else stroke.up = true;
};
/** 目前要走的方向：按住的方向優先，沒有的話看剛剛有沒有點一下 */
export function heldDir() {
  const d = held.at(-1) ?? tapped;
  tapped = null;
  return d ?? null;
}
export const clearTap = () => (tapped = null);
const typing = (e) => e.target?.closest?.('.panel');
window.addEventListener('keydown', (e) => {
  if (typing(e)) return;
  const k = KEYMAP[e.key];
  if (!k) return;
  e.preventDefault();
  if (!e.repeat) { hold(k); emit(k); }
});
window.addEventListener('keyup', (e) => {
  const k = KEYMAP[e.key];
  if (k) release(k);
});
window.addEventListener('blur', () => { held.length = 0; aHeld = false; stroke.up = true; });
for (const btn of document.querySelectorAll('[data-key]')) {
  if (btn.closest('.dpad')) continue; // 十字鍵交給搖桿處理（stick.js）
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    btn.classList.add('is-down');
    hold(btn.dataset.key);
    emit(btn.dataset.key);
  });
  const up = () => { btn.classList.remove('is-down'); release(btn.dataset.key); };
  btn.addEventListener('pointerup', up);
  btn.addEventListener('pointerleave', up);
  btn.addEventListener('pointercancel', up);
}
document.addEventListener('contextmenu', (e) => { if (!typing(e)) e.preventDefault(); });

// ───────── 文字輸入面板（匯出／匯入存檔用）─────────
// 畫布不能打字，所以蓋一層網頁的文字框上去。回傳使用者按的按鈕索引（取消 = -1）和文字框內容。
export function panel({ title, note = '', value = '', readonly = false, noKeyboard = false, buttons }) {
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.className = 'panel';
    el.dataset.native = ''; // 這裡要能捲動、選字（給 mobile-guard.js 看的）
    el.innerHTML = `<div class="panel-box" role="dialog" aria-modal="true"><h2></h2><p></p><textarea spellcheck="false" autocomplete="off"></textarea><div class="panel-msg" aria-live="polite"></div><div class="panel-btns"></div></div>`;
    el.querySelector('h2').textContent = title;
    el.querySelector('p').textContent = note;
    const ta = el.querySelector('textarea');
    ta.value = value;
    ta.readOnly = readonly;
    // 只需要貼上時不叫出鍵盤（手機鍵盤會把面板推出畫面）；長按一樣可以選「貼上」
    if (noKeyboard) ta.inputMode = 'none';
    const msg = el.querySelector('.panel-msg');
    const done = (i) => {
      // 收起手機鍵盤、把畫面捲回原位，不然遊戲畫面會停在被推上去的位置
      ta.blur();
      el.remove();
      window.scrollTo(0, 0);
      resolve({ i, value: ta.value });
    };
    buttons.forEach((b, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = b.label;
      btn.addEventListener('click', async () => {
        if (b.onClick) { const keep = await b.onClick(ta, (t) => (msg.textContent = t)); if (keep) return; }
        done(b.cancel ? -1 : i);
      });
      el.querySelector('.panel-btns').append(btn);
    });
    document.body.append(el);
    if (readonly) { ta.focus(); ta.select(); } else if (!noKeyboard) ta.focus();
  });
}

/** 複製文字：先用剪貼簿 API，不行就用舊方法；都不行回傳 false */
export async function copyText(ta) {
  try { await navigator.clipboard.writeText(ta.value); return true; } catch {}
  try { ta.focus(); ta.select(); ta.setSelectionRange(0, ta.value.length); return document.execCommand('copy'); } catch { return false; }
}

// ───────── 文字框 ─────────
// walking：正在地圖上走；touch(階段, x, y)：點到畫面上沒有按鈕的地方時叫它（點地圖走路）
export const UI = { text: null, menu: null, hot: [], walking: false, touch: null };
// 畫面上可以用手指直接點的地方：點下去等於按那個鍵。每一格重畫時重新登記，沒畫出來的就點不到
export const hot = (x, y, w, h, key) => UI.hot.push({ x, y, w, h, key });
const spotOf = (e) => [e.offsetX / VIEW.s + VIEW.l, e.offsetY / VIEW.s + VIEW.t];
let finger = null;
cv.addEventListener('pointerdown', (e) => {
  const [x, y] = spotOf(e);
  const b = UI.hot.findLast((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h); // 後面畫的疊在上面，先算它
  if (b) { e.preventDefault(); return emit(b.key); }
  if (!UI.touch) return;
  e.preventDefault();
  finger = e.pointerId;
  cv.setPointerCapture?.(finger);
  UI.touch('down', x, y);
});
cv.addEventListener('pointermove', (e) => { if (e.pointerId === finger) UI.touch?.('move', ...spotOf(e)); });
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, (e) => { if (e.pointerId === finger) { finger = null; UI.touch?.('up', ...spotOf(e)); } });
export const TEXT_X = 18, TEXT_W = W - 36;

export function wrap(text, maxW) {
  ctx.font = FONT;
  const lines = [];
  let cur = '';
  for (const ch of text) {
    if (ch === '\n') { lines.push(cur); cur = ''; continue; }
    if (cur && ctx.measureText(cur + ch).width > maxW) {
      // 標點不放在行首：把前一個字一起帶到下一行
      const carry = '，。、！？：；」』）'.includes(ch) && cur.length > 1 ? cur.slice(-1) : '';
      lines.push(carry ? cur.slice(0, -1) : cur);
      cur = carry + ch;
    } else cur += ch;
  }
  if (cur) lines.push(cur);
  return lines;
}

// 文字速度（設定選單可以改），每個字之間的毫秒數
export const TEXT_SPEEDS = { 慢: 50, 中: 30, 快: 10 };
let textSpeed = '中';
try { textSpeed = TEXT_SPEEDS[localStorage.getItem('cth-textspeed')] ? localStorage.getItem('cth-textspeed') : '中'; } catch {}
export const getTextSpeed = () => textSpeed;
export function setTextSpeed(v) {
  textSpeed = v;
  try { localStorage.setItem('cth-textspeed', v); } catch {}
}

function typeOut() {
  return new Promise((res) => {
    let skip = aHeld;
    const f = (k) => { if (k === 'A' || k === 'B') skip = true; };
    waiters.add(f);
    const iv = setInterval(() => {
      const T = UI.text;
      if (!T) { clearInterval(iv); waiters.delete(f); return res(); } // 字已經被收走了
      T.n = skip || aHeld ? T.total : T.n + 1;
      if (T.n >= T.total) { clearInterval(iv); waiters.delete(f); res(); }
    }, TEXT_SPEEDS[textSpeed]);
  });
}

/** 等玩家按 A/B 翻頁；按住 A 不放時，每頁停一下就自動翻（快轉） */
function waitPage() {
  return new Promise((res) => {
    let timer = null;
    const done = () => { waiters.delete(f); clearInterval(timer); res(); };
    const f = (k) => { if (k === 'A' || k === 'B') done(); };
    waiters.add(f);
    let heldFor = 0;
    timer = setInterval(() => {
      heldFor = aHeld ? heldFor + 50 : 0;
      if (heldFor >= 250) done();
    }, 50);
  });
}

/** 在文字框顯示一段話。wait=false 時打完字就繼續（用在選單提示） */
export async function say(text, { wait = true, width = TEXT_W } = {}) {
  const lines = wrap(text, width);
  for (let i = 0; i < lines.length; i += 2) {
    const page = lines.slice(i, i + 2);
    UI.text = { lines: page, n: 0, total: page.join('').length, arrow: false };
    await typeOut();
    if (wait || i + 2 < lines.length) {
      UI.text.arrow = true;
      await waitPage();
      sfx('blip');
    }
  }
}
/** 立刻顯示文字（不打字、不等按鍵），用在「等待中……」之類的狀態 */
export function show(text, width = TEXT_W) {
  const lines = wrap(text, width).slice(0, 2);
  UI.text = { lines, n: lines.join('').length, total: lines.join('').length, arrow: false };
}
export const clearText = () => (UI.text = null);

/**
 * 選單。box: {x, y, w, h, rowH, cols?, colW?, rows?, extra?, side?, col?(第幾項) 字的顏色, keys? 另外要接的鍵}；{hidden: true} 只管按鍵，清單由場景自己畫
 * side(M)：單排清單按 ▶ 打開的頁（例如看招式）。先收起清單，看完放回來；要換游標位置就改 M.index、M.top
 * 回傳選到的索引；按 B 取消回傳 -1。guard：打開後先不理按鍵幾毫秒（前一個畫面還在連按 A 時才不會誤選）
 * onMove(i)：游標停在第幾項（一打開也會叫一次），用來換說明文字
 * aside：第幾項不排進格子，做成右邊一顆直的按鈕（一定是最後一項；點一下就決定）；padX、padY：格子的字離框多遠；panel：這份清單下面的文字框要多高
 */
export function menu(items, box, { cancel = true, start = 0, guard = 0, onMove = () => {} } = {}) {
  // 舊的選單座標是照 320 寬寫的：貼齊右邊的選單，自動移到新的右邊
  if (box.x > 0 && box.x + box.w === 320) box = { ...box, x: box.x + W - 320 };
  return new Promise((res) => {
    const cols = box.cols ?? 1;
    const rows = box.rows ?? Math.ceil(items.length / cols);
    const M = (UI.menu = { items, index: start, top: 0, rows, cols, ...box });
    const n = items.length, { aside } = box, grid = aside ?? n, open = performance.now() + guard;
    let from = Math.min(cols, grid) - 1; // 從哪一格走到旁邊那顆按鈕的
    const f = (k) => {
      if (performance.now() < open) return;
      let i = M.index;
      if (k.startsWith('PICK')) { // 手指點一列：先選到那一列，再點一次等於按 A
        const to = Number(k.slice(4));
        if (to !== i) { M.index = i = to; onMove(to); if (to !== aside) { sfx('move'); return; } }
        k = 'A';
      }
      if (M.keys?.includes(k)) { // 呼叫的人自己要處理的鍵（例如背包的 ◀▶ 換分類）：回傳鍵的名字
        waiters.delete(f);
        UI.menu = null;
        return res(k);
      }
      if (grid < n && i === aside) { if (k === 'LEFT') i = from; }
      else if (grid < n && k === 'RIGHT' && (i % cols === cols - 1 || i === grid - 1)) { from = i; i = aside; }
      else {
        if (k === 'UP') i -= cols;
        if (k === 'DOWN') i += cols;
        if (cols > 1 && k === 'LEFT') i -= 1;
        if (cols > 1 && k === 'RIGHT') i += 1;
        if (cols === 1) i = (i + n) % n;
        else if (i >= grid && k === 'DOWN' && Math.floor(M.index / cols) < Math.floor((grid - 1) / cols)) i = grid - 1; // 最後一排沒有排滿：停在最後一個
        else if (i < 0 || i >= grid) i = M.index;
      }
      if (i !== M.index) {
        sfx('move');
        M.index = i;
        if (cols === 1) {
          if (M.index < M.top) M.top = M.index;
          if (M.index >= M.top + rows) M.top = M.index - rows + 1;
        }
        onMove(i);
      } else if (k === 'A') {
        waiters.delete(f);
        UI.menu = null;
        sfx('blip');
        res(M.index);
      } else if (k === 'B' && cancel) {
        waiters.delete(f);
        UI.menu = null;
        res(-1);
      } else if (k === 'RIGHT' && M.side) {
        waiters.delete(f);
        UI.menu = null;
        sfx('blip');
        M.side(M).then(() => { UI.menu = M; waiters.add(f); });
      }
    };
    waiters.add(f);
    onMove(start);
  });
}

// ───────── 繪圖小工具 ─────────
export function box(x, y, w, h) {
  ctx.fillStyle = C.box;
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 2, w - 4, h - 4, 6);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = C.line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x + 7, y + 7, w - 14, h - 14, 3);
  ctx.stroke();
}
export function text(s, x, y, col = C.ink, font = FONT, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = col;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y + baseOf(font));
  ctx.textAlign = 'left';
}
export function cursor(x, y) {
  ctx.fillStyle = C.ink;
  ctx.beginPath();
  ctx.moveTo(x, y + 2);
  ctx.lineTo(x + 8, y + 8);
  ctx.lineTo(x, y + 14);
  ctx.fill();
}
/**
 * 畫一個角色。white：變成白影的程度 0~1。
 * wear：身上穿的衣服。不給就自己查（自己養的牲畜一定穿著牠的衣服）；別人的牲畜要給，null 是沒穿
 */
export function sprite(id, x, y, scale = 4, { flip = false, smooth = false, white = 0, wear = lookOf(id) } = {}) {
  const s = SIZE * scale, img = getSprite(id), k = s / 112;
  const worn = wear && dressed(id, wear); // 穿好的圖比較大張，四周多留了放帽子的空間
  const put = (cv) => (worn ? ctx.drawImage(cv, x - PAD * k, y - PAD * k, DW * k, DH * k) : ctx.drawImage(cv, x, y, s, s));
  ctx.save();
  // 大圖縮很小（地圖上走路）時開平滑，不然會花掉
  ctx.imageSmoothingEnabled = smooth || img.width >= s * 3;
  ctx.imageSmoothingQuality = 'high';
  if (flip) { ctx.translate(x + s, y); ctx.scale(-1, 1); x = 0; y = 0; }
  if (white < 1) put(worn || img);
  if (white > 0) { ctx.globalAlpha *= white; put(worn ? dressed(id, wear, '#ffffff') : solid(id, '#ffffff')); }
  ctx.restore();
}
/** 還沒遇過的人類：只畫剪影 */
export function shadow(id, x, y, size) {
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(solid(id, '#4a4858'), x, y, size, size);
}
/** 覺醒的人類身上的紅光，火星一直往上飄。(x, y) 是身體中心，r 是光有多大 */
export function aura(x, y, r, now) {
  ctx.save();
  const glow = ctx.createRadialGradient(x, y, r * 0.15, x, y, r);
  glow.addColorStop(0, `rgba(255,64,24,${0.62 + 0.18 * Math.sin(now / 240)})`);
  glow.addColorStop(0.55, `rgba(255,56,20,${0.24 + 0.08 * Math.sin(now / 240)})`);
  glow.addColorStop(1, 'rgba(255,40,16,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  for (let i = 0; i < 9; i++) {
    const p = (now / 1100 + i * 0.37) % 1, s = Math.max(1.5, r * 0.07 * (1.3 - p));
    ctx.globalAlpha = 1 - p;
    ctx.fillStyle = i % 2 ? '#ff5a2a' : '#ffb63c';
    ctx.fillRect(x + Math.sin(i * 2.6) * r * 0.75 + Math.sin(now / 300 + i) * 2, y + r * 0.65 - p * r * 1.5, s, s * 2);
  }
  ctx.restore();
}
/** 指路箭頭：尖端在 (x, y) 上方，angle 是轉多少（0 是朝下） */
export function arrow(x, y, angle, col, now) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.translate(0, Math.sin(now / 160) * 3 - 3);
  ctx.beginPath();
  for (const [ax, ay] of [[-3, -14], [3, -14], [3, -5], [9, -5], [0, 6], [-9, -5], [-3, -5]]) ctx.lineTo(ax, ay);
  ctx.closePath();
  ctx.fillStyle = col; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
  ctx.fill(); ctx.stroke();
  ctx.restore();
}
/** 鐵鏈：從 (x0, y0) 垂到 (x1, y1)，正面的圓環和側面的鏈環一個接一個。s 是大小 */
export function chain(x0, y0, x1, y1, s = 1) {
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / (3 * s)));
  const at = (k) => [Math.round(x0 + ((x1 - x0) * k) / n), Math.round(y0 + ((y1 - y0) * k) / n + Math.sin((k / n) * Math.PI) * 3 * s)];
  const dot = (col, x, y, dx, dy, w, h) => { ctx.fillStyle = col; ctx.fillRect(x + dx * s, y + dy * s, w * s, h * s); };
  for (let k = 1; k <= n; k += 2) {
    const [x, y] = at(k);
    dot('#4e545e', x, y, 0, -1, 1, 3);
  }
  for (let k = 0; k <= n; k += 2) { // 圓環中間鏤空，看得到後面
    const [x, y] = at(k);
    dot('#a9b0ba', x, y, -1, -1, 1, 3);
    dot('#666d78', x, y, 1, -1, 1, 3);
    dot('#8d949f', x, y, 0, -2, 1, 1);
    dot('#5a606b', x, y, 0, 2, 1, 1);
  }
}
export function hpBar(x, y, w, hp, max) {
  const r = Math.max(0, hp / max);
  ctx.fillStyle = C.ink;
  ctx.fillRect(x - 2, y - 2, w + 4, 10);
  ctx.fillStyle = C.line;
  ctx.fillRect(x, y, w, 6);
  ctx.fillStyle = r > 0.5 ? C.hpG : r > 0.2 ? C.hpY : C.hpR;
  ctx.fillRect(x, y, Math.round(w * r), 6);
}
export function chip(label, x, y, col) {
  ctx.font = FONT;
  const w = ctx.measureText(label).width + 8;
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.roundRect(x, y - 1, w, 21, 3); // 高度留夠，字才不會被切到
  ctx.fill();
  text(label, x + 4, y + 1, '#ffffff');
  return w;
}
/** 星級：深色底的一排黃星星。回傳寬度 */
export function starTag(n, x, y) {
  const w = n * 13 + 9;
  ctx.fillStyle = 'rgba(32,32,40,0.85)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 19, 5); ctx.fill();
  ctx.fillStyle = n >= 4 ? '#ff9a5c' : '#ffd84c';
  for (let i = 0; i < n; i++) {
    ctx.beginPath();
    for (let k = 0; k < 10; k++) { const a = (k * Math.PI) / 5 - Math.PI / 2, r = k % 2 ? 2.7 : 6; ctx.lineTo(x + 11 + i * 13 + Math.cos(a) * r, y + 10 + Math.sin(a) * r); }
    ctx.fill();
  }
  return w;
}

/** 畫面上的按鈕：手指點，或按 key 那個鍵都可以。right：右邊對齊哪裡（給 left 就改成對齊左邊）；點得到的範圍比看起來大一圈 */
export function button(label, right, y, key, { col = C.ink, left = null } = {}) {
  const w = textWidth(label) + 14, x = left ?? right - w;
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.roundRect(x, y, w, 22, 5); ctx.fill();
  text(label, x + 7, y + 3, '#ffffff');
  hot(x - 12, y - 8, w + 24, 38, key);
}
export function textWidth(s) {
  ctx.font = FONT;
  return ctx.measureText(s).width;
}
/** 文字框和裡面的字。下面要放三行說明的清單（選單的 panel），框會高一點 */
export function talkBox() {
  const h = UI.menu?.panel ?? TALK.h;
  box(0, H - h, W, h);
  if (h > TALK.h) drawText(H - h + 18, 32); else drawText();
}
/** 寫出目前的字。y：第一行的高度；step：行距 */
export function drawText(y = TALK.y + 12, step = 24) {
  const T = UI.text;
  if (!T) return;
  let left = T.n;
  T.lines.forEach((ln, i) => {
    const s = ln.slice(0, Math.max(0, left));
    left -= ln.length;
    text(s, TEXT_X, y + i * step);
  });
  if (T.arrow && Math.floor(performance.now() / 400) % 2 === 0) {
    ctx.fillStyle = C.ink;
    ctx.beginPath();
    ctx.moveTo(W - 34, H - 13); ctx.lineTo(W - 22, H - 13); ctx.lineTo(W - 28, H - 6);
    ctx.fill();
  }
  if (T.arrow) hot(0, y - 18, W, H - y + 18, 'A'); // 等翻頁的時候，點文字框也可以翻
}
export function drawMenu() {
  const M = UI.menu;
  if (!M || M.hidden) return;
  box(M.x, M.y, M.w, M.h);
  if (M.cols > 1) {
    const last = Math.ceil((M.aside ?? M.items.length) / M.cols) - 1;
    M.items.forEach((it, i) => {
      if (i === M.aside) { // 右邊那顆直的按鈕，跟格子一樣高
        const w = 62, x = M.x + M.w - w - 10, on = i === M.index, lines = wrap(it, w - 12);
        ctx.fillStyle = on ? C.grass : '#efece0'; ctx.strokeStyle = on ? C.ink : C.line; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(x, M.y + 11, w, M.h - 22, 5); ctx.fill(); ctx.stroke();
        lines.forEach((l, k) => text(l, x + w / 2, M.y + M.h / 2 - lines.length * 9.5 + 1 + k * 19, C.ink, FONT, 'center'));
        hot(x - 6, M.y, w + 16, M.h, `PICK${i}`);
        return;
      }
      const row = Math.floor(i / M.cols), x = M.x + (M.padX ?? 30) + (i % M.cols) * M.colW, y = M.y + (M.padY ?? 16) + row * M.rowH;
      text(it, x, y, M.col?.(i));
      if (i === M.index) cursor(x - 14, y);
      const top = row ? y + 8 - M.rowH / 2 : M.y, foot = row === last ? M.y + M.h : y + 8 + M.rowH / 2; // 最上、最下那一排點到框邊都算
      hot(x - 22, top, M.colW, foot - top, `PICK${i}`);
    });
  } else {
    M.items.slice(M.top, M.top + M.rows).forEach((it, i) => {
      const y = M.y + 14 + i * M.rowH;
      text(it, M.x + 30, y, M.col?.(M.top + i));
      if (M.top + i === M.index) cursor(M.x + 16, y);
      hot(M.x + 4, y + 8 - M.rowH / 2, M.w - 8, M.rowH, `PICK${M.top + i}`); // 手指點一下選到這一列，再點一下就是決定
    });
    if (M.items.length > M.rows) {
      const total = M.items.length;
      const h = M.h - 28;
      ctx.fillStyle = C.line;
      ctx.fillRect(M.x + M.w - 14, M.y + 14, 4, h);
      ctx.fillStyle = C.ink;
      ctx.fillRect(M.x + M.w - 14, M.y + 14 + (h * M.top) / total, 4, (h * M.rows) / total);
    }
  }
  M.extra?.(M.index);
}
export function ball(x, y, r, { alpha = 1, squash = 0 } = {}) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, y, r * (1 + squash), r * (1 - squash), 0, 0, Math.PI * 2);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = C.ball;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.lineWidth = r > 14 ? 4 : 3;
  ctx.strokeStyle = C.ink;
  ctx.stroke();
  ctx.globalAlpha = Math.min(1, alpha + 0.4);
  ctx.fillStyle = C.ballHi;
  ctx.beginPath();
  ctx.ellipse(x - r * 0.42, y - r * 0.42, r * 0.22, r * 0.14, -0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
