import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 100)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(2200);
await p.evaluate(() => document.getElementById('hqgl').scrollIntoView({ block: 'center' }));
await p.waitForTimeout(500);
await p.tap('#hqEnter');
await p.waitForTimeout(1400);
// tap the receptionist (orange figure at the front desk, from fw12-full1 framing)
await p.touchscreen.tap(150, 688);
await p.waitForTimeout(1000);
const sheet = await p.evaluate(() => document.getElementById('hqSheet').classList.contains('on') ? document.getElementById('hqSheet').innerText.slice(0, 60) : 'NO SHEET');
console.log('sheet:', sheet);
await p.screenshot({ path: '/home/hatch/workspace/game-dev/ui-framework/fw12-pick.png' });
console.log('errors:', JSON.stringify(errs.slice(0, 3)));
await b.close();
