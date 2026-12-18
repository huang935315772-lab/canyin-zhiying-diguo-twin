import { chromium } from 'playwright';
const b=await chromium.launch();
for(const w of [1280,1440,1920]){
 const p=await b.newPage({viewport:{width:w,height:900}});
 const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
 await p.goto('file:///home/hatch/workspace/twin-repo/twin.html');
 await p.waitForTimeout(40000);
 const info=await p.evaluate(()=>({title:document.title,sw:document.documentElement.scrollWidth,iw:innerWidth}));
 await p.screenshot({path:`/home/hatch/workspace/v428-${w}-main.png`});
 console.log(w,JSON.stringify(info),'errors',errs.length,errs.slice(0,2));
 await p.close();
}
await b.close();
