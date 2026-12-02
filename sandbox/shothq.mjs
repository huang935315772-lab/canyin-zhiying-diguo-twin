import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 110)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(2500);
await p.evaluate(() => document.getElementById('hqgl').scrollIntoView({ block: 'center' }));
for (let i = 0; i < 8; i++) { await p.waitForTimeout(800); await p.evaluate(() => window.scrollBy(0, 1)); }
await p.screenshot({ path: '/home/hatch/workspace/game-dev/ui-framework/fw11-hq.png' });
console.log('errors:', JSON.stringify(errs.slice(0, 3)));
await b.close();
