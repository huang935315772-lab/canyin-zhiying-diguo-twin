import { chromium } from 'playwright';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root='/home/hatch/workspace/twin-repo';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.pmtiles':'application/octet-stream','.pbf':'application/x-protobuf','.woff2':'font/woff2','.webp':'image/webp','.mp4':'video/mp4'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]); if(p==='/')p='/twin.html'; const f=path.join(root,p); if(req.headers.range){fs.stat(f,(e,st)=>{if(e){res.writeHead(404);res.end();return} const m=/bytes=(\d+)-(\d*)/.exec(req.headers.range); const a=+m[1],b=m[2]?+m[2]:st.size-1; res.writeHead(206,{'Content-Type':mime[path.extname(p)]||'application/octet-stream','Content-Range':`bytes ${a}-${b}/${st.size}`,'Content-Length':b-a+1,'Accept-Ranges':'bytes'}); fs.createReadStream(f,{start:a,end:b}).pipe(res)})}else fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end()}else{res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream','Content-Length':d.length});res.end(d)}})});
await new Promise(r=>srv.listen(8964,r));
const inject=[];
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
for(const w of (process.argv[2]?process.argv[2].split(',').map(Number):[1280,1440,1920])){
 const page=await b.newPage({viewport:{width:w,height:900}});
 let errs=[]; await page.addInitScript(()=>{window.__MAP_BASE__=location.origin+'/assets/';}); page.on('pageerror',e=>errs.push(''+e));
 await page.goto('http://127.0.0.1:8964/twin.html',{waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForTimeout(3000); await page.keyboard.press('Enter'); await page.waitForTimeout(20000);
 for(const src of inject) await page.addScriptTag({content:src});
 await page.waitForTimeout(2200);
 const main=await page.evaluate(()=>{
   const R=id=>{const e=document.getElementById(id);return e?e.getBoundingClientRect():null};
   const rail=R('rail'),bottom=R('bottom'),city=R('cityPanel');
   const brand=document.querySelector('.brand');
   return {railBottom:Math.round(rail.bottom),bottomTop:Math.round(bottom.top),cityBottom:Math.round(city.bottom),
     railH:Math.round(rail.height),mapBtn:document.querySelector('#mapTools button[data-ml="d3"]')?.textContent,
     d3:window.CITYREAL?CITYREAL.state().d3:null,zoom:window.CITYREAL?CITYREAL.state().zoom:null,
     brandSW:brand.scrollWidth,brandCW:brand.clientWidth,
     kpi:[...document.querySelectorAll('#bottom .kpi3 .l')].map(e=>e.textContent.trim()),
     todo:[...document.querySelectorAll('#todoList .todoRow')].map(e=>e.innerText.replace(/\n/g,'/')),
     scrollW:document.documentElement.scrollWidth,innerW:innerWidth};
 });
 console.log('MAIN',w,JSON.stringify(main),'errs',errs.length,errs.slice(0,2));
 await page.screenshot({path:`/home/hatch/workspace/v384-main-${w}.png`,timeout:90000,animations:'disabled'});
 if(w===1280||w===1920){
   await page.evaluate(()=>{const t=[...document.querySelectorAll('#rail button')].find(x=>x.textContent.includes('总部管理'));if(t)t.click()});
   await page.waitForTimeout(4000);
   const hq=await page.evaluate(()=>{
     const bar=document.getElementById('hqsplit370Bar');
     const btns=[...bar.querySelectorAll('[data-hqsplit370-group]')];
     const br=bar.getBoundingClientRect();
     const hint=document.getElementById('v371HqHint');
     const urg=document.getElementById('hqsplit380Row');
     const chips=document.getElementById('v365Dir');
     const ing=document.getElementById('ingredient380Box');
     return {barH:Math.round(br.height),barW:Math.round(br.width),
       btns:btns.map(x=>({t:x.innerText.replace(/\n/g,'/'),right:Math.round(x.getBoundingClientRect().right),barRight:Math.round(br.right),top:Math.round(x.getBoundingClientRect().top)})),
       hint:hint?{txt:hint.innerText,h:Math.round(hint.getBoundingClientRect().height),bottom:Math.round(hint.getBoundingClientRect().bottom),barBottom:Math.round(br.bottom)}:null,
       urgent:urg?{disp:getComputedStyle(urg).display,h:Math.round(urg.getBoundingClientRect().height),txt:urg.innerText.slice(0,90)}:null,
       chips:chips?{h:Math.round(chips.getBoundingClientRect().height),sw:chips.scrollWidth,cw:chips.clientWidth,n:chips.querySelectorAll('button').length}:null,
       exportBtn:document.getElementById('sheetExport')?.textContent,
       sub:document.getElementById('sheetSub')?.textContent,crumb:document.getElementById('sheetCrumb')?.textContent,
       ingCat:ing?['鸡精/调味包','干货调味','肉禽水产 · 常温','1,240 斤','临期量'].map(k=>k+':'+ing.innerText.includes(k)):null};
   });
   console.log('HQ',w,JSON.stringify(hq,null,1),'errs',errs.length,errs.slice(0,2));
   await page.screenshot({path:`/home/hatch/workspace/v384-hq-${w}.png`,timeout:90000,animations:'disabled'});
   if(w===1280){
     await page.evaluate(()=>{document.getElementById('sheetX').click()});
     await page.waitForTimeout(800);
     await page.evaluate(()=>{const t=[...document.querySelectorAll('#rail button')].find(x=>x.textContent.includes('门店管理'));if(t)t.click()});
     await page.waitForTimeout(3000);
     const st=await page.evaluate(()=>({title:document.getElementById('sheetTitle')?.textContent,sub:document.getElementById('sheetSub')?.textContent,crumb:document.getElementById('sheetCrumb')?.textContent,exp:document.getElementById('sheetExport')?.textContent}));
     console.log('STORES',JSON.stringify(st));
     await page.screenshot({path:'/home/hatch/workspace/v384-stores-1280.png',timeout:90000,animations:'disabled'});
   }
 }
 await page.close();
}
await b.close(); srv.close();
