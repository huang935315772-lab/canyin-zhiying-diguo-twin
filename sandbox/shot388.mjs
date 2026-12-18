import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const root='/home/hatch/workspace/twin-repo';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.pmtiles':'application/octet-stream','.pbf':'application/x-protobuf','.woff2':'font/woff2','.svg':'image/svg+xml'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p==='/')p='/twin.html';const f=path.join(root,p);const st=fs.existsSync(f)&&fs.statSync(f).isFile()?fs.statSync(f):null;if(!st){res.writeHead(404);res.end();return;}const range=req.headers.range;if(range){const m=/bytes=(\d+)-(\d*)/.exec(range);const a=+m[1],b=m[2]?+m[2]:st.size-1;res.writeHead(206,{'Content-Type':mime[path.extname(p)]||'application/octet-stream','Content-Range':`bytes ${a}-${b}/${st.size}`,'Accept-Ranges':'bytes'});fs.createReadStream(f,{start:a,end:b}).pipe(res);}else{res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream','Accept-Ranges':'bytes'});fs.createReadStream(f).pipe(res);}});
await new Promise(r=>srv.listen(8963,r));
const b=await chromium.launch({args:['--disable-frame-rate-limit','--disable-gpu-vsync']});
const page=await b.newPage({viewport:{width:1280,height:900}});
const errs=[];page.on('pageerror',e=>errs.push(''+e));
await page.goto('http://127.0.0.1:8963/twin.html',{waitUntil:'domcontentloaded',timeout:90000});
await page.waitForTimeout(5000); await page.keyboard.press('Enter');
for(let i=0;i<40;i++){const s=await page.evaluate(()=>{try{return CITYREAL._map().areTilesLoaded()}catch(e){return false}}).catch(()=>false);console.log('tiles',s);if(s)break;await page.waitForTimeout(3000);}
await page.waitForTimeout(5000);
const cap=await page.evaluate(()=>new Promise(res=>{const m=CITYREAL._map();const cv=m.getCanvas();const r=cv.getBoundingClientRect();m.once('render',()=>{try{res({url:cv.toDataURL('image/png'),x:r.x,y:r.y,w:r.width,h:r.height})}catch(e){res({err:String(e)})}});m.triggerRepaint();}));
if(cap.url)fs.writeFileSync('/tmp/v388-canvas.png',Buffer.from(cap.url.split(',')[1],'base64'));
fs.writeFileSync('/tmp/v388-cap.json',JSON.stringify(cap));
const cdp=await page.context().newCDPSession(page);let d=await cdp.send('Page.captureScreenshot',{format:'png'});fs.writeFileSync('/tmp/v388-ui.png',Buffer.from(d.data,'base64'));
// open HQ via nav text
await page.mouse.click(45,235); console.log('hq clicked coord'); await page.waitForTimeout(4000);
const probe=await page.evaluate(()=>({a:!!document.getElementById('chain388aBox')&&document.getElementById('chain388aBox').innerText.slice(0,60),b:!!document.getElementById('chain388bBox')&&document.getElementById('chain388bBox').innerText.slice(0,60),c:!!document.getElementById('asset388Box')&&document.getElementById('asset388Box').innerText.slice(0,60),ui:document.body.innerText.includes('逐张看卡'),ver:typeof TWIN_GAME_VERSION!=='undefined'?TWIN_GAME_VERSION:null,overflow:document.documentElement.scrollWidth-innerWidth}));
console.log(JSON.stringify(probe));
d=await cdp.send('Page.captureScreenshot',{format:'png'});fs.writeFileSync('/home/hatch/workspace/v388-hq.png',Buffer.from(d.data,'base64'));
console.log('errs',errs.length,errs.slice(0,3));
await b.close();srv.close();
