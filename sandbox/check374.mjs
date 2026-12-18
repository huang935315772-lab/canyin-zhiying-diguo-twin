import { chromium } from 'playwright';
const b=await chromium.launch(); const page=await b.newPage({viewport:{width:1440,height:900}});
let errs=[]; page.on('pageerror',e=>errs.push(''+e));
await page.goto('http://127.0.0.1:8896/twin.html',{waitUntil:'domcontentloaded',timeout:60000});
await page.waitForTimeout(6000); await page.keyboard.press('Enter'); await page.waitForTimeout(10000);
const r=await page.evaluate(()=>{const d=document.createElement('div');document.body.appendChild(d);let ok=false,txt='';try{ok=supply374Mount(d);txt=d.textContent.trim().slice(0,120)}catch(e){txt='ERR '+e} return {ver:TWIN_GAME_VERSION,mount:typeof supply374Mount,ok,txt,caliber:typeof deptCaliberLive,lm:typeof CITYREAL!=='undefined'&&typeof CITYREAL.landmarkScaleY,scale:CITYREAL.landmarkScaleY(530,15.15)}});
console.log(JSON.stringify(r),'pageerrors',errs.length,errs.slice(0,2)); await b.close();
