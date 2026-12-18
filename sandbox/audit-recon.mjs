import { chromium } from 'playwright';
const URL='http://127.0.0.1:8896/twin.html';
const browser=await chromium.launch({args:['--disable-frame-rate-limit','--disable-gpu-vsync']});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errs=[]; page.on('pageerror',e=>errs.push(e.message.slice(0,300)));
page.on('console',m=>{if(m.type()==='error') errs.push('console:'+m.text().slice(0,200))});
await page.goto(URL,{waitUntil:'load',timeout:90000});
await page.waitForTimeout(12000);
const ver=await page.evaluate(()=>({ver:window.TWIN_GAME_VERSION||document.body.innerText.match(/v[\d.]+/g)?.slice(0,5), title:document.title, cash:document.querySelector('#stCash')?.textContent}));
console.log('VERSION',JSON.stringify(ver));
console.log('ERRORS',errs.slice(0,10));
// rail
console.log('RAIL',await page.evaluate(()=>[...document.querySelectorAll('#rail button')].map(b=>({k:b.dataset.k, t:b.textContent.trim().slice(0,20)}))));
// map controls: list all visible buttons/inputs outside sheet
const dump=async(label)=>{
  const info=await page.evaluate(()=>{
    const els=[...document.querySelectorAll('body button, body input[type=checkbox], body select')].filter(e=>{
      const r=e.getBoundingClientRect(); const vis=r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden';
      // exclude inside sheetWrap when closed? keep all but mark
      const inSheet=e.closest('#sheetWrap'); const sheetOn=document.querySelector('#sheetWrap')?.classList.contains('on');
      return vis;
    });
    return els.map(e=>({tag:e.tagName, txt:(e.textContent||e.value||'').trim().slice(0,30), cls:(e.className||'').toString().slice(0,60), id:e.id||'', dk:e.dataset?.k||'', inSheet:!!e.closest('#sheetWrap'), checked:e.checked}));
  });
  console.log('--- '+label+' buttons:'+info.length);
  info.forEach((b,i)=>console.log(i, JSON.stringify(b)));
};
await dump('MAP-VIEW');
// sheet tabs for stores/supply/delivery: open each nav and dump tabs + first buttons
for(const k of ['stores','supply','delivery']){
  await page.evaluate(k=>{document.querySelector(`#rail button[data-k="${k}"]`).click()},k);
  await page.waitForTimeout(2000);
  const t=await page.evaluate(()=>({title:document.querySelector('#sheetTitle')?.textContent, sub:document.querySelector('#sheetSub')?.textContent, tabs:[...document.querySelectorAll('#sheetTabs button')].map(b=>b.textContent.trim()), bodyLen:(document.querySelector('#sheetBody')?.innerText||'').length}));
  console.log('NAV '+k, JSON.stringify(t));
  await dump('NAV-'+k);
}
console.log('ERRS total',errs.length, errs.slice(0,5));
await browser.close();
