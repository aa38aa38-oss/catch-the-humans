// 超商畫面：分類分頁、數量自由調整、顯示持有數與總價，也可以把道具賣回去。
// 操作：◀▶ 換分類、▲▼ 選商品、A 決定、B 離開。選數量時 ◀▶ 加減 1、▲▼ 加減 10。
import { ITEMS, SHOP, SHOP_CATS, BONUS_EVERY, sellPrice } from './data/items.js';
import { G, save, addItem, itemCount, badgeCount } from './save.js';
import { W, H, ctx, C, FONT, text, wrap, box, sfx, waitKey, say, clearText } from './ui.js';

const TABS = [...SHOP_CATS, '賣出'];
const ROWS = 5;
/** 畫面狀態（null = 沒開商店） */
export const SHOPUI = { state: null };

/** 現在有沒有賣：只有一個的買走就沒了；修理服務要有壞掉的東西才出現 */
const onSale = (id) => (ITEMS[id].once ? !G.flags[`BOUGHT:${id}`] : !ITEMS[id].fix || itemCount(ITEMS[id].fix) > 0);
const list = (tab) => (TABS[tab] === '賣出'
  ? SHOP.filter((id) => itemCount(id) > 0 && !ITEMS[id].once)
  : SHOP.filter((id) => ITEMS[id].cat === TABS[tab] && onSale(id)));
const locked = (id) => (ITEMS[id].need ?? 0) > badgeCount();

export function drawShop() {
  const s = SHOPUI.state;
  if (!s) return;
  const selling = TABS[s.tab] === '賣出';
  ctx.fillStyle = '#2f7a58';
  ctx.fillRect(0, 0, W, H);
  const tw = W / TABS.length;
  TABS.forEach((t, i) => {
    ctx.fillStyle = i === s.tab ? '#f6f4ea' : '#1f5a40';
    ctx.fillRect(i * tw + 2, 4, tw - 4, 24);
    text(t, i * tw + tw / 2, 8, i === s.tab ? C.ink : '#f6f4ea', FONT, 'center');
  });
  box(0, 32, W, 176);
  const ids = list(s.tab);
  if (!ids.length) text('沒有可以賣的東西。', W / 2, 110, C.soft, FONT, 'center');
  const top = Math.max(0, Math.min(s.index - 2, ids.length - ROWS));
  ids.slice(top, top + ROWS).forEach((id, i) => {
    const y = 44 + i * 31;
    const it = ITEMS[id];
    const col = !selling && locked(id) ? C.soft : C.ink;
    if (top + i === s.index) {
      ctx.fillStyle = C.grass;
      ctx.fillRect(10, y - 5, W - 20, 27);
      text('▶', 16, y, C.ink);
    }
    text(!selling && locked(id) ? `？？？（要 ${it.need} 個徽章）` : it.name, 34, y, col);
    if (selling || !locked(id)) text(it.fix ? `待修 ${itemCount(it.fix)}` : `持有 ${itemCount(id)}`, 250, y, C.soft, FONT, 'right');
    if (selling || !locked(id)) text(`${selling ? sellPrice(id) : it.price} 元`, W - 18, y, col, FONT, 'right');
  });
  box(0, 208, W, 80);
  const id = ids[s.index];
  if (s.qty != null && id) {
    const unit = selling ? sellPrice(id) : ITEMS[id].price;
    text(`${ITEMS[id].name}　◀ ${s.qty} 個 ▶`, 18, 222);
    text(`${selling ? '可拿' : '總共'} ${unit * s.qty} 元`, W - 18, 222, C.ink, FONT, 'right');
    text('◀▶ ±1　▲▼ ±10　A 決定　B 取消', 18, 252, C.soft);
  } else {
    const desc = id && (selling || !locked(id)) ? ITEMS[id].desc : '打贏天王拿到徽章，才有進貨。';
    wrap(desc, W - 36).forEach((line, i) => text(line, 18, 220 + i * 22)); // 說明最多兩行
    text(`錢包 ${G.money} 元`, W - 18, 264, C.ink, FONT, 'right');
    text(ITEMS[id]?.kind === 'ball' && !selling ? `球類每買 ${BONUS_EVERY} 個送 1 顆寶貝球` : '◀▶ 換分類　B 離開', 18, 264, C.soft);
  }
}

