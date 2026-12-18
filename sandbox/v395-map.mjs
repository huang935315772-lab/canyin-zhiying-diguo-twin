import { chromium } from 'playwright';
import fs from 'node:fs';
const browser = await chromium.launch({args:['--disable-frame-rate-limit']});
const page = await browser.newPage({viewport:{width:1440,height:900}});
const errs=[]; page.on('pageerror',e=>errs.push(e.message.slice(0,120)));
await page.goto('http://127.0.0.1:8897/twin.html',{waitUntil:'load',timeout:90000});
await page.waitForTimeout(6000); await page.keyboard.press('Escape');
for (let i=0;i<6;i++){ await page.waitForTimeout(10000);
  const info=await page.evaluate(()=>{const cs=[...document.querySelectorAll('canvas')].map(c=>[c.width,c.height]);return {ver:TWIN_GAME_VERSION,cs:cs.slice(0,5)};});
  console.log(i,JSON.stringify(info),'errs',errs.slice(0,2));
}
const cdp=await page.context().newCDPSession(page);
const r=await cdp.send('Page.captureScreenshot',{format:'png'});
fs.writeFileSync('/home/hatch/workspace/v395-live-main.png',Buffer.from(r.data,'base64'));
await browser.close();
