import { chromium } from 'playwright';
const errs=[];
const b=await chromium.launch({args:['--disable-frame-rate-limit']});
const p=await b.newPage({viewport:{width:1440,height:900}});
p.on('pageerror',e=>errs.push('pageerror: '+e.message));
p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://127.0.0.1:8931/twin.html',{waitUntil:'domcontentloaded',timeout:180000});
await p.waitForTimeout(6000);
await p.keyboard.press('Enter');
await p.waitForTimeout(9000);
console.log('title',await p.title(),'version',await p.evaluate(()=>TWIN_GAME_VERSION));
const boxes=await p.evaluate(()=>{
  const r=id=>{const e=document.getElementById(id);if(!e)return null;const b=e.getBoundingClientRect();return {x:Math.round(b.x),y:Math.round(b.y),w:Math.round(b.width),h:Math.round(b.height),bottom:Math.round(b.bottom),right:Math.round(b.right)};};
  return {top:r('top'),rail:r('rail'),districts:r('districts'),center:r('center'),cityPanel:r('cityPanel'),bottom:r('bottom')};
});
console.log('boxes',JSON.stringify(boxes));
const overlap = boxes.top && boxes.districts ? boxes.districts.y < boxes.top.bottom : null;
console.log('districts-overlaps-top',overlap);
await p.screenshot({path:'/home/hatch/workspace/v361-live-main.png',timeout:120000,animations:'disabled'});
// narrow width check
await p.setViewportSize({width:1100,height:800});
await p.waitForTimeout(2500);
const boxes2=await p.evaluate(()=>{
  const r=id=>{const e=document.getElementById(id);if(!e)return null;const b=e.getBoundingClientRect();return {x:Math.round(b.x),y:Math.round(b.y),bottom:Math.round(b.bottom),right:Math.round(b.right)};};
  return {top:r('top'),rail:r('rail'),districts:r('districts')};
});
console.log('boxes1100',JSON.stringify(boxes2),'overlap',boxes2.districts.y<boxes2.top.bottom);
await p.screenshot({path:'/home/hatch/workspace/v361-narrow.png',timeout:120000,animations:'disabled'});
console.log('errors',errs.length,errs.slice(0,5));
await b.close();
