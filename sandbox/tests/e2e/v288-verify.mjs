import { chromium } from 'playwright';
const errs=[],cerr=[];
const browser=await chromium.launch({args:['--disable-frame-rate-limit','--disable-gpu-vsync']});
const page=await browser.newPage({viewport:{width:1440,height:900}});
page.on('pageerror',e=>errs.push(e.message.slice(0,200)));
page.on('console',m=>{if(m.type()==='error'&&!/Cannot style non-existing layer/.test(m.text()))cerr.push(m.text().slice(0,200));});
await page.goto('http://127.0.0.1:8899/twin.html',{waitUntil:'load',timeout:60000});
await page.waitForTimeout(5000);
await page.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(e=>/⏸/.test(e.textContent));if(b)b.click();});
console.log(await page.evaluate(()=>JSON.stringify({
  title:document.title, ver:TWIN_GAME_VERSION,
  tastePlan: typeof GAME.mut.storeops.tastePlan,
  startTaste: typeof GAME.mut.storeops.startTaste,
  layoutPref: typeof uiLayoutPrefRestore,
  densityKey: localStorage.getItem('twin_ui_density_v1'),
})));
await page.screenshot({path:'/home/hatch/workspace/v288-live-main.png',timeout:90000});
console.log('pageerrors',JSON.stringify(errs),'console',JSON.stringify(cerr));
await browser.close();
