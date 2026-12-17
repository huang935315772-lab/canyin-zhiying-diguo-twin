import { chromium } from 'playwright';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.goto('http://127.0.0.1:8898/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(3000);
await p.getByText('开启新创业').first().click();
await p.waitForTimeout(2000);
const info = await p.evaluate(() => {
  const btns = [...document.querySelectorAll('button, [role=button], .btn')].map(e => (e.innerText || '').trim().slice(0, 30)).filter(Boolean);
  const scrollers = [...document.querySelectorAll('*')].filter(e => e.scrollHeight > e.clientHeight + 50 && e.clientHeight > 200).map(e => e.className.toString().slice(0, 60) + ' sh=' + e.scrollHeight);
  return { btns: btns.slice(0, 40), scrollers: scrollers.slice(0, 8), bodyH: document.body.scrollHeight };
});
console.log(JSON.stringify(info, null, 1));
await b.close();
