#!/usr/bin/env node
// 把三個版本的台詞畫成遊戲裡的對話框（真的用遊戲的字型和排字程式畫），之後由 voices_deck.py 貼到遊戲畫面上。
// 用法：node scripts/storybook/voices-draw.mjs <voices.mjs 整理好的.json> <輸出資料夾> [人類代號,人類代號]
// 最後面給人類代號，會多拍他們在戰鬥畫面裡出場的樣子（battle-代號.png）
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { openGame, putSave, sleep } from '../browser.mjs';

const [, , src, out, wild = ''] = process.argv;
mkdirSync(out, { recursive: true });
const jobs = [];
JSON.parse(readFileSync(src, 'utf8')).flatMap((s) => s.pages).flatMap((p) => p.items.map((i) => ({ ...i, kind: p.kind }))).forEach((i, n) => {
  if (i.kind === '表') return;
  for (const v of 'ABC') jobs.push([`${n}${v}`, i[v].replaceAll('{animal}', i.key.startsWith('RIVALS.DOG') ? '牛' : '奇異果').replaceAll('{rival}', '羊')]);
});
const { S, run, errs, quit, go } = await openGame(120000);
try {
  await S('Page.addScriptToEvaluateOnNewDocument', { source: putSave('{}') });
  await go('#debug');
  const ready = async (f) => { for (let i = 0; i < 300; i++) { if (await run(f).catch(() => false)) return; await sleep(150); } throw new Error('等太久了：' + f); };
  await ready('return window.__cth?.scene==="title"');
  const words = [...new Set(jobs.map((j) => j[1]).join(''))].join('').replace(/["\\\n]/g, ''); // 用到的每一個字都要先載入
  await ready(`await document.fonts.load("16px DotGothic16",${JSON.stringify(words)});return document.fonts.check("16px DotGothic16",${JSON.stringify(words)})`);
  let long = 0;
  for (let i = 0; i < jobs.length; i += 60) {
    const r = await run(`const ui=await import('/src/ui.js'),sc=document.getElementById('screen'),t=document.createElement('canvas');t.width=384;t.height=96;const g=t.getContext('2d'),r=[];
      for(const [id,s] of ${JSON.stringify(jobs.slice(i, i + 60))}){const lines=ui.wrap(s,ui.TEXT_W);ui.box(0,192,384,96);ui.UI.text={lines,n:999,total:999,arrow:false};ui.drawText(210,32);ui.UI.text=null;
        g.drawImage(sc,0,192,384,96,0,0,384,96);r.push([id,lines.length,t.toDataURL('image/png')]);}return r`);
    for (const [id, n, png] of r) { writeFileSync(path.join(out, id + '.png'), Buffer.from(png.split(',')[1], 'base64')); if (n > 2) { long++; console.log('✘ 超過兩行', id); } }
  }
  for (const id of wild.split(',').filter(Boolean)) {
    await go(`?test-battle=${id}#debug`);
    await ready('const {UI}=await import("/src/ui.js");return (UI.text?.lines.join("")??"").includes("出現了")');
    await sleep(1600);
    writeFileSync(path.join(out, `battle-${id}.png`), Buffer.from((await run('return document.getElementById("screen").toDataURL("image/png")')).split(',')[1], 'base64'));
  }
  console.log(`${jobs.length} 個對話框，${long} 個太長`, errs.length ? '✘ ' + errs[0] : '');
  await quit(long || errs.length ? 1 : 0);
} catch (e) { console.log('✘ 中斷：' + e.message); await quit(1); }
