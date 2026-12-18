import { chromium } from 'playwright';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root='/home/hatch/workspace/twin-repo';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.pmtiles':'application/octet-stream','.pbf':'application/x-protobuf','.woff2':'font/woff2','.webp':'image/webp'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]); if(p==='/')p='/twin.html'; const f=path.join(root,p); if(req.headers.range){fs.stat(f,(e,st)=>{if(e){res.writeHead(404);res.end();return} const m=/bytes=(\d+)-(\d*)/.exec(req.headers.range); const a=+m[1],b=m[2]?+m[2]:st.size-1; res.writeHead(206,{'Content-Type':mime[path.extname(p)]||'application/octet-stream','Content-Range':`bytes ${a}-${b}/${st.size}`,'Content-Length':b-a+1,'Accept-Ranges':'bytes'}); fs.createReadStream(f,{start:a,end:b}).pipe(res)})}else fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end()}else{res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream','Content-Length':d.length});res.end(d)}})});
await new Promise(r=>srv.listen(8956,r));
const b=await chromium.launch();
for(const w of [1280,1440,1920]){
 const page=await b.newPage({viewport:{width:w,height:900}});
 let errs=[]; page.on('pageerror',e=>errs.push(''+e));
 await page.goto('http://127.0.0.1:8956/twin.html',{waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForTimeout(3000); await page.keyboard.press('Enter');
 await page.waitForTimeout(18000);
 const st=await page.evaluate(()=>({d3:window.CITYREAL?CITYREAL.state().d3:null,zoom:window.CITYREAL?CITYREAL.state().zoom:null,pitch:window.CITYREAL&&CITYREAL._map()?CITYREAL._map().getPitch():null,btn:document.querySelector('#mapTools button[data-ml="d3"]')?.textContent,scrollW:document.documentElement.scrollWidth,innerW:innerWidth}));
 console.log(w,JSON.stringify(st),'errs',errs.length);
 await page.screenshot({path:`/home/hatch/workspace/v381-live-main-${w}.png`,timeout:120000});
 await page.close();
}
await b.close(); srv.close();
