import { chromium } from 'playwright';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.goto('http://127.0.0.1:8898/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(3000);
await p.getByText('开启新创业').first().click();
await p.waitForTimeout(2000);
const info = await p.evaluate(() => {
  const pts = [[22, 160], [16, 155], [30, 168]];
  return pts.map(([x, y]) => {
    const e = document.elementFromPoint(x, y);
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return { pt: [x, y], tag: e.tagName, cls: e.className.toString().slice(0, 90), txt: (e.innerText || '').trim().slice(0, 20), rect: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)] };
  });
});
console.log(JSON.stringify(info, null, 1));
await b.close();
