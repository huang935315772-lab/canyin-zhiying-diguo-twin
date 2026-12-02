import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 90)));
await p.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'load', timeout: 90000 });
await p.waitForTimeout(15000);
await p.screenshot({ path: '/tmp/cyc-day.png', timeout: 60000 });
const t1 = await p.evaluate(() => document.getElementById('ckTime').textContent);
for (let i = 0; i < 9; i++) { await p.evaluate(() => document.querySelectorAll('.tbtn')[1].click()); await p.waitForTimeout(350); }
await p.waitForTimeout(5000);
await p.screenshot({ path: '/tmp/cyc-dusk.png', timeout: 60000 });
const t2 = await p.evaluate(() => document.getElementById('ckTime').textContent);
for (let i = 0; i < 4; i++) { await p.evaluate(() => document.querySelectorAll('.tbtn')[1].click()); await p.waitForTimeout(350); }
await p.waitForTimeout(5000);
await p.screenshot({ path: '/tmp/cyc-night.png', timeout: 60000 });
const t3 = await p.evaluate(() => document.getElementById('ckTime').textContent);
console.log('times:', t1, '->', t2, '->', t3, '| errors:', JSON.stringify(errs.slice(0, 3)));
await b.close();
