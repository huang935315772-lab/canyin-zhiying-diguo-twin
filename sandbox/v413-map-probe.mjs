import { chromium } from 'playwright';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root='/home/hatch/workspace/twin-repo';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.pmtiles':'application/octet-stream','.pbf':'application/x-protobuf'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p==='/')p='/twin.html';const f=path.join(root,p);
fs.stat(f,(e,st)=>{if(e){res.writeHead(404);res.end();return}const range=req.headers.range;
if(range){const m=/bytes=(\d+)-(\d*)/.exec(range);const s=+m[1],en=m[2]?+m[2]:st.size-1;
res.writeHead(206,{'Content-Type':mime[path.extname(p)]||'application/octet-stream','Content-Range':`bytes ${s}-${en}/${st.size}`,'Accept-Ranges':'bytes','Content-Length':en-s+1});
fs.createReadStream(f,{start:s,end:en}).pipe(res);}
else{res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream','Accept-Ranges':'bytes','Content-Length':st.size});fs.createReadStream(f).pipe(res);}});});
await new Promise(r=>srv.listen(8955,r));
const b=await chromium.launch();
const page=await b.newPage({viewport:{width:1440,height:900}});
page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log('console',m.type(),m.text().slice(0,200))});
await page.addInitScript(()=>{window.__MAP_BASE__='http://127.0.0.1:8955/assets/';});
await page.goto('http://127.0.0.1:8955/twin.html',{waitUntil:'domcontentloaded',timeout:60000});
await page.waitForTimeout(8000); await page.keyboard.press('Enter'); await page.waitForTimeout(20000);
const info=await page.evaluate(()=>{
  const fog=document.getElementById('crFog');
  const keys=Object.keys(window).filter(k=>/map|city|cr/i.test(k)).slice(0,40);
  let mapInfo=null;
  try{ const m=window.__crMap;
    if(m&&m.getCenter) mapInfo={center:m.getCenter(),zoom:m.getZoom(),pitch:m.getPitch(),
      layers:m.getStyle().layers.map(l=>{let n='?';try{n=m.queryRenderedFeatures({layers:[l.id]}).length}catch(e){n='E'}return l.id+':'+(l.layout&&l.layout.visibility||'vis')+':'+n}),
      sources:Object.keys(m.getStyle().sources), loaded:m.loaded(), tilesLoaded:m.areTilesLoaded&&m.areTilesLoaded()};
  }catch(e){mapInfo='err '+e}
  return {state:window.CITYREAL&&window.CITYREAL.state?window.CITYREAL.state():null, fogOpacity:fog?getComputedStyle(fog).opacity:null, fogBg:fog?getComputedStyle(fog).backgroundColor:null,
    keys, mapInfo,
    overlays:['crAtmo','crFog','crFlash','crLoad','crWxCanvas'].map(id=>{const e=document.getElementById(id);if(!e)return id+':none';const c=getComputedStyle(e);return id+' op='+c.opacity+' bg='+c.backgroundColor+' z='+c.zIndex+' disp='+c.display}),
    canvases:[...document.querySelectorAll('canvas')].map(c=>c.className+' '+c.width+'x'+c.height)};
});
console.log(JSON.stringify(info,null,1));
await b.close(); srv.close();
