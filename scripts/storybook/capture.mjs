#!/usr/bin/env node
// 劇情簡報的截圖：在真的遊戲裡把每一段劇情播一次，每一頁拍一張，文字一起記下來。之後用 build.py 排成簡報。
// 用法：node scripts/storybook/capture.mjs <存檔.json> <輸出資料夾> <哪一組>
//   組別：main1 main2 main3 主線、rescue1 rescue2 救援、sides1 sides2 路人、gods 神級、rematch 再戰、tower1～tower4 101 層、trips 景點、misc 小趣味、heroes 換別的主角、opening 開場
//   存檔用自動玩家玩到破關的那種（scripts/autoplay/run.mjs 產生的）；opening 不需要存檔，給什麼都可以。
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openGame, putSave, sleep, warp } from '../browser.mjs';

const [, , save, out, group, hero = '2'] = process.argv, here = path.dirname(fileURLToPath(import.meta.url));
mkdirSync(out, { recursive: true });
const { S, run, errs, quit, go } = await openGame(200000);
try {
  await S('Page.addScriptToEvaluateOnNewDocument', { source: warp(6) });
  await S('Page.addScriptToEvaluateOnNewDocument', { source: `if(!sessionStorage.x){sessionStorage.x=1;${putSave(group === 'opening' ? '{}' : readFileSync(save, 'utf8'))}}` });
  const ready = async (f) => { // 電腦忙的時候，開網頁可能要半分鐘以上
    for (let i = 0; i < 400; i++) { if (await run(f).catch(() => false)) return; await sleep(150); }
    throw new Error('等太久了：' + f);
  };
  // 遊戲的像素字型是從網路載入的，還沒好就拍，字會變成別的字型
  const font = () => ready('await document.fonts.load("16px DotGothic16","人類捕捉");return document.fonts.check("16px DotGothic16","人類捕捉")&&[...document.fonts].some((f)=>f.family.includes("DotGothic16")&&f.status==="loaded")');
  const list = [], index = {};
  const keep = ({ png, ...s }) => { // 存成 PNG，檔名是「段落-第幾張」
    const n = (index[s.id] = (index[s.id] ?? 0) + 1), file = `${s.id}-${String(n).padStart(2, '0')}.png`;
    writeFileSync(path.join(out, file), Buffer.from(png.split(',')[1], 'base64'));
    list.push({ ...s, file });
  };
  if (group === 'opening') { // 從標題畫面開始，真的開一個新遊戲
    await go('#debug');
    await ready('return window.__cth?.scene==="title"');
    await font();
    const snap = async (id, ms = 700) => { await sleep(ms); keep(await run(`const {UI}=await import('/src/ui.js');return {id:${JSON.stringify(id)},kind:'say',title:__cth.story?.title??null,text:UI.text?.lines.join('\\n')??'',menu:UI.menu?.items?.map(String)??null,png:document.getElementById('screen').toDataURL('image/png')}`)); };
    const key = async (k) => { await run(`for(const t of ['keydown','keyup'])dispatchEvent(new KeyboardEvent(t,{key:'${k}',bubbles:true}))`); await sleep(120); };
    await snap('TITLE');
    await key('z'); await key('z');
    await ready('return __cth.scene==="select"');
    for (let i = 0; i < Number(hero); i++) await key('ArrowRight');
    await snap('SELECT');
    await key('z'); await key('z');
    for (let i = 0; i < 7; i++) { await ready('const {UI}=await import("/src/ui.js");return !!UI.text?.arrow'); await snap('OPENING', 250); await key('z'); }
    await ready('return __cth.scene==="world"');
    for (let i = 0; i < 6; i++) { await snap('START', 300); await key('z'); }
  } else {
    await go('?test-battle=CHEN_PINGWEI#debug'); // 打一場就停住，地圖不會自己跑
    await ready('return window.__cth?.menu?.[0]==="技能"||window.__cth?.scene==="battle"');
    await font();
    for (let i = 0; i < 120; i++) { // 逃跑，回到空空的狀態
      const m = await run('const {UI}=await import("/src/ui.js");if(UI.menu)UI.menu.index=3;if(UI.menu||UI.text?.arrow)for(const t of ["keydown","keyup"])dispatchEvent(new KeyboardEvent(t,{key:"z",bubbles:true}));return [!!UI.menu,!!UI.text]');
      await sleep(60);
      if (i > 20 && !m[0] && !m[1] && !(await run('await new Promise(r=>setTimeout(r,900));const {UI}=await import("/src/ui.js");return !!(UI.menu||UI.text)'))) break;
    }
    await run(readFileSync(path.join(here, 'stage.js'), 'utf8'));
    await run(`__stage.play(${JSON.stringify(group)});`);
    for (let done = false, still = 0; !done && still < 60;) {
      await sleep(300);
      const r = await run('return {s:__stage.shots.splice(0,6),d:__stage.done&&!__stage.shots.length,at:__stage.at}');
      r.s.forEach(keep);
      done = r.d; still = r.s.length ? 0 : still + 1;
      if (still === 60) console.log(`✘ 停在 ${r.at} 不動了`, await run('return [__cth.scene,__cth.text,JSON.stringify(__cth.menu)]'));
    }
    errs.push(...(await run('return __stage.errs')));
  }
  writeFileSync(path.join(out, `${group}.json`), JSON.stringify(list, null, 1));
  console.log(`${group}：${list.length} 張`, Object.entries(index).map(([k, n]) => `${k}×${n}`).join(' '));
  console.log(errs.length ? `✘ 程式錯誤：\n${[...new Set(errs)].slice(0, 4).join('\n').slice(0, 1500)}` : '✔ 沒有程式錯誤');
  await quit(errs.length ? 1 : 0);
} catch (e) { console.log('✘ 中斷：' + e.message); await quit(1); }
