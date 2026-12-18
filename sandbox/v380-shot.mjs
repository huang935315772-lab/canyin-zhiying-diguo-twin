import { chromium } from 'playwright';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root='/home/hatch/workspace/twin-repo';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.pmtiles':'application/octet-stream','.pbf':'application/x-protobuf','.woff2':'font/woff2'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]); if(p==='/')p='/twin.html'; const f=path.join(root,p); if(req.headers.range){fs.stat(f,(e,st)=>{if(e){res.writeHead(404);res.end();return} const m=/bytes=(\d+)-(\d*)/.exec(req.headers.range); const a=+m[1],b=m[2]?+m[2]:st.size-1; res.writeHead(206,{'Content-Type':mime[path.extname(p)]||'application/octet-stream','Content-Range':`bytes ${a}-${b}/${st.size}`,'Content-Length':b-a+1,'Accept-Ranges':'bytes'}); fs.createReadStream(f,{start:a,end:b}).pipe(res)})}else fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end()}else{res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream','Content-Length':d.length});res.end(d)}})});
await new Promise(r=>srv.listen(8951,r));
const b=await chromium.launch();
for (const w of [1280,1440,1920]) {
  const page=await b.newPage({viewport:{width:w,height:900}});
  let errs=[]; page.on('pageerror',e=>errs.push(''+e)); page.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  await page.goto('http://127.0.0.1:8951/twin.html',{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForTimeout(3500);
  await page.keyboard.press('Enter'); await page.waitForTimeout(10000);
  const info=await page.evaluate(()=>({ver:typeof TWIN_GAME_VERSION!=='undefined'?TWIN_GAME_VERSION:'?',title:document.title,scrollW:document.documentElement.scrollWidth,innerW:innerWidth}));
  console.log(w,JSON.stringify(info),'errors',errs.length,errs.slice(0,2));
  await page.screenshot({path:`/home/hatch/workspace/v380-${w}.png`,timeout:60000});
  if(w===1440){
    await page.screenshot({path:'/home/hatch/workspace/v380-live-main.png',timeout:60000});
    await page.evaluate(()=>{const t=[...document.querySelectorAll('#rail button')].find(x=>x.textContent.includes('总部管理'));if(t)t.click()});
    await page.waitForTimeout(4000);
    const hq=await page.evaluate(()=>({people:!!document.getElementById('price380Box'),peopleTxt:document.getElementById('price380Box')?.innerText.slice(0,120),credit:!!document.getElementById('ingredient380Box'),creditTxt:document.getElementById('ingredient380Box')?.innerText.slice(0,120),busy:document.body.innerText.includes('本摊急事'),scrollW:document.documentElement.scrollWidth,innerW:innerWidth}));
    console.log('HQ',JSON.stringify(hq),'errors',errs.length,errs.slice(0,2));
    await page.screenshot({path:'/home/hatch/workspace/v380-cards.png',timeout:60000});
  }
  await page.close();
}
await b.close(); srv.close();
