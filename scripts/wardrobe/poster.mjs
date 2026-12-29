// 拍兩張提案圖，並實際點一遍試穿頁。用法：node poster.mjs <試穿.html> <輸出資料夾>
import { writeFileSync } from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const { openGame, sleep } = await import('../browser.mjs');
const [,,html,out]=process.argv,here=path.join(path.dirname(process.argv[1]),'work'),{S,run,errs,quit}=await openGame(100000);
const open=async(f,w,h,d,m)=>{ await S('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:d,mobile:m}); await S('Page.navigate',{url:pathToFileURL(f).href}); for(let i=0;i<100&&!(await run('return document.body?.dataset.ok').catch(()=>0));i++) await sleep(150); await run('await document.fonts.ready;await new Promise(r=>setTimeout(r,900));await document.fonts.ready;'); };
const pic=async(f,w,hh)=>{ const r=await S('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{x:0,y:0,width:w,height:hh,scale:1}}); writeFileSync(f,Buffer.from(r.data,'base64')); };
try{
  for(const [n,f] of [['A','1_九套總覽'],['B','2_自由搭配與遊戲示意']]){ await open(path.join(here,`poster_${n}.html`),540,900,2,false); await pic(`${out}/${f}.png`,540,await run('return Math.ceil(document.body.getBoundingClientRect().height)')); }
  await open(html,390,760,2,true);
  const r=await run(`const q=(s)=>document.querySelector(s),T=()=>[...document.querySelectorAll('#slots .mid span')].map(e=>e.textContent).join('/'),say=()=>q('#say').textContent,sum=()=>{const c=q('#me'),d=c.getContext('2d').getImageData(0,0,192,150).data;let n=0;for(let i=0;i<d.length;i+=4)n=(n*31+d[i]*3+d[i+1]*5+d[i+2]*7+d[i+3])%1000000007;return n};
    const log=[],ok=(n,v)=>log.push((v?'✔ ':'✘ ')+n),row=(p,d)=>q('#slots [data-p='+p+'] [data-d="'+d+'"]').click();
    const a=T(),s0=sum(); row('hat',1); ok('帽子往右換一件：'+T(),T()!==a&&sum()!==s0); row('hat',-1); ok('往左換回來，畫面完全一樣',T()===a&&sum()===s0);
    const seen=new Set();for(let i=0;i<10;i++){row('body',1);seen.add(T().split('/')[1]);} ok('衣服轉一圈 '+seen.size+' 種，回到原來那件',seen.size===10&&T()===a&&sum()===s0);
    const ac=new Set();for(let i=0;i<11;i++){row('acc',1);ac.add(sum());} ok('配件轉一圈 '+ac.size+' 種畫面都不一樣',ac.size===11&&T()===a);
    q('#off').click(); ok('全部脫掉：'+T(),T()==='不戴帽子/不穿衣服/不掛配件'); const bare=sum(); q('#rnd').click(); ok('隨機搭一套：'+T(),sum()!==bare&&!/不/.test(T()));
    let all=0,bad=0;for(const b of document.querySelectorAll('#who button')){b.click();for(let i=0;i<9;i++){q('#off').click();const z=sum();for(const p of ['hat','body','acc']){for(let k=0;k<=i;k++)row(p,1);}all++;if(sum()===z)bad++;}} ok('五隻 × 九套都穿得上（'+all+' 種）',!bad);
    q('#who button').click(); q('#mix button').click(); ok('點混搭的豬就照著穿：'+T()+'，'+q('#me').getAttribute('aria-label').slice(0,2),/豬/.test(q('#me').getAttribute('aria-label'))); q('#sets button').click(); ok('點列車長整套：'+T(),T()==='大盤帽/列車長制服/哨子');
    [...document.querySelectorAll('#sets button')].at(-1).click(); ok('點黃耳標：'+T()+'｜'+say(),T()==='不戴帽子/不穿衣服/黃耳標'&&/出生/.test(say())); return log;`);
  console.log(r.join('\n')); await S('Page.reload'); await sleep(2500); console.log('重新打開還記得：',await run('return document.querySelector("#me").getAttribute("aria-label")'));
  console.log(errs.length?'✘ '+errs[0].slice(0,300):'✔ 沒有程式錯誤'); await quit(0);
}catch(e){console.log('✘',e.message.slice(0,500));await quit(1)}