/** 打開商店，回傳時代表離開 */
export async function openShop(setScene) {
  const s = (SHOPUI.state = { tab: 0, index: 0, qty: null });
  clearText();
  setScene('shop');
  for (;;) {
    const k = await waitKey(['LEFT', 'RIGHT', 'UP', 'DOWN', 'A', 'B']);
    const ids = list(s.tab);
    const selling = TABS[s.tab] === '賣出';
    const id = ids[s.index];
    if (k === 'B') break;
    if (k === 'LEFT' || k === 'RIGHT') {
      s.tab = (s.tab + (k === 'LEFT' ? TABS.length - 1 : 1)) % TABS.length;
      s.index = 0;
      sfx('move');
    } else if (k === 'UP' || k === 'DOWN') {
      if (ids.length) s.index = (s.index + (k === 'UP' ? ids.length - 1 : 1)) % ids.length;
      sfx('move');
    } else if (id) {
      if (!selling && locked(id)) { sfx('faint'); continue; }
      const unit = selling ? sellPrice(id) : ITEMS[id].price;
      const { once, fix } = ITEMS[id];
      const max = selling ? itemCount(id) : Math.min(once ? 1 : fix ? itemCount(fix) : 99, Math.floor(G.money / unit));
      if (max < 1) {
        setScene('world');
        await say('錢不夠。去抓人類、打訓練家，或回養殖場出貨吧。');
        clearText();
        setScene('shop');
        continue;
      }
      const n = await pickQty(s, max);
      if (n) await trade(id, n, selling, setScene);
      s.qty = null;
      s.index = Math.max(0, Math.min(s.index, list(s.tab).length - 1));
    }
  }
  SHOPUI.state = null;
  setScene('world');
}

async function pickQty(s, max) {
  s.qty = 1;
  sfx('blip');
  for (;;) {
    const k = await waitKey(['LEFT', 'RIGHT', 'UP', 'DOWN', 'A', 'B']);
    if (k === 'A') return s.qty;
    if (k === 'B') return 0;
    const step = { LEFT: -1, RIGHT: 1, UP: 10, DOWN: -10 }[k];
    // 按 ±1 超過邊界時繞到另一頭，±10 就停在邊界
    if (Math.abs(step) === 1) s.qty = ((s.qty - 1 + step + max) % max) + 1;
    else s.qty = Math.max(1, Math.min(max, s.qty + step));
    sfx('move');
  }
}

async function trade(id, n, selling, setScene) {
  const it = ITEMS[id];
  let bonus = 0;
  if (selling) {
    G.money += sellPrice(id) * n;
    addItem(id, -n);
  } else {
    G.money -= it.price * n;
    if (it.once) G.flags[`BOUGHT:${id}`] = true;
    if (it.fix) addItem(it.fix, -n);
    addItem(it.fix ? 'GOD_BALL' : id, n);
    if (it.kind === 'ball') bonus = Math.floor(n / BONUS_EVERY);
    if (bonus) addItem('BALL', bonus);
  }
  save();
  sfx('ping');
  SHOPUI.state.qty = null;
  setScene('world');
  await say(selling ? `賣掉了 ${n} 個${it.name}，拿到 ${sellPrice(id) * n} 元。`
    : it.fix ? `修好了 ${n} 顆神級寶貝球！\n聞起來有一點薄荷味。` : `買了 ${n} 個${it.name}！${bonus ? `店員多送了 ${bonus} 顆寶貝球。` : ''}`);
  clearText();
  setScene('shop');
}
