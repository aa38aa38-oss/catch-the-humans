// 用看不見的 Chrome 打開遊戲。自動玩家（autoplay）和劇情簡報（storybook）共用，只需要 Node 22 以上和 Chrome 或 Edge。
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg' };

/**
 * 開一個 874×402（手機橫放）的分頁。limit 毫秒之後還沒 quit 就自己關掉。
 * full：畫布鋪滿整個畫面，跟真的手機一樣；平常只要 384×288 的舞台，截圖才好用。
 * S(方法, 參數) 直接對 Chrome 下指令；run(程式) 在遊戲頁面裡執行；go(網址後面那段) 打開遊戲；errs 是遊戲丟出的程式錯誤。
 */
export async function openGame(limit, { full = false } = {}) {
  const server = createServer((req, res) => {
    const file = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!file.startsWith(root) || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-type': MIME[path.extname(file).toLowerCase()] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(readFileSync(file));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/index.html`;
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
  setTimeout(() => { console.log('逾時'); quit(3); }, limit);

  let S, run;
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
    S = (m, p) => send(m, p, sessionId);
    run = async (e) => {
      const r = await S('Runtime.evaluate', { expression: `(async()=>{${e}\n})()`, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
      return r.result.value;
    };
    await Promise.all([S('Page.enable'), S('Runtime.enable')]);
    if (!full) await S('Page.addScriptToEvaluateOnNewDocument', { source: 'window.__stageOnly=true' });
    await S('Emulation.setFocusEmulationEnabled', { enabled: true });
    await S('Emulation.setDeviceMetricsOverride', { width: 874, height: 402, deviceScaleFactor: 1, mobile: true });
  } catch (e) { console.log('✘ Chrome 打不開：' + e.message); await quit(1); }
  return { S, run, errs, quit, go: (extra = '') => S('Page.navigate', { url: url + extra }) };
}
/** 每次開頁面前先執行：時間加快 k 倍，並把存檔放進去 */
export const warp = (k) => readFileSync(path.join(root, 'scripts/autoplay/warp.js'), 'utf8').replace('__K__', String(k));
export const putSave = (json = '{}') => `try{for(const [k,v] of Object.entries(${json}))localStorage.setItem(k,v);localStorage.setItem('cth-music','off');localStorage.setItem('cth-sound','off');localStorage.setItem('cth-textspeed','快')}catch{}`;
