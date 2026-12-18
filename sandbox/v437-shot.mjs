import { chromium } from 'playwright';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root='/home/hatch/workspace/twin-repo';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.pmtiles':'application/octet-stream','.pbf':'application/x-protobuf','.wasm':'application/wasm'};
let tileReqs=0;
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]); if(p==='/')p='/twin.html';
 if(p.includes('pmtiles')||p.includes('.pbf')) tileReqs++;
 const f=path.join(root,p); const range=req.headers.range;
 fs.stat(f,(e,st)=>{if(e){res.writeHead(404);res.end();return}
  if(range){const m=/bytes=(\d+)-(\d*)/.exec(range);const s=+m[1],en=m[2]?+m[2]:st.size-1;
   res.writeHead(206,{'Content-Type':mime[path.extname(p)]||'application/octet-stream','Content-Range':`bytes ${s}-${en}/${st.size}`,'Accept-Ranges':'bytes','Content-Length':en-s+1});
   fs.createReadStream(f,{start:s,end:en}).pipe(res);}
  else{res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream','Accept-Ranges':'bytes'});fs.createReadStream(f).pipe(res);}});});
await new Promise(r=>srv.listen(8963,r));
const b=await chromium.launch();
for (const w of [1280,1440,1920]) {
  const page=await b.newPage({viewport:{width:w,height:900}});
  let errs=[]; page.on('pageerror',e=>errs.push(''+e));
  await page.goto('http://127.0.0.1:8963/twin.html',{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForTimeout(4000);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(w===1440?45000:15000);
  const info=await page.evaluate(()=>({ver:typeof TWIN_GAME_VERSION!=='undefined'?TWIN_GAME_VERSION:'?',
    title:document.title,
    scrollW:document.documentElement.scrollWidth, innerW:innerWidth,
    bodyScrollW:document.body.scrollWidth,
    stores:(document.body.textContent.match(/68\s*家/)||[])[0]||'',
    cum:(document.body.textContent.match(/累计营收[^¥]{0,12}¥[\d.]+[亿万]?/)||[])[0]||'',
    cash:(document.body.textContent.match(/现金[^¥]{0,12}¥[\d,.]+[万亿]?/)||[])[0]||''}));
  console.log(w,JSON.stringify(info),'tileReqs',tileReqs,'pageerrors',errs.length,errs.slice(0,3));
  await page.screenshot({path:`/home/hatch/workspace/v437-${w}-main.png`,timeout:180000});
  if(w===1440){
    await page.evaluate(()=>{const t=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='总部管理');if(t)t.click()});
    await page.waitForTimeout(10000);
    const hq=await page.evaluate(()=>{const tx=id=>{const e=document.getElementById(id);return e?e.textContent.replace(/\s+/g,' ').slice(0,90):null};
      return {batch:tx('batch436Box'),chain:tx('chain436Box'),asset:tx('asset436Box'),
      scrollW:document.documentElement.scrollWidth, innerW:innerWidth};});
    console.log('hq',JSON.stringify(hq),'pageerrors',errs.length,errs.slice(0,3));
    try{await page.screenshot({path:'/home/hatch/workspace/v437-1440-hq.png',timeout:120000});}catch(e){console.log('hq shot timeout',String(e).slice(0,80))}
  }
  await page.close();
}
await b.close(); srv.close();
