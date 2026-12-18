import { chromium } from 'playwright';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root='/home/hatch/workspace/twin-repo';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.pmtiles':'application/octet-stream','.pbf':'application/x-protobuf'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]); if(p==='/')p='/twin.html'; const f=path.join(root,p); fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end()}else{res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'});res.end(d)}})});
await new Promise(r=>srv.listen(8953,r));
const b=await chromium.launch();
const page=await b.newPage({viewport:{width:1440,height:900}});
let errs=[]; page.on('pageerror',e=>errs.push(''+e));
await page.goto('http://127.0.0.1:8953/twin.html',{waitUntil:'domcontentloaded',timeout:60000});
await page.waitForTimeout(6000); await page.keyboard.press('Enter');
for(let i=0;i<6;i++){ await page.waitForTimeout(10000);
  const s=await page.evaluate(()=>document.getElementById('stRevVal')?.textContent);
  console.log('wait',(i+1)*10,'s cum',s,'errs',errs.length);
  await page.screenshot({path:'/home/hatch/workspace/v414-live-main.png',timeout:60000});
}
await page.evaluate(()=>{const t=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='总部管理');if(t)t.click()});
await page.waitForTimeout(7000);
const cards=await page.evaluate(()=>({
  a:document.getElementById('chain414aBox')?.textContent.slice(0,60)||'missing',
  b:document.getElementById('chain414bBox')?.textContent.slice(0,60)||'missing',
  asset:document.getElementById('asset414Box')?.textContent.slice(0,80)||'missing',
  ui:document.body.textContent.includes('只看排上了的')}));
console.log('cards',JSON.stringify(cards));
await page.screenshot({path:'/home/hatch/workspace/v414-hq.png',timeout:60000});
await b.close(); srv.close();
