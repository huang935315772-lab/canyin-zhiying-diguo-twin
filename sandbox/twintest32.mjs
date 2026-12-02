import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
await p.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'load', timeout: 90000 });
await p.waitForTimeout(12000);
await p.evaluate(() => document.querySelectorAll('#rail button')[5].click());
await p.waitForTimeout(1200);
await p.evaluate(() => document.querySelectorAll('#sheetTabs button')[6].click());
await p.waitForTimeout(1200);
const check = await p.evaluate(() => {
  const txt = document.querySelector('#sheetBody').innerText;
  return { goap: txt.includes('GOAP'), meta1: txt.includes('由员工属性'), meta2: txt.includes('由员工行为'), header: (txt.match(/企业实时动态[^\n]*/)||[''])[0], plansHeader: (txt.match(/自主行动进行中[^\n]*/)||[''])[0] };
});
console.log(JSON.stringify(check, null, 1));
await p.screenshot({ path: '/tmp/eco-clean.png', timeout: 60000 });
console.log('errors:', JSON.stringify(errs.slice(0, 5)));
await b.close();
