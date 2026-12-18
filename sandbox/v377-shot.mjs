import { chromium } from 'playwright';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root='/home/hatch/workspace/twin-repo';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.pmtiles':'application/octet-stream','.pbf':'application/x-protobuf'};
const srv=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]); if(p==='/')p='/twin.html'; const f=path.join(root,p); fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end()}else{res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream','Content-Length':d.length});res.end(d)}})});
await new Promise(r=>srv.listen(8948,r));
const inject=fs.readFileSync('/home/hatch/workspace/game-dev/sandbox/ui-deep-v377.js','utf8');
const b=await chromium.launch();
for (const w of [1280,1440,1920]) {
  const page=await b.newPage({viewport:{width:w,height:900}});
  let errs=[]; page.on('pageerror',e=>errs.push(''+e));
  await page.goto('http://127.0.0.1:8948/twin.html',{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForTimeout(3500);
  await page.keyboard.press('Enter'); await page.waitForTimeout(3000);
  await page.evaluate(s=>{const el=document.createElement('script');el.textContent=s;document.body.appendChild(el)},inject);
  await page.waitForTimeout(1800);
  const info=await page.evaluate(()=>({ver:typeof TWIN_GAME_VERSION!=='undefined'?TWIN_GAME_VERSION:'?',
    scrollW:document.documentElement.scrollWidth,innerW:innerWidth,
    top:document.querySelector('#top')?.innerText.replace(/\n/g,' | ').slice(0,220),
    bottom:document.querySelector('#bottom')?.innerText.replace(/\n/g,' | ').slice(0,300),
    spd:[...document.querySelectorAll('.spd button')].map(x=>x.textContent.trim()),
    railLast:(()=>{const bs=[...document.querySelectorAll('#rail button')];const r=bs[bs.length-1]?.getBoundingClientRect();const rail=document.querySelector('#rail')?.getBoundingClientRect();return r&&rail?Math.round(r.bottom-rail.bottom):null})(),
  }));
  console.log(w,JSON.stringify(info),'errors',errs.length,errs.slice(0,2));
  await page.screenshot({path:`/home/hatch/workspace/v377-fix-${w}.png`,timeout:60000});
  if(w===1440){
    await page.evaluate(()=>{const t=[...document.querySelectorAll('#rail button')].find(x=>x.textContent.includes('总部管理'));if(t)t.click()});
    await page.waitForTimeout(3500);
    const hq=await page.evaluate(()=>{
      const bar=document.getElementById('hqsplit370Bar');
      const dir=document.getElementById('v365Dir');
      const r=el=>el?Math.round(el.getBoundingClientRect().height):null;
      return {barH:r(bar),dirH:r(dir),dirPos:dir?getComputedStyle(dir).position:null,
        barBg:bar?getComputedStyle(bar).backgroundColor:null,
        toggle:document.getElementById('v377DirToggle')?.textContent,
        sheetPadB:getComputedStyle(document.getElementById('sheetBody')).paddingBottom};
    });
    console.log('HQ closed',JSON.stringify(hq));
    await page.screenshot({path:'/home/hatch/workspace/v377-fix-hq.png',timeout:60000});
    await page.evaluate(()=>document.getElementById('v377DirToggle')?.click());
    await page.waitForTimeout(2000);
    const hq2=await page.evaluate(()=>{
      const bar=document.getElementById('hqsplit370Bar');
      const chips=document.querySelectorAll('#v372HqDir .v372HqChip').length;
      return {barH:Math.round(bar.getBoundingClientRect().height),chips,
        more:[...document.querySelectorAll('#v372HqDir *')].some(e=>e.textContent.includes('往下翻着看')),
        toggle:document.getElementById('v377DirToggle')?.textContent};
    });
    console.log('HQ open',JSON.stringify(hq2));
    await page.screenshot({path:'/home/hatch/workspace/v377-fix-hq-open.png',timeout:60000});
    // settings
    await page.evaluate(()=>{document.querySelector('#sheet .x')?.click()});
    await page.waitForTimeout(800);
    await page.evaluate(()=>{const t=[...document.querySelectorAll('#rail button')].find(x=>x.textContent.includes('系统设置'));if(t)t.click()});
    await page.waitForTimeout(3000);
    const set=await page.evaluate(()=>({cls:document.getElementById('sheetBody')?.className,
      txt:document.getElementById('sheetBody')?.innerText.replace(/\n/g,' | ').slice(0,400)}));
    console.log('SETTINGS',JSON.stringify(set));
    await page.screenshot({path:'/home/hatch/workspace/v377-fix-settings.png',timeout:60000});
    // startscreen
    await page.evaluate(()=>{if(typeof startScreenShow==='function')startScreenShow({})});
    await page.waitForTimeout(1800);
    await page.screenshot({path:'/home/hatch/workspace/v377-fix-start.png',timeout:60000});
    console.log('final errors',errs.length,errs.slice(0,3));
  }
  await page.close();
}
await b.close(); srv.close();
