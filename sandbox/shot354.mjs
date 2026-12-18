import { chromium } from 'playwright';
const errs=[];
const b=await chromium.launch({args:['--disable-frame-rate-limit']});
const p=await b.newPage({viewport:{width:1440,height:900}});
p.on('pageerror',e=>errs.push('pageerror: '+e.message));
p.on('console',m=>{if(m.type()==='error'&&!/winlights|mallglow|cars-glow/.test(m.text()))errs.push(m.text())});
await p.goto('http://127.0.0.1:8931/twin.html',{waitUntil:'domcontentloaded',timeout:60000});
await p.waitForTimeout(8000);
await p.keyboard.press('Enter');
await p.waitForTimeout(5000);
console.log('title',await p.title());
console.log('version',await p.evaluate(()=>TWIN_GAME_VERSION));
await p.screenshot({path:'/home/hatch/workspace/v354-live-main.png',timeout:60000});
// 打开总部页（财务卡挂载点所在页），滚动到公共事业账单卡
const opened = await p.evaluate(()=>{
  const btns=[...document.querySelectorAll('button,a,[role=button],.navItem')];
  const t=btns.find(e=>/总部/.test(e.textContent||''));
  if(t){t.click();return t.textContent.trim().slice(0,40);}
  return null;
});
console.log('hqNav',opened);
await p.waitForTimeout(4000);
const info = await p.evaluate(()=>{
  const box=document.getElementById('utility354Box');
  const list=document.getElementById('utility354ListBox');
  const cost=document.getElementById('cost354Box');
  const grab=el=>el?el.textContent.replace(/\s+/g,' ').slice(0,220):null;
  if(box) box.scrollIntoView({block:'start'});
  return {box:grab(box),list:grab(list),cost:grab(cost),
    billFn:typeof window.__utility354Bill,
    engaged:!!(GAME.state.cross&&GAME.state.cross.utility354)};
});
console.log('cards',JSON.stringify(info,null,1));
await p.waitForTimeout(1200);
await p.screenshot({path:'/home/hatch/workspace/v354-utility.png',timeout:180000,animations:'disabled'});
console.log('errors',errs.length,errs.slice(0,5));
await b.close();
