import { chromium } from 'playwright';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.goto('http://127.0.0.1:8898/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(3000);
await p.getByText('开启新创业').first().click();
await p.waitForTimeout(2000);
const info = await p.evaluate(() => {
  const out = [];
  document.querySelectorAll('*').forEach(e => {
    const r = e.getBoundingClientRect();
    if (r.width >= 14 && r.width <= 34 && r.height >= 14 && r.height <= 34 && r.x < 26 && r.y > 60) {
      const cs = getComputedStyle(e);
      if (cs.backgroundColor.includes('255, 1') || cs.backgroundColor.includes('245, 1') || cs.backgroundColor.includes('249, 1')) {
        out.push({ txt: (e.innerText || '').trim().slice(0, 6), cls: e.className.toString().slice(0, 70), x: Math.round(r.x), y: Math.round(r.y), bg: cs.backgroundColor, parentCls: e.parentElement.className.toString().slice(0, 50) });
      }
    }
  });
  return out.slice(0, 8);
});
console.log(JSON.stringify(info, null, 1));
await b.close();
