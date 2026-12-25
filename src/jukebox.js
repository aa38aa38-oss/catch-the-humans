// 配樂版本：上下換版本、左右換場景試聽，按 A 就用這個。
import { W, H, ctx, C, FONT, box, text, textWidth, chip, sfx, waitKey, clearText } from './ui.js';
import { VERSIONS, currentVersion, setVersion, tryTrack, trialState } from './music.js';

const STYLE = { chip: '紅白機風格的電子音', jrpg: '日本冒險遊戲風格', epic: '管弦樂、鋼琴', funny: '輕鬆的冒險小曲' };
const SCENES = [
  ['title', '標題'], ['town', '台北車站'], ['ranch', '養殖場'], ['train', '自強號道館'], ['night', '士林夜市'], ['harbor', '高雄港'],
  ['gorge', '太魯閣'], ['tower', '101 樓頂'], ['battle', '野生戰鬥'], ['trainer', '訓練家戰'], ['boss', '天王戰'], ['champion', '冠軍'],
];
let v = 0, s = 0;

/** 開啟選單。scene：先試聽哪個場景。選好回傳版本名稱，按 B 回傳 null */
export async function jukebox(scene = 'town') {
  clearText();
  v = Math.max(0, VERSIONS.findIndex((x) => x.id === currentVersion()));
  s = Math.max(0, SCENES.findIndex(([id]) => id === scene));
  for (;;) {
    tryTrack(VERSIONS[v].id, SCENES[s][0]);
    const k = await waitKey(['UP', 'DOWN', 'LEFT', 'RIGHT', 'A', 'B']);
    if (k === 'B') { tryTrack(null); return null; }
    if (k === 'A') {
      setVersion(VERSIONS[v].id);
      sfx('ping');
      return VERSIONS[v].name;
    }
    if (k === 'UP' || k === 'DOWN') v = (v + (k === 'UP' ? -1 : 1) + VERSIONS.length) % VERSIONS.length;
    else s = (s + (k === 'LEFT' ? -1 : 1) + SCENES.length) % SCENES.length;
    sfx('move');
  }
}

export function drawJukebox(now) {
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);
  box(0, 0, W, H);
  text('配樂版本', 18, 16);
  text('▲▼ 換版本', W - 18, 16, C.soft, FONT, 'right');
  VERSIONS.forEach((x, i) => {
    const y = 40 + i * 36;
    ctx.fillStyle = i === v ? '#ffe2ea' : '#efece0';
    ctx.beginPath(); ctx.roundRect(14, y, W - 28, 32, 6); ctx.fill();
    if (i === v) { ctx.strokeStyle = C.ball; ctx.lineWidth = 2; ctx.stroke(); }
    text(x.name, 26, y + 8);
    text(STYLE[x.id] ?? '', 142, y + 8, C.soft);
    if (x.id === currentVersion()) chip('使用中', W - 78, y + 6, C.hpG);
  });
  // 試聽
  ctx.fillStyle = C.night;
  ctx.beginPath(); ctx.roundRect(14, 188, W - 28, 40, 6); ctx.fill();
  const state = trialState();
  text(state === 'muted' ? '聲音關著，按「聲音」打開' : SCENES[s][1], W / 2, 200, '#f6f4ea', FONT, 'center');
  if (state !== 'muted') {
    text('◀', 26, 200, C.ballHi); text('▶', W - 42, 200, C.ballHi);
    for (let i = 0; i < 5; i++) {
      const h = state === 'playing' ? 5 + Math.abs(Math.sin(now / (170 + i * 37) + i)) * 17 : 3;
      ctx.fillStyle = state === 'playing' ? C.ball : C.soft;
      ctx.fillRect(54 + i * 7, 218 - h, 5, h); ctx.fillRect(W - 60 - i * 7, 218 - h, 5, h);
    }
  }
  // 作者（全部是 CC0 免費授權）；太長就省略
  const names = [...new Set(VERSIONS[v].credits.map(([a]) => a))];
  let line = '';
  for (const n of names) {
    const next = line ? `${line}、${n}` : n;
    if (textWidth(`作曲：${next} 等`) > W - 36) { line += ' 等'; break; }
    line = next;
  }
  text(`作曲：${line}`, 18, 236, C.soft);
  text('A 就用這個　B 返回', W - 18, 260, C.soft, FONT, 'right');
}
