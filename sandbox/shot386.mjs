import { chromium } from 'playwright';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root = '/home/hatch/workspace/twin-repo';
const mime = { '.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.pmtiles':'application/octet-stream','.pbf':'application/x-protobuf','.woff2':'font/woff2','.svg':'image/svg+xml' };
const srv = http.createServer((req,res)=>{ let p=decodeURIComponent(req.url.split('?')[0]); if(p==='/')p='/twin.html'; const f=path.join(root,p); const st=fs.existsSync(f)&&fs.statSync(f).isFile()?fs.statSync(f):null; if(!st){res.writeHead(404);res.end();return;} const range=req.headers.range; if(range){const m=/bytes=(\d+)-(\d*)/.exec(range);const a=+m[1],b=m[2]?+m[2]:st.size-1;res.writeHead(206,{'Content-Type':mime[path.extname(p)]||'application/octet-stream','Content-Range':`bytes ${a}-${b}/${st.size}`,'Accept-Ranges':'bytes'});fs.createReadStream(f,{start:a,end:b}).pipe(res);}else{res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream','Accept-Ranges':'bytes'});fs.createReadStream(f).pipe(res);} });
await new Promise(r=>srv.listen(8955,r));
const mode = process.argv[2] || 'probe';
const b = await chromium.launch({ args:['--disable-frame-rate-limit','--disable-gpu-vsync'] });
async function shot(page,file){ const cdp=await page.context().newCDPSession(page); const {data}=await cdp.send('Page.captureScreenshot',{format:'png'}); fs.writeFileSync(file,Buffer.from(data,'base64')); console.log('shot',file); }
async function tilesState(page){
  return page.evaluate(()=>{
    const m = window.CITYREAL && CITYREAL._map ? CITYREAL._map() : null;
    let loaded=null, srcLoaded=null;
    try{ loaded = m && m.areTilesLoaded ? m.areTilesLoaded() : null; }catch(e){}
    try{ srcLoaded = m && m.isSourceLoaded ? m.isSourceLoaded('basemap') : null; }catch(e){}
    const st = window.CITYREAL && CITYREAL.state ? CITYREAL.state() : {};
    const load = document.querySelector('#crLoad');
    return { tiles:loaded, basemap:srcLoaded, loadTiles:st.loadTiles, frame:st.frame, zoom:st.zoom, d3:st.d3,
      perf: window.CITYREAL && CITYREAL.perf ? CITYREAL.perf() : null,
      loadOn: load ? load.classList.contains('on') : null,
      loadTxt: load ? load.textContent.trim().slice(0,120) : null };
  }).catch(e=>({err:String(e).slice(0,200)}));
}
async function waitTiles(page, maxMs=150000){
  const t0=Date.now(); let last='';
  while(Date.now()-t0<maxMs){
    const s=await tilesState(page); const j=JSON.stringify(s);
    if(j!==last){ console.log('tiles',Math.round((Date.now()-t0)/1000)+'s',j); last=j; }
    if(s.tiles===true || (s.basemap===true && s.loadTiles>800)) return s;
    await page.waitForTimeout(3000);
  }
  return tilesState(page);
}
for (const w of (process.env.W ? [Number(process.env.W)] : [1280,1440,1920])) {
  const page = await b.newPage({ viewport:{width:w,height:900} });
  const errs=[]; page.on('pageerror',e=>errs.push(''+e)); page.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
  await page.goto('http://127.0.0.1:8955/twin.html',{waitUntil:'domcontentloaded',timeout:90000});
  await page.waitForTimeout(6000);
  if(mode==='probe') await shot(page,`/tmp/v386-start-${w}.png`);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(4000);
  const info = await page.evaluate(()=>{
    const R=s=>{const e=document.querySelector(s); if(!e)return null; const r=e.getBoundingClientRect(); const cs=getComputedStyle(e); return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),r:Math.round(r.right),b:Math.round(r.bottom),pos:cs.position,z:cs.zIndex,ovY:cs.overflowY,ovX:cs.overflowX,scrollH:e.scrollHeight,clientH:e.clientHeight,scrollW:e.scrollWidth,clientW:e.clientWidth};};
    const topKids=[...document.querySelectorAll('#top > *')].map(e=>{const r=e.getBoundingClientRect();return {id:e.id||e.className,x:Math.round(r.x),r:Math.round(r.right),w:Math.round(r.width),txt:(e.textContent||'').trim().slice(0,24)};});
    const bcards=[...document.querySelectorAll('#bottom .bcard')].map(e=>{const r=e.getBoundingClientRect();const h=e.querySelector('h3');const hr=h?h.getBoundingClientRect():null;return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),scrollH:e.scrollHeight,clientH:e.clientHeight,h3:h?h.textContent.trim().slice(0,30):'',h3x:hr?Math.round(hr.x):null};});
    return { ver: typeof TWIN_GAME_VERSION!=='undefined'?TWIN_GAME_VERSION:'?', title:document.title,
      innerW:innerWidth, innerH:innerHeight, scrollW:document.documentElement.scrollWidth,
      rail:R('#rail'), bottom:R('#bottom'), city:R('#cityPanel'), top:R('#top'), sheetWrap:R('#sheetWrap'), sheet:R('#sheet'),
      bcards, topKids };
  });
  console.log('GEO',w,JSON.stringify(info));
  console.log('errs',w,errs.length,errs.slice(0,3));
  if(mode==='probe'){
    await shot(page,`/tmp/v386-main-${w}.png`);
    // open hq sheet
    await page.evaluate(()=>{const btn=document.querySelector('#rail button[data-k="hq"]'); if(btn)btn.click();});
    await page.waitForTimeout(5000);
    const sh=await page.evaluate(()=>{const R=s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return{x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),r:Math.round(r.right),b:Math.round(r.bottom)};};return{sheet:R('#sheet'),rail:R('#rail'),top:R('#top'),title:(document.querySelector('#sheetTitle')||{}).textContent};});
    console.log('SHEET',w,JSON.stringify(sh));
    await shot(page,`/tmp/v386-hq-${w}.png`);
  }
  if(mode==='live'){
    const s=await waitTiles(page);
    console.log('tiles final',JSON.stringify(s));
    await page.evaluate(()=>{const b=document.querySelector('#btnPause'); if(b)b.click();}).catch(()=>{});
    await page.waitForTimeout(90000);
    await shot(page,'/home/hatch/workspace/v386-live-main.png');
  }
  await page.close();
}
await b.close(); srv.close();
