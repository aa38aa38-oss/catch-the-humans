#!/usr/bin/env node
// 自動玩家：用看不見的 Chrome 把遊戲從頭玩一遍（時間加快），跟著任務箭頭走、打架、抓人、選選單。
// 用法：node scripts/autoplay/run.mjs <真實秒數> <從哪個存檔接著玩，- 是從頭> <這次存成什麼名字> '<選項 JSON>'
//   例：node scripts/autoplay/run.mjs 60 - a1 '{"cheat":true,"power":9,"K":18}'
//       node scripts/autoplay/run.mjs 60 a1 a2 '{"cheat":true,"power":9,"K":18}'
// 選項：cheat 我方變強（power 幾倍）、K 時間加快幾倍、animal 選第幾隻主角（0 開始）、want 第一關抓幾種、
//       star 專抓幾星、top 要爬完 101 層、verbose 印出每一回合。沒有 cheat 就是正常玩：會休息、買藥、用雷達找剋星。
// 存檔和小截圖放在系統暫存區的 cth-autoplay 資料夾（結束時會印出位置）。只需要 Node 22 以上和 Chrome 或 Edge。
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const [, , secs = '55', from = '-', out = 'a', json = '{}'] = process.argv;
const opts = JSON.parse(json), limit = Number(secs) * 1000;
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..');
const dir = path.join(tmpdir(), 'cth-autoplay');
mkdirSync(dir, { recursive: true });
for (const f of readdirSync(dir)) if (/^p\d+\.jpg$/.test(f)) rmSync(path.join(dir, f));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── 只有自己連得到的小伺服器 ──
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg' };
const server = createServer((req, res) => {
  const file = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(root) || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': MIME[path.extname(file).toLowerCase()] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/index.html`;

// ── Chrome ──
const env = process.env;
const exe = [env.CHROME_PATH, ...[env.PROGRAMFILES, env['PROGRAMFILES(X86)'], env.LOCALAPPDATA].filter(Boolean).flatMap((p) => [path.join(p, 'Google/Chrome/Application/chrome.exe'), path.join(p, 'Microsoft/Edge/Application/msedge.exe')]),
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => p && existsSync(p));
if (!exe) { console.error('找不到 Chrome 或 Edge，可用環境變數 CHROME_PATH 指定'); process.exit(2); }
const profile = mkdtempSync(path.join(tmpdir(), 'cth-autoplay-profile-'));
const chrome = spawn(exe, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--mute-audio', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-background-timer-throttling', 'about:blank'], { stdio: 'ignore' });
let ws, seq = 0;
const waiting = new Map(), errs = [];
const send = (method, params = {}, sessionId) => new Promise((ok, no) => {
  const id = ++seq, timer = setTimeout(() => { waiting.delete(id); no(new Error(method + ' 逾時')); }, 20000);
  waiting.set(id, { ok, no, timer });
  ws.send(JSON.stringify({ id, method, params, sessionId }));
});
const quit = async (code) => {
  await send('Browser.close').catch(() => {});
  chrome.kill(); server.close(); await sleep(300);
  try { rmSync(profile, { recursive: true, force: true }); } catch {} // 刪不掉就留給系統清
  process.exit(code);
};
const alarm = setTimeout(() => { console.log('逾時'); quit(3); }, limit + 25000);

try {
  let info = '';
  const portFile = path.join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 100 && !info.includes('\n'); i++) { await sleep(100); if (existsSync(portFile)) info = readFileSync(portFile, 'utf8'); }
  const [port, wsPath] = info.trim().split('\n');
  ws = new WebSocket(`ws://127.0.0.1:${port}${wsPath}`);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = () => j(new Error('連不上 Chrome')); });
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data), w = waiting.get(d.id);
    if (w) { waiting.delete(d.id); clearTimeout(w.timer); d.error ? w.no(new Error(d.error.message)) : w.ok(d.result); }
    if (d.method === 'Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text);
  };
  const { targetId } = await send('Target.createTarget', { url: 'about:blank', newWindow: true });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const S = (m, p) => send(m, p, sessionId);
  const run = async (e) => {
    const r = await S('Runtime.evaluate', { expression: `(async()=>{${e}\n})()`, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  await Promise.all([S('Page.enable'), S('Runtime.enable')]);
  await S('Emulation.setFocusEmulationEnabled', { enabled: true });
  await S('Emulation.setDeviceMetricsOverride', { width: 874, height: 402, deviceScaleFactor: 1, mobile: true });

  const file = path.join(dir, `${from}.json`), save = from !== '-' ? readFileSync(file, 'utf8') : null;
  await S('Page.addScriptToEvaluateOnNewDocument', { source: readFileSync(path.join(here, 'warp.js'), 'utf8').replace('__K__', String(opts.K ?? 12)) });
  await S('Page.addScriptToEvaluateOnNewDocument', { source: `try{for(const [k,v] of Object.entries(${save ?? '{}'}))localStorage.setItem(k,v);localStorage.setItem('cth-music','off');localStorage.setItem('cth-sound','off');localStorage.setItem('cth-textspeed','快');}catch{}` });
  await S('Page.navigate', { url: url + '#debug' });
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
  clearTimeout(alarm);
  await quit(errs.length ? 1 : 0);
} catch (e) { console.log('✘ 中斷：' + e.message); await quit(1); }
