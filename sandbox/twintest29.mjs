import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
await p.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'load', timeout: 90000 });
await p.waitForTimeout(12000);
await p.evaluate(() => document.querySelectorAll('#rail button')[5].click());
await p.waitForTimeout(1500);
await p.screenshot({ path: '/tmp/hr-overview.png', timeout: 60000 });
// hire flow: publish recruitment for first vacancy, move candidate to hire
const hire = await p.evaluate(() => document.querySelectorAll('#sheetTabs button')[2].click());
await p.waitForTimeout(1200);
await p.evaluate(() => { const b = document.querySelector('[data-vac="0"]'); if (b) b.click(); });
await p.waitForTimeout(900);
const h1 = await p.evaluate(() => ({投递: BIZ.cand['投递'].length, first: BIZ.cand['投递'][0] }));
console.log('publish:', JSON.stringify(h1));
// move the new candidate through 面试->录用->入职
await p.evaluate(() => { const c = BIZ.cand['投递'][0]; BIZ.cand['面试'].push(c); BIZ.cand['投递'].splice(0, 1); const i = BIZ.cand['面试'].findIndex(x => x[0] === c[0]); BIZ.cand['录用'].push(BIZ.cand['面试'].splice(i, 1)[0]); });
await p.evaluate(() => renderSection('hr', '招聘与空缺'));
await p.waitForTimeout(900);
await p.evaluate(() => { const b = document.querySelector('[data-hire]'); if (b) b.click(); });
await p.waitForTimeout(900);
const h2 = await p.evaluate(() => ({ emp: EMP.length, lastFlow: XFLOWS[0] }));
console.log('hire:', JSON.stringify(h2));
// org + succession tabs
await p.evaluate(() => document.querySelectorAll('#sheetTabs button')[3].click());
await p.waitForTimeout(1200);
await p.screenshot({ path: '/tmp/hr-org.png', timeout: 60000 });
await p.evaluate(() => document.querySelectorAll('#sheetTabs button')[4].click());
await p.waitForTimeout(1200);
await p.screenshot({ path: '/tmp/hr-succ.png', timeout: 60000 });
await p.evaluate(() => document.querySelectorAll('#sheetTabs button')[5].click());
await p.waitForTimeout(1200);
await p.screenshot({ path: '/tmp/hr-pay.png', timeout: 60000 });
console.log('errors:', JSON.stringify(errs.slice(0, 5)));
await b.close();
