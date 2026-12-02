import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 110)));
await p.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'load', timeout: 90000 });
await p.waitForTimeout(9000);
const rail = { stores: 1, analysis: 2, supply: 4, hr: 5, market: 6, develop: 7 };
async function shot(name, fn, wait) { await p.evaluate(fn); await p.waitForTimeout(wait || 1500); await p.screenshot({ path: '/tmp/pro-' + name + '.png', timeout: 60000 }); }
await shot('stores', () => document.querySelectorAll('#rail button')[1].click());
await shot('storedetail', () => document.querySelector('#storeTbl .tabulator-row') && document.querySelector('#storeTbl .tabulator-row').dispatchEvent(new MouseEvent('click', { bubbles: true })), 1800);
await shot('pl', () => { document.getElementById('sheetX').click(); document.querySelectorAll('#rail button')[2].click(); });
await shot('inv', () => { document.getElementById('sheetX').click(); document.querySelectorAll('#rail button')[4].click(); });
await shot('emps', () => { document.getElementById('sheetX').click(); document.querySelectorAll('#rail button')[5].click(); });
await shot('crm', () => { document.getElementById('sheetX').click(); document.querySelectorAll('#rail button')[6].click(); document.querySelectorAll('#sheetTabs button')[1].click(); });
await shot('sites', () => { document.getElementById('sheetX').click(); document.querySelectorAll('#rail button')[7].click(); document.querySelectorAll('#sheetTabs button')[1].click(); });
console.log('errors:', JSON.stringify(errs.slice(0, 4)));
await b.close();
