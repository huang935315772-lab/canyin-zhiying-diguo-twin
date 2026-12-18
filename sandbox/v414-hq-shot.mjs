import { chromium } from 'playwright';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root='/home/hatch/workspace/twin-repo';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.pmtiles':'application/octet-stream','.pbf':'application/x-protobuf'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]); if(p==='/')p='/twin.html'; const f=path.join(root,p); fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end()}else{res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'});res.end(d)}})});
await new Promise(r=>srv.listen(8956,r));
const b=await chromium.launch();
const page=await b.newPage({viewport:{width:1440,height:900}});
let errs=[]; page.on('pageerror',e=>errs.push(''+e));
await page.goto('http://127.0.0.1:8956/twin.html',{waitUntil:'domcontentloaded',timeout:60000});
await page.waitForTimeout(6000); await page.keyboard.press('Enter'); await page.waitForTimeout(5000);
await page.evaluate(()=>{const t=document.querySelector('button[data-k="hq"]');if(t)t.click()});
await page.waitForTimeout(8000);
console.log('cards',JSON.stringify(await page.evaluate(()=>({
 a:!!document.getElementById('chain414aBox')&&document.getElementById('chain414aBox').textContent.includes('收银机'),
 b:!!document.getElementById('chain414bBox')&&document.getElementById('chain414bBox').textContent.includes('蒸箱'),
 asset:(document.getElementById('asset414Box')?.textContent||'missing').slice(0,120),
 ui:document.body.textContent.includes('只看排上了的'),
 scrollW:document.documentElement.scrollWidth,innerW:innerWidth}))));
console.log('debug',JSON.stringify(await page.evaluate(()=>({sec:typeof curSection!=='undefined'?curSection:'?',c412:!!document.getElementById('chain412aBox'),sheet:document.querySelector('.sheet')?.className||'',vis:[...document.querySelectorAll('button[data-k]')].map(b=>b.dataset.k+':'+!!b.offsetParent).join(',')}))));
console.log('errs',errs.length,errs.slice(0,2));
const cdp=await page.context().newCDPSession(page);
const shot=await cdp.send('Page.captureScreenshot',{format:'png'});
fs.writeFileSync('/home/hatch/workspace/v414-hq.png',Buffer.from(shot.data,'base64'));
await b.close(); srv.close();
