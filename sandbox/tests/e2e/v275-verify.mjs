import { chromium } from 'playwright';
const browser = await chromium.launch({ args: ['--disable-frame-rate-limit','--disable-gpu-vsync'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const errs=[], cerrs=[];
page.on('pageerror', e=>errs.push(e.message.slice(0,300)));
page.on('console', m=>{ if(m.type()==='error' && !/Cannot style non-existing layer/.test(m.text())) cerrs.push(m.text().slice(0,300)); });
await page.goto('http://127.0.0.1:8898/twin.html',{waitUntil:'load',timeout:90000});
await page.waitForTimeout(12000);
for(let i=0;i<10;i++){ const ok=await page.evaluate(()=>{try{return typeof TWIN_GAME_VERSION!=='undefined'}catch(e){return false}}); if(ok)break; await page.waitForTimeout(5000);}
const out = await page.evaluate(()=>{
  const has=(x)=>{try{return eval('typeof ('+x+')')!=='undefined'}catch(e){return false}};
  let save=null; try{save=eval('twinSaveManual()')}catch(e){save={err:e.message}}
  return { title:document.title, version:eval('TWIN_GAME_VERSION'),
    entries:{ rollback:has('governanceMajorGateRollback'), commit:has('governanceMajorGateCommit'),
      overseasOverview:has('overseasOverview'), staffView:has('staffServiceView'), queueUI:has('immQueueListUI') },
    save, saveInfo: eval('twinSaveLastInfo()') };
});
console.log(JSON.stringify(out,null,1));
await page.screenshot({path:'/home/hatch/workspace/v275-live-main.png',timeout:90000,animations:'disabled'});
console.log('pageerrors',errs.length,errs);
console.log('consoleerrors',cerrs.length,cerrs);
await browser.close();
if(errs.length||cerrs.length||out.version!=='v2.75'||Object.values(out.entries).some(v=>!v)) process.exit(1);
