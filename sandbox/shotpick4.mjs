import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
p.on('pageerror', e => console.log('[err]', e.message.slice(0, 90)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(2200);
await p.evaluate(() => document.getElementById('hqgl').scrollIntoView({ block: 'center' }));
await p.waitForTimeout(500);
await p.tap('#hqEnter');
await p.waitForTimeout(1300);
const pt = await p.evaluate(() => window.__proj(-7.2, 5.3)); // receptionist 唐果
console.log('receptionist screen pos:', JSON.stringify(pt));
await p.touchscreen.tap(pt.x, pt.y);
await p.waitForTimeout(800);
const sheet = await p.evaluate(() => document.getElementById('hqSheet').classList.contains('on') ? document.getElementById('hqSheet').innerText.slice(0, 60).replace(/\n/g, ' ') : 'NO SHEET');
console.log('sheet:', sheet);
await p.screenshot({ path: '/home/hatch/workspace/game-dev/ui-framework/fw12-pick.png' });
await b.close();
