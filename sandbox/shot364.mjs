import { chromium } from 'playwright';
import fs from 'fs';
const errs=[];
const b=await chromium.launch({args:['--disable-frame-rate-limit']});
for (const w of [1280,1440,1920]) {
  const p=await b.newPage({viewport:{width:w,height:900}});
  p.on('pageerror',e=>errs.push(w+':'+e.message));
  p.on('console',m=>{ if(m.type()==='error') errs.push(w+':console:'+m.text()); });
  await p.goto('http://127.0.0.1:8931/twin.html',{waitUntil:'domcontentloaded',timeout:120000});
  await p.waitForTimeout(4000);
  await p.keyboard.press('Enter');
  await p.waitForTimeout(40000);
  console.log(w,'version',await p.evaluate(()=>TWIN_GAME_VERSION),
    'cards',await p.evaluate(()=>['reg364Box','causal364Box'].map(id=>!!document.getElementById(id)).join(',')));
  const cdp=await p.context().newCDPSession(p);
  const shot=await cdp.send('Page.captureScreenshot',{format:'png'});
  fs.writeFileSync('/home/hatch/workspace/v364-'+w+'.png',Buffer.from(shot.data,'base64'));
  if (w===1440) fs.writeFileSync('/home/hatch/workspace/v364-live-main.png',Buffer.from(shot.data,'base64'));
  await p.close();
}
console.log('shots ok errors',errs.length,errs.slice(0,5));
await b.close();
