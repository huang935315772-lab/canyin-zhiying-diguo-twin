import { chromium } from 'playwright';
const errs=[],cerr=[];
const browser=await chromium.launch({args:['--disable-frame-rate-limit','--disable-gpu-vsync']});
const page=await browser.newPage({viewport:{width:1440,height:900}});
page.on('pageerror',e=>errs.push(e.message.slice(0,200)));
page.on('console',m=>{if(m.type()==='error'&&!/Cannot style non-existing layer/.test(m.text()))cerr.push(m.text().slice(0,200));});
await page.goto('http://127.0.0.1:8899/twin.html',{waitUntil:'load',timeout:60000});
await page.waitForTimeout(6000);
await page.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(e=>/⏸/.test(e.textContent));if(b)b.click();});
console.log(await page.evaluate(()=>JSON.stringify({
  title:document.title, ver:TWIN_GAME_VERSION,
  reduceExec: typeof GAME.mut.capital.founderReduceExecute,
  creditDraw: typeof GAME.mut.capital.founderCreditDraw,
  creditRepay: typeof GAME.mut.capital.founderCreditRepay,
  mapPlan: typeof DynCity.mapRenderPlan,
  planSign: DynCity.mapRenderPlan({hour:20,zoom:14,stores:68,prosperity:72}).sign.brightness,
})));
await page.screenshot({path:'/home/hatch/workspace/v294-live-main.png',timeout:90000});
console.log('pageerrors',JSON.stringify(errs),'console',JSON.stringify(cerr));
await browser.close();
