import { chromium } from 'playwright';
import fs from 'fs';
const src = fs.readFileSync('/home/hatch/workspace/game-dev/sandbox/ui426.js','utf8');
const rowCss = `#ui407SeenRow{flex:1 1 100%;max-width:100%;box-sizing:border-box;display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:2px 0}
#ui407SeenRow button{flex:0 1 auto;min-width:44px;min-height:44px;padding:8px 11px;font-size:12px}
body{margin:0;font-family:sans-serif;background:#123}
#sheetBody{width:min(1120px,100%);margin:0 auto;box-sizing:border-box;padding:12px}
#ui406BusyList{display:flex;flex-wrap:wrap;gap:6px}
#ui406BusyList button{min-height:44px}`;
const btns = ['全部 12 张','只看没看过的 5 张','清掉看过标记','只看最急的 5 张','按急事排一排','只看还没排上的 3 张','只看排上了的 4 张','只看已逾期的 2 张','只看本周到期的 3 张','只看本月到期的 4 张','只看下周到期的 3 张','只看下下周到期的 2 张','只看下月到期的 3 张','只看下季度到期的 2 张','只看明年到期的 2 张']
  .map(t=>`<button type="button">${t}</button>`).join('');
const html = `<!doctype html><html><head><meta charset="utf-8"><style>${rowCss}</style></head><body>
<div id="sheetBody"><div id="hqsplit370Bar"></div>
<div id="ui407SeenRow">${btns}</div>
<div id="ui406BusyList">
<button data-id="aBox">《长约》</button><button data-id="bBox">《租约》</button>
<button data-id="cBox">《明年》</button><button data-id="dBox">《本月》</button></div>
<div id="aBox">长约后年到期</div><div id="bBox">还有400天到期</div>
<div id="cBox">明年到期</div><div id="dBox">本月到期</div>
<div id="chain426aBox"><table><tr><td>${'很长的卡面文字'.repeat(30)}</td><td>¥1,234,567</td></tr></table><button>办这件事</button></div>
</div><script>
document.querySelectorAll('#ui406BusyList button').forEach(b=>b.dataset.ui406CardId=b.dataset.id);
${src}
</script></body></html>`;
const b = await chromium.launch();
for (const w of [1280,1440,1920]) {
  const page = await b.newPage({viewport:{width:w,height:900}});
  await page.setContent(html);
  await page.waitForTimeout(300);
  const r = await page.evaluate(() => {
    const btn = document.getElementById('ui426OnlyBtn');
    const row = document.getElementById('ui407SeenRow');
    const kids = [...row.children].filter(e=>e.offsetParent!==null||e===btn);
    let overlap = 0;
    const rects = kids.map(e=>e.getBoundingClientRect());
    for (let i=0;i<rects.length;i++) for (let j=i+1;j<rects.length;j++) {
      const a=rects[i],c=rects[j];
      if (a.left<c.right-1 && c.left<a.right-1 && a.top<c.bottom-1 && c.top<a.bottom-1) overlap++;
    }
    btn.click();
    const visibleChips = [...document.querySelectorAll('#ui406BusyList button')]
      .filter(e=>getComputedStyle(e).display!=='none').length;
    return { label: btn.textContent, btnH: btn.getBoundingClientRect().height,
      docOverflow: document.documentElement.scrollWidth - innerWidth,
      rowOverflow: row.scrollWidth - row.clientWidth, overlap, visibleChips,
      cardOverflow: document.getElementById('chain426aBox').scrollWidth -
        document.getElementById('chain426aBox').clientWidth };
  });
  console.log(w, JSON.stringify(r));
  await page.close();
}
await b.close();
