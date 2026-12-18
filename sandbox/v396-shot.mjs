import { chromium } from 'playwright';
import fs from 'node:fs';
const browser = await chromium.launch({args:['--disable-frame-rate-limit']});
for (const w of [1280,1440,1920]) {
  const page = await browser.newPage({viewport:{width:w,height:900}});
  const errs=[]; page.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await page.goto('http://127.0.0.1:8897/twin.html',{waitUntil:'load',timeout:90000});
  await page.waitForTimeout(6000); await page.keyboard.press('Escape');
  // 等地图瓦片/建筑加载：轮询 canvas 非空或最长再等 30s
  for (let i=0;i<15;i++){
    const ready = await page.evaluate(()=>{
      const cs=[...document.querySelectorAll('canvas')];
      return cs.some(c=>c.width>300&&c.height>300);
    }).catch(()=>false);
    await page.waitForTimeout(2000);
    if (ready && i>=5) break;
  }
  const info=await page.evaluate(()=>({ver:typeof TWIN_GAME_VERSION!=='undefined'?TWIN_GAME_VERSION:null,sw:document.documentElement.scrollWidth,iw:innerWidth,canvases:document.querySelectorAll('canvas').length}));
  console.log(w,JSON.stringify(info),'errs',errs.slice(0,3));
  const cdp=await page.context().newCDPSession(page);
  const r=await cdp.send('Page.captureScreenshot',{format:'png'});
  fs.writeFileSync(`/home/hatch/workspace/v396-main-${w}.png`,Buffer.from(r.data,'base64'));
  if(w===1440) fs.copyFileSync('/home/hatch/workspace/v396-main-1440.png','/home/hatch/workspace/v396-live-main.png');
  const btn=page.locator('button',{hasText:'总部管理'}).first();
  if(await btn.count()){ await btn.click().catch(()=>{}); await page.waitForTimeout(5000);
    const hq=await page.evaluate(()=>{const t=document.body.innerText||'';return {a:!!document.querySelector('#chain396aBox'),b:!!document.querySelector('#chain396bBox'),c:!!document.querySelector('#asset396Box'),aTxt:t.includes('夜宵时段怎么传到账上'),bTxt:t.includes('写字楼午市怎么传到账上'),cTxt:t.includes('九册复用核对与十二赛道食材抽样第八批'),onlyBtn:!!document.querySelector('#ui396OnlyNewBtn'),onlyTxt:(document.querySelector('#ui396OnlyNewBtn')||{}).textContent||'',sw:document.documentElement.scrollWidth,iw:innerWidth};});
    console.log('HQ',w,JSON.stringify(hq),'errs',errs.slice(0,3));
    const r2=await cdp.send('Page.captureScreenshot',{format:'png'});
    fs.writeFileSync(`/home/hatch/workspace/v396-hq-${w}.png`,Buffer.from(r2.data,'base64'));
    // 滚到新卡处再截一张（1440）
    if(w===1440){
      await page.evaluate(()=>{const el=document.querySelector('#chain396aBox'); if(el) el.scrollIntoView({block:'start'});});
      await page.waitForTimeout(1500);
      const r3=await cdp.send('Page.captureScreenshot',{format:'png'});
      fs.writeFileSync('/home/hatch/workspace/v396-hq-newcards-1440.png',Buffer.from(r3.data,'base64'));
    }
  } else console.log('HQ',w,'no 总部管理 button');
  await page.close();
}
await browser.close();
