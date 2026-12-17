import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 100)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(2400);
await p.evaluate(() => { [...document.querySelectorAll('#imDock button')].find(x => x.dataset.scene === 'store').click(); });
for (let i = 0; i < 14; i++) { await p.waitForTimeout(1000); await p.screenshot({ path: '/tmp/keep.png' }); }
const obj = await p.evaluate(() => window.STORE3D.objectives());
console.log('objectives:', JSON.stringify(obj));
console.log('errors:', JSON.stringify(errs.slice(0, 3)));
await b.close();
