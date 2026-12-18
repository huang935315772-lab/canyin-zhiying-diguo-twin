import { chromium } from 'playwright';
const b=await chromium.launch();
for (const w of [1280,1440,1920]) {
  const p=await b.newPage({viewport:{width:w,height:900}});
  const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
  await p.goto('file:///home/hatch/workspace/twin-repo/twin.html');
  await p.waitForTimeout(45000);
  const info=await p.evaluate(()=>({title:document.title,sw:document.documentElement.scrollWidth,iw:innerWidth,txt:document.body.innerText.slice(0,300)}));
  console.log(w,JSON.stringify(info),'errs',errs.slice(0,3));
  await p.screenshot({path:`/home/hatch/workspace/v431-${w}-main.png`});
  await p.close();
}
await b.close();
