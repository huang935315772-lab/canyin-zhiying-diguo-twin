import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 100)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(1500);
await p.waitForFunction(() => typeof window.STORE3D === 'object', null, { timeout: 60000 });
await p.evaluate(() => { [...document.querySelectorAll('#imDock button')].find(x => x.dataset.scene === 'store').click(); });
await p.waitForTimeout(600);
// zoom close on the middle tables
await p.evaluate(() => { window.__storeOrbit = { theta: 0.62, phi: 1.02, radius: 10.5, tx: -1.2, tz: 0.9 }; });
for (let i = 0; i < 16; i++) { await p.waitForTimeout(1000); await p.screenshot({ path: '/tmp/keep.png' }); }
await p.screenshot({ path: '/home/hatch/workspace/game-dev/ui-framework/fw17-close.png' });
console.log('errors:', JSON.stringify(errs.slice(0, 3)));
await b.close();
