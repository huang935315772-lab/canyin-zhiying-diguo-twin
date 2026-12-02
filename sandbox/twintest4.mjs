import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 100)));
await p.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'load', timeout: 90000 });
await p.waitForTimeout(9000);
const order = ['map', 'stores', 'analysis', 'hq', 'supply', 'hr', 'market', 'develop', 'settings'];
const shots = [['analysis', '15'], ['hq', '16'], ['supply', '17'], ['hr', '18'], ['market', '19'], ['develop', '20']];
for (const [k, n] of shots) {
  await p.evaluate(i => document.querySelectorAll('#rail button')[i].click(), order.indexOf(k));
  await p.waitForTimeout(1700);
  await p.screenshot({ path: '/tmp/tw-' + n + '-' + k + '.png', timeout: 60000 });
  await p.evaluate(() => document.getElementById('sheetX').click());
  await p.waitForTimeout(300);
}
console.log('errors:', JSON.stringify(errs.slice(0, 4)));
await b.close();
