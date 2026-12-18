import { chromium } from 'playwright';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root='/home/hatch/workspace/twin-repo';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.pmtiles':'application/octet-stream','.pbf':'application/x-protobuf'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]); if(p==='/')p='/twin.html'; const f=path.join(root,p);
 fs.stat(f,(e,st)=>{if(e){res.writeHead(404);res.end();return;} const range=req.headers.range;
  if(range){const m=/bytes=(\d+)-(\d*)/.exec(range);const s=+m[1],en=m[2]?+m[2]:st.size-1;
   res.writeHead(206,{'Content-Type':mime[path.extname(p)]||'application/octet-stream','Content-Range':`bytes ${s}-${en}/${st.size}`,'Accept-Ranges':'bytes','Content-Length':en-s+1});
   fs.createReadStream(f,{start:s,end:en}).pipe(res);}
  else{res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream','Accept-Ranges':'bytes','Content-Length':st.size});fs.createReadStream(f).pipe(res);}});});
await new Promise(r=>srv.listen(8955,r));
const b=await chromium.launch(); const page=await b.newPage({viewport:{width:1000,height:700}});
page.on('console',m=>console.log('console',m.type(),m.text().slice(0,300)));
page.on('pageerror',e=>console.log('pageerror',''+e));
await page.goto('http://127.0.0.1:8955/twin.html',{waitUntil:'domcontentloaded'}).catch(()=>{});
await page.setContent(`<link href="http://127.0.0.1:8955/vendor/maplibre-gl.css" rel="stylesheet">
<div id="m" style="width:1000px;height:700px"></div>
<script src="http://127.0.0.1:8955/vendor/maplibre-gl.js"></script>
<script src="http://127.0.0.1:8955/vendor/pmtiles.js"></script>`);
await page.waitForTimeout(1500);
const mode=process.argv[2]||'tilev4';
const out=await page.evaluate(async(mode)=>{
 const pr=new pmtiles.Protocol();
 maplibregl.addProtocol('pmtiles', mode==='tilev4'?pr.tilev4:pr.tile);
 window.__errs=[];
 const map=new maplibregl.Map({container:'m',center:[113.3275,23.1185],zoom:15.15,pitch:65,bearing:-18,
  style:{version:8,glyphs:'http://127.0.0.1:8955/assets/fonts/{fontstack}/{range}.pbf',
   sources:{basemap:{type:'vector',url:'pmtiles://http://127.0.0.1:8955/assets/maps/guangzhou.pmtiles',maxzoom:15}},
   layers:[
    {id:'bg',type:'background',paint:{'background-color':'#E8E0C8'}},
    {id:'earth',type:'fill',source:'basemap','source-layer':'earth',paint:{'fill-color':'#EDE4C8'}},
    {id:'water',type:'fill',source:'basemap','source-layer':'water',paint:{'fill-color':'#7FB3D5'}},
    {id:'landuse',type:'fill',source:'basemap','source-layer':'landuse',paint:{'fill-color':'#B7D7A8'}},
    {id:'buildings',type:'fill',source:'basemap','source-layer':'buildings',paint:{'fill-color':'#C9A227','fill-outline-color':'#333'}},
    {id:'b3',type:'fill-extrusion',source:'basemap','source-layer':'buildings',paint:{'fill-extrusion-color':'#B49B6E','fill-extrusion-height':['coalesce',['get','height'],15],'fill-extrusion-opacity':0.95}},
    {id:'roads',type:'line',source:'basemap','source-layer':'roads',paint:{'line-color':'#FFFFFF','line-width':3}},
    {id:'labels',type:'symbol',source:'basemap','source-layer':'places',layout:{'text-field':['get','name'],'text-font':['Noto Sans Bold'],'text-size':13},paint:{'text-color':'#333'}}
   ]}});
 window.__map=map;
 map.on('error',e=>window.__errs.push(''+(e.error&&e.error.message||e)));
 await new Promise(r=>{map.on('idle',r); setTimeout(r,25000);});
 const feats={}; for(const id of ['earth','water','landuse','buildings','roads','labels']){try{feats[id]=map.queryRenderedFeatures({layers:[id]}).length}catch(e){feats[id]='err '+e}}
 return {errs:window.__errs.slice(0,5),feats,loaded:map.areTilesLoaded(),zoom:map.getZoom()};
},mode);
console.log(mode,JSON.stringify(out));
await page.screenshot({path:`/home/hatch/workspace/v413-minmap-${mode}.png`,timeout:60000});
await b.close(); srv.close();
