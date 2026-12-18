import { chromium } from 'playwright';
import fs from 'node:fs';
const browser = await chromium.launch({args:['--disable-frame-rate-limit']});
for (const w of [1280,1440,1920]) {
  const page = await browser.newPage({viewport:{width:w,height:900}});
  const errs=[]; page.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await page.goto('http://127.0.0.1:8931/twin.html',{waitUntil:'load',timeout:90000});
  await page.waitForTimeout(6000); await page.keyboard.press('Escape');
  await page.waitForTimeout(40000);
  const info=await page.evaluate(()=>({ver:typeof TWIN_GAME_VERSION!=='undefined'?TWIN_GAME_VERSION:null,sw:document.documentElement.scrollWidth,iw:innerWidth}));
  console.log(w,JSON.stringify(info),'errs',errs.slice(0,3));
  const cdp=await page.context().newCDPSession(page);
  const r=await cdp.send('Page.captureScreenshot',{format:'png'});
  fs.writeFileSync(`/home/hatch/workspace/v408-main-${w}.png`,Buffer.from(r.data,'base64'));
  if(w===1440) fs.copyFileSync('/home/hatch/workspace/v408-main-1440.png','/home/hatch/workspace/v408-live-main.png');
  await page.close();
}
await browser.close();
