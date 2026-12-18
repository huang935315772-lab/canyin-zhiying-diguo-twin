import { chromium } from 'playwright';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root='/home/hatch/workspace/twin-repo';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.pmtiles':'application/octet-stream','.pbf':'application/x-protobuf','.woff2':'font/woff2'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]); if(p==='/')p='/twin.html'; const f=path.join(root,p);
 fs.stat(f,(e,st)=>{if(e){res.writeHead(404);res.end();return}
  const range=req.headers.range;
  if(range){const m=/bytes=(\d+)-(\d*)/.exec(range);const start=+m[1];const end=m[2]?+m[2]:st.size-1;
   res.writeHead(206,{'Content-Type':mime[path.extname(p)]||'application/octet-stream','Content-Range':`bytes ${start}-${end}/${st.size}`,'Accept-Ranges':'bytes','Content-Length':end-start+1});
   fs.createReadStream(f,{start,end}).pipe(res);}
  else{res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream','Accept-Ranges':'bytes','Content-Length':st.size});fs.createReadStream(f).pipe(res);}})});
await new Promise(r=>srv.listen(8961,r));
const b=await chromium.launch();
const page=await b.newPage({viewport:{width:1440,height:900}});
await page.goto('http://127.0.0.1:8961/twin.html',{waitUntil:'domcontentloaded',timeout:120000});
await page.waitForTimeout(8000);
await page.keyboard.press('Enter');
await page.waitForTimeout(35000);
await page.screenshot({path:'/home/hatch/workspace/v442-1440-main.png',timeout:120000});
console.log('done');
await b.close(); srv.close();
