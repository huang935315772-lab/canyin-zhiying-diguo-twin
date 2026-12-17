import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 100)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(3000);
// persistence check: previous purchases should be restored from localStorage
const stats = await p.evaluate(() => ({
  score: document.getElementById('ascore').textContent,
  cash: document.getElementById('acash').textContent,
  ownedBadges: document.querySelectorAll('#ashop .owned').length
}));
console.log('after reload:', JSON.stringify(stats));
await p.evaluate(() => document.getElementById('ashop').scrollIntoView({ block: 'start' }));
await p.waitForTimeout(600);
await p.screenshot({ path: '/home/hatch/workspace/game-dev/ui-framework/fw13-shop.png' });
console.log('errors:', JSON.stringify(errs.slice(0, 3)));
await b.close();
