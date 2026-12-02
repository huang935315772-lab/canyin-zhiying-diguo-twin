import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 120)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForFunction(() => typeof window.STORE3D === 'object', null, { timeout: 90000 });
await p.evaluate(() => document.querySelector('#imDock [data-scene="store"]').click());
let served = '0/120';
for (let i = 0; i < 22; i++) {
  await p.mouse.move(120 + i * 8, 300);
  await p.waitForTimeout(4500);
  served = await p.evaluate(() => window.STORE3D.objectives().tables);
  console.log('t+' + (i * 4.5 + 4.5).toFixed(0) + 's served:', served);
  if (!served.startsWith('0/')) break;
}
await p.screenshot({ path: '../ui-framework/fw21-audit-store3.png' });
console.log('final served:', served, '| errors:', JSON.stringify(errs.slice(0, 3)));
await b.close();
