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
  identity: twinSaveIdentity(),
  annivPlan: GAME.mut.storeops.annivPlan(GAME.state.stores.list[0].id,'simple'),
  expireArity: membPointsExpire.length,
  clearStyle: !!document.getElementById('uiClearStyle'),
})));
// 搜索框清空钮实机：找一个可见文本框填字看钮
const clearProbe = await page.evaluate(async()=>{
  const inp=[...document.querySelectorAll('input')].find(e=>['','text','search'].includes(e.type)&&e.offsetParent&&!e.disabled);
  if(!inp) return 'no-input';
  inp.focus(); inp.value='广州'; inp.dispatchEvent(new Event('input',{bubbles:true}));
  await new Promise(r=>setTimeout(r,400));
  const btn=document.querySelector('.uiClearBtn');
  return {id:inp.id, btn:!!btn, visible:btn?getComputedStyle(btn).visibility:null};
});
console.log('clearProbe',JSON.stringify(clearProbe));
await page.screenshot({path:'/home/hatch/workspace/v279-live-main.png',timeout:90000});
console.log('pageerrors',JSON.stringify(errs),'console',JSON.stringify(cerr));
await browser.close();
