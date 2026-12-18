import { chromium } from 'playwright';
const b=await chromium.launch();
for (const w of [1280,1440,1920]) {
  const p=await b.newPage({viewport:{width:w,height:900}});
  const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
  await p.goto('http://127.0.0.1:8899/twin.html');
  await p.waitForTimeout(45000);
  const info=await p.evaluate(()=>({title:document.title,sw:document.documentElement.scrollWidth,iw:innerWidth}));
  console.log(w,JSON.stringify(info),'errs',errs.slice(0,3));
  await p.screenshot({path:`/home/hatch/workspace/v434-${w}-main.png`});
  if(w===1440){
    const r=await p.evaluate(()=>{ try{ hq434Open(); return 'opened'; }catch(e){ return 'ERR '+e; } });
    await p.waitForTimeout(1500);
    await p.keyboard.down('w'); await p.waitForTimeout(800); await p.keyboard.up('w');
    console.log('hq434',r,'errs',errs.slice(0,3));
    await p.screenshot({path:'/home/hatch/workspace/v434-1440-hqwalk.png'});
    await p.keyboard.press('Escape');
  }
  await p.close();
}
await b.close();
