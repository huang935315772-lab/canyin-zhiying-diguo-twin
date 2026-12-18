import { chromium } from 'playwright';
const browser = await chromium.launch({ args: ['--disable-frame-rate-limit','--disable-gpu-vsync'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const errs=[], cerrs=[];
page.on('pageerror', e=>errs.push(e.message.slice(0,300)));
page.on('console', m=>{ if(m.type()==='error' && !/Cannot style non-existing layer/.test(m.text())) cerrs.push(m.text().slice(0,300)); });
await page.goto('http://127.0.0.1:8898/twin.html',{waitUntil:'load',timeout:90000});
await page.waitForTimeout(12000);
console.log('title0', await page.title(), 'errs0', errs, cerrs);
for(let i=0;i<10;i++){ const ok=await page.evaluate(()=>{try{return typeof TWIN_GAME_VERSION!=='undefined'}catch(e){return false}}); console.log('probe',i,ok); if(ok)break; await page.waitForTimeout(5000);}
const out = await page.evaluate(()=>{
  const has=(x)=>{try{return eval('typeof ('+x+')')!=='undefined'}catch(e){return false}};
  let save=null; try{save=eval('twinSaveManual()')}catch(e){save={err:e.message}}
  return { title:document.title, version:eval('TWIN_GAME_VERSION'),
    entries:{ spendWindow:has('GAME.sel.fdrMajorSpendWindow'), noteSpend:has('GAME.mut.founder.noteMajorSpend'),
      ingredientMul:has('wevIngredientCostMul'), storeSat:has('storeStaffServiceHTML'), staffFactor:has('staffServiceFactor') },
    keysBtn: !!document.querySelector('button[title*="快捷键"]') || document.body.innerHTML.includes('快捷键'),
    save, saveInfo: eval('twinSaveLastInfo()') };
});
console.log(JSON.stringify(out,null,1));
// press ? for keyboard card
await page.keyboard.press('?');
await page.waitForTimeout(800);
const card = await page.evaluate(()=>document.body.innerHTML.includes('键盘小卡')||document.body.innerHTML.includes('空格'));
console.log('keysCard', card);
await page.keyboard.press('Escape');
await page.screenshot({path:'/home/hatch/workspace/v274-live-main.png',timeout:90000,animations:'disabled'});
console.log('pageerrors',errs.length,errs);
console.log('consoleerrors',cerrs.length,cerrs);
await browser.close();
if(errs.length||cerrs.length||out.version!=='v2.74'||Object.values(out.entries).some(v=>!v)) process.exit(1);
