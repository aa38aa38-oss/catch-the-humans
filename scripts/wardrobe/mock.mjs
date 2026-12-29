// 在真的遊戲裡「穿上衣服」拍三張示意圖：戰鬥、地圖、換衣服畫面。用法：node mock.mjs <存檔> <衣服圖 json> <輸出資料夾>
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const REPO=fileURLToPath(new URL('../../',import.meta.url));
const { openGame, putSave, sleep, warp } = await import('../browser.mjs');
const [,,save,wear,out]=process.argv, { S, run, errs, quit, go } = await openGame(110000);
const shot=(n,u)=>{ writeFileSync(`${out}/${n}.png`,Buffer.from(u.split(',')[1],'base64')); console.log('拍好',n); };
const ready=async(f)=>{ for(let i=0;i<250;i++){ if(await run(f).catch(()=>false)) return; await sleep(150);} throw new Error('等太久：'+f); };
const patch=`{const W=${readFileSync(wear,'utf8')};window.__w={};for(const k in W){const i=new Image();i.src=W[k];window.__w[k]=i}
window.__on={DOG:'mixed',DOG_BACK:'back'};const P=CanvasRenderingContext2D.prototype,raw=P.drawImage;
P.drawImage=function(img,x,y,w,h,...r){const m=img instanceof HTMLImageElement&&!r.length&&w!==undefined&&/art\\/humans\\/(DOG(?:_BACK)?)\\.png/.exec(img.src),d=m&&window.__w[window.__on[m[1]]];
if(!d){const b=window.__bg&&img instanceof HTMLImageElement&&/art\\/bg\\/[A-Z_0-9]+\\.png/.test(img.src);if(b){const a=[...arguments];a[0]=window.__bg;return raw.apply(this,a)}return raw.apply(this,arguments);}const k=w/112;return raw.call(this,d,x-40*k,y-40*k,192*k,152*k);}}`;
try{
  await S('Page.addScriptToEvaluateOnNewDocument',{source:warp(4)});
  await S('Page.addScriptToEvaluateOnNewDocument',{source:`if(!sessionStorage.x){sessionStorage.x=1;${putSave(readFileSync(save,'utf8'))}}`+patch});
  await go('?test-battle=FRESH#debug');
  await ready('return !!window.__cth?.G?.animal');
  await ready('await document.fonts.load("16px DotGothic16","人類捕捉");return [...document.fonts].some((f)=>f.family.includes("DotGothic16")&&f.status==="loaded")');
  await ready('const {UI}=await import("/src/ui.js");return __cth.scene==="battle"&&!!UI.text?.arrow');
  await run('const b=new Image();b.src="/art/bg/TPE_HALL.png";await b.decode();window.__bg=b;');
  const cap=`const fr=()=>new Promise(r=>requestAnimationFrame(r));const fonts=async()=>{for(let i=0;i<12;i++){await new Promise(r=>setTimeout(r,400));await document.fonts.ready;}};const grab=async()=>{await fr();await fonts();await fr();await fr();return document.getElementById('screen').toDataURL()};`;
  shot('battle',await run(`const ui=await import('/src/ui.js');${cap}__cth.G.animal.species='DOG';const old=ui.UI.text;ui.show('他把票拿出來，問你月台在哪裡。');const u=await grab();ui.UI.text=old;return u;`));
  for(let i=0;i<120;i++){
    const m=await run('const {UI}=await import("/src/ui.js");if(UI.menu)UI.menu.index=3;if(UI.menu||UI.text?.arrow)for(const t of ["keydown","keyup"])dispatchEvent(new KeyboardEvent(t,{key:"z",bubbles:true}));return [!!UI.menu,!!UI.text]');
    await sleep(60);
    if(i>20&&!m[0]&&!m[1]&&!(await run('await new Promise(r=>setTimeout(r,900));const {UI}=await import("/src/ui.js");return !!(UI.menu||UI.text)'))) break;
  }
  await run('window.__bg=null');console.log('回到地圖');
  shot('map',await run(readFileSync(REPO+'scripts/storybook/stage.js','utf8').split('// ───────── 播一段')[0]+`;${cap}
    window.__on.DOG='tour';G.animal.species='DOG';const map=Object.keys(MAPS).find((k)=>/PALACE/.test(k))??'TPE_PLAZA';await SC.needRoom(map);await openSpot(map);await wait(300);O.OW.dir='DOWN';return grab();`));
  shot('wear',await run(`${cap}const {box,text,ctx,C,cursor,sprite}=await import('/src/ui.js');window.__on.DOG='mixed';
    const bg=new Image();bg.src='/art/bg/TOWER101.png';await bg.decode();ctx.fillStyle=C.bg;ctx.fillRect(0,0,384,288);
    const draw=()=>{ctx.fillStyle=C.bg;ctx.fillRect(0,0,384,288);box(0,0,200,196);ctx.drawImage(bg,96,0,184,180,8,8,184,180);ctx.fillStyle='#22202c44';ctx.beginPath();ctx.ellipse(100,176,46,7,0,0,7);ctx.fill();sprite('DOG',44,66,4);
    box(200,0,184,196);const rows=[['帽子','大盤帽'],['衣服','披風'],['配件','墨鏡']];
    rows.forEach(([a,b],i)=>{const y=12+i*58;if(i===2){ctx.fillStyle='#e8f0d4';ctx.fillRect(210,y,164,54);}text(a,218,y+5,C.soft);text((['2','10','7'][i])+'／'+(i===2?11:10),366,y+5,C.soft,undefined,'right');text(b,292,y+28,C.ink,undefined,'center');
      const s=i===2?C.ink:C.line;ctx.fillStyle=s;for(const [x,d] of [[220,-1],[364,1]]){ctx.beginPath();ctx.moveTo(x+d*6,y+36);ctx.lineTo(x-d*4,y+29);ctx.lineTo(x-d*4,y+43);ctx.fill();}});
    box(0,196,384,92);text('墨鏡',18,208);text('打贏老鷹董事長拿到的',366,208,C.soft,undefined,'right');text('看不到員工的眼神，比較好做決定。',18,231);text('▲▼ 選部位　◀▶ 換　B 穿好了',366,256,C.soft,undefined,'right');};draw();await fonts();draw();
    return document.getElementById('screen').toDataURL();`));
  console.log(errs.length?'✘ 程式錯誤：'+errs[0].slice(0,300):'✔ 沒有程式錯誤');
  await quit(0);
}catch(e){ console.log('✘',e.message.slice(0,600)); await quit(1); }
