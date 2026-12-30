#!/usr/bin/env node
// 自動玩家：用看不見的 Chrome 把遊戲從頭玩一遍（時間加快），跟著任務箭頭走、打架、抓人、選選單。
// 用法：node scripts/autoplay/run.mjs <真實秒數> <從哪個存檔接著玩，- 是從頭> <這次存成什麼名字> '<選項 JSON>'
//   例：node scripts/autoplay/run.mjs 60 - a1 '{"cheat":true,"power":9,"K":18}'
//       node scripts/autoplay/run.mjs 60 a1 a2 '{"cheat":true,"power":9,"K":18}'
// 選項：cheat 我方變強（power 幾倍）、K 時間加快幾倍、animal 選第幾隻主角（0 開始）、want 第一關抓幾種、
//       view 用手機的整個畫面玩（例如 "393x852" 直的、"852x393" 橫的，比較慢）、star 專抓幾星、top 要爬完 101 層、verbose 印出每一回合。沒有 cheat 就是正常玩：會休息、買藥、用雷達找剋星。
// 存檔和小截圖放在系統暫存區的 cth-autoplay 資料夾（結束時會印出位置）。只需要 Node 22 以上和 Chrome 或 Edge。
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openGame, putSave, sleep, warp } from '../browser.mjs';

const [, , secs = '55', from = '-', out = 'a', json = '{}'] = process.argv;
const opts = JSON.parse(json), limit = Number(secs) * 1000;
const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.join(tmpdir(), 'cth-autoplay');
mkdirSync(dir, { recursive: true });
for (const f of readdirSync(dir)) if (/^p\d+\.jpg$/.test(f)) rmSync(path.join(dir, f));

const { S, run, errs, quit, go } = await openGame(limit + 25000, { full: !!opts.view });
try {
  const file = path.join(dir, `${from}.json`), save = from !== '-' ? readFileSync(file, 'utf8') : null;
  if (opts.view) { const [width, height] = opts.view.split('x').map(Number); await S('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true }); }
  await S('Page.addScriptToEvaluateOnNewDocument', { source: warp(opts.K ?? 12) });
  await S('Page.addScriptToEvaluateOnNewDocument', { source: putSave(save ?? '{}') });
  await go('#debug');
  await sleep(1500);
  for (let i = 0; i < 40 && !(await run('return !!window.__cth && __cth.scene!=="boot"').catch(() => false)); i++) await sleep(150);
  await run(readFileSync(path.join(here, 'bot.js'), 'utf8').replace('__OPTS__', JSON.stringify({ ...opts, resume: !!save })));

  const t0 = Date.now(), pics = [];
  let shown = 0, done = null;
  while (Date.now() - t0 < limit && !done) {
    await sleep(700);
    const r = await run(`return {log:__bot.log.slice(${shown}),done:__bot.done}`);
    for (const l of r.log) console.log(l.slice(0, 230));
    shown += r.log.length; done = r.done;
    if (pics.length < 60) pics.push(await run(`const c=document.createElement('canvas');c.width=192;c.height=144;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(document.getElementById('screen'),0,0,192,144);return c.toDataURL('image/jpeg',0.8)`).catch(() => null));
  }
  const end = await run(`const S=await import(location.href.replace(/[?#].*/,'').replace(/[^\\/]*$/,'')+'src/save.js');S.save();const o={};for(const k of Object.keys(localStorage))if(/^cth-/.test(k))o[k]=localStorage.getItem(k);const G=S.G,B=__bot;return {save:JSON.stringify(o),sum:{done:B.done,stats:B.stats,texts:B.texts,broken:B.long,map:G.pos.map,money:G.money,kinds:Object.keys(G.best).length,tower:G.tower,team:G.team.map(u=>[G.animal,...G.humans].find(h=>h.uid===u)).map(h=>h?.species+h?.level)}}`);
  writeFileSync(path.join(dir, `${out}.json`), end.save);
  pics.forEach((d, i) => d && writeFileSync(path.join(dir, `p${String(i).padStart(2, '0')}.jpg`), Buffer.from(d.split(',')[1], 'base64')));
  console.log(JSON.stringify(end.sum));
  console.log(errs.length ? `✘ 程式錯誤 ${errs.length} 個：\n${[...new Set(errs)].slice(0, 4).join('\n').slice(0, 900)}` : '✔ 沒有程式錯誤', `　存檔和 ${pics.length} 張小截圖在 ${dir}`);
  await quit(errs.length ? 1 : 0);
} catch (e) { console.log('✘ 中斷：' + e.message); await quit(1); }
