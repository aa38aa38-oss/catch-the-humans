// 看遊戲裡穿起來的樣子：開一個看不見的 Chrome，依序拍幾個畫面，拼成一張圖。
// 用法：node scripts/wardrobe/shots.mjs <輸出.png> <場景,場景…>（場景寫在下面的 SHOTS）
import { writeFileSync } from 'node:fs';
import { openGame, sleep } from '../browser.mjs';

const [out, names] = process.argv.slice(2);
const look = (h, b, a) => JSON.stringify({ ...(h && { hat: h }), ...(b && { body: b }), ...(a && { acc: a }) });
const set = (k) => look(k, k, k);
const fight = (sp, w, foe = 'ANGLER') => `await hero('${sp}', ${w}); __cth.go(() => __cth.fn.wildBattle('TPE_PLAZA_POND', { species: '${foe}', level: 20, gradeId: 'PRIME' })); await wait(() => __cth.menu?.[0] === '技能');`;
const SHOTS = {
  ...Object.fromEntries(['DOG', 'COW', 'PIG', 'SHEEP', 'CHICKEN'].flatMap((sp) => ['TRAIN', 'NIGHT', 'SEA', 'BUILD', 'BOSS', 'WALK', 'FEAST', 'TOUR', 'KING'].map((k) => [`fight-${sp}-${k}`, fight(sp, set(k))]))),
  wear: `await hero('DOG', ${look('TRAIN', 'TRAIN', 'TRAIN')}); __cth.go(() => __cth.fn.wearScreen()); await nap(300);`,
  mix: `await hero('SHEEP', ${look('KING', 'NIGHT', 'WALK')}); G.flags['BADGE:列車徽章'] = true; __cth.go(() => __cth.fn.wearScreen()); await nap(100); key('DOWN'); await nap(300);`,
  gift: `await hero('DOG', null); G.flags['BADGE:列車徽章'] = true; __cth.go(() => __cth.fn.wearGifts()); await nap(1500);`,
  giftask: `await hero('DOG', null); G.flags['BADGE:列車徽章'] = true; __cth.go(() => __cth.fn.wearGifts()); await nap(300); key('A'); await nap(100); key('A'); await wait(() => __cth.menu); await nap(900);`,
  gifts: `await hero('COW', null); for (const b of ['列車徽章', '火焰徽章', '海潮徽章', '磐石徽章', '蒼空徽章']) G.flags['BADGE:' + b] = true; __cth.go(() => __cth.fn.wearGifts()); await nap(2400);`,
  react: `await hero('DOG', ${set('BOSS')}); const R = Math.random; Math.random = () => 0.1; __cth.go(() => __cth.fn.wildBattle('TPE_PLAZA_POND', { species: 'ANGLER', level: 20, gradeId: 'PRIME' })); await wait(() => __cth.text?.includes('出現')); Math.random = R; clearInterval(pump); await nap(1500);`,
  mirror: `await hero('COW', ${look('TRAIN', 'TOUR', 'BOSS')}); G.tower = 100; G.flags.CHAMPION = true; clearInterval(pump); const auto = setInterval(() => { if (__cth.menu?.[0] !== '技能') key('A'); }, 70); __cth.go(() => __cth.fn.climb(101)); await wait(() => __cth.menu?.[0] === '技能'); clearInterval(auto); await nap(300);`,
  mirrorhat: `await hero('SHEEP', ${set('FEAST')}); G.tower = 100; G.flags.CHAMPION = true; clearInterval(pump); const auto = setInterval(() => { if (__cth.menu?.[0] !== '技能') key('A'); }, 70); __cth.go(() => __cth.fn.climb(101)); await wait(() => __cth.menu?.[0] === '技能'); clearInterval(auto); await nap(300);`,
  stats: `await hero('PIG', ${set('SEA')}); __cth.go(() => __cth.fn.teamScreen()); await wait(() => __cth.menu); key('A'); await nap(150); key('A'); await nap(400);`,
  stats2: `await hero('SHEEP', ${set('FEAST')}); __cth.go(() => __cth.fn.teamScreen()); await wait(() => __cth.menu); key('A'); await nap(150); key('A'); await nap(200); key('A'); await nap(400);`,
  slots: `await hero('COW', ${set('KING')}); key('B'); await wait(() => __cth.menu); const i = __cth.menu.findIndex((m) => /存檔/.test(m)); for (let k = 0; k < i; k++) { key('DOWN'); await nap(40); } key('A'); await nap(500);`,
  map: `await hero('PIG', ${set('TOUR')}); key('B'); await wait(() => __cth.menu); const i = __cth.menu.findIndex((m) => /地圖/.test(m)); for (let k = 0; k < i; k++) { key('DOWN'); await nap(40); } key('A'); await nap(900);`,
  fly: `await hero('SHEEP', ${set('SEA')}); const { OW } = await import('./src/overworld.js'); OW.lift = 70; await nap(300);`,
  ranch: `await hero('SHEEP', ${set('BUILD')}); __cth.go(() => __cth.fn.ranchMenu()); await wait(() => __cth.menu); await nap(300);`,
  pet: `await hero('DOG', ${set('TRAIN')}); G.barn.push(ind.createIndividual('animal', 'CHICKEN', 20)); G.barn[0].wear = ${set('KING')}; __cth.go(() => __cth.fn.petTalk('CHICKEN')); for (let i = 0; i < 40 && !__cth.menu; i++) { key('A'); await nap(60); } await nap(300);`,
  petwear: `await hero('DOG', ${set('TRAIN')}); G.barn.push(ind.createIndividual('animal', 'CHICKEN', 20)); G.barn[0].wear = ${set('KING')}; __cth.go(() => __cth.fn.petTalk('CHICKEN')); for (let i = 0; i < 40 && !__cth.menu; i++) { key('A'); await nap(60); } key('DOWN'); await nap(60); key('A'); await nap(400);`,
  seat: `await hero('DOG', ${set('FEAST')}); __cth.go(() => __cth.fn.playStory([['END_TABLE', '測試：坐在圓桌邊。', [['DOG_UP', 192, 3.5, { feet: 160, back: 135 }]]]], '晚餐')); await nap(1300);`,
  team: `await hero('DOG', ${set('TRAIN')}); __cth.go(() => __cth.fn.teamScreen()); await wait(() => __cth.menu); key('A'); await nap(200);`,
  ...Object.fromEntries(['DOG', 'COW', 'PIG', 'SHEEP', 'CHICKEN'].flatMap((sp) => ['UP', 'DOWN', 'LEFT', 'RIGHT'].map((d) => [`map-${sp}-${d}`, `await hero('${sp}', ${look('KING', 'TRAIN', 'TOUR')}, '${d}'); await nap(300);`]))),
};
const { S, run, go, errs, quit } = await openGame(100000);
const shots = [];
if (names === 'all') { // 五隻 × 五個角度 × 九套，直接用遊戲的程式疊，排成一張
  await go('?all#debug');
  await sleep(600);
  const img = await run(`const art = await import('./src/wear-art.js'), sp = await import('./src/sprites.js');
    for (let i = 0; i < 200 && !(art.wearReady() && sp.hasArt('CHICKEN_UP') && sp.hasArt('SHEEP_SIDE2')); i++) await new Promise((r) => setTimeout(r, 50));
    const K = ['TRAIN', 'NIGHT', 'SEA', 'BUILD', 'BOSS', 'WALK', 'FEAST', 'TOUR', 'KING'], A = ['DOG', 'COW', 'PIG', 'SHEEP', 'CHICKEN'], V = ['', '_BACK', '_UP', '_SIDE1', '_SIDE2'];
    const w = 84, h = 66, c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = w * 9 * 2; c.height = h * 13; g.fillStyle = '#547890'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high';
    V.flatMap((v) => A.map((a) => a + v)).forEach((id, r) => K.forEach((k, i) => g.drawImage(art.dressed(id, { hat: k, body: k, acc: k }), (i + (r > 12 ? 9 : 0)) * w, (r % 13) * h, w, h)));
    return c.toDataURL('image/png');`);
  writeFileSync(out, Buffer.from(img.split(',')[1], 'base64'));
  console.log(errs.length ? '✘ ' + errs.join('\n') : '✔ 沒有程式錯誤');
  await quit(0);
}
for (const n of names.split(',')) {
  await go(`?shot=${shots.length}#debug`);
  await sleep(400);
  await run(`const wait = async (f) => { for (let i = 0; i < 300 && !f(); i++) await new Promise((r) => setTimeout(r, 40)); }, nap = (ms) => new Promise((r) => setTimeout(r, ms));
    await wait(() => window.__cth && __cth.scene === 'title');
    const save = await import('./src/save.js'), ind = await import('./src/individual.js'), art = await import('./src/wear-art.js'), G = save.G;
    await wait(() => art.wearReady());
    const key = (k) => ['keydown', 'keyup'].forEach((t) => window.dispatchEvent(new KeyboardEvent(t, { key: { A: 'z', B: 'x', UP: 'ArrowUp', DOWN: 'ArrowDown', LEFT: 'ArrowLeft', RIGHT: 'ArrowRight' }[k], bubbles: true })));
    const { MAPS } = await import('./src/data/maps/index.js');
    const hero = async (sp, w, dir) => { // 開一個新的進度，劇情都當作看過了，從標題按「繼續」進到地圖
      save.newGame(sp, 5);
      Object.assign(G.flags, { POSTER: true, 'TIP:LANE': true, ...Object.fromEntries(Object.keys(MAPS).flatMap((m) => [['STORY:' + m, true], ['NEAR:' + m, true]])) });
      if (w) G.animal.wear = w;
      G.animal.level = 20;
      if (dir) G.pos.dir = dir;
      save.save();
      key('A'); await wait(() => __cth.menu); key('A'); await wait(() => __cth.scene === 'world'); await nap(700);
    };
    const pump = setInterval(() => { if (__cth.scene === 'battle' && !__cth.menu) key('A'); }, 60);
    ${SHOTS[n]}
    clearInterval(pump); await nap(200);`);
  shots.push([n, await run(`return document.getElementById('screen').toDataURL('image/png')`)]);
}
const img = await run(`const list = ${JSON.stringify(shots.map(([, d]) => d))}, cols = Math.min(${process.argv[4] ?? 3}, list.length), c = document.createElement('canvas');
  const ims = await Promise.all(list.map((d) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = d; }))), w = ims[0].width, h = ims[0].height;
  c.width = w * cols; c.height = h * Math.ceil(list.length / cols);
  ims.forEach((im, i) => c.getContext('2d').drawImage(im, (i % cols) * w, Math.floor(i / cols) * h));
  return c.toDataURL('image/png');`);
writeFileSync(out, Buffer.from(img.split(',')[1], 'base64'));
console.log(shots.map(([n]) => n).join(' '), errs.length ? '✘ ' + errs.join('\n') : '✔ 沒有程式錯誤');
await quit(0);
