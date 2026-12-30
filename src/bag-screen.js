// 背包畫面：上面是分類，左邊清單，右邊是圖（衣服那一頁是牠穿起來的樣子），下面是說明。
// 操作：◀▶ 換分類、▲▼ 選、A 使用、B 離開；分類和每一列都可以直接用手指點。
// 這裡只負責「選」，東西用下去會怎樣在 main.js 的 fieldBag、battleBag。
import { W, H, ctx, C, FONT, UI, box, text, chip, cursor, hot, sprite, wrap, menu, sfx, clearText, drawText, drawMenu, textWidth } from './ui.js';
import { G } from './save.js';
import { ITEMS } from './data/items.js';
import { WEAR } from './data/wear.js';
import { hasWear, setOf } from './wear.js';
import { nameOf } from './individual.js';
import { battleBg } from './scenes.js';
import { drawItem } from './item-art.js';
import { keyItems } from './key-items.js';

/** 分類。kinds：放哪些種類的道具；empty：這一頁是空的時候說什麼 */
const TABS = {
  FOOD: { name: '補品', kinds: ['heal', 'revive', 'pp', 'cure', 'level', 'boost'], empty: '補品吃完了。\n超商有在賣。' },
  BALL: { name: '寶貝球', kinds: ['ball'], empty: '一顆球都沒有了。\n快去超商買。' },
  TOOL: { name: '道具', kinds: ['stage', 'repel', 'queue', 'lure', 'bogo'], empty: '這裡是空的。\n超商有在賣。' },
  WEAR: { name: '衣服' },
  KEY: { name: '重要', empty: '重要的東西會放在這裡。' },
};
const LW = 214, TOP = 34, ROWS = 5, ROW = 29, Y0 = TOP + 12;

let V = null; // { tabs, tab, rows, index, top, mode, hop 剛換好衣服的時間 }
/** 上次停在哪一頁、哪一樣：地圖上和戰鬥中分開記 */
const last = {};

/** 某一頁有哪些東西：[{ id, name, n 幾個, off 現在不能用的原因, note 名字下面多寫的一行 }] */
function rowsOf(tab, { off = () => null, note = () => null, hide = false }) {
  if (tab === 'WEAR') {
    const on = setOf(G.animal);
    return [
      { id: 'NONE', name: '不穿衣服', on: on === null, desc: '什麼都不穿。買家以前比較喜歡這樣。' },
      ...WEAR.filter((w) => w.set).map((w) => (hasWear(w.id)
        ? { id: w.id, name: `「${w.set}」整套`, on: on === w.id, desc: `怎麼來的：${w.from}` }
        : { id: w.id, name: '？？？', off: `${w.from}，就拿得到這一套。`, hidden: true })),
      { id: 'CLOSET', name: '自己搭配…', on: on === 'MIX', desc: '帽子、衣服、配件，一件一件混著穿。' },
    ];
  }
  if (tab === 'KEY') return keyItems();
  return Object.entries(G.bag).filter(([id, n]) => n > 0 && TABS[tab].kinds.includes(ITEMS[id]?.kind))
    .map(([id, n]) => ({ id, n, name: ITEMS[id].name, desc: ITEMS[id].desc, off: off(ITEMS[id]), note: note(ITEMS[id]) }))
    .filter((r) => !hide || !r.off)
    .sort((a, b) => !!a.off - !!b.off || Object.keys(ITEMS).indexOf(a.id) - Object.keys(ITEMS).indexOf(b.id));
}

/**
 * 打開背包選一樣。mode：記住上次位置用的名字；tabs：開哪幾頁、第一次先看哪一頁（first）；
 * off(道具)：現在不能用的原因，沒問題就回傳 null；hide：不能用的乾脆不列；note(道具)：右邊圖下面多寫的一行。
 * 回傳 { id, tab }，按 B 回傳 null。畫面要先切到 bag；選完還會留著，等呼叫的人用 closeBag 收掉
 */
export async function pickBag({ mode, tabs, first = tabs[0], ...rule }) {
  const memo = (last[mode] ??= { tab: first, at: {} });
  if (!tabs.includes(memo.tab)) memo.tab = first;
  for (;;) {
    clearText();
    const rows = rowsOf(memo.tab, rule), n = rows.length, at = Math.max(0, rows.findIndex((r) => r.id === memo.at[memo.tab]));
    V = { tabs, tab: memo.tab, rows, index: at, top: V?.tab === memo.tab ? V.top : 0, mode, hop: V?.hop ?? -999 };
    const k = await menu(n ? rows.map((r) => `${r.name}${r.n ? `　×${r.n}` : ''}`) : ['（空的）'], { hidden: true, keys: ['LEFT', 'RIGHT', ...tabs.map((t) => `TAB${t}`)] }, { start: at });
    if (k === -1) return null;
    if (typeof k === 'string') { // 換一頁
      memo.at[memo.tab] = rows[V.index]?.id;
      const to = k.startsWith('TAB') ? k.slice(3) : tabs[(tabs.indexOf(memo.tab) + (k === 'LEFT' ? tabs.length - 1 : 1)) % tabs.length];
      if (to !== memo.tab) sfx('move');
      memo.tab = to;
      continue;
    }
    const r = rows[k];
    if (!r) continue;
    memo.at[memo.tab] = r.id;
    if (r.off) { sfx([[200, 0.08]]); continue; } // 為什麼不能用，下面已經寫著了
    return { id: r.id, tab: memo.tab };
  }
}
export const closeBag = () => { V = null; };
/** 剛換好衣服：跳一下 */
export const hopBag = () => { if (V) V.hop = performance.now(); };

