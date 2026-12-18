import { chromium } from 'playwright';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root='/home/hatch/workspace/twin-repo';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.pmtiles':'application/octet-stream','.pbf':'application/x-protobuf'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p==='/')p='/twin.html';const f=path.join(root,p);
fs.stat(f,(e,st)=>{if(e){res.writeHead(404);res.end();return}const range=req.headers.range;
if(range){const m=/bytes=(\d+)-(\d*)/.exec(range);const s=+m[1],en=m[2]?+m[2]:st.size-1;res.writeHead(206,{'Content-Type':mime[path.extname(p)]||'application/octet-stream','Content-Range':`bytes ${s}-${en}/${st.size}`,'Accept-Ranges':'bytes','Content-Length':en-s+1});fs.createReadStream(f,{start:s,end:en}).pipe(res);}
else{res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream','Accept-Ranges':'bytes','Content-Length':st.size});fs.createReadStream(f).pipe(res);}});});
await new Promise(r=>srv.listen(8956,r));
const b=await chromium.launch();const page=await b.newPage({viewport:{width:1440,height:900}});
await page.addInitScript(()=>{window.__MAP_BASE__='http://127.0.0.1:8956/assets/';});
await page.goto('http://127.0.0.1:8956/twin.html',{waitUntil:'domcontentloaded',timeout:60000});
await page.waitForTimeout(6000);await page.keyboard.press('Enter');await page.waitForTimeout(6000);
const info=await page.evaluate(()=>{
 const st=(typeof BIZ!=='undefined'&&BIZ.storesX)||[];
 const agg=(typeof SIM!=='undefined'&&SIM.aggStores)?SIM.aggStores():[];
 return {
  day:typeof SIM!=='undefined'?SIM.day:null, min:typeof SIM!=='undefined'?SIM.min:null,
  today:typeof SIM!=='undefined'?SIM.today:null,
  cash:typeof GAME!=='undefined'&&GAME.state&&GAME.state.money?GAME.state.money.cash:null,
  loan:typeof GAME!=='undefined'&&GAME.state&&GAME.state.money?GAME.state.money.loan:null,
  total:typeof GAME!=='undefined'&&GAME.state&&GAME.state.stores?GAME.state.stores.total:null,
  detailed:st.map(s=>({name:s.name,revenue:s.revenue,profit:s.profit,revTotal:s.revTotal,staff:s.staff,seats:s.seats,area:s.area,todayRev:s.todayRev})),
  aggN:agg.length, aggStaff:agg.reduce((n,a)=>n+(a.staff||0),0),
  detStaff:st.reduce((n,s)=>n+(s.staff||0),0),
  finTotalRevC:typeof finTotalRevC==='function'?finTotalRevC():null,
  avgTicket:typeof SIM!=='undefined'?SIM.AVG_TICKET:null,
  expTraffic:st.map(s=>{try{return SIM.expectedTraffic(s,SIM.day)}catch(e){return ''+e}}),
  aggExp:agg.slice(0,3).map(s=>{try{return SIM.expectedTraffic(s,SIM.day)}catch(e){return ''+e}}),
 };
});
console.log(JSON.stringify(info,null,1));
await b.close();srv.close();
