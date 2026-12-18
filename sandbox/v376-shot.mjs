import { chromium } from 'playwright';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root='/home/hatch/workspace/twin-repo';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.pmtiles':'application/octet-stream','.pbf':'application/x-protobuf'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]); if(p==='/')p='/twin.html'; const f=path.join(root,p); fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end()}else{res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'});res.end(d)}})});
await new Promise(r=>srv.listen(8946,r));
const b=await chromium.launch();
for (const w of [1280,1440,1920]) {
  const page=await b.newPage({viewport:{width:w,height:900}});
  let errs=[]; page.on('pageerror',e=>errs.push(''+e)); page.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  await page.goto('http://127.0.0.1:8946/twin.html',{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForTimeout(7000);
  await page.keyboard.press('Enter'); await page.waitForTimeout(6000);
  const info=await page.evaluate(()=>({ver:typeof TWIN_GAME_VERSION!=='undefined'?TWIN_GAME_VERSION:'?',title:document.title,
    scrollW:document.documentElement.scrollWidth, innerW:innerWidth}));
  console.log(w,JSON.stringify(info),'errors',errs.length,errs.slice(0,3));
  await page.screenshot({path:`/home/hatch/workspace/v376-${w}.png`,timeout:60000});
  if(w===1440){
    await page.screenshot({path:'/home/hatch/workspace/v376-live-main.png',timeout:60000});
    await page.evaluate(()=>{const t=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='总部管理');if(t)t.click()});
    await page.waitForTimeout(5000);
    const cards=await page.evaluate(()=>['delivery376Box','dish376Box','delivery376Box'].map(id=>{const el=document.getElementById(id);return id+':'+(el?el.textContent.trim().slice(0,40):'MISSING')}));
    console.log('cards',JSON.stringify(cards));
    await page.evaluate(()=>{const el=document.getElementById('delivery376Box');if(el)el.scrollIntoView()});
    await page.waitForTimeout(1200);
    await page.screenshot({path:'/home/hatch/workspace/v376-cards.png',timeout:60000});
    console.log('hq errors',errs.length,errs.slice(0,3));
  }
  await page.close();
}
await b.close(); srv.close();
