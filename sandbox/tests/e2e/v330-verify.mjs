import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
const srv = spawn('python3',['-m','http.server','8899','--directory','/home/hatch/workspace/twin-repo'],{stdio:'ignore'});
await new Promise(r=>setTimeout(r,1500));
const errs=[],cerr=[];
const browser=await chromium.launch({args:['--disable-frame-rate-limit','--disable-gpu-vsync','--use-gl=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}});
page.on('pageerror',e=>errs.push(e.message.slice(0,300)));
page.on('console',m=>{if(m.type()==='error'&&!/Cannot style non-existing layer/.test(m.text()))cerr.push(m.text().slice(0,300));});
await page.goto('http://127.0.0.1:8899/twin.html',{waitUntil:'load',timeout:60000});
await page.waitForTimeout(7000);
await page.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(e=>/⏸/.test(e.textContent));if(b)b.click();});
console.log(await page.evaluate(()=>JSON.stringify({
  title:document.title, ver:(typeof TWIN_GAME_VERSION!=='undefined'?TWIN_GAME_VERSION:null),
  mkt:typeof mktLedgerMount, pop:typeof popSocialMount, org:typeof orgExecMount,
  mktCard: typeof mktLedgerCardHTML==='function' && mktLedgerCardHTML().includes('营销活动账'),
  popCard: typeof popSocialCardHTML==='function' && popSocialCardHTML().includes('结伴下馆子'),
  orgCard: typeof orgExecCardHTML==='function' && orgExecCardHTML().includes('高管团队'),
  bonus0: mktLedgerTrafficBonus(GAME.state.stores.list[0]),
  popF: popSocialCombinedTrafficFactor(GAME.state.stores.list[0]),
  ticketF: popSocialCombinedTicketFactor(GAME.state.stores.list[0]),
  execF: orgExecSpeedFactor('ops'),
  keys:['mktledger330','popsocial330','orgexec330'].map(k=>k in GAME.state.cross),
})));
await page.evaluate(()=>{const e=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('开始经营')); e&&e.click();});
await page.waitForTimeout(6000);
await page.screenshot({path:'/home/hatch/workspace/v330-live-main.png',timeout:90000});
// open HQ via nav text if present
await page.evaluate(()=>{const e=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('总部管理')); e&&e.click();});
await page.waitForTimeout(4000);
console.log('hq orgExec in DOM', await page.evaluate(()=>!!document.getElementById('orgExecCard')));
console.log('pageerrors',JSON.stringify(errs),'console',JSON.stringify(cerr));
await browser.close(); srv.kill();
