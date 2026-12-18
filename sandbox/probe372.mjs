import { chromium } from 'playwright';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root='/home/hatch/workspace/twin-repo';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.pmtiles':'application/octet-stream','.pbf':'application/x-protobuf','.woff2':'font/woff2'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]); if(p==='/')p='/twin.html'; const f=path.join(root,p); const st=fs.existsSync(f)?fs.statSync(f):null; if(!st){res.writeHead(404);res.end();return} const range=req.headers.range; if(range){const m=/bytes=(\d+)-(\d*)/.exec(range);const a=+m[1],b=m[2]?+m[2]:st.size-1;res.writeHead(206,{'Content-Type':mime[path.extname(p)]||'application/octet-stream','Content-Range':`bytes ${a}-${b}/${st.size}`,'Accept-Ranges':'bytes'});fs.createReadStream(f,{start:a,end:b}).pipe(res)}else{res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream','Accept-Ranges':'bytes'});fs.createReadStream(f).pipe(res)}});
await new Promise(r=>srv.listen(8951,r));
const b=await chromium.launch();
const page=await b.newPage({viewport:{width:1440,height:900}});
await page.goto('http://127.0.0.1:8951/twin.html',{waitUntil:'domcontentloaded',timeout:60000});
await page.waitForTimeout(6000); await page.keyboard.press('Enter'); await page.waitForTimeout(12000);
const info=await page.evaluate(()=>{
  const els=document.elementsFromPoint(720,72).map(e=>{const r=e.getBoundingClientRect(),cs=getComputedStyle(e);return {tag:e.tagName,id:e.id,cls:e.className&&(''+e.className).slice(0,60),x:r.x,y:r.y,w:r.width,h:r.height,bg:cs.backgroundColor,margin:cs.margin,padding:cs.padding}});
  const tops=[...document.querySelectorAll('body > *, #twin > *')].map(e=>{const r=e.getBoundingClientRect();return {tag:e.tagName,id:e.id,cls:(''+e.className).slice(0,40),y:r.y,h:r.height,w:r.width}});
  return {els,tops};
});
console.log(JSON.stringify(info,null,1));
await b.close(); srv.close();
