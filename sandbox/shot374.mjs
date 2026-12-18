import { chromium } from 'playwright';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root='/home/hatch/workspace/twin-repo';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.pmtiles':'application/octet-stream','.pbf':'application/x-protobuf','.woff2':'font/woff2'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]); if(p==='/')p='/twin.html'; const f=path.join(root,p); const st=fs.existsSync(f)?fs.statSync(f):null; if(!st){res.writeHead(404);res.end();return} const range=req.headers.range; if(range){const m=/bytes=(\d+)-(\d*)/.exec(range);const a=+m[1],b=m[2]?+m[2]:st.size-1;res.writeHead(206,{'Content-Type':mime[path.extname(p)]||'application/octet-stream','Content-Range':`bytes ${a}-${b}/${st.size}`,'Accept-Ranges':'bytes'});fs.createReadStream(f,{start:a,end:b}).pipe(res)}else{res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream','Accept-Ranges':'bytes'});fs.createReadStream(f).pipe(res)}});
await new Promise(r=>srv.listen(8954,r));
const b=await chromium.launch();
async function shot(page,file){const cdp=await page.context().newCDPSession(page);const {data}=await cdp.send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(file,Buffer.from(data,'base64'));}
for (const w of [1280,1440,1920]) {
  const page=await b.newPage({viewport:{width:w,height:900}});
  let errs=[]; page.on('pageerror',e=>errs.push(''+e)); page.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  await page.goto('http://127.0.0.1:8954/twin.html',{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForTimeout(7000);
  await page.keyboard.press('Enter'); await page.waitForTimeout(14000);
  const info=await page.evaluate(()=>({ver:typeof TWIN_GAME_VERSION!=='undefined'?TWIN_GAME_VERSION:'?',title:document.title,scrollW:document.documentElement.scrollWidth,innerW:innerWidth,overflowX:document.documentElement.scrollWidth>innerWidth}));
  console.log(w,JSON.stringify(info),'errors',errs.length,errs.slice(0,3));
  await shot(page,`/home/hatch/workspace/v374-${w}.png`);
  if(w===1440){
    await shot(page,'/home/hatch/workspace/v374-live-main.png');
    await page.evaluate(()=>{const t=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='总部管理');if(t)t.click()});
    await page.waitForTimeout(14000);
    const cards=await page.evaluate(()=>{const bar=document.getElementById('hqsplit370Bar');const org=document.getElementById('supply374Box');const st=document.getElementById('wealth372Box');const hint=document.getElementById('v372HqDir');return {bar:bar?bar.textContent.trim().slice(0,160):'MISSING',fin:org?org.textContent.trim().slice(0,80):'MISSING',store:st?st.textContent.trim().slice(0,80):'MISSING',hint:hint?hint.textContent.trim():'MISSING',overflowX:document.documentElement.scrollWidth>innerWidth}});
    console.log('hq',JSON.stringify(cards));
    // click finance group, count visible
    const filt=await page.evaluate(()=>{const btn=[...document.querySelectorAll('#hqsplit370Bar button')].find(x=>x.textContent.includes('财务税务'));if(btn)btn.click();return !!btn});
    await page.waitForTimeout(800);
    const after=await page.evaluate(()=>{const vis=[...document.querySelectorAll('#sheetBody > div')].filter(e=>e.offsetParent!==null||getComputedStyle(e).display!=='none').length;return {filtClicked:true,visibleTopDivs:vis,overflowX:document.documentElement.scrollWidth>innerWidth}});
    console.log('filter',JSON.stringify(after));
    await shot(page,'/home/hatch/workspace/v374-cards.png');
    console.log('hq errors',errs.length,errs.slice(0,3));
  }
  await page.close();
}
await b.close(); srv.close();
