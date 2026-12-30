// 搖桿和按鍵模式。外觀是十字鍵，用起來像手遊的虛擬搖桿：左半邊任何地方按下都算，按住不放可以直接滑動換方向。
// 四種模式讓玩家自己選（設定 → 按鍵模式，或畫面上的「操作」小按鈕）：十字鍵或細步搖桿，再看要不要加上點地圖。走路的規則在 overworld.js 的 explore()。
import { hold, release, emit, UI } from './ui.js';

// fine：細步搖桿；tap：可以點地圖走路；short：小按鈕上的字
export const KEY_MODES = {
  cross: { name: '十字鍵', tip: '原本的按法。\n按住一個方向，就一直往那邊走。' },
  fine: { name: '細步搖桿', fine: true, tip: '輕點只轉頭或走一格，按住才會一直走。\n手指稍微一滑就轉彎，走過頭會自己修正。' },
  tapcross: { name: '點地圖＋十字鍵', short: '點圖十字', tap: true, tip: '點哪裡就走到哪裡，點人就過去講話。\n左邊的十字鍵照樣能用。' },
  map: { name: '點地圖＋細步搖桿', short: '點圖細步', fine: true, tap: true, tip: '點哪裡就走到哪裡，點人就過去講話。\n左邊的細步搖桿也能一起用。' },
};
let mode = 'cross';
try { if (KEY_MODES[localStorage.getItem('cth-keys')]) mode = localStorage.getItem('cth-keys'); } catch {}
export const keyMode = () => mode;
/** 現在是不是細步搖桿、能不能點地圖走路 */
export const isFine = () => !!KEY_MODES[mode].fine, canTap = () => !!KEY_MODES[mode].tap;
const btn = document.getElementById('keys');
const sync = () => { if (btn) btn.textContent = `操作 ${KEY_MODES[mode].short ?? KEY_MODES[mode].name}`; };
export function setKeyMode(m) {
  mode = m;
  try { localStorage.setItem('cth-keys', m); } catch {}
  sync();
}
btn?.addEventListener('click', () => {
  const ids = Object.keys(KEY_MODES);
  setKeyMode(ids[(ids.indexOf(mode) + 1) % ids.length]);
  dispatchEvent(new Event('cth-keys')); // main.js 會跳出說明
});
sync();

const zone = document.querySelector('.left'), pad = document.querySelector('.dpad');
if (zone && pad) {
  const LEASH = 36; // 細步搖桿：圓心離手指最多這麼遠（px），再遠就跟過去，所以往旁邊滑一點點就會轉彎
  const thumb = pad.querySelector('.thumb');
  const arms = Object.fromEntries([...pad.querySelectorAll('[data-key]')].map((b) => [b.dataset.key, b]));
  let pid = null, cur = null, home = null, cx = 0, cy = 0, rest = 0, again = 0;
  const repeat = () => { if (cur && !UI.walking) { emit(cur); again = setTimeout(repeat, 120); } }; // 選單裡按住就一直往下選
  const setDir = (d) => {
    if (d === cur) return;
    const old = cur;
    cur = d;
    if (old) arms[old]?.classList.remove('is-down');
    if (d) { arms[d]?.classList.add('is-down'); hold(d); emit(d); }
    if (old) release(old); // 先按新的再放舊的：滑過去還算同一次按
    clearTimeout(again);
    if (d && isFine() && !UI.walking) again = setTimeout(repeat, 400);
  };
  const update = (e) => {
    const free = isFine();
    let dx = e.clientX - cx, dy = e.clientY - cy, dist = Math.hypot(dx, dy);
    if (free && dist > LEASH) {
      const k = 1 - LEASH / dist;
      cx += dx * k; cy += dy * k; dx -= dx * k; dy -= dy * k; dist = LEASH;
      pad.style.transform = `translate(${cx - home.x}px, ${cy - home.y}px)`;
    }
    const max = home.size / 2, k = dist > max ? max / dist : 1;
    thumb.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    if (dist < (free ? 11 : home.size * 0.14)) { // 中間的不動區
      if (!free) return setDir(null);
      rest ||= setTimeout(() => { rest = 0; setDir(null); }, 90); // 只是滑過去的話不要停下來
      return;
    }
    clearTimeout(rest); rest = 0;
    const ax = Math.abs(dx), ay = Math.abs(dy), keep = free ? 0.87 : 0.7;
    // 推到斜角時維持原本的方向，避免在兩個方向之間亂跳
    if (cur && (cur === 'LEFT' || cur === 'RIGHT' ? ax >= ay * keep && Math.sign(dx) === (cur === 'RIGHT' ? 1 : -1)
      : ay >= ax * keep && Math.sign(dy) === (cur === 'DOWN' ? 1 : -1))) return;
    setDir(ax > ay ? (dx > 0 ? 'RIGHT' : 'LEFT') : dy > 0 ? 'DOWN' : 'UP');
  };
  zone.addEventListener('pointerdown', (e) => {
    if (pid !== null) return;
    e.preventDefault();
    pid = e.pointerId;
    zone.setPointerCapture?.(pid);
    const z = zone.getBoundingClientRect();
    home = { x: z.left + pad.offsetLeft + pad.offsetWidth / 2, y: z.top + pad.offsetTop + pad.offsetHeight / 2, size: pad.offsetWidth };
    [cx, cy] = [home.x, home.y];
    // 細步搖桿：按在十字鍵上照樣有方向；按在旁邊，那裡就是新的圓心
    if (isFine() && Math.hypot(e.clientX - cx, e.clientY - cy) > home.size * 0.6) {
      [cx, cy] = [e.clientX, e.clientY];
      pad.style.transform = `translate(${cx - home.x}px, ${cy - home.y}px)`;
    }
    pad.classList.add('on');
    thumb.classList.add('on');
    update(e);
  });
  zone.addEventListener('pointermove', (e) => { if (e.pointerId === pid) update(e); });
  const end = (e) => {
    if (e.pointerId !== pid) return;
    pid = null;
    clearTimeout(rest); rest = 0;
    setDir(null);
    pad.classList.remove('on');
    thumb.classList.remove('on');
    thumb.style.transform = pad.style.transform = '';
  };
  zone.addEventListener('pointerup', end);
  zone.addEventListener('pointercancel', end);
  zone.addEventListener('lostpointercapture', end);
}
