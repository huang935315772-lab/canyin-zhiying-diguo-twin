import { chromium } from 'playwright';
const errs=[];
const b=await chromium.launch({args:['--disable-frame-rate-limit']});
const p=await b.newPage({viewport:{width:1440,height:900}});
p.on('pageerror',e=>errs.push('pageerror: '+e.message));
p.on('console',m=>{if(m.type()==='error'&&!/winlights|mallglow|cars-glow/.test(m.text()))errs.push(m.text())});
await p.goto('http://127.0.0.1:8931/twin.html',{waitUntil:'domcontentloaded',timeout:180000,animations:'disabled'});
await p.waitForTimeout(7000);
await p.screenshot({path:'/home/hatch/workspace/v359-start.png',timeout:180000,animations:'disabled'});
await p.keyboard.press('Enter');
await p.waitForTimeout(3000);
try{await p.waitForLoadState('domcontentloaded',{timeout:30000});}catch(e){}
await p.waitForTimeout(8000);
console.log('title',await p.title(),'version',await p.evaluate(()=>TWIN_GAME_VERSION));
await p.screenshot({path:'/home/hatch/workspace/v359-live-main.png',timeout:180000,animations:'disabled'});
async function clickText(re){
  return await p.evaluate((src)=>{
    const rx=new RegExp(src);
    const els=[...document.querySelectorAll('button,a,[role=button]')].filter(e=>e.offsetParent!==null);
    const t=els.find(e=>rx.test((e.textContent||'').trim()));
    if(t){t.click();return t.textContent.trim().slice(0,40);} return null;
  },re.source);
}
// 总部 + 库存卡
console.log('hq',await clickText(/总部管理|总部/));
await p.waitForTimeout(3500);
await p.screenshot({path:'/home/hatch/workspace/v359-hq.png',timeout:180000,animations:'disabled'});
const inv=await p.evaluate(()=>{const el=document.getElementById('inv359Box');if(el)el.scrollIntoView({block:'start'});return el?el.textContent.replace(/\s+/g,' ').slice(0,200):null;});
console.log('inv359',inv,'engaged',await p.evaluate(()=>!!(GAME.state.cross&&GAME.state.cross.inv359)));
await p.waitForTimeout(1000);
await p.screenshot({path:'/home/hatch/workspace/v359-inv.png',timeout:180000,animations:'disabled'});
// 财务/经营分析
console.log('fin',await clickText(/经营分析|财务/));
await p.waitForTimeout(3000);
await p.screenshot({path:'/home/hatch/workspace/v359-finance.png',timeout:180000,animations:'disabled'});
// 行情：找资本/股市入口
console.log('mkt',await clickText(/资本市场|股市|行情|证券/));
await p.waitForTimeout(3500);
await p.screenshot({path:'/home/hatch/workspace/v359-market.png',timeout:180000,animations:'disabled'});
// 私人生活
console.log('life',await clickText(/私人生活|创始人|个人/));
await p.waitForTimeout(3000);
await p.screenshot({path:'/home/hatch/workspace/v359-life.png',timeout:180000,animations:'disabled'});
console.log('errors',errs.length,errs.slice(0,5));
await b.close();
