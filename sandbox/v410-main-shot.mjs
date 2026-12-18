import { chromium } from 'playwright';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root='/home/hatch/workspace/twin-repo';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.pmtiles':'application/octet-stream','.pbf':'application/x-protobuf'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]); if(p==='/')p='/twin.html'; const f=path.join(root,p); fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end()}else{res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'});res.end(d)}})});
await new Promise(r=>srv.listen(8950,r));
const b=await chromium.launch();
for (const w of [1280,1440,1920]) {
  const page=await b.newPage({viewport:{width:w,height:900}});
  let errs=[]; page.on('pageerror',e=>errs.push(''+e)); page.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  await page.goto('http://127.0.0.1:8950/twin.html',{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForTimeout(7000);
  await page.keyboard.press('Enter'); await page.waitForTimeout(8000);
  const info=await page.evaluate(()=>({ver:typeof TWIN_GAME_VERSION!=='undefined'?TWIN_GAME_VERSION:'?',title:document.title,
    scrollW:document.documentElement.scrollWidth, innerW:innerWidth}));
  console.log(w,JSON.stringify(info),'overflow',info.scrollW-info.innerW,'errors',errs.length,errs.slice(0,3));
  await page.screenshot({path:`/home/hatch/workspace/v410-${w}.png`,timeout:60000});
  if(w===1440){
    await page.screenshot({path:'/home/hatch/workspace/v410-live-main.png',timeout:60000});
    await page.evaluate(()=>{const t=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='总部管理');if(t)t.click()});
    await page.waitForTimeout(6000);
    const cards=await page.evaluate(()=>({
      badge:document.body.textContent.includes('眼前有事'),
      chain410a:!!document.getElementById('chain410aBox') && document.getElementById('chain410aBox').textContent.includes('空调维保'),
      chain410b:!!document.getElementById('chain410bBox') && document.getElementById('chain410bBox').textContent.includes('刀具磨刀'),
      asset410:!!document.getElementById('asset410Box') && document.getElementById('asset410Box').textContent.includes('第十八批'),
      scrollW:document.documentElement.scrollWidth, innerW:innerWidth}));
    console.log('hq cards',JSON.stringify(cards));
    await page.evaluate(()=>{const b=document.getElementById('ui406BusyBadgeBtn');if(b)b.click()});
    await page.waitForTimeout(2500);
    const urgent=await page.evaluate(()=>{const b=document.getElementById('ui410UrgentBtn');return b?{text:b.textContent,disabled:b.disabled,h:b.offsetHeight}:null});
    console.log('urgent btn',JSON.stringify(urgent));
    await page.screenshot({path:'/home/hatch/workspace/v410-hq.png',timeout:60000});
    await page.evaluate(()=>{const el=document.getElementById('chain410aBox');if(el)el.scrollIntoView()});
    await page.waitForTimeout(1500);
    await page.screenshot({path:'/home/hatch/workspace/v410-hq-chain410a.png',timeout:60000});
    console.log('hq errors',errs.length,errs.slice(0,3));
  }
  await page.close();
}
await b.close(); srv.close();
