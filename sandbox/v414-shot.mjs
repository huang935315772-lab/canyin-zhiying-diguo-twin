import { chromium } from 'playwright';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root='/home/hatch/workspace/twin-repo';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.pmtiles':'application/octet-stream','.pbf':'application/x-protobuf'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]); if(p==='/')p='/twin.html';
 const f=path.join(root,p); const range=req.headers.range;
 fs.stat(f,(e,st)=>{if(e){res.writeHead(404);res.end();return}
  if(range){const m=/bytes=(\d+)-(\d*)/.exec(range);const s=+m[1],en=m[2]?+m[2]:st.size-1;
   res.writeHead(206,{'Content-Type':mime[path.extname(p)]||'application/octet-stream','Content-Range':`bytes ${s}-${en}/${st.size}`,'Accept-Ranges':'bytes','Content-Length':en-s+1});
   fs.createReadStream(f,{start:s,end:en}).pipe(res);}
  else{res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream','Accept-Ranges':'bytes'});fs.createReadStream(f).pipe(res);}});});
await new Promise(r=>srv.listen(8951,r));
const b=await chromium.launch();
for (const w of [1280,1440,1920]) {
  const page=await b.newPage({viewport:{width:w,height:900}});
  let errs=[]; page.on('pageerror',e=>errs.push(''+e));
  await page.goto('http://127.0.0.1:8951/twin.html',{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForTimeout(5000);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(w===1440?25000:9000);
  const info=await page.evaluate(()=>({ver:typeof TWIN_GAME_VERSION!=='undefined'?TWIN_GAME_VERSION:'?',
    scrollW:document.documentElement.scrollWidth, innerW:innerWidth,
    cum:(document.body.textContent.match(/累计营收[^¥]*¥[\d.]+[亿万]?/)||[])[0]||''}));
  console.log(w,JSON.stringify(info),'pageerrors',errs.length,errs.slice(0,2));
  await page.screenshot({path:`/home/hatch/workspace/v414-${w}.png`,timeout:60000});
  if(w===1440){
    await page.screenshot({path:'/home/hatch/workspace/v414-live-main.png',timeout:60000});
    await page.evaluate(()=>{const t=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='总部管理');if(t)t.click()});
    await page.waitForTimeout(6000);
    const cards=await page.evaluate(()=>({
      chain414a:!!document.getElementById('chain414aBox')&&document.getElementById('chain414aBox').textContent.includes('收银机'),
      chain414b:!!document.getElementById('chain414bBox')&&document.getElementById('chain414bBox').textContent.includes('蒸箱'),
      asset414:!!document.getElementById('asset414Box')&&document.getElementById('asset414Box').textContent.includes('767'),
      uiBtn:document.body.textContent.includes('只看排上了的'),
      staff:(document.body.textContent.match(/全公司员工[^人]*人[^）]*）?/)||[])[0]||'',
      share:(document.body.textContent.match(/市场份额（广州）\s*[\d.]+%/)||[])[0]||''}));
    console.log('cards',JSON.stringify(cards));
    await page.screenshot({path:'/home/hatch/workspace/v414-hq.png',timeout:60000});
    console.log('hq pageerrors',errs.length,errs.slice(0,2));
  }
  await page.close();
}
await b.close(); srv.close();
