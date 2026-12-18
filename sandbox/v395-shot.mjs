import { chromium } from 'playwright';
import fs from 'node:fs';
const browser = await chromium.launch({args:['--disable-frame-rate-limit']});
for (const w of [1280,1440,1920]) {
  const page = await browser.newPage({viewport:{width:w,height:900}});
  const errs=[]; page.on('pageerror',e=>errs.push(e.message.slice(0,120)));
  await page.goto('http://127.0.0.1:8897/twin.html',{waitUntil:'load',timeout:90000});
  await page.waitForTimeout(6000); await page.keyboard.press('Escape'); await page.waitForTimeout(12000);
  const info=await page.evaluate(()=>({ver:typeof TWIN_GAME_VERSION!=='undefined'?TWIN_GAME_VERSION:null,sw:document.documentElement.scrollWidth,iw:innerWidth}));
  console.log(w,JSON.stringify(info),'errs',errs.slice(0,3));
  const cdp=await page.context().newCDPSession(page); const r=await cdp.send('Page.captureScreenshot',{format:'png'}); fs.writeFileSync(`/home/hatch/workspace/v395-main-${w}.png`,Buffer.from(r.data,'base64'));
  if(w===1440) fs.copyFileSync('/home/hatch/workspace/v395-main-1440.png','/home/hatch/workspace/v395-live-main.png');
  // open HQ via nav text
  const btn=page.locator('button',{hasText:'总部管理'}).first();
  if(await btn.count()){ await btn.click().catch(()=>{}); await page.waitForTimeout(4000);
    const hq=await page.evaluate(()=>({a:!!document.querySelector('#chain395aBox'),b:!!document.querySelector('#chain395bBox'),c:!!document.querySelector('#asset395Box'),txt:(document.body.innerText||'').includes('团购核销怎么传到账上'),txt2:(document.body.innerText||'').includes('预制菜半成品怎么传到账上'),busy:(document.body.innerText||'').includes('标出本摊新卡')}));
    console.log('HQ',w,JSON.stringify(hq));
    const r2=await cdp.send('Page.captureScreenshot',{format:'png'}); fs.writeFileSync(`/home/hatch/workspace/v395-hq-${w}.png`,Buffer.from(r2.data,'base64'));
  }
  await page.close();
}
await browser.close();
