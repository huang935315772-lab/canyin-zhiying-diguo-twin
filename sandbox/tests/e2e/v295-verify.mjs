import { chromium } from 'playwright';
const errs=[],cerr=[];
const browser=await chromium.launch({args:['--disable-frame-rate-limit','--disable-gpu-vsync','--use-gl=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}});
page.on('pageerror',e=>errs.push(e.message.slice(0,200)));
page.on('console',m=>{if(m.type()==='error'&&!/Cannot style non-existing layer/.test(m.text()))cerr.push(m.text().slice(0,200));});
await page.goto('http://127.0.0.1:8899/twin.html',{waitUntil:'load',timeout:60000});
await page.waitForTimeout(6000);
await page.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(e=>/⏸/.test(e.textContent));if(b)b.click();});
console.log(await page.evaluate(()=>JSON.stringify({
  title:document.title, ver:TWIN_GAME_VERSION,
  preview: typeof GAME.sel.capFounderReducePreview,
  bridge: typeof DynCity.bridgePlan, waterfront: typeof DynCity.waterfrontPlan,
  facadeMat: typeof DynCity.facadeMaterialPlan,
  planKeys: Object.keys(DynCity.mapRenderPlan({hour:20,zoom:14,stores:68,prosperity:72})),
})));
await page.screenshot({path:'/home/hatch/workspace/v295-live-main.png',timeout:90000});
// 3D decor scene check + screenshot
await page.evaluate(()=>{const e=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='门店管理'); e&&e.click();});
await page.waitForTimeout(3000);
await page.evaluate(()=>{const e=[...document.querySelectorAll('*')].find(x=>x.children.length===0&&x.textContent.trim()==='3D装修'); e&&e.click();});
await page.waitForTimeout(8000);
console.log('decor failed?', await page.evaluate(()=>document.body.innerText.includes('店堂画面没能打开')));
await page.screenshot({path:'/home/hatch/workspace/v295-decor-preview.png',timeout:90000});
console.log('pageerrors',JSON.stringify(errs),'console',JSON.stringify(cerr));
await browser.close();