/** 右邊的圖：道具，或是牠穿起來的樣子 */
function preview(r, now) {
  const x = LW, w = W - LW, cx = x + w / 2;
  box(x, TOP, w, 192 - TOP);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x + 9, TOP + 9, w - 18, 192 - TOP - 18, 3); ctx.clip();
  if (V.tab === 'WEAR') {
    const bg = battleBg('RANCH'), t = (now - V.hop) / 220, hop = t < 1 ? Math.sin(t * Math.PI) * 7 : 0;
    ctx.fillStyle = C.grass; ctx.fillRect(x, TOP, w, 160);
    if (bg) ctx.drawImage(bg, 110, 34, w, 158, x, TOP, w, 158);
    ctx.fillStyle = 'rgba(24,20,32,0.3)';
    ctx.beginPath(); ctx.ellipse(cx, 178, 44 - hop, 7, 0, 0, Math.PI * 2); ctx.fill();
    const look = !r || r.id === 'CLOSET' ? G.animal.wear ?? null : r.id === 'NONE' ? null : { hat: r.id, body: r.id, acc: r.id };
    sprite(G.animal.species, cx - 56, 70 - hop, 4, { wear: r?.hidden ? null : look });
    if (r?.hidden) { ctx.fillStyle = 'rgba(20,18,30,0.62)'; ctx.fillRect(x, TOP, w, 160); text('？', cx, 104, '#ffffff', FONT, 'center'); }
  } else {
    ctx.fillStyle = '#efe6cf'; ctx.fillRect(x, TOP, w, 160);
    ctx.fillStyle = '#e4d8ba';
    for (let i = -8; i < 24; i += 2) { ctx.beginPath(); ctx.moveTo(x + i * 12, 192); ctx.lineTo(x + i * 12 + 158, TOP); ctx.lineTo(x + i * 12 + 170, TOP); ctx.lineTo(x + i * 12 + 12, 192); ctx.fill(); }
    if (r) {
      ctx.fillStyle = 'rgba(60,40,20,0.22)';
      ctx.beginPath(); ctx.ellipse(cx, 152, 34, 6, 0, 0, Math.PI * 2); ctx.fill();
      if (r.draw) r.draw(cx, 106, now); else drawItem(r.id, cx, 108, 96);
    } else text('空空的', cx, 104, C.soft, FONT, 'center');
  }
  ctx.restore();
  if (r?.note) { const [s, col] = [r.note].flat(); chip(s, cx - textWidth(s) / 2 - 4, 164, col ?? C.soft); }
}

export function drawBag(now) {
  if (!V) return;
  const { tabs, rows } = V;
  if (UI.menu?.hidden) V.index = UI.menu.index;
  V.top = Math.max(0, Math.min(Math.max(Math.min(V.top, V.index), V.index - ROWS + 1), rows.length - ROWS));
  ctx.fillStyle = '#8a5a34'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#754a29';
  for (let y = 0; y < TOP + 6; y += 6) ctx.fillRect((y / 6) % 2 ? 0 : 3, y, W, 1);
  const tw = W / tabs.length;
  tabs.forEach((t, i) => {
    const on = t === V.tab, x = i * tw + 3;
    ctx.fillStyle = on ? C.box : '#5c3a20';
    ctx.beginPath(); ctx.roundRect(x, on ? 4 : 7, tw - 6, 36, 6); ctx.fill();
    if (on) { ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.stroke(); }
    text(TABS[t].name, x + tw / 2 - 3, on ? 11 : 13, on ? C.ink : '#f0dcc0', FONT, 'center');
    hot(i * tw, 0, tw, TOP, `TAB${t}`);
  });
  box(0, TOP, LW, 192 - TOP);
  if (!rows.length) TABS[V.tab].empty.split('\n').forEach((l, i) => text(l, 22, Y0 + 20 + i * 24, C.soft));
  rows.slice(V.top, V.top + ROWS).forEach((r, i) => {
    const y = Y0 + i * ROW, on = V.top + i === V.index;
    if (on) { ctx.fillStyle = C.grass; ctx.fillRect(9, y - 5, LW - 18, ROW - 3); cursor(14, y); }
    text(r.name, 28, y, r.off ? C.soft : C.ink);
    if (r.n) text(`×${r.n}`, LW - 20, y, r.off ? C.soft : C.ink, FONT, 'right');
    if (r.on) text('✔', LW - 20, y, C.good, FONT, 'right');
    if (UI.menu?.hidden) hot(8, y - 6, LW - 16, ROW, `PICK${V.top + i}`);
  });
  if (rows.length > ROWS) {
    const h = ROWS * ROW - 8;
    ctx.fillStyle = C.line; ctx.fillRect(LW - 12, Y0 - 3, 4, h);
    ctx.fillStyle = C.ink; ctx.fillRect(LW - 12, Y0 - 3 + (h * V.top) / rows.length, 4, (h * ROWS) / rows.length);
  }
  const r = rows[V.index];
  preview(r, now);
  box(0, 192, W, 96);
  if (UI.text) drawText(210, 32);
  else if (r) {
    wrap(r.off || r.desc || '', W - 36).slice(0, 2).forEach((l, i) => text(l, 18, 206 + i * 24, r.off ? C.hpR : C.ink));
    text(V.tab === 'WEAR' ? `${nameOf(G.animal)}要穿哪一套？` : '◀▶ 換分類', 18, 260, C.soft);
    text(`${r.off ? '' : V.tab === 'WEAR' ? (r.id === 'CLOSET' ? 'A 去搭配　' : 'A 穿上　') : r.act ? `A ${r.act}　` : V.tab === 'KEY' ? '' : 'A 使用　'}B 離開`, W - 18, 260, C.soft, FONT, 'right');
  } else text('◀▶ 換分類　B 離開', 18, 260, C.soft);
  drawMenu();
}
