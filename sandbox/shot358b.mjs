import { chromium } from 'playwright';
import fs from 'node:fs';
const errs=[];
const b=await chromium.launch({args:['--disable-frame-rate-limit']});
const p=await b.newPage({viewport:{width:1440,height:900}});
p.on('pageerror',e=>errs.push('pageerror: '+e.message));
p.on('console',m=>{if(m.type()==='error'&&!/winlights|mallglow|cars-glow/.test(m.text()))errs.push(m.text())});
const cdp=await p.context().newCDPSession(p);
async function shot(path){
  const r=await cdp.send('Page.captureScreenshot',{format:'png'});
  fs.writeFileSync(path,Buffer.from(r.data,'base64'));
  console.log('shot',path);
}
await p.goto('http://127.0.0.1:8931/twin.html?v=358',{waitUntil:'domcontentloaded',timeout:60000});
await p.waitForTimeout(7000);
await shot('/home/hatch/workspace/v358-start.png');
await p.keyboard.press('Enter');
await p.waitForTimeout(3000);
try{await p.waitForLoadState('domcontentloaded',{timeout:30000});}catch(e){}
await p.waitForTimeout(9000);
console.log('title',await p.title(),'version',await p.evaluate(()=>TWIN_GAME_VERSION));
await shot('/home/hatch/workspace/v358-live-main.png');
async function clickText(re){
  return await p.evaluate((src)=>{
    const rx=new RegExp(src);
    const els=[...document.querySelectorAll('button,a,[role=button]')].filter(e=>e.offsetParent!==null);
    const t=els.find(e=>rx.test((e.textContent||'').trim()));
    if(t){t.click();return t.textContent.trim().slice(0,40);} return null;
  },re.source);
}
console.log('hq',await clickText(/总部管理/));
await p.waitForTimeout(4000);
await shot('/home/hatch/workspace/v358-hq.png');
const inv=await p.evaluate(()=>{const el=document.getElementById('inv358Box');if(el)el.scrollIntoView({block:'start'});return el?el.textContent.replace(/\s+/g,' ').slice(0,220):null;});
console.log('inv358',inv,'engaged',await p.evaluate(()=>!!(GAME.state.cross&&GAME.state.cross.inv358)));
await p.waitForTimeout(1200);
await shot('/home/hatch/workspace/v358-inv.png');
console.log('fin',await clickText(/经营分析/));
await p.waitForTimeout(3000);
await shot('/home/hatch/workspace/v358-finance.png');
console.log('mkt',await clickText(/资本市场/));
await p.waitForTimeout(4000);
await shot('/home/hatch/workspace/v358-market.png');
console.log('life',await clickText(/创始人/));
await p.waitForTimeout(3000);
await shot('/home/hatch/workspace/v358-life.png');
console.log('errors',errs.length,errs.slice(0,5));
await b.close();
