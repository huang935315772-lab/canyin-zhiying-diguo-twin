import { chromium } from 'playwright';
import fs from 'fs';
const errs=[];
const b=await chromium.launch({args:['--disable-frame-rate-limit']});
for (const w of [1280,1440,1920]) {
  const p=await b.newPage({viewport:{width:w,height:900}});
  p.on('pageerror',e=>errs.push(w+':'+e.message));
  p.on('console',m=>{ if(m.type()==='error') errs.push(w+':console:'+m.text()); });
  await p.addInitScript(()=>{window.__MAP_BASE__='http://127.0.0.1:8931/assets/';});
  await p.goto('http://127.0.0.1:8931/twin.html',{waitUntil:'domcontentloaded',timeout:120000});
  await p.waitForTimeout(4000);
  await p.keyboard.press('Enter');
  await p.waitForTimeout(40000);
  const info=await p.evaluate(()=>({
    version: typeof TWIN_GAME_VERSION!=='undefined'?TWIN_GAME_VERSION:null,
    title: document.title,
    fns: ['causal367Mount','tax367Mount','family367Mount','v367Install'].map(n=>typeof window[n]).join(','),
    scrollW: document.documentElement.scrollWidth,
    innerW: window.innerWidth,
    overflowX: document.documentElement.scrollWidth>window.innerWidth+1
  }));
  console.log(w, JSON.stringify(info));
  const cdp=await p.context().newCDPSession(p);
  const shot=await cdp.send('Page.captureScreenshot',{format:'png'});
  fs.writeFileSync('/home/hatch/workspace/v367-'+w+'.png',Buffer.from(shot.data,'base64'));
  if (w===1440) fs.writeFileSync('/home/hatch/workspace/v367-live-main.png',Buffer.from(shot.data,'base64'));
  await p.close();
}
console.log('shots ok errors',errs.length,errs.slice(0,5));
await b.close();
