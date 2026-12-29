// 實際操作一次衣櫃：從隊伍選單進去、方向鍵換、手指點、離開，再看存檔裡記了什麼。用法：node scripts/wardrobe/try.mjs
import { openGame, sleep } from '../browser.mjs';
const { run, go, errs, quit } = await openGame(50000);
await go('?try#debug');
await sleep(500);
const log = await run(`const log = [], ok = (c, m) => log.push((c ? '✔ ' : '✘ ') + m), nap = (ms) => new Promise((r) => setTimeout(r, ms));
  const wait = async (f) => { for (let i = 0; i < 250 && !f(); i++) await nap(40); return !!f(); };
  await wait(() => window.__cth && __cth.scene === 'title');
  const save = await import('./src/save.js'), art = await import('./src/wear-art.js'), { MAPS } = await import('./src/data/maps/index.js'), G = save.G;
  await wait(() => art.wearReady());
  const K = { A: 'z', B: 'x', UP: 'ArrowUp', DOWN: 'ArrowDown', LEFT: 'ArrowLeft', RIGHT: 'ArrowRight' };
  const key = async (...ks) => { for (const k of ks) { for (const t of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(t, { key: K[k], bubbles: true })); await nap(70); } };
  const cv = document.getElementById('screen');
  const tap = async (x, y) => { const r = cv.getBoundingClientRect(); cv.dispatchEvent(new PointerEvent('pointerdown', { clientX: r.left + (x / 384) * r.width, clientY: r.top + (y / 288) * r.height, bubbles: true, cancelable: true, pointerId: 1 })); window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1 })); await nap(90); };
  save.newGame('DOG', 5);
  Object.assign(G.flags, { POSTER: true, 'TIP:LANE': true, ...Object.fromEntries(Object.keys(MAPS).flatMap((m) => [['STORY:' + m, true], ['NEAR:' + m, true]])) });
  for (const b of ['列車徽章', '火焰徽章']) G.flags['BADGE:' + b] = true;
  save.save();
  await key('A'); await wait(() => __cth.menu); await key('A');
  // 舊存檔：一回到地圖就補發兩套
  ok(await wait(() => __cth.scene === 'wear'), '舊存檔一進地圖就收到衣服');
  for (let i = 0; i < 60 && !__cth.menu; i++) await key('A');
  ok(__cth.menu?.[0] === '去換衣服' && /混著穿/.test(__cth.text), '問要不要馬上去換：' + __cth.menu);
  await nap(300); await key('A'); await nap(200);
  ok(__cth.scene === 'wear' && !__cth.menu, '進到衣櫃');
  await key('RIGHT'); ok(JSON.stringify(G.animal.wear) === '{"hat":"TRAIN","body":"TRAIN","acc":"TRAIN"}', '整套往右：列車長');
  await key('DOWN', 'RIGHT'); ok(G.animal.wear.hat === 'NIGHT' && G.animal.wear.body === 'TRAIN', '只換帽子：毛巾頭帶');
  await key('RIGHT'); ok(!('hat' in G.animal.wear), '再往右：不戴帽子');
  await key('LEFT'); ok(G.animal.wear.hat === 'NIGHT', '往左回到毛巾頭帶');
  await tap(360, 165); ok(G.animal.wear.acc === 'NIGHT', '手指點配件右半邊：霹靂腰包');
  await tap(230, 165); await tap(230, 165); ok(G.animal.wear.acc === 'TAG', '點左半邊兩下：黃耳標');
  await tap(230, 55); ok(['NIGHT'].includes(G.animal.wear.hat) && G.animal.wear.acc === 'NIGHT', '混搭時點整套左邊：從最後一套開始');
  await key('UP', 'LEFT'); ok(!('acc' in G.animal.wear) || G.animal.wear.acc !== 'NIGHT', '往上繞到最下面那一列，可以換配件');
  await key('A'); await nap(200);
  for (let i = 0; i < 80 && __cth.scene !== 'world' || __cth.text; i++) { await key('A'); if (i > 90) break; }
  await nap(200);
  const kept = JSON.parse(localStorage.getItem('cth-save-5'));
  ok(kept.animal.wear?.body === 'NIGHT' && kept.flags['WEAR:TRAIN'] && kept.flags['WEAR:NIGHT'], '離開後有存檔：' + JSON.stringify(kept.animal.wear));
  // 從隊伍選單進去
  __cth.go(() => __cth.fn.teamScreen()); await wait(() => __cth.menu); await key('A'); await nap(100);
  ok(__cth.menu.join() === '看說明,換招式,換位置,換衣服', '隊伍 → 選家畜：' + __cth.menu);
  await key('DOWN', 'DOWN', 'DOWN', 'A'); await nap(150); ok(__cth.scene === 'wear', '換衣服打開衣櫃');
  await key('LEFT', 'B'); await wait(() => __cth.scene === 'team');
  ok(JSON.parse(localStorage.getItem('cth-save-5')).animal.wear?.acc === 'NIGHT', '混搭時往左：夜市整套；按 B 離開也有存檔');
  return log;`);
console.log(log.join('\n'), errs.length ? '\n✘ ' + errs.join('\n') : '\n✔ 沒有程式錯誤');
await quit(log.some((l) => l[0] === '✘') || errs.length ? 1 : 0);
